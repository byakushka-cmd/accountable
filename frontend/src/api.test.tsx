import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./api";
import { Dashboard } from "./pages/Dashboard";

vi.mock("./api", async () => {
  const actual = await vi.importActual<typeof import("./api")>("./api");
  return {
    ...actual,
    api: {
      get: vi.fn(async () => {
        throw new actual.ApiError("The server is not running.", 0, undefined, true);
      }),
    },
  };
});

describe("api", () => {
  it("turns a failed fetch into an unreachable error", async () => {
    const actual = await vi.importActual<typeof import("./api")>("./api");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(actual.api.get("/api/meta")).rejects.toMatchObject({ unreachable: true } satisfies Partial<ApiError>);
  });

  it("shows the no-server message when the API is unreachable", async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );
    expect(await screen.findByRole("heading", { name: "The server is not running" })).toBeInTheDocument();
  });
});
