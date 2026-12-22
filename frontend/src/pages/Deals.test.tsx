import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import {
  contact,
  deal,
  dealDeletePreview,
  lateDeal,
  meta,
  organization,
} from "../test/fixtures";
import { Deals } from "./Deals";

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
    <MemoryRouter initialEntries={["/deals"]}>
      <Routes>
        <Route path="/deals" element={<Deals />} />
        <Route path="/deals/:id" element={<p>Deal detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Deals", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/deals") return [deal, lateDeal];
      if (path === "/api/organizations") return [organization];
      if (path === "/api/contacts") return [contact];
      if (path === "/api/meta") return meta;
      if (path.endsWith("/delete-preview")) return dealDeletePreview;
      return [];
    });
    vi.mocked(api.post).mockResolvedValue(deal);
    vi.mocked(api.patch).mockResolvedValue(deal);
    vi.mocked(api.delete).mockResolvedValue(undefined);
  });

  it("lists deals with late and set-by-hand labels", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("TMS rollout")).toBeInTheDocument();
    expect(screen.getByText(/Set by hand/)).toBeInTheDocument();
    expect(screen.getByText(/Late 11 days/)).toBeInTheDocument();
    await user.click(screen.getByText("TMS rollout"));
    expect(screen.getByText("Deal detail")).toBeInTheDocument();
  });

  it("adds, edits, and deletes a deal", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("TMS rollout")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add deal" }));
    await user.type(screen.getByLabelText("Name"), "Renewal");
    await user.type(screen.getByLabelText("Value"), "3000");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/deals",
      expect.objectContaining({ name: "Renewal" }),
    );

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.patch).toHaveBeenCalled();

    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(
      await screen.findByRole("dialog", { name: "Delete deal" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    await user.click(screen.getByRole("button", { name: "Delete deal" }));
    expect(api.delete).toHaveBeenCalled();
  });

  it("shows loading, empty, and unreachable states", async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => undefined));
    const loading = renderPage();
    expect(screen.getByText("Loading deals.")).toBeInTheDocument();
    loading.unmount();

    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/deals") return [];
      if (path === "/api/organizations") return [organization];
      if (path === "/api/contacts") return [contact];
      if (path === "/api/meta") return meta;
      return [];
    });
    const empty = renderPage();
    expect(await screen.findByText("No deals yet.")).toBeInTheDocument();
    empty.unmount();

    vi.mocked(api.get).mockRejectedValue(
      new ApiError("The server is not running.", 0, undefined, true),
    );
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "The server is not running" }),
    ).toBeInTheDocument();
  });
});
