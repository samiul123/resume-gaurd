const DEBOUNCE_MS = 1500;
// Fallback interval for formatting-only changes (bold, italic, font size, etc.)
// that don't move the cursor and therefore never fire DocumentSelectionChanged.
const POLL_MS = 2500;
// Stop polling after this many ms of no detected cursor activity.
const ACTIVE_WINDOW_MS = 120_000; // 2 minutes

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let watcherActive = false;
// Initialised to now so the first poll window starts immediately on watcher start.
let lastActivityAt = Date.now();

function schedule(onChanged: () => void): void {
  if (debounceTimer !== null) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    onChanged();
  }, DEBOUNCE_MS);
}

export function startWatcher(onChanged: () => void): void {
  if (watcherActive) return;
  watcherActive = true;

  Office.context.document.addHandlerAsync(
    Office.EventType.DocumentSelectionChanged,
    () => {
      lastActivityAt = Date.now();
      schedule(onChanged);
    }
  );

  pollTimer = setInterval(() => {
    // Skip if a debounce scan is already queued (selection change takes priority),
    // or if the user hasn't touched the document recently.
    if (debounceTimer === null && Date.now() - lastActivityAt < ACTIVE_WINDOW_MS) {
      onChanged();
    }
  }, POLL_MS);
}

export function stopWatcher(): void {
  watcherActive = false;
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  if (pollTimer !== null) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
  Office.context.document.removeHandlerAsync(Office.EventType.DocumentSelectionChanged);
}
