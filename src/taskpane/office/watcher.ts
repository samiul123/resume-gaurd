const DEBOUNCE_MS = 1500;

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let watcherActive = false;

export function startWatcher(onChanged: () => void): void {
  if (watcherActive) return;
  watcherActive = true;

  Office.context.document.addHandlerAsync(
    Office.EventType.DocumentSelectionChanged,
    () => {
      if (debounceTimer !== null) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(onChanged, DEBOUNCE_MS);
    }
  );
}

export function stopWatcher(): void {
  watcherActive = false;
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  Office.context.document.removeHandlerAsync(Office.EventType.DocumentSelectionChanged);
}
