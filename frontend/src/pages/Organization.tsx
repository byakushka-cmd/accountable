import { useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { money, websiteHref } from "../lib/format";
import { useLoad } from "../lib/load";
import type {
  Contact,
  Deal,
  DeletePreview,
  Meta,
  Organization as Org,
} from "../lib/types";
import { ConfirmDelete } from "../ui/ConfirmDelete";
import { ContactForm } from "../ui/ContactForm";
import { DealForm } from "../ui/DealForm";
import { EmptyState } from "../ui/EmptyState";
import { NoServer } from "../ui/NoServer";
import { OrganizationForm } from "../ui/OrganizationForm";

function LinkedRecords({
  title,
  addLabel,
  emptyMessage,
  onAdd,
  children,
  empty,
}: {
  title: string;
  addLabel: string;
  emptyMessage: string;
  onAdd: () => void;
  empty: boolean;
  children: ReactNode;
}) {
  return (
    <div className="panel">
      <div className="page-head">
        <h2>{title}</h2>
        <button className="btn btn-primary" type="button" onClick={onAdd}>
          {addLabel}
        </button>
      </div>
      {empty ? (
        <EmptyState
          message={emptyMessage}
          actionLabel={addLabel}
          onAction={onAdd}
        />
      ) : (
        <ul>{children}</ul>
      )}
    </div>
  );
}

function OrganizationDialogs({
  org,
  organizations,
  contacts,
  deals,
  today,
  editing,
  addingContact,
  addingDeal,
  preview,
  onCloseEdit,
  onCloseContact,
  onCloseDeal,
  onCancelDelete,
  onSavedEdit,
  onSavedContact,
  onSavedDeal,
  onDeleted,
}: {
  org: Org & { contacts?: Contact[]; deals?: Deal[] };
  organizations: Org[];
  contacts: Contact[];
  deals: Deal[];
  today: string;
  editing: boolean;
  addingContact: boolean;
  addingDeal: boolean;
  preview: DeletePreview | null;
  onCloseEdit: () => void;
  onCloseContact: () => void;
  onCloseDeal: () => void;
  onCancelDelete: () => void;
  onSavedEdit: () => Promise<void>;
  onSavedContact: () => Promise<void>;
  onSavedDeal: () => Promise<void>;
  onDeleted: () => void;
}) {
  return (
    <>
      {editing ? (
        <OrganizationForm
          initial={org}
          onClose={onCloseEdit}
          onSave={async (payload) => {
            await api.patch(`/api/organizations/${org.id}`, payload);
            await onSavedEdit();
          }}
        />
      ) : null}
      {addingContact ? (
        <ContactForm
          organizations={organizations}
          contacts={contacts}
          deals={deals}
          lockedOrganizationId={org.id}
          onClose={onCloseContact}
          onSave={async (payload) => {
            await api.post("/api/contacts", payload);
            await onSavedContact();
          }}
        />
      ) : null}
      {addingDeal ? (
        <DealForm
          organizations={organizations}
          contacts={org.contacts ?? contacts}
          lockedOrganizationId={org.id}
          today={today}
          onClose={onCloseDeal}
          onSave={async (payload) => {
            await api.post("/api/deals", payload);
            await onSavedDeal();
          }}
        />
      ) : null}
      {preview ? (
        <ConfirmDelete
          preview={preview}
          kind="organization"
          onCancel={onCancelDelete}
          onConfirm={() =>
            void api.delete(`/api/organizations/${org.id}`).then(onDeleted)
          }
        />
      ) : null}
    </>
  );
}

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
  if (
    !org ||
    !contactsLoad.data ||
    !dealsLoad.data ||
    !orgsLoad.data ||
    !metaLoad.data
  ) {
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
          <button
            className="btn"
            type="button"
            onClick={() => setEditing(true)}
          >
            Edit
          </button>
          <button
            className="btn btn-danger"
            type="button"
            onClick={() =>
              void api
                .get<DeletePreview>(
                  `/api/organizations/${org.id}/delete-preview`,
                )
                .then(setPreview)
            }
          >
            Delete
          </button>
        </div>
      </div>
      <div className="panel">
        <p>
          {org.website ? (
            <a href={websiteHref(org.website)}>{org.website}</a>
          ) : (
            "No website"
          )}
        </p>
        <p>{org.notes}</p>
      </div>
      <div className="split">
        <LinkedRecords
          title="Contacts"
          addLabel="Add contact"
          emptyMessage="No contacts yet."
          empty={!org.contacts?.length}
          onAdd={() => setAddingContact(true)}
        >
          {org.contacts?.map((contact) => (
            <li key={contact.id}>
              <Link to={`/contacts/${contact.id}`}>{contact.name}</Link> ·{" "}
              {contact.status_label}
            </li>
          ))}
        </LinkedRecords>
        <LinkedRecords
          title="Deals"
          addLabel="Add deal"
          emptyMessage="No deals yet."
          empty={!org.deals?.length}
          onAdd={() => setAddingDeal(true)}
        >
          {org.deals?.map((deal) => (
            <li key={deal.id}>
              <Link to={`/deals/${deal.id}`}>{deal.name}</Link> ·{" "}
              {money(deal.value)}
            </li>
          ))}
        </LinkedRecords>
      </div>
      <OrganizationDialogs
        org={org}
        organizations={orgsLoad.data}
        contacts={contactsLoad.data}
        deals={dealsLoad.data}
        today={metaLoad.data.today}
        editing={editing}
        addingContact={addingContact}
        addingDeal={addingDeal}
        preview={preview}
        onCloseEdit={() => setEditing(false)}
        onCloseContact={() => setAddingContact(false)}
        onCloseDeal={() => setAddingDeal(false)}
        onCancelDelete={() => setPreview(null)}
        onSavedEdit={async () => {
          setEditing(false);
          await orgLoad.reload();
        }}
        onSavedContact={async () => {
          setAddingContact(false);
          await Promise.all([orgLoad.reload(), contactsLoad.reload()]);
        }}
        onSavedDeal={async () => {
          setAddingDeal(false);
          await Promise.all([orgLoad.reload(), dealsLoad.reload()]);
        }}
        onDeleted={() => navigate("/organizations")}
      />
    </div>
  );
}
