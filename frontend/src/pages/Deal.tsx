import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { money, percent } from "../lib/format";
import { useLoad } from "../lib/load";
import type {
  Activity,
  Contact,
  Deal as DealRecord,
  DeletePreview,
  Meta,
  Organization,
  Stage,
  TimelineItem,
} from "../lib/types";
import { STAGE_LABELS } from "../lib/types";
import { ActivityForm } from "../ui/ActivityForm";
import { ConfirmDelete } from "../ui/ConfirmDelete";
import { DealForm } from "../ui/DealForm";
import { Dialog } from "../ui/Dialog";
import { NoServer } from "../ui/NoServer";
import { Timeline } from "../ui/Timeline";

export function Deal() {
  const { id } = useParams();
  const navigate = useNavigate();
  const dealLoad = useLoad(() => api.get<DealRecord>(`/api/deals/${id}`), [id]);
  const orgsLoad = useLoad(() => api.get<Organization[]>("/api/organizations"));
  const contactsLoad = useLoad(() => api.get<Contact[]>("/api/contacts"));
  const dealsLoad = useLoad(() => api.get<DealRecord[]>("/api/deals"));
  const metaLoad = useLoad(() => api.get<Meta>("/api/meta"));
  const [editing, setEditing] = useState(false);
  const [activity, setActivity] = useState<Activity | null | undefined>(
    undefined,
  );
  const [preview, setPreview] = useState<DeletePreview | null>(null);
  const [activityDelete, setActivityDelete] = useState<TimelineItem | null>(
    null,
  );

  if (dealLoad.unreachable) return <NoServer />;
  const deal = dealLoad.data;
  if (
    !deal ||
    !orgsLoad.data ||
    !contactsLoad.data ||
    !dealsLoad.data ||
    !metaLoad.data
  ) {
    return <p className="muted">Loading deal.</p>;
  }

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>{deal.name}</h1>
          <p className="muted">
            <Link to={`/organizations/${deal.organization_id}`}>
              {deal.organization_name}
            </Link>
            {" · "}
            <Link to={`/contacts/${deal.main_contact_id}`}>
              {deal.main_contact_name}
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
                .get<DeletePreview>(`/api/deals/${deal.id}/delete-preview`)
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
        <div className={deal.late ? "panel row-late" : "panel"}>
          <p>Stage</p>
          <select
            aria-label="Stage"
            value={deal.stage}
            onChange={(event) =>
              void api
                .patch(`/api/deals/${deal.id}`, {
                  stage: event.target.value as Stage,
                })
                .then(() => dealLoad.reload())
            }
          >
            {Object.entries(STAGE_LABELS).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
          <p className="num">
            {money(deal.value)} · {percent(deal.probability)}
            {deal.set_by_hand ? " · Set by hand" : ""}
          </p>
          <p className="num">
            {deal.close_date}
            {deal.late ? ` · Late ${deal.days_late} days` : ""}
          </p>
          <p>Expected revenue {money(deal.expected_revenue)}</p>
        </div>
        <div className="panel">
          <h2>Timeline</h2>
          <Timeline
            items={deal.timeline ?? []}
            onAdd={() => setActivity(null)}
            onEdit={(item) => setActivity(item)}
            onDelete={(item) => setActivityDelete(item)}
            onToggleDone={(item) =>
              void api
                .patch(`/api/activities/${item.id}`, { done: !item.done })
                .then(() => dealLoad.reload())
            }
          />
        </div>
      </div>
      {editing ? (
        <DealForm
          organizations={orgsLoad.data}
          contacts={contactsLoad.data}
          initial={deal}
          today={metaLoad.data.today}
          onClose={() => setEditing(false)}
          onSave={async (payload) => {
            await api.patch(`/api/deals/${deal.id}`, payload);
            setEditing(false);
            await Promise.all([
              dealLoad.reload(),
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
          lockedDealId={deal.id}
          onClose={() => setActivity(undefined)}
          onSave={async (payload) => {
            if (activity)
              await api.patch(`/api/activities/${activity.id}`, payload);
            else await api.post("/api/activities", payload);
            setActivity(undefined);
            await dealLoad.reload();
          }}
        />
      ) : null}
      {preview ? (
        <ConfirmDelete
          preview={preview}
          kind="deal"
          onCancel={() => setPreview(null)}
          onConfirm={() =>
            void api
              .delete(`/api/deals/${deal.id}`)
              .then(() => navigate("/deals"))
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
                    await dealLoad.reload();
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
