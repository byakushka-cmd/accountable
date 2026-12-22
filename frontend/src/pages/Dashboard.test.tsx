import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError, api } from "../api";
import { dashboard, emptyDashboard } from "../test/fixtures";
import { Dashboard } from "./Dashboard";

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

describe("Dashboard", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockResolvedValue(dashboard);
    vi.mocked(api.patch).mockResolvedValue(undefined);
  });

  it("shows loading, then the sales figures and follow-ups", async () => {
    const user = userEvent.setup();
    let resolve: (value: typeof dashboard) => void = () => undefined;
    vi.mocked(api.get).mockReturnValue(
      new Promise((next) => {
        resolve = next;
      }),
    );
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );
    expect(screen.getByText("Loading dashboard.")).toBeInTheDocument();
    resolve(dashboard);
    expect(
      await screen.findByRole("heading", { name: "Sales this month" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Called Rita Gomez")).toBeInTheDocument();
    expect(screen.getByText(/1 deal/)).toBeInTheDocument();
    expect(screen.getByText(/2 deals/)).toBeInTheDocument();
    expect(screen.getByText("Today")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Mark done" })[0]);
    expect(api.patch).toHaveBeenCalledWith("/api/activities/21", {
      done: true,
    });
  });

  it("shows empty activity and follow-up states", async () => {
    vi.mocked(api.get).mockResolvedValue(emptyDashboard);
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );
    expect(await screen.findByText("No recent activity.")).toBeInTheDocument();
    expect(screen.getByText("No follow-ups due.")).toBeInTheDocument();
  });

  it("shows the no-server message when the API is unreachable", async () => {
    vi.mocked(api.get).mockRejectedValue(
      new ApiError("The server is not running.", 0, undefined, true),
    );
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "The server is not running" }),
    ).toBeInTheDocument();
  });
});
