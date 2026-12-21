import { useMemo, useState } from "react";
import { ApiError } from "../api";
import { STAGE_LABELS, STAGE_PROBABILITY, type Contact, type Deal, type Organization, type Stage } from "../lib/types";
import { Dialog } from "./Dialog";

type Props = {
  organizations: Organization[];
  contacts: Contact[];
  initial?: Deal | null;
  lockedOrganizationId?: number;
  lockedStage?: Stage;
  today: string;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
};

export function DealForm({
  organizations,
  contacts,
  initial,
  lockedOrganizationId,
  lockedStage,
  today,
  onClose,
  onSave,
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [organizationId, setOrganizationId] = useState(
    String(lockedOrganizationId ?? initial?.organization_id ?? organizations[0]?.id ?? ""),
  );
  const orgContacts = useMemo(
    () => contacts.filter((contact) => String(contact.organization_id) === organizationId),
    [contacts, organizationId],
  );
  const [contactId, setContactId] = useState(String(initial?.main_contact_id ?? orgContacts[0]?.id ?? ""));
  const [stage, setStage] = useState<Stage>(initial?.stage ?? lockedStage ?? "new");
  const [value, setValue] = useState(String(initial?.value ?? ""));
  const [probability, setProbability] = useState(String(initial?.probability ?? STAGE_PROBABILITY[lockedStage ?? "new"]));
  const [closeDate, setCloseDate] = useState(initial?.close_date ?? today);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function changeOrganization(next: string) {
    setOrganizationId(next);
    const first = next ? contacts.find((contact) => String(contact.organization_id) === next) : undefined;
    setContactId(first ? String(first.id) : "");
  }

  function changeStage(next: Stage) {
    setStage(next);
    setProbability(String(STAGE_PROBABILITY[next]));
    if ((next === "won" || next === "lost") && !closeDate) {
      setCloseDate(today);
    }
  }

  async function submit() {
    const nextErrors: Record<string, string> = {};
    if (!organizationId) {
      nextErrors.organization_id = "Choose an organization";
    }
    if (!contactId) {
      nextErrors.main_contact_id = "Choose a main contact";
    }
    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors);
      return;
    }
    try {
      await onSave({
        name,
        organization_id: Number(organizationId),
        main_contact_id: Number(contactId),
        stage,
        value: Number(value),
        probability: Number(probability),
        close_date: closeDate,
      });
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) {
        setErrors(caught.errors);
      } else if (caught instanceof ApiError) {
        setErrors({ form: caught.message });
      }
    }
  }

  return (
    <Dialog title={initial ? "Edit deal" : "Add deal"} onClose={onClose}>
      <div className="field">
        <label htmlFor="deal-name">Name</label>
        <input id="deal-name" value={name} onChange={(event) => setName(event.target.value)} />
        {errors.name ? <div className="field-error">{errors.name}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="deal-org">Organization</label>
        <select
          id="deal-org"
          value={organizationId}
          disabled={Boolean(lockedOrganizationId)}
          onChange={(event) => changeOrganization(event.target.value)}
        >
          <option value="">Choose an organization</option>
          {organizations.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
            </option>
          ))}
        </select>
        {errors.organization_id ? <div className="field-error">{errors.organization_id}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="deal-contact">Main contact</label>
        <select id="deal-contact" value={contactId} onChange={(event) => setContactId(event.target.value)}>
          <option value="">Choose a contact</option>
          {orgContacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name}
            </option>
          ))}
        </select>
        {errors.main_contact_id ? <div className="field-error">{errors.main_contact_id}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="deal-stage">Stage</label>
        <select id="deal-stage" value={stage} onChange={(event) => changeStage(event.target.value as Stage)}>
          {Object.entries(STAGE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="deal-value">Value</label>
        <input id="deal-value" value={value} onChange={(event) => setValue(event.target.value)} />
        {errors.value ? <div className="field-error">{errors.value}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="deal-probability">Probability</label>
        <input
          id="deal-probability"
          value={probability}
          onChange={(event) => setProbability(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="deal-close">Close date</label>
        <input id="deal-close" type="date" value={closeDate} onChange={(event) => setCloseDate(event.target.value)} />
        {errors.close_date ? <div className="field-error">{errors.close_date}</div> : null}
      </div>
      {errors.form ? <div className="field-error">{errors.form}</div> : null}
      <div className="dialog-actions">
        <button className="btn" type="button" onClick={onClose}>
          Cancel
        </button>
        <button className="btn btn-primary" type="button" onClick={() => void submit()}>
          Save
        </button>
      </div>
    </Dialog>
  );
}
