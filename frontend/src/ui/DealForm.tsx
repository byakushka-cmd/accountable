import { useMemo, useState } from "react";
import { ApiError } from "../api";
import {
  STAGE_LABELS,
  STAGE_PROBABILITY,
  type Contact,
  type Deal,
  type Organization,
  type Stage,
} from "../lib/types";
import { Dialog } from "./Dialog";
import { FieldError } from "./FieldError";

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

function startOrganizationId(
  lockedOrganizationId: number | undefined,
  initial: Deal | null | undefined,
  organizations: Organization[],
) {
  if (lockedOrganizationId) {
    return String(lockedOrganizationId);
  }
  if (initial?.organization_id) {
    return String(initial.organization_id);
  }
  if (organizations[0]) {
    return String(organizations[0].id);
  }
  return "";
}

function startStage(
  initial: Deal | null | undefined,
  lockedStage?: Stage,
): Stage {
  if (initial?.stage) {
    return initial.stage;
  }
  if (lockedStage) {
    return lockedStage;
  }
  return "new";
}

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
    startOrganizationId(lockedOrganizationId, initial, organizations),
  );
  const orgContacts = useMemo(
    () =>
      contacts.filter(
        (contact) => String(contact.organization_id) === organizationId,
      ),
    [contacts, organizationId],
  );
  const [contactId, setContactId] = useState(() => {
    if (initial?.main_contact_id) {
      return String(initial.main_contact_id);
    }
    if (orgContacts[0]) {
      return String(orgContacts[0].id);
    }
    return "";
  });
  const [stage, setStage] = useState<Stage>(startStage(initial, lockedStage));
  const [value, setValue] = useState(
    initial?.value === undefined ? "" : String(initial.value),
  );
  const [probability, setProbability] = useState(() => {
    if (initial?.probability !== undefined) {
      return String(initial.probability);
    }
    return String(STAGE_PROBABILITY[startStage(initial, lockedStage)]);
  });
  const [closeDate, setCloseDate] = useState(initial?.close_date ?? today);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function changeOrganization(next: string) {
    setOrganizationId(next);
    const first = contacts.find(
      (contact) => String(contact.organization_id) === next,
    );
    setContactId(first ? String(first.id) : "");
  }

  function changeStage(next: Stage) {
    setStage(next);
    setProbability(String(STAGE_PROBABILITY[next]));
    if (next !== "won" && next !== "lost") {
      return;
    }
    if (!closeDate) {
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
        <input
          id="deal-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <FieldError message={errors.name} />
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
        <FieldError message={errors.organization_id} />
      </div>
      <div className="field">
        <label htmlFor="deal-contact">Main contact</label>
        <select
          id="deal-contact"
          value={contactId}
          onChange={(event) => setContactId(event.target.value)}
        >
          <option value="">Choose a contact</option>
          {orgContacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name}
            </option>
          ))}
        </select>
        <FieldError message={errors.main_contact_id} />
      </div>
      <div className="field">
        <label htmlFor="deal-stage">Stage</label>
        <select
          id="deal-stage"
          value={stage}
          onChange={(event) => changeStage(event.target.value as Stage)}
        >
          {Object.entries(STAGE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="deal-value">Value</label>
        <input
          id="deal-value"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <FieldError message={errors.value} />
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
        <input
          id="deal-close"
          type="date"
          value={closeDate}
          onChange={(event) => setCloseDate(event.target.value)}
        />
        <FieldError message={errors.close_date} />
      </div>
      <FieldError message={errors.form} />
      <div className="dialog-actions">
        <button className="btn" type="button" onClick={onClose}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          type="button"
          onClick={() => void submit()}
        >
          Save
        </button>
      </div>
    </Dialog>
  );
}
