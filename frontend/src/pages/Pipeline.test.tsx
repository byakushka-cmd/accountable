import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import {
  contact,
  deal,
  meta,
  organization,
  pipelineBoard,
} from "../test/fixtures";
import { Pipeline } from "./Pipeline";

vi.mock("../api", async () => {
  const actual = await vi.importActual<typeof import("../api")>("../api");
  return {
    ...actual,
    api: {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/pipeline"]}>
      <Routes>
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="/deals/:id" element={<p>Deal detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Pipeline", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/pipeline") return pipelineBoard();
      if (path === "/api/organizations") return [organization];
      if (path === "/api/contacts") return [contact];
      if (path === "/api/meta") return meta;
      return [];
    });
    vi.mocked(api.post).mockResolvedValue(deal);
    vi.mocked(api.patch).mockResolvedValue(deal);
  });

  it("opens a deal and adds one to a column", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Pipeline" }),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Add deal" })[0]);
    expect(
      screen.getByRole("dialog", { name: "Add deal" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Add deal" })[2]);
    await user.type(screen.getByLabelText("Name"), "New proposal");
    await user.type(screen.getByLabelText("Value"), "4000");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/deals",
      expect.objectContaining({ name: "New proposal", stage: "proposal" }),
    );
  });

  it("opens a deal card", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("TMS rollout")).toBeInTheDocument();
    await user.click(screen.getByTestId(`deal-card-${deal.id}`));
    expect(screen.getByText("Deal detail")).toBeInTheDocument();
  });

  it("shows loading and unreachable states", async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => undefined));
    const loading = renderPage();
    expect(screen.getByText("Loading pipeline.")).toBeInTheDocument();
    loading.unmount();

    vi.mocked(api.get).mockRejectedValue(
      new ApiError("The server is not running.", 0, undefined, true),
    );
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "The server is not running" }),
    ).toBeInTheDocument();
  });
});
