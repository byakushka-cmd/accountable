import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import {
  contact,
  deal,
  deletePreview,
  meta,
  organization,
  otherOrganization,
} from "../test/fixtures";
import { Organization } from "./Organization";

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
    <MemoryRouter initialEntries={[`/organizations/${id}`]}>
      <Routes>
        <Route path="/organizations/:id" element={<Organization />} />
        <Route path="/organizations" element={<p>Organizations list</p>} />
        <Route path="/contacts/:id" element={<p>Contact detail</p>} />
        <Route path="/deals/:id" element={<p>Deal detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Organization", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/organizations/1") return organization;
      if (path === "/api/organizations/2") {
        return { ...otherOrganization, contacts: [], deals: [] };
      }
      if (path === "/api/contacts") return [contact];
      if (path === "/api/deals") return [deal];
      if (path === "/api/organizations")
        return [organization, otherOrganization];
      if (path === "/api/meta") return meta;
      if (path.endsWith("/delete-preview")) return deletePreview;
      return [];
    });
    vi.mocked(api.post).mockResolvedValue(contact);
    vi.mocked(api.patch).mockResolvedValue(organization);
    vi.mocked(api.delete).mockResolvedValue(undefined);
  });

  it("shows the organization, contacts, and deals", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Atlas Freight" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "atlas.example" })).toHaveAttribute(
      "href",
      "https://atlas.example",
    );
    await user.click(screen.getByRole("link", { name: "Rita Gomez" }));
    expect(screen.getByText("Contact detail")).toBeInTheDocument();
  });

  it("edits, adds related records, and deletes", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Atlas Freight" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Edit" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.patch).toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Add contact" }));
    await user.type(screen.getByLabelText("Name"), "Mina Cole");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/contacts",
      expect.objectContaining({ name: "Mina Cole" }),
    );

    await user.click(screen.getByRole("button", { name: "Add deal" }));
    await user.type(screen.getByLabelText("Name"), "Renewal");
    await user.type(screen.getByLabelText("Value"), "2000");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/deals",
      expect.objectContaining({ name: "Renewal" }),
    );

    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect(
      await screen.findByRole("dialog", { name: "Delete organization" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(
      screen.getByRole("button", { name: "Delete organization" }),
    );
    expect(api.delete).toHaveBeenCalledWith("/api/organizations/1");
    expect(await screen.findByText("Organizations list")).toBeInTheDocument();
  });

  it("shows empty related lists and a missing website", async () => {
    const user = userEvent.setup();
    renderPage("2");
    expect(
      await screen.findByRole("heading", { name: "Harbor and Pine" }),
    ).toBeInTheDocument();
    expect(screen.getByText("No website")).toBeInTheDocument();
    expect(screen.getByText("No contacts yet.")).toBeInTheDocument();
    expect(screen.getByText("No deals yet.")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Add contact" })[1]);
    expect(
      screen.getByRole("dialog", { name: "Add contact" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Add deal" })[1]);
    expect(
      screen.getByRole("dialog", { name: "Add deal" }),
    ).toBeInTheDocument();
  });

  it("shows loading and unreachable states", async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => undefined));
    const loading = renderPage();
    expect(screen.getByText("Loading organization.")).toBeInTheDocument();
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
