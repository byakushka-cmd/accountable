import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("shows the message without an action", () => {
    render(<EmptyState message="No contacts yet." />);
    expect(screen.getByText("No contacts yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("runs the action when a label is provided", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <EmptyState
        message="No activity yet."
        actionLabel="Log activity"
        onAction={onAction}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Log activity" }));
    expect(onAction).toHaveBeenCalledOnce();
  });
});
