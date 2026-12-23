import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { MODE_KEY } from "../lib/mode";
import { ModeToggle } from "./ModeToggle";

afterEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.mode;
});

describe("ModeToggle", () => {
  it("offers dark mode when light is on", () => {
    render(<ModeToggle />);
    expect(screen.getByRole("button", { name: "Dark mode" })).toBeVisible();
  });

  it("starts from a saved dark mode", () => {
    localStorage.setItem(MODE_KEY, "dark");
    render(<ModeToggle />);
    expect(screen.getByRole("button", { name: "Light mode" })).toBeVisible();
  });

  it("switches, saves and relabels on each click", async () => {
    const user = userEvent.setup();
    render(<ModeToggle />);
    await user.click(screen.getByRole("button", { name: "Dark mode" }));
    expect(document.documentElement).toHaveAttribute("data-mode", "dark");
    expect(localStorage.getItem(MODE_KEY)).toBe("dark");

    await user.click(screen.getByRole("button", { name: "Light mode" }));
    expect(document.documentElement).not.toHaveAttribute("data-mode");
    expect(localStorage.getItem(MODE_KEY)).toBe("light");
    expect(screen.getByRole("button", { name: "Dark mode" })).toBeVisible();
  });
});
