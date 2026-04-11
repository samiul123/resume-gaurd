import type { Issue, IgnoreRule, ParsedDocument } from '../types';
import { issueId } from '../utils';

const TIMEOUT_MS = 5000;
const LOGIN_WALL_DOMAINS = ['linkedin.com', 'github.com'];

interface CheckResult {
  status: number;
  finalUrl: string;
  isLoginWall: boolean;
}

async function fetchUrl(url: string): Promise<CheckResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { method: 'HEAD', redirect: 'follow', signal: controller.signal });
    clearTimeout(timer);
    return {
      status: res.status,
      finalUrl: res.url,
      isLoginWall: LOGIN_WALL_DOMAINS.some(d => res.url.includes(d)),
    };
  } catch (err) {
    clearTimeout(timer);
    throw err;
  }
}

export async function checkLinks(doc: ParsedDocument, ignoreRules: IgnoreRule[]): Promise<Issue[]> {
  const issues: Issue[] = [];
  if (ignoreRules.some(r => r.issueType === 'link')) return issues;

  const urls = [...new Set(doc.paragraphs.flatMap(p => p.hyperlinks))];
  if (urls.length === 0) return issues;

  // Build URL → first paragraph index map for click-to-navigate
  const paraForUrl = new Map<string, number>();
  for (const para of doc.paragraphs) {
    for (const url of para.hyperlinks) {
      if (!paraForUrl.has(url)) paraForUrl.set(url, para.index);
    }
  }

  const results = await Promise.allSettled(urls.map(fetchUrl));

  for (let i = 0; i < results.length; i++) {
    const url = urls[i];
    const result = results[i];

    if (result.status === 'rejected') {
      issues.push({
        id: issueId('link', 'error', 'broken', url),
        type: 'link',
        severity: 'error',
        title: 'Broken link',
        description: `Could not reach ${url}: ${String(result.reason)}`,
        location: url,
        searchText: url,
        paragraphIndex: paraForUrl.get(url),
      });
    } else {
      const { status, finalUrl, isLoginWall } = result.value;
      if (isLoginWall) {
        issues.push({
          id: issueId('link', 'info', 'login-wall', url),
          type: 'link',
          severity: 'info',
          title: 'Login-required link',
          description: `${url} may require login to verify.`,
          location: url,
          searchText: url,
          paragraphIndex: paraForUrl.get(url),
        });
      } else if (status >= 400) {
        issues.push({
          id: issueId('link', 'error', `http-${status}`, url),
          type: 'link',
          severity: 'error',
          title: `Link returned HTTP ${status}`,
          description: finalUrl !== url ? `Redirected to: ${finalUrl}` : '',
          location: url,
          searchText: url,
          paragraphIndex: paraForUrl.get(url),
        });
      }
    }
  }

  return issues;
}
