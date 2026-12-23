// The boot script in index.html reads the same key and sets the same
// attribute before the page draws. Keep the two in step.
export const MODE_KEY = "accountable-mode";

export type Mode = "light" | "dark";

// Storage can throw when it is blocked, so every failure means light.
export function readMode(): Mode {
  try {
    return localStorage.getItem(MODE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function saveMode(mode: Mode) {
  try {
    localStorage.setItem(MODE_KEY, mode);
  } catch {
    // The mode still applies for this visit; it just is not remembered.
  }
}

export function applyMode(mode: Mode) {
  if (mode === "dark") {
    document.documentElement.dataset.mode = "dark";
  } else {
    delete document.documentElement.dataset.mode;
  }
}
