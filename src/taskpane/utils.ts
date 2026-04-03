/** Deterministic issue ID — stable across re-scans so React reuses component instances. */
export function issueId(...parts: string[]): string {
  return parts.filter(Boolean).join('\x00');
}

// "Node.js" → "nodejs", "ReactJS" → "reactjs", "Postgres" → "postgres"
export function normalise(skill: string): string {
  return skill.toLowerCase().replace(/[\s.\-_]/g, '');
}

export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    }
  }
  return dp[m][n];
}

/** Returns similarity 0–1 (1 = identical). Levenshtein-based. */
export function similarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

// function jaro(a: string, b: string): number {
//   if (a === b) return 1;
//   const lenA = a.length;
//   const lenB = b.length;
//   if (lenA === 0 || lenB === 0) return 0;

//   const matchDist = Math.max(Math.floor(Math.max(lenA, lenB) / 2) - 1, 0);
//   const aMatched = new Array<boolean>(lenA).fill(false);
//   const bMatched = new Array<boolean>(lenB).fill(false);

//   let matches = 0;
//   for (let i = 0; i < lenA; i++) {
//     const start = Math.max(0, i - matchDist);
//     const end = Math.min(i + matchDist + 1, lenB);
//     for (let j = start; j < end; j++) {
//       if (bMatched[j] || a[i] !== b[j]) continue;
//       aMatched[i] = true;
//       bMatched[j] = true;
//       matches++;
//       break;
//     }
//   }

//   if (matches === 0) return 0;

//   let transpositions = 0;
//   let k = 0;
//   for (let i = 0; i < lenA; i++) {
//     if (!aMatched[i]) continue;
//     while (!bMatched[k]) k++;
//     if (a[i] !== b[k]) transpositions++;
//     k++;
//   }

//   return (matches / lenA + matches / lenB + (matches - transpositions / 2) / matches) / 3;
// }

// /** Returns Jaro-Winkler similarity 0–1 (1 = identical).
//  *  Better than Levenshtein for short strings (e.g. "Jva" vs "Java"). */
// export function similarity(a: string, b: string): number {
//   const j = jaro(a, b);
//   // Common prefix bonus — up to 4 chars, scaling factor 0.1
//   let prefix = 0;
//   for (let i = 0; i < Math.min(4, a.length, b.length); i++) {
//     if (a[i] !== b[i]) break;
//     prefix++;
//   }
//   return j + prefix * 0.1 * (1 - j);
// }
