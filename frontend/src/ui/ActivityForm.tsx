import { useState } from "react";
import { ApiError } from "../api";
import { nowLocalInput, toLocalInput } from "../lib/format";
import type { Activity, ActivityType, Contact, Deal } from "../lib/types";
import { Dialog } from "./Dialog";
import { FieldError } from "./FieldError";

type Props = {
  contacts: Contact[];
  deals: Deal[];
  initial?: Activity | null;
  lockedContactId?: number;
  lockedDealId?: number;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
};

function initialWhen(initial?: Activity | null) {
  if (initial?.happened_at) {
    return toLocalInput(initial.happened_at);
  }
  return nowLocalInput();
}

export function ActivityForm({
  contacts,
  deals,
  initial,
  lockedContactId,
  lockedDealId,
  onClose,
  onSave,
}: Props) {
  const [type, setType] = useState<ActivityType>(initial?.type ?? "note");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [contactId, setContactId] = useState(
    String(lockedContactId ?? initial?.contact_id ?? ""),
  );
  const [dealId, setDealId] = useState(
    String(lockedDealId ?? initial?.deal_id ?? ""),
  );
  const [happenedAt, setHappenedAt] = useState(initialWhen(initial));
  const [followUp, setFollowUp] = useState(initial?.follow_up_date ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit() {
    try {
      await onSave({
        type,
        description,
        contact_id: contactId ? Number(contactId) : null,
        deal_id: dealId ? Number(dealId) : null,
        happened_at: happenedAt,
        follow_up_date: followUp || null,
      });
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) {
        setErrors(caught.errors);
      }
    }
  }

  return (
    <Dialog
      title={initial ? "Edit activity" : "Log activity"}
      onClose={onClose}
    >
      <div className="field">
        <label htmlFor="activity-type">Type</label>
        <select
          id="activity-type"
          value={type}
          onChange={(event) => setType(event.target.value as ActivityType)}
        >
          <option value="note">Note</option>
          <option value="call">Call</option>
          <option value="email">Email</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="activity-description">Description</label>
        <textarea
          id="activity-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <FieldError message={errors.description} />
      </div>
      <div className="field">
        <label htmlFor="activity-contact">Contact</label>
        <select
          id="activity-contact"
          value={contactId}
          disabled={false}
          onChange={(event) => setContactId(event.target.value)}
        >
          <option value="">None</option>
          {contacts.map((contact) => (
            <option key={contact.id} value={contact.id}>
              {contact.name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="activity-deal">Deal</label>
        <select
          id="activity-deal"
          value={dealId}
          disabled={false}
          onChange={(event) => setDealId(event.target.value)}
        >
          <option value="">None</option>
          {deals.map((deal) => (
            <option key={deal.id} value={deal.id}>
              {deal.name}
            </option>
          ))}
        </select>
        <FieldError message={errors.contact_id} />
      </div>
      <div className="field">
        <label htmlFor="activity-when">When</label>
        <input
          id="activity-when"
          type="datetime-local"
          value={happenedAt}
          onChange={(event) => setHappenedAt(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="activity-follow">Follow-up date</label>
        <input
          id="activity-follow"
          type="date"
          value={followUp}
          onChange={(event) => setFollowUp(event.target.value)}
        />
      </div>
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
