import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ApiError } from "../api";
import { deal } from "../test/fixtures";
import { DealForm } from "./DealForm";

describe("DealForm", () => {
  it("requires organization and a main contact, and fills stage probability", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <DealForm
        organizations={[
          {
            id: 1,
            name: "Atlas Freight",
            website: null,
            industry: null,
            notes: null,
          },
        ]}
        contacts={[
          {
            id: 2,
            name: "Rita Gomez",
            email: null,
            phone: null,
            job_title: null,
            organization_id: 1,
            status: "customer",
          },
        ]}
        today="2026-12-21"
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    await user.selectOptions(screen.getByLabelText("Stage"), "proposal");
    expect(screen.getByLabelText("Probability")).toHaveValue("50");
    await user.type(screen.getByLabelText("Name"), "TMS");
    await user.type(screen.getByLabelText("Value"), "1000");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalled();
    expect(onSave.mock.calls[0][0].organization_id).toBe(1);
    expect(onSave.mock.calls[0][0].main_contact_id).toBe(2);
  });

  it("requires an organization and a main contact from that organization", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <DealForm
        organizations={[
          {
            id: 1,
            name: "Atlas Freight",
            website: null,
            industry: null,
            notes: null,
          },
        ]}
        contacts={[
          {
            id: 2,
            name: "Rita Gomez",
            email: null,
            phone: null,
            job_title: null,
            organization_id: 1,
            status: "customer",
          },
        ]}
        today="2026-12-21"
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    await user.selectOptions(screen.getByLabelText("Organization"), "");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText("Choose an organization", { selector: ".field-error" }),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Organization"), "1");
    await user.selectOptions(screen.getByLabelText("Main contact"), "");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(
      screen.getByText("Choose a main contact", { selector: ".field-error" }),
    ).toBeInTheDocument();
  });

  it("fills today's close date for won deals and can cancel", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <DealForm
        organizations={[
          {
            id: 1,
            name: "Atlas Freight",
            website: null,
            industry: null,
            notes: null,
          },
        ]}
        contacts={[
          {
            id: 2,
            name: "Rita Gomez",
            email: null,
            phone: null,
            job_title: null,
            organization_id: 1,
            status: "customer",
          },
        ]}
        lockedStage="proposal"
        today="2026-12-21"
        onClose={onClose}
        onSave={vi.fn()}
      />,
    );
    expect(screen.getByLabelText("Stage")).toHaveValue("proposal");
    expect(screen.getByLabelText("Probability")).toHaveValue("50");
    await user.clear(screen.getByLabelText("Close date"));
    await user.selectOptions(screen.getByLabelText("Stage"), "won");
    expect(screen.getByLabelText("Close date")).toHaveValue("2026-12-21");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("edits a deal and shows API errors", async () => {
    const user = userEvent.setup();
    const onSave = vi
      .fn()
      .mockRejectedValueOnce(
        new ApiError("Check the highlighted fields.", 400, {
          name: "Name is required",
          value: "Enter a value",
          close_date: "Enter a close date",
        }),
      )
      .mockRejectedValueOnce(new ApiError("Could not save the deal."));
    render(
      <DealForm
        organizations={[
          {
            id: 1,
            name: "Atlas Freight",
            website: null,
            industry: null,
            notes: null,
          },
          {
            id: 2,
            name: "Harbor and Pine",
            website: null,
            industry: null,
            notes: null,
          },
        ]}
        contacts={[
          {
            id: 2,
            name: "Rita Gomez",
            email: null,
            phone: null,
            job_title: null,
            organization_id: 1,
            status: "customer",
          },
          {
            id: 3,
            name: "Leo Martins",
            email: null,
            phone: null,
            job_title: null,
            organization_id: 2,
            status: "lead",
          },
        ]}
        initial={{ ...deal, main_contact_id: 2 }}
        lockedOrganizationId={1}
        today="2026-12-21"
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    expect(
      screen.getByRole("dialog", { name: "Edit deal" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Organization")).toBeDisabled();
    await user.clear(screen.getByLabelText("Name"));
    await user.type(screen.getByLabelText("Name"), "TMS");
    await user.clear(screen.getByLabelText("Value"));
    await user.type(screen.getByLabelText("Value"), "1500");
    await user.clear(screen.getByLabelText("Probability"));
    await user.type(screen.getByLabelText("Probability"), "40");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Name is required")).toBeInTheDocument();
    expect(screen.getByText("Enter a value")).toBeInTheDocument();
    expect(screen.getByText("Enter a close date")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Could not save the deal."),
    ).toBeInTheDocument();
  });

  it("picks the first contact when the organization changes", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <DealForm
        organizations={[
          {
            id: 1,
            name: "Atlas Freight",
            website: null,
            industry: null,
            notes: null,
          },
          {
            id: 2,
            name: "Harbor and Pine",
            website: null,
            industry: null,
            notes: null,
          },
        ]}
        contacts={[
          {
            id: 2,
            name: "Rita Gomez",
            email: null,
            phone: null,
            job_title: null,
            organization_id: 1,
            status: "customer",
          },
          {
            id: 3,
            name: "Leo Martins",
            email: null,
            phone: null,
            job_title: null,
            organization_id: 2,
            status: "lead",
          },
        ]}
        today="2026-12-21"
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    await user.selectOptions(screen.getByLabelText("Organization"), "2");
    expect(screen.getByLabelText("Main contact")).toHaveValue("3");
    await user.type(screen.getByLabelText("Name"), "Harbor deal");
    await user.type(screen.getByLabelText("Value"), "900");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave.mock.calls[0][0].main_contact_id).toBe(3);
  });
});
