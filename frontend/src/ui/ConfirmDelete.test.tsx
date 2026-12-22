import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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

  it("lists activities, confirms, and cancels", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const { rerender } = render(
      <ConfirmDelete
        kind="deal"
        preview={{
          blocked: false,
          record: { id: 3, name: "TMS rollout" },
          contacts: [],
          deals: [],
          activities: [{ id: 10, name: "Intro call" }],
          blocking_deals: [],
        }}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );
    expect(screen.getByText("Activity: Intro call")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete deal" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledOnce();
    rerender(
      <ConfirmDelete
        kind="organization"
        preview={{
          blocked: false,
          record: { id: 1, name: "Atlas Freight" },
          contacts: [],
          deals: [],
          activities: [],
          blocking_deals: [],
        }}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );
    expect(
      screen.getByText("No linked records will be removed."),
    ).toBeInTheDocument();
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
        onCancel={onCancel}
        onConfirm={onConfirm}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
