// Each exported function must be its own Word.run() call so Word creates
// a discrete undo entry per fix — never batch multiple fixes here.

export async function replaceText(searchText: string, replacement: string): Promise<void> {
  await Word.run(async context => {
    const results = context.document.body.search(searchText, { matchCase: true });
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
