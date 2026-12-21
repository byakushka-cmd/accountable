import { useMemo, useState } from "react";
import { ApiError } from "../api";
import type { Contact, Deal, Organization, Status } from "../lib/types";
import { Dialog } from "./Dialog";

type Props = {
  organizations: Organization[];
  contacts: Contact[];
  deals: Deal[];
  initial?: Contact | null;
  lockedOrganizationId?: number;
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
};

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
    String(lockedOrganizationId ?? initial?.organization_id ?? organizations[0]?.id ?? ""),
  );
  const [status, setStatus] = useState<Status>(initial?.status ?? "lead");
  const ownedDeals = useMemo(
    () => (initial ? deals.filter((deal) => deal.main_contact_id === initial.id) : []),
    [deals, initial],
  );
  const moving = Boolean(initial && String(initial.organization_id) !== organizationId);
  const [replacements, setReplacements] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const newOrgContacts = contacts.filter(
    (contact) => String(contact.organization_id) === organizationId && contact.id !== initial?.id,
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
          .map((deal) => [String(deal.id), Number(replacements[String(deal.id)])]),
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
        <input id="contact-name" value={name} onChange={(event) => setName(event.target.value)} />
        {errors.name ? <div className="field-error">{errors.name}</div> : null}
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
        {errors.organization_id ? <div className="field-error">{errors.organization_id}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="contact-status">Status</label>
        <select id="contact-status" value={status} onChange={(event) => setStatus(event.target.value as Status)}>
          <option value="lead">Lead</option>
          <option value="qualified">Qualified</option>
          <option value="customer">Customer</option>
        </select>
      </div>
      <div className="field">
        <label htmlFor="contact-email">Email</label>
        <input id="contact-email" value={email} onChange={(event) => setEmail(event.target.value)} />
        {errors.email ? <div className="field-error">{errors.email}</div> : null}
      </div>
      <div className="field">
        <label htmlFor="contact-phone">Phone</label>
        <input id="contact-phone" value={phone} onChange={(event) => setPhone(event.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="contact-title">Job title</label>
        <input id="contact-title" value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} />
      </div>
      {moving && ownedDeals.length
        ? ownedDeals.map((deal) => (
            <div className="field" key={deal.id}>
              <label htmlFor={`deal-${deal.id}`}>New main contact for {deal.name}</label>
              <select
                id={`deal-${deal.id}`}
                value={replacements[String(deal.id)] ?? ""}
                onChange={(event) =>
                  setReplacements((current) => ({ ...current, [String(deal.id)]: event.target.value }))
                }
              >
                <option value="">Choose a contact</option>
                {newOrgContacts.map((contact) => (
                  <option key={contact.id} value={contact.id}>
                    {contact.name}
                  </option>
                ))}
              </select>
            </div>
          ))
        : null}
      {errors.form || errors.deal_main_contacts ? (
        <div className="field-error">{errors.form ?? errors.deal_main_contacts}</div>
      ) : null}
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
