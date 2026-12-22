import { useMemo, useState } from "react";
import { ApiError } from "../api";
import type { Contact, Deal, Organization, Status } from "../lib/types";
import { Dialog } from "./Dialog";
import { FieldError } from "./FieldError";

type Props = {
  organizations: Organization[];
  contacts: Contact[];
  deals: Deal[];
  initial?: Contact | null;
  lockedOrganizationId?: number;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
};

function ContactMoveFields({
  moving,
  deals,
  contacts,
  replacements,
  onChange,
}: {
  moving: boolean;
  deals: Deal[];
  contacts: Contact[];
  replacements: Record<string, string>;
  onChange: (dealId: string, contactId: string) => void;
}) {
  if (!moving || !deals.length) {
    return null;
  }
  return deals.map((deal) => (
    <div className="field" key={deal.id}>
      <label htmlFor={`deal-${deal.id}`}>
        New main contact for {deal.name}
      </label>
      <select
        id={`deal-${deal.id}`}
        value={replacements[String(deal.id)] ?? ""}
        onChange={(event) => onChange(String(deal.id), event.target.value)}
      >
        <option value="">Choose a contact</option>
        {contacts.map((contact) => (
          <option key={contact.id} value={contact.id}>
            {contact.name}
          </option>
        ))}
      </select>
    </div>
  ));
}

function startOrganizationId(
  lockedOrganizationId: number | undefined,
  initial: Contact | null | undefined,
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

export function ContactForm({
  organizations,
  contacts,
  deals,
  initial,
  lockedOrganizationId,
  onClose,
  onSave,
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [jobTitle, setJobTitle] = useState(initial?.job_title ?? "");
  const [organizationId, setOrganizationId] = useState(
    startOrganizationId(lockedOrganizationId, initial, organizations),
  );
  const [status, setStatus] = useState<Status>(initial?.status ?? "lead");
  const ownedDeals = useMemo(() => {
    if (!initial) {
      return [];
    }
    return deals.filter((deal) => deal.main_contact_id === initial.id);
  }, [deals, initial]);
  const moving = Boolean(
    initial && String(initial.organization_id) !== organizationId,
  );
  const [replacements, setReplacements] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const newOrgContacts = contacts.filter(
    (contact) =>
      String(contact.organization_id) === organizationId &&
      contact.id !== initial?.id,
  );

  async function submit() {
    const payload: Record<string, unknown> = {
      name,
      email,
      phone,
      job_title: jobTitle,
      organization_id: Number(organizationId),
      status,
    };
    if (moving && ownedDeals.length) {
      payload.deal_main_contacts = Object.fromEntries(
        ownedDeals
          .filter((deal) => replacements[String(deal.id)])
          .map((deal) => [
            String(deal.id),
            Number(replacements[String(deal.id)]),
          ]),
      );
    }
    try {
      await onSave(payload);
    } catch (caught) {
      if (caught instanceof ApiError && caught.errors) {
        setErrors(caught.errors);
      } else if (caught instanceof ApiError) {
        setErrors({ form: caught.message });
      }
    }
  }

  return (
    <Dialog title={initial ? "Edit contact" : "Add contact"} onClose={onClose}>
      <div className="field">
        <label htmlFor="contact-name">Name</label>
        <input
          id="contact-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <FieldError message={errors.name} />
      </div>
      <div className="field">
        <label htmlFor="contact-org">Organization</label>
        <select
          id="contact-org"
          value={organizationId}
          disabled={Boolean(lockedOrganizationId)}
          onChange={(event) => setOrganizationId(event.target.value)}
        >
          {organizations.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
            </option>
          ))}
        </select>
        <FieldError message={errors.organization_id} />
      </div>
      <div className="field">
        <label htmlFor="contact-status">Status</label>
        <select
          id="contact-status"
          value={status}
          onChange={(event) => setStatus(event.target.value as Status)}
        >
          <option value="lead">Lead</option>
          <option value="qualified">Qualified</option>
          <option value="customer">Customer</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="contact-email">Email</label>
        <input
          id="contact-email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <FieldError message={errors.email} />
      </div>
      <div className="field">
        <label htmlFor="contact-phone">Phone</label>
        <input
          id="contact-phone"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="contact-title">Job title</label>
        <input
          id="contact-title"
          value={jobTitle}
          onChange={(event) => setJobTitle(event.target.value)}
        />
      </div>
      <ContactMoveFields
        moving={moving}
        deals={ownedDeals}
        contacts={newOrgContacts}
        replacements={replacements}
        onChange={(dealId, contactId) =>
          setReplacements((current) => ({
            ...current,
            [dealId]: contactId,
          }))
        }
      />
      <FieldError message={errors.form ?? errors.deal_main_contacts} />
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
