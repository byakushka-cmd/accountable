import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { useLoad } from "../lib/load";
import type {
  Activity,
  Contact as Person,
  Deal,
  DeletePreview,
  Organization,
  TimelineItem,
} from "../lib/types";
import { ActivityForm } from "../ui/ActivityForm";
import { ConfirmDelete } from "../ui/ConfirmDelete";
import { ContactForm } from "../ui/ContactForm";
import { Dialog } from "../ui/Dialog";
import { NoServer } from "../ui/NoServer";
import { Timeline } from "../ui/Timeline";

export function Contact() {
  const { id } = useParams();
  const navigate = useNavigate();
  const contactLoad = useLoad(
    () => api.get<Person>(`/api/contacts/${id}`),
    [id],
  );
  const orgsLoad = useLoad(() => api.get<Organization[]>("/api/organizations"));
  const contactsLoad = useLoad(() => api.get<Person[]>("/api/contacts"));
  const dealsLoad = useLoad(() => api.get<Deal[]>("/api/deals"));
  const [editing, setEditing] = useState(false);
  const [activity, setActivity] = useState<Activity | null | undefined>(
    undefined,
  );
  const [preview, setPreview] = useState<DeletePreview | null>(null);
  const [activityDelete, setActivityDelete] = useState<TimelineItem | null>(
    null,
  );

  if (contactLoad.unreachable) return <NoServer />;
  const contact = contactLoad.data;
  if (!contact || !orgsLoad.data || !contactsLoad.data || !dealsLoad.data)
    return <p className="muted">Loading contact.</p>;

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>{contact.name}</h1>
          <p className="muted">
            {contact.status_label} ·{" "}
            <Link to={`/organizations/${contact.organization_id}`}>
              {contact.organization_name}
            </Link>
          </p>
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
                  `/api/contacts/${contact.id}/delete-preview`,
                )
                .then(setPreview)
            }
          >
            Delete
          </button>
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => setActivity(null)}
          >
            Log activity
          </button>
        </div>
      </div>
      <div className="record-grid">
        <div className="panel">
          <p>{contact.email}</p>
          <p>{contact.phone}</p>
          <p>{contact.job_title}</p>
          <h2>Deals</h2>
          <ul>
            {(contact.deals ?? []).map((deal) => (
              <li key={deal.id}>
                <Link to={`/deals/${deal.id}`}>{deal.name}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <h2>Timeline</h2>
          <Timeline
            items={contact.timeline ?? []}
            onAdd={() => setActivity(null)}
            onEdit={(item) => setActivity(item)}
            onDelete={(item) => setActivityDelete(item)}
            onToggleDone={(item) =>
              void api
                .patch(`/api/activities/${item.id}`, { done: !item.done })
                .then(() => contactLoad.reload())
            }
          />
        </div>
      </div>
      {editing ? (
        <ContactForm
          organizations={orgsLoad.data}
          contacts={contactsLoad.data}
          deals={dealsLoad.data}
          initial={contact}
          onClose={() => setEditing(false)}
          onSave={async (payload) => {
            await api.patch(`/api/contacts/${contact.id}`, payload);
            setEditing(false);
            await Promise.all([
              contactLoad.reload(),
              contactsLoad.reload(),
              dealsLoad.reload(),
            ]);
          }}
        />
      ) : null}
      {activity !== undefined ? (
        <ActivityForm
          contacts={contactsLoad.data}
          deals={dealsLoad.data}
          initial={activity}
          lockedContactId={contact.id}
          onClose={() => setActivity(undefined)}
          onSave={async (payload) => {
            if (activity)
              await api.patch(`/api/activities/${activity.id}`, payload);
            else await api.post("/api/activities", payload);
            setActivity(undefined);
            await contactLoad.reload();
          }}
        />
      ) : null}
      {preview ? (
        <ConfirmDelete
          preview={preview}
          kind="contact"
          onCancel={() => setPreview(null)}
          onConfirm={() =>
            void api
              .delete(`/api/contacts/${contact.id}`)
              .then(() => navigate("/contacts"))
          }
        />
      ) : null}
      {activityDelete ? (
        <Dialog title="Delete activity" onClose={() => setActivityDelete(null)}>
          <p>Delete this activity? This cannot be undone.</p>
          <div className="dialog-actions">
            <button
              className="btn"
              type="button"
              onClick={() => setActivityDelete(null)}
            >
              Cancel
            </button>
            <button
              className="btn btn-danger"
              type="button"
              onClick={() =>
                void api
                  .delete(`/api/activities/${activityDelete.id}`)
                  .then(async () => {
                    setActivityDelete(null);
                    await contactLoad.reload();
                  })
              }
            >
              Delete
            </button>
          </div>
        </Dialog>
      ) : null}
    </div>
  );
}
