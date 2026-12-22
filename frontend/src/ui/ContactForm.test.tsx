import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api";
import {
  contact,
  deal,
  harborContact,
  organization,
  otherOrganization,
} from "../test/fixtures";
import { ContactForm } from "./ContactForm";

const organizations = [organization, otherOrganization];
const contacts = [contact, harborContact];

describe("ContactForm", () => {
  it("saves a new contact for the locked organization", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();
    render(
      <ContactForm
        organizations={organizations}
        contacts={contacts}
        deals={[deal]}
        lockedOrganizationId={organization.id}
        onClose={onClose}
        onSave={onSave}
      />,
    );
    expect(
      screen.getByRole("dialog", { name: "Add contact" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Organization")).toBeDisabled();
    await user.type(screen.getByLabelText("Name"), "Mina Cole");
    await user.selectOptions(screen.getByLabelText("Status"), "qualified");
    await user.type(screen.getByLabelText("Email"), "mina@atlas.example");
    await user.type(screen.getByLabelText("Phone"), "555");
    await user.type(screen.getByLabelText("Job title"), "Buyer");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith({
      name: "Mina Cole",
      email: "mina@atlas.example",
      phone: "555",
      job_title: "Buyer",
      organization_id: 1,
      status: "qualified",
    });
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("asks for a new main contact when moving a contact with deals", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <ContactForm
        organizations={organizations}
        contacts={contacts}
        deals={[deal]}
        initial={contact}
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    expect(
      screen.getByRole("dialog", { name: "Edit contact" }),
    ).toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText("Organization"),
      String(otherOrganization.id),
    );
    expect(
      screen.getByLabelText("New main contact for TMS rollout"),
    ).toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText("New main contact for TMS rollout"),
      String(harborContact.id),
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave.mock.calls[0][0]).toMatchObject({
      organization_id: 2,
      deal_main_contacts: { "1": 3 },
    });
  });

  it("shows field errors and a form-level error", async () => {
    const user = userEvent.setup();
    const onSave = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError("Check the highlighted fields.", 400, {
          name: "Name is required",
          email: "Enter a valid email",
          organization_id: "Choose an organization",
          deal_main_contacts: "Choose a new main contact",
        }),
      )
      .mockRejectedValueOnce(new ApiError("Could not save the contact."));
    render(
      <ContactForm
        organizations={organizations}
        contacts={contacts}
        deals={[deal]}
        initial={contact}
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email")).toBeInTheDocument();
    expect(screen.getByText("Choose an organization")).toBeInTheDocument();
    expect(screen.getByText("Choose a new main contact")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Could not save the contact."),
    ).toBeInTheDocument();
  });
});
