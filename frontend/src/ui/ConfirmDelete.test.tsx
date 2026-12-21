import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConfirmDelete } from "./ConfirmDelete";

describe("ConfirmDelete", () => {
  it("lists linked records and blocked deals", () => {
    const { rerender } = render(
      <ConfirmDelete
        kind="organization"
        preview={{
          blocked: false,
          record: { id: 1, name: "Atlas Freight" },
          contacts: [{ id: 2, name: "Rita Gomez" }],
          deals: [{ id: 3, name: "TMS rollout" }],
          activities: [],
          blocking_deals: [],
        }}
        onCancel={() => undefined}
        onConfirm={() => undefined}
      />,
    );
    expect(screen.getByText("Contact: Rita Gomez")).toBeInTheDocument();
    expect(screen.getByText("Deal: TMS rollout")).toBeInTheDocument();
    rerender(
      <ConfirmDelete
        kind="contact"
        preview={{
          blocked: true,
          record: { id: 2, name: "Rita Gomez" },
          contacts: [],
          deals: [],
          activities: [],
          blocking_deals: [{ id: 3, name: "TMS rollout" }],
        }}
        onCancel={() => undefined}
        onConfirm={() => undefined}
      />,
    );
    expect(screen.getByText(/TMS rollout/)).toBeInTheDocument();
  });
});
