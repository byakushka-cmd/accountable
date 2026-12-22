import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import {
  deletePreview,
  organization,
  otherOrganization,
} from "../test/fixtures";
import { Organizations } from "./Organizations";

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
    <MemoryRouter initialEntries={["/organizations"]}>
      <Routes>
        <Route path="/organizations" element={<Organizations />} />
        <Route path="/organizations/:id" element={<p>Organization detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Organizations", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/organizations") {
        return [organization, otherOrganization];
      }
      if (path.endsWith("/delete-preview")) return deletePreview;
      return [];
    });
    vi.mocked(api.post).mockResolvedValue(organization);
    vi.mocked(api.patch).mockResolvedValue(organization);
    vi.mocked(api.delete).mockResolvedValue(undefined);
  });

  it("lists organizations and opens a row", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Atlas Freight")).toBeInTheDocument();
    expect(screen.getByText("Harbor and Pine")).toBeInTheDocument();
    await user.click(screen.getByText("Atlas Freight"));
    expect(screen.getByText("Organization detail")).toBeInTheDocument();
  });

  it("adds, edits, and deletes an organization", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Atlas Freight")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add organization" }));
    await user.type(screen.getByLabelText("Name"), "Northline");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/organizations",
      expect.objectContaining({ name: "Northline" }),
    );

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    expect(
      screen.getByRole("dialog", { name: "Edit organization" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.patch).toHaveBeenCalled();

    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(
      await screen.findByRole("dialog", { name: "Delete organization" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    await user.click(
      screen.getByRole("button", { name: "Delete organization" }),
    );
    expect(api.delete).toHaveBeenCalledWith("/api/organizations/1");
  });

  it("shows loading, empty, and unreachable states", async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => undefined));
    const loading = renderPage();
    expect(screen.getByText("Loading organizations.")).toBeInTheDocument();
    loading.unmount();

    vi.mocked(api.get).mockResolvedValue([]);
    const empty = renderPage();
    expect(
      await screen.findByText("No organizations yet."),
    ).toBeInTheDocument();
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
