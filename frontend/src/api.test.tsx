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
        throw new actual.ApiError(
          "The server is not running.",
          0,
          undefined,
          true,
        );
      }),
    },
  };
});

describe("api", () => {
  it("turns a failed fetch into an unreachable error", async () => {
    const actual = await vi.importActual<typeof import("./api")>("./api");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    await expect(actual.api.get("/api/meta")).rejects.toMatchObject({
      unreachable: true,
    } satisfies Partial<ApiError>);
  });

  it("shows the no-server message when the API is unreachable", async () => {
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole("heading", { name: "The server is not running" }),
    ).toBeInTheDocument();
  });

  it("reads JSON, empty 204 responses, and API error bodies", async () => {
    const actual = await vi.importActual<typeof import("./api")>("./api");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ today: "2026-12-21" }),
    });
    await expect(actual.api.get("/api/meta")).resolves.toEqual({
      today: "2026-12-21",
    });

    fetchMock.mockResolvedValueOnce({
      ok: true,
      status: 204,
      text: async () => "",
    });
    await expect(actual.api.delete("/api/contacts/1")).resolves.toBeUndefined();

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ errors: { name: "Required" } }),
    });
    await expect(
      actual.api.post("/api/contacts", { name: "" }),
    ).rejects.toMatchObject({
      errors: { name: "Required" },
    });

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 404,
      text: async () => JSON.stringify({ detail: "Not found" }),
    });
    await expect(
      actual.api.patch("/api/deals/9", { stage: "won" }),
    ).rejects.toMatchObject({ message: "Not found", status: 404 });

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => "",
    });
    await expect(actual.api.get("/api/deals")).rejects.toMatchObject({
      message: "Something went wrong.",
    });
  });
});
