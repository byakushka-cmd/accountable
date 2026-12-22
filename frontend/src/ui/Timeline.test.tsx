import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { activityItem, stageChangeItem } from "../test/fixtures";
import { Timeline } from "./Timeline";

describe("Timeline", () => {
  it("offers to log activity when the timeline is empty", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(
      <Timeline
        items={[]}
        onAdd={onAdd}
        onEdit={() => undefined}
        onDelete={() => undefined}
        onToggleDone={() => undefined}
      />,
    );
    expect(screen.getByText("No activity yet.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("shows activities, stage changes, and follow-up actions", async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    const onToggleDone = vi.fn();
    const doneItem = { ...activityItem, id: 12, done: true };
    const noteItem = {
      ...activityItem,
      id: 13,
      type_label: undefined,
      follow_up_date: null,
    };
    render(
      <Timeline
        items={[activityItem, doneItem, noteItem, stageChangeItem]}
        onAdd={() => undefined}
        onEdit={onEdit}
        onDelete={onDelete}
        onToggleDone={onToggleDone}
      />,
    );
    expect(screen.getAllByText("Call: Intro call")).toHaveLength(2);
    expect(screen.getByText("call: Intro call")).toBeInTheDocument();
    expect(
      screen.getByText("Moved to Proposal · TMS rollout"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Follow-up 2026-12-22 · Done/)).toBeInTheDocument();
    await user.click(screen.getAllByRole("checkbox")[0]);
    expect(onToggleDone).toHaveBeenCalledWith(activityItem);
    await user.click(screen.getAllByRole("button", { name: "Edit" })[0]);
    expect(onEdit).toHaveBeenCalledWith(activityItem);
    await user.click(screen.getAllByRole("button", { name: "Delete" })[0]);
    expect(onDelete).toHaveBeenCalledWith(activityItem);
  });
});
