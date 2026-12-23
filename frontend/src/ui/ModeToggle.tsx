import { useState } from "react";
import { applyMode, readMode, saveMode, type Mode } from "../lib/mode";

// The label names the mode it switches to, so it needs no aria-pressed.
export function ModeToggle() {
  const [mode, setMode] = useState<Mode>(readMode);
  const next: Mode = mode === "dark" ? "light" : "dark";
  return (
    <button
      className="btn mode-toggle"
      type="button"
      onClick={() => {
        saveMode(next);
        applyMode(next);
        setMode(next);
      }}
    >
      {next === "dark" ? "Dark mode" : "Light mode"}
    </button>
  );
}
