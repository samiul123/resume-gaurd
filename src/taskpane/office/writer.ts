// Each fix function must be its own Word.run() call so Word creates
// a discrete undo entry per fix — never batch multiple fixes here.

/** Highlights all occurrences of searchText in yellow. Returns the total count. */
export async function highlightOccurrences(searchText: string): Promise<number> {
  return Word.run(async context => {
    const results = context.document.body.search(searchText, { matchCase: true, matchWholeWord: true });
    results.load('items');
    await context.sync();
    for (const r of results.items) {
      r.highlight();
    }
    await context.sync();
    return results.items.length;
  });
}

/** Removes yellow highlight from all occurrences of searchText. */
export async function clearHighlights(searchText: string): Promise<void> {
  await Word.run(async context => {
    const results = context.document.body.search(searchText, { matchCase: true, matchWholeWord: true });
    results.load('items');
    await context.sync();
    for (const r of results.items) {
      r.removeHighlight();
    }
    await context.sync();
  });
}

/** Selects and scrolls to the occurrence at the given index. */
export async function scrollToOccurrence(searchText: string, index: number): Promise<void> {
  await Word.run(async context => {
    const results = context.document.body.search(searchText, { matchCase: true, matchWholeWord: true });
    results.load('items');
    await context.sync();
    const target = results.items[index];
    if (target) {
      target.select();
      await context.sync();
    }
  });
}

/** Replaces a single occurrence at the given index with replacement text and
 *  clears its highlight. Each call is a discrete undo entry.
 *  If scrollToIndex is provided, scrolls to that remaining occurrence in the
 *  same Word.run() to avoid a second round-trip. */
export async function fixOccurrence(
  searchText: string,
  replacement: string,
  index: number,
  scrollToIndex?: number
): Promise<void> {
  await Word.run(async context => {
    const results = context.document.body.search(searchText, { matchCase: true, matchWholeWord: true });
    results.load('items');
    await context.sync();
    const target = results.items[index];
    if (!target) return;
    const replaced = target.insertText(replacement, Word.InsertLocation.replace);
    replaced.removeHighlight();
    await context.sync();

    if (scrollToIndex !== undefined) {
      const remaining = context.document.body.search(searchText, { matchCase: true, matchWholeWord: true });
      remaining.load('items');
      await context.sync();
      const next = remaining.items[scrollToIndex];
      if (next) {
        next.select();
        await context.sync();
      }
    }
  });
}

/** Replaces all occurrences of searchText with replacement in one shot.
 *  Treated as a single undo entry by Word. */
export async function fixAllOccurrences(
  searchText: string,
  replacement: string
): Promise<void> {
  await Word.run(async context => {
    const results = context.document.body.search(searchText, { matchCase: true, matchWholeWord: true });
    results.load('items');
    await context.sync();
    const replaced = results.items.map(r => r.insertText(replacement, Word.InsertLocation.replace));
    await context.sync();
    for (const r of replaced) {
      r.removeHighlight();
    }
    await context.sync();
  });
}

export async function replaceText(searchText: string, replacement: string): Promise<void> {
  await Word.run(async context => {
    const results = context.document.body.search(searchText, { matchCase: true, matchWholeWord: true });
    results.load('items');
    await context.sync();

    for (const range of results.items) {
      range.insertText(replacement, Word.InsertLocation.replace);
    }
    await context.sync();
  });
}

/** Selects (and scrolls to) a paragraph by its 0-based index in the document body. */
export async function selectParagraph(index: number): Promise<void> {
  await Word.run(async context => {
    const paragraphs = context.document.body.paragraphs;
    paragraphs.load('items');
    await context.sync();
    if (index >= 0 && index < paragraphs.items.length) {
      paragraphs.items[index].select();
      await context.sync();
    }
  });
}

/**
 * Searches for a URL string using non-word-boundary matching so special chars
 * (dots, slashes) in URLs are found. Returns count of highlighted occurrences —
 * 0 means the URL is a hidden hyperlink (not visible as text) and the caller
 * should fall back to selectParagraph.
 */
export async function highlightUrl(url: string): Promise<number> {
  return Word.run(async context => {
    const results = context.document.body.search(url, { matchCase: false, matchWholeWord: false });
    results.load('items');
    await context.sync();
    for (const r of results.items) r.highlight();
    await context.sync();
    return results.items.length;
  });
}

/** Collapses the current selection to remove the visual selection indicator. */
export async function clearSelection(): Promise<void> {
  await Word.run(async context => {
    context.document.getSelection().select('Start');
    await context.sync();
  });
}

export async function deleteParagraphAt(index: number): Promise<void> {
  await Word.run(async context => {
    const paragraphs = context.document.body.paragraphs;
    paragraphs.load('items');
    await context.sync();

    if (index >= 0 && index < paragraphs.items.length) {
      paragraphs.items[index].delete();
      await context.sync();
    }
  });
}
