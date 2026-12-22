import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api";
import { activity, contact, deal, otherContact } from "../test/fixtures";
import { ActivityForm } from "./ActivityForm";

describe("ActivityForm", () => {
  it("logs an activity with the locked contact", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <ActivityForm
        contacts={[contact, otherContact]}
        deals={[deal]}
        lockedContactId={contact.id}
        onClose={onClose}
        onSave={onSave}
      />,
    );
    expect(
      screen.getByRole("dialog", { name: "Log activity" }),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Type"), "email");
    await user.type(screen.getByLabelText("Description"), "Sent recap");
    await user.selectOptions(screen.getByLabelText("Deal"), String(deal.id));
    await user.type(screen.getByLabelText("Follow-up date"), "2026-12-24");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledOnce();
    expect(onSave.mock.calls[0][0]).toMatchObject({
      type: "email",
      description: "Sent recap",
      contact_id: 1,
      deal_id: 1,
      follow_up_date: "2026-12-24",
    });
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("edits an activity and shows validation errors", async () => {
    const user = userEvent.setup();
    const onSave = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError("Check the highlighted fields.", 400, {
          description: "Description is required",
          contact_id: "Choose a contact or a deal",
        }),
      )
      .mockResolvedValueOnce(undefined);
    render(
      <ActivityForm
        contacts={[contact]}
        deals={[deal]}
        initial={activity}
        lockedDealId={deal.id}
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    expect(
      screen.getByRole("dialog", { name: "Edit activity" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Description")).toHaveValue("Intro call");
    await user.clear(screen.getByLabelText("Description"));
    await user.selectOptions(screen.getByLabelText("Contact"), "");
    await user.selectOptions(screen.getByLabelText("Deal"), "");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Description is required"),
    ).toBeInTheDocument();
    expect(screen.getByText("Choose a contact or a deal")).toBeInTheDocument();
    expect(onSave.mock.calls[0][0]).toMatchObject({
      contact_id: null,
      deal_id: null,
      follow_up_date: "2026-12-22",
    });
  });
});
