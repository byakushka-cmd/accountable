import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable } from "./DataTable";

const rows = [
  { id: 1, name: "Atlas Freight", status: "Customer" },
  { id: 2, name: "Brightwell Clinics", status: "Lead" },
];

describe("DataTable", () => {
  it("searches, sorts and shows an empty match state", async () => {
    const user = userEvent.setup();
    const onSearch = vi.fn();
    const { rerender } = render(
      <DataTable
        rows={rows}
        search=""
        onSearch={onSearch}
        initialSort={{ id: "name", desc: false }}
        emptyMessage="No contacts yet."
        addLabel="Add contact"
        onAdd={() => undefined}
        onOpen={() => undefined}
        onEdit={() => undefined}
        onDelete={() => undefined}
        columns={[
          { key: "name", header: "Name", value: (row) => row.name },
          { key: "status", header: "Status", value: (row) => row.status },
        ]}
      />,
    );
    expect(screen.getByText("Atlas Freight")).toBeInTheDocument();
    const names = () => screen.getAllByRole("row").slice(1).map((row) => row.textContent ?? "");
    expect(names()[0]).toContain("Atlas Freight");
    await user.click(screen.getByRole("columnheader", { name: /Name/ }));
    expect(names()[0]).toContain("Brightwell Clinics");
    await user.type(screen.getByLabelText("Search"), "zzz");
    expect(onSearch).toHaveBeenCalled();
    rerender(
      <DataTable
        rows={rows}
        search="zzz"
        onSearch={onSearch}
        initialSort={{ id: "name", desc: false }}
        emptyMessage="No contacts yet."
        addLabel="Add contact"
        onAdd={() => undefined}
        onOpen={() => undefined}
        onEdit={() => undefined}
        onDelete={() => undefined}
        columns={[
          { key: "name", header: "Name", value: (row) => row.name },
          { key: "status", header: "Status", value: (row) => row.status },
        ]}
      />,
    );
    expect(screen.getByText('No matches for "zzz".')).toBeInTheDocument();
  });
});
