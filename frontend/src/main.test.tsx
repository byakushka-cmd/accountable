import { describe, expect, it, vi } from "vitest";

const render = vi.fn();

vi.mock("react-dom/client", () => ({
  createRoot: () => ({ render }),
}));

describe("main", () => {
  it("mounts the app into the root element", async () => {
    document.body.innerHTML = '<div id="root"></div>';
    await import("./main");
    expect(render).toHaveBeenCalledOnce();
  });
});
