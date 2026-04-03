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
 *  clears its highlight. Each call is a discrete undo entry. */
export async function fixOccurrence(
  searchText: string,
  replacement: string,
  index: number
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
