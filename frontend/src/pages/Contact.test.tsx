import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import {
  activityItem,
  contact,
  contactDeletePreview,
  deal,
  organization,
  stageChangeItem,
} from "../test/fixtures";
import { Contact } from "./Contact";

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

const loadedContact = {
  ...contact,
  timeline: [activityItem, stageChangeItem],
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/contacts/1"]}>
      <Routes>
        <Route path="/contacts/:id" element={<Contact />} />
        <Route path="/contacts" element={<p>Contacts list</p>} />
        <Route path="/organizations/:id" element={<p>Organization detail</p>} />
        <Route path="/deals/:id" element={<p>Deal detail</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Contact", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/contacts/1") return loadedContact;
      if (path === "/api/organizations") return [organization];
      if (path === "/api/contacts") return [contact];
      if (path === "/api/deals") return [deal];
      if (path.endsWith("/delete-preview")) return contactDeletePreview;
      return [];
    });
    vi.mocked(api.post).mockResolvedValue(activityItem);
    vi.mocked(api.patch).mockResolvedValue(contact);
    vi.mocked(api.delete).mockResolvedValue(undefined);
  });

  it("shows the contact, deals, and timeline", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Rita Gomez" }),
    ).toBeInTheDocument();
    expect(screen.getByText("rita@atlas.example")).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Atlas Freight" }));
    expect(screen.getByText("Organization detail")).toBeInTheDocument();
  });

  it("edits the contact, logs activity, and manages the timeline", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Rita Gomez" }),
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.patch).toHaveBeenCalledWith(
      "/api/contacts/1",
      expect.objectContaining({ name: "Rita Gomez" }),
    );

    await user.click(screen.getByRole("button", { name: "Log activity" }));
    await user.type(screen.getByLabelText("Description"), "Followed up");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(api.post).toHaveBeenCalledWith(
      "/api/activities",
      expect.objectContaining({ description: "Followed up" }),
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

  it("deletes the contact after confirmation", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(
      await screen.findByRole("heading", { name: "Rita Gomez" }),
    ).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(
      await screen.findByRole("dialog", { name: "Delete contact" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    await user.click(screen.getByRole("button", { name: "Delete contact" }));
    expect(api.delete).toHaveBeenCalledWith("/api/contacts/1");
    expect(await screen.findByText("Contacts list")).toBeInTheDocument();
  });

  it("shows loading and unreachable states", async () => {
    vi.mocked(api.get).mockReturnValue(new Promise(() => undefined));
    const loading = renderPage();
    expect(screen.getByText("Loading contact.")).toBeInTheDocument();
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
