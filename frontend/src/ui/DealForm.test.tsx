import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DealForm } from "./DealForm";

describe("DealForm", () => {
  it("requires organization and a main contact, and fills stage probability", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <DealForm
        organizations={[{ id: 1, name: "Atlas Freight", website: null, industry: null, notes: null }]}
        contacts={[{ id: 2, name: "Rita Gomez", email: null, phone: null, job_title: null, organization_id: 1, status: "customer" }]}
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
        organizations={[{ id: 1, name: "Atlas Freight", website: null, industry: null, notes: null }]}
        contacts={[{ id: 2, name: "Rita Gomez", email: null, phone: null, job_title: null, organization_id: 1, status: "customer" }]}
        today="2026-12-21"
        onClose={() => undefined}
        onSave={onSave}
      />,
    );
    await user.selectOptions(screen.getByLabelText("Organization"), "");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText("Choose an organization", { selector: ".field-error" })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Organization"), "1");
    await user.selectOptions(screen.getByLabelText("Main contact"), "");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText("Choose a main contact", { selector: ".field-error" })).toBeInTheDocument();
  });
});
