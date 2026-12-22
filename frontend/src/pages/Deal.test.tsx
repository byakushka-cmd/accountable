import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import {
  activityItem,
  contact,
  deal,
  dealDeletePreview,
  lateDeal,
  meta,
  organization,
  stageChangeItem,
} from "../test/fixtures";
import { Deal } from "./Deal";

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

function renderPage(id = "1") {
  return render(
    <MemoryRouter initialEntries={[`/deals/${id}`]}>
      <Routes>
        <Route path="/deals/:id" element={<Deal />} />
        <Route path="/deals" element={<p>Deals list</p>} />
        <Route path="/organizations/:id" element={<p>Organization detail</p>} />
        <Route path="/contacts/:id" element={<p>Contact detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Deal", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/deals/1") {
        return { ...deal, timeline: [activityItem, stageChangeItem] };
      }
      if (path === "/api/deals/2") return { ...lateDeal, timeline: [] };
      if (path === "/api/organizations") return [organization];
      if (path === "/api/contacts") return [contact];
      if (path === "/api/deals") return [deal, lateDeal];
      if (path === "/api/meta") return meta;
      if (path.endsWith("/delete-preview")) return dealDeletePreview;
      return [];
    });
    vi.mocked(api.post).mockResolvedValue(activityItem);
    vi.mocked(api.patch).mockResolvedValue(deal);
    vi.mocked(api.delete).mockResolvedValue(undefined);
  });

  it("shows the deal and changes its stage", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "TMS rollout" }),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Stage"), "won");
    expect(api.patch).toHaveBeenCalledWith("/api/deals/1", { stage: "won" });
    await user.click(screen.getByRole("link", { name: "Atlas Freight" }));
    expect(screen.getByText("Organization detail")).toBeInTheDocument();
  });

  it("edits the deal, logs activity, and manages the timeline", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "TMS rollout" }),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.patch).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Log activity" }));
    await user.type(screen.getByLabelText("Description"), "Proposal sent");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/activities",
      expect.objectContaining({ description: "Proposal sent" }),
    );

    await user.click(screen.getByRole("checkbox"));
    expect(api.patch).toHaveBeenCalledWith("/api/activities/10", {
      done: true,
    });
    await user.click(screen.getAllByRole("button", { name: "Edit" })[1]);
    expect(
      screen.getByRole("dialog", { name: "Edit activity" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" })[1]);
    expect(
      screen.getByRole("dialog", { name: "Delete activity" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" })[1]);
    await user.click(screen.getAllByRole("button", { name: "Delete" }).at(-1)!);
    expect(api.delete).toHaveBeenCalledWith("/api/activities/10");
  });

  it("shows late and set-by-hand details and deletes the deal", async () => {
    const user = userEvent.setup();
    renderPage("2");
    expect(
      await screen.findByRole("heading", { name: "Intake upgrade" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Set by hand/)).toBeInTheDocument();
    expect(screen.getByText(/Late 11 days/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(
      await screen.findByRole("dialog", { name: "Delete deal" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(screen.getByRole("button", { name: "Delete deal" }));
    expect(api.delete).toHaveBeenCalledWith("/api/deals/2");
    expect(await screen.findByText("Deals list")).toBeInTheDocument();
  });

  it("shows loading and unreachable states", async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => undefined));
    const loading = renderPage();
    expect(screen.getByText("Loading deal.")).toBeInTheDocument();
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
