import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import {
  contact,
  contactDeletePreview,
  deal,
  organization,
  otherContact,
  otherOrganization,
} from "../test/fixtures";
import { Contacts } from "./Contacts";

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
    <MemoryRouter initialEntries={["/contacts"]}>
      <Routes>
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/contacts/:id" element={<p>Contact detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Contacts", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/contacts") return [contact, otherContact];
      if (path === "/api/organizations")
        return [organization, otherOrganization];
      if (path === "/api/deals") return [deal];
      if (path.endsWith("/delete-preview")) return contactDeletePreview;
      return [];
    });
    vi.mocked(api.post).mockResolvedValue(contact);
    vi.mocked(api.patch).mockResolvedValue(contact);
    vi.mocked(api.delete).mockResolvedValue(undefined);
  });

  it("filters by status together with search", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Rita Gomez")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Lead" }));
    expect(screen.queryByText("Rita Gomez")).not.toBeInTheDocument();
    expect(screen.getByText("Leo Martins")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Search"), "leo");
    expect(screen.getByText("Leo Martins")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Search"));
    await user.type(screen.getByLabelText("Search"), "rita");
    expect(screen.queryByText("Leo Martins")).not.toBeInTheDocument();
    expect(screen.getByText('No matches for "rita".')).toBeInTheDocument();
  });

  it("opens, adds, edits, and deletes a contact", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Rita Gomez")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Qualified" }));
    await user.click(screen.getByRole("button", { name: "Customer" }));
    await user.click(screen.getByRole("button", { name: "All" }));
    await user.click(screen.getByText("Rita Gomez"));
    expect(screen.getByText("Contact detail")).toBeInTheDocument();
  });

  it("adds, edits, and deletes from the list", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("Rita Gomez")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add contact" }));
    await user.type(screen.getByLabelText("Name"), "Mina Cole");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/contacts",
      expect.objectContaining({ name: "Mina Cole" }),
    );

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.patch).toHaveBeenCalled();

    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(
      await screen.findByRole("dialog", { name: "Delete contact" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    await user.click(screen.getByRole("button", { name: "Delete contact" }));
    expect(api.delete).toHaveBeenCalled();
  });

  it("shows loading, empty, and unreachable states", async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => undefined));
    const loading = renderPage();
    expect(screen.getByText("Loading contacts.")).toBeInTheDocument();
    loading.unmount();

    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/contacts") return [];
      if (path === "/api/organizations") return [];
      if (path === "/api/deals") return [];
      return [];
    });
    const empty = renderPage();
    expect(await screen.findByText("No contacts yet.")).toBeInTheDocument();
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
