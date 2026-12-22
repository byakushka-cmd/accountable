import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Dialog } from "./Dialog";

describe("Dialog", () => {
  it("closes on Escape and on the backdrop", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Dialog title="Add contact" onClose={onClose}>
        <p>Form body</p>
      </Dialog>,
    );
    expect(
      screen.getByRole("dialog", { name: "Add contact" }),
    ).toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByText("Form body"));
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole("dialog").parentElement!);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
