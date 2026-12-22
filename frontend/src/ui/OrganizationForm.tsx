import { useState } from "react";
import { ApiError } from "../api";
import type { Organization } from "../lib/types";
import { Dialog } from "./Dialog";

type Props = {
  initial?: Organization | null;
  onClose: () => void;
  onSave: (payload: Record<string, string>) => Promise<void>;
};

export function OrganizationForm({ initial, onClose, onSave }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [website, setWebsite] = useState(initial?.website ?? "");
  const [industry, setIndustry] = useState(initial?.industry ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function submit() {
    try {
      await onSave({ name, website, industry, notes });
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) {
        setErrors(caught.errors);
      }
    }
  }

  return (
    <Dialog
      title={initial ? "Edit organization" : "Add organization"}
      onClose={onClose}
    >
      <div className="field">
        <label htmlFor="org-name">Name</label>
        <input
          id="org-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        {errors.name ? <div className="field-error">{errors.name}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="org-website">Website</label>
        <input
          id="org-website"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="org-industry">Industry</label>
        <input
          id="org-industry"
          value={industry}
          onChange={(event) => setIndustry(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="org-notes">Notes</label>
        <textarea
          id="org-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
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
