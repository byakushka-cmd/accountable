import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api";
import { organization } from "../test/fixtures";
import { OrganizationForm } from "./OrganizationForm";

describe("OrganizationForm", () => {
  it("saves a new organization and can cancel", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(<OrganizationForm onClose={onClose} onSave={onSave} />);
    expect(
      screen.getByRole("dialog", { name: "Add organization" }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Name"), "Northline");
    await user.type(screen.getByLabelText("Website"), "northline.example");
    await user.type(screen.getByLabelText("Industry"), "Software");
    await user.type(screen.getByLabelText("Notes"), "Warm lead");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith({
      name: "Northline",
      website: "northline.example",
      industry: "Software",
      notes: "Warm lead",
    });
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shows field errors when editing fails validation", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockRejectedValue(
      new ApiError("Check the highlighted fields.", 400, {
        name: "Name is required",
      }),
    );
    render(
      <OrganizationForm
        initial={organization}
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    expect(
      screen.getByRole("dialog", { name: "Edit organization" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveValue("Atlas Freight");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name is required")).toBeInTheDocument();
  });
});
