import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { api } from "./api";
import {
  contact,
  dashboard,
  deal,
  meta,
  organization,
  pipelineBoard,
} from "./test/fixtures";

vi.mock("./api", async () => {
  const actual = await vi.importActual<typeof import("./api")>("./api");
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

describe("App", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockImplementation(async (path: string) => {
      if (path === "/api/dashboard") return dashboard;
      if (path === "/api/organizations") return [organization];
      if (path === "/api/organizations/1") return organization;
      if (path === "/api/contacts") return [contact];
      if (path === "/api/contacts/1") return contact;
      if (path === "/api/deals") return [deal];
      if (path === "/api/deals/1") return deal;
      if (path === "/api/pipeline") return pipelineBoard();
      if (path === "/api/meta") return meta;
      return [];
    });
  });

  it("routes to the dashboard and the contacts list", async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Sales this month" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveClass(
      "is-active",
    );
    unmount();

    render(
      <MemoryRouter initialEntries={["/contacts"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Contacts" }),
    ).toBeInTheDocument();
  });

  it("routes to organizations, deals, pipeline, and record pages", async () => {
    const { unmount } = render(
      <MemoryRouter initialEntries={["/organizations"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Organizations" }),
    ).toBeInTheDocument();
    unmount();

    const deals = render(
      <MemoryRouter initialEntries={["/deals"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Deals" }),
    ).toBeInTheDocument();
    deals.unmount();

    const pipeline = render(
      <MemoryRouter initialEntries={["/pipeline"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Pipeline" }),
    ).toBeInTheDocument();
    pipeline.unmount();

    const org = render(
      <MemoryRouter initialEntries={["/organizations/1"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Atlas Freight" }),
    ).toBeInTheDocument();
    org.unmount();

    const person = render(
      <MemoryRouter initialEntries={["/contacts/1"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "Rita Gomez" }),
    ).toBeInTheDocument();
    person.unmount();

    render(
      <MemoryRouter initialEntries={["/deals/1"]}>
        <App />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "TMS rollout" }),
    ).toBeInTheDocument();
  });
});
