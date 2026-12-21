import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { Contacts } from "./Contacts";

vi.mock("../api", () => ({
  api: {
    get: vi.fn(async (path: string) => {
      if (path === "/api/contacts") {
        return [
          { id: 1, name: "Rita Gomez", status: "customer", status_label: "Customer", organization_id: 1, organization_name: "Atlas Freight", job_title: "VP", email: "rita@atlas.example", phone: "1" },
          { id: 2, name: "Leo Martins", status: "lead", status_label: "Lead", organization_id: 2, organization_name: "Harbor and Pine", job_title: "IT", email: "leo@harbor.example", phone: "2" },
        ];
      }
      if (path === "/api/organizations") return [];
      if (path === "/api/deals") return [];
      return [];
    }),
  },
  ApiError: class ApiError extends Error {},
}));

describe("Contacts", () => {
  it("filters by status together with search", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <Contacts />
      </MemoryRouter>,
    );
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
});
