import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { money, websiteHref } from "../lib/format";
import { useLoad } from "../lib/load";
import type { Contact, Deal, DeletePreview, Meta, Organization as Org } from "../lib/types";
import { ConfirmDelete } from "../ui/ConfirmDelete";
import { ContactForm } from "../ui/ContactForm";
import { DealForm } from "../ui/DealForm";
import { EmptyState } from "../ui/EmptyState";
import { NoServer } from "../ui/NoServer";
import { OrganizationForm } from "../ui/OrganizationForm";

export function Organization() {
  const { id } = useParams();
  const navigate = useNavigate();
  const orgLoad = useLoad(() => api.get<Org>(`/api/organizations/${id}`), [id]);
  const contactsLoad = useLoad(() => api.get<Contact[]>("/api/contacts"));
  const dealsLoad = useLoad(() => api.get<Deal[]>("/api/deals"));
  const orgsLoad = useLoad(() => api.get<Org[]>("/api/organizations"));
  const metaLoad = useLoad(() => api.get<Meta>("/api/meta"));
  const [editing, setEditing] = useState(false);
  const [addingContact, setAddingContact] = useState(false);
  const [addingDeal, setAddingDeal] = useState(false);
  const [preview, setPreview] = useState<DeletePreview | null>(null);

  if (orgLoad.unreachable) return <NoServer />;
  const org = orgLoad.data;
  if (!org || !contactsLoad.data || !dealsLoad.data || !orgsLoad.data || !metaLoad.data) {
    return <p className="muted">Loading organization.</p>;
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>{org.name}</h1>
          <p className="muted">{org.industry}</p>
        </div>
        <div className="toolbar">
          <button className="btn" type="button" onClick={() => setEditing(true)}>Edit</button>
          <button className="btn btn-danger" type="button" onClick={() => void api.get<DeletePreview>(`/api/organizations/${org.id}/delete-preview`).then(setPreview)}>Delete</button>
        </div>
      </div>
      <div className="panel">
        <p>{org.website ? <a href={websiteHref(org.website)}>{org.website}</a> : "No website"}</p>
        <p>{org.notes}</p>
      </div>
      <div className="split">
        <div className="panel">
          <div className="page-head"><h2>Contacts</h2><button className="btn btn-primary" type="button" onClick={() => setAddingContact(true)}>Add contact</button></div>
          {org.contacts?.length ? (
            <ul>
              {org.contacts.map((contact) => (
                <li key={contact.id}><Link to={`/contacts/${contact.id}`}>{contact.name}</Link> · {contact.status_label}</li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No contacts yet." actionLabel="Add contact" onAction={() => setAddingContact(true)} />
          )}
        </div>
        <div className="panel">
          <div className="page-head"><h2>Deals</h2><button className="btn btn-primary" type="button" onClick={() => setAddingDeal(true)}>Add deal</button></div>
          {org.deals?.length ? (
            <ul>
              {org.deals.map((deal) => (
                <li key={deal.id}><Link to={`/deals/${deal.id}`}>{deal.name}</Link> · {money(deal.value)}</li>
              ))}
            </ul>
          ) : (
            <EmptyState message="No deals yet." actionLabel="Add deal" onAction={() => setAddingDeal(true)} />
          )}
        </div>
      </div>
      {editing ? (
        <OrganizationForm
          initial={org}
          onClose={() => setEditing(false)}
          onSave={async (payload) => {
            await api.patch(`/api/organizations/${org.id}`, payload);
            setEditing(false);
            await orgLoad.reload();
          }}
        />
      ) : null}
      {addingContact ? (
        <ContactForm
          organizations={orgsLoad.data}
          contacts={contactsLoad.data}
          deals={dealsLoad.data}
          lockedOrganizationId={org.id}
          onClose={() => setAddingContact(false)}
          onSave={async (payload) => {
            await api.post("/api/contacts", payload);
            setAddingContact(false);
            await Promise.all([orgLoad.reload(), contactsLoad.reload()]);
          }}
        />
      ) : null}
      {addingDeal ? (
        <DealForm
          organizations={orgsLoad.data}
          contacts={org.contacts ?? contactsLoad.data}
          lockedOrganizationId={org.id}
          today={metaLoad.data.today}
          onClose={() => setAddingDeal(false)}
          onSave={async (payload) => {
            await api.post("/api/deals", payload);
            setAddingDeal(false);
            await Promise.all([orgLoad.reload(), dealsLoad.reload()]);
          }}
        />
      ) : null}
      {preview ? (
        <ConfirmDelete
          preview={preview}
          kind="organization"
          onCancel={() => setPreview(null)}
          onConfirm={() => void api.delete(`/api/organizations/${org.id}`).then(() => navigate("/organizations"))}
        />
      ) : null}
    </div>
  );
}
