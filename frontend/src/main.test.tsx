import { describe, expect, it, vi } from "vitest";

const render = vi.fn();

vi.mock("react-dom/client", () => ({
  createRoot: () => ({ render }),
}));

describe("main", () => {
  it("mounts the app into the root element", async () => {
    const root = document.createElement("div");
    root.id = "root";
    document.body.replaceChildren(root);
    await import("./main");
    expect(render).toHaveBeenCalledOnce();
  });
});
