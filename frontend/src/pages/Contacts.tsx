import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { useLoad } from "../lib/load";
import type { Contact, Deal, DeletePreview, Organization } from "../lib/types";
import { ConfirmDelete } from "../ui/ConfirmDelete";
import { ContactForm } from "../ui/ContactForm";
import { DataTable } from "../ui/DataTable";
import { NoServer } from "../ui/NoServer";

const STATUSES = ["all", "lead", "qualified", "customer"] as const;
type StatusFilter = (typeof STATUSES)[number];

// Kept in the address, so a refresh or a shared link keeps the filter.
function useStatusFilter() {
  const [params, setParams] = useSearchParams();
  const saved = params.get("status");
  const status =
    STATUSES.find((value) => value !== "all" && value === saved) ?? "all";
  const setStatus = (value: StatusFilter) =>
    setParams(value === "all" ? {} : { status: value }, { replace: true });
  return [status, setStatus] as const;
}

export function Contacts() {
  const navigate = useNavigate();
  const contactsLoad = useLoad(() => api.get<Contact[]>("/api/contacts"));
  const orgsLoad = useLoad(() => api.get<Organization[]>("/api/organizations"));
  const dealsLoad = useLoad(() => api.get<Deal[]>("/api/deals"));
  const [search, setSearch] = useState("");
  const [status, setStatus] = useStatusFilter();
  const [editing, setEditing] = useState<Contact | null | undefined>(undefined);
  const [preview, setPreview] = useState<DeletePreview | null>(null);
  const rows = useMemo(
    () =>
      (contactsLoad.data ?? []).filter(
        (row) => status === "all" || row.status === status,
      ),
    [contactsLoad.data, status],
  );

  if (contactsLoad.unreachable) return <NoServer />;
  if (!contactsLoad.data || !orgsLoad.data || !dealsLoad.data)
    return <p className="muted">Loading contacts.</p>;

  return (
    <>
      <div className="page-head">
        <h1>Contacts</h1>
      </div>
      <DataTable
        rows={rows}
        search={search}
        onSearch={setSearch}
        initialSort={{ id: "name", desc: false }}
        emptyMessage="No contacts yet."
        addLabel="Add contact"
        onAdd={() => setEditing(null)}
        onOpen={(row) => navigate(`/contacts/${row.id}`)}
        onEdit={(row) => setEditing(row)}
        onDelete={(row) =>
          void api
            .get<DeletePreview>(`/api/contacts/${row.id}/delete-preview`)
            .then(setPreview)
        }
        extraSearch={
          <div className="filters">
            {STATUSES.map((value) => (
              <button
                key={value}
                className={status === value ? "btn btn-primary" : "btn"}
                type="button"
                onClick={() => setStatus(value)}
              >
                {value === "all"
                  ? "All"
                  : value[0].toUpperCase() + value.slice(1)}
              </button>
            ))}
          </div>
        }
        columns={[
          { key: "name", header: "Name", value: (row) => row.name },
          {
            key: "status",
            header: "Status",
            value: (row) => row.status_label ?? row.status,
          },
          {
            key: "organization",
            header: "Organization",
            value: (row) => row.organization_name,
          },
          {
            key: "job_title",
            header: "Job title",
            value: (row) => row.job_title,
          },
          { key: "email", header: "Email", value: (row) => row.email },
          { key: "phone", header: "Phone", value: (row) => row.phone },
        ]}
      />
      {editing !== undefined ? (
        <ContactForm
          organizations={orgsLoad.data}
          contacts={contactsLoad.data}
          deals={dealsLoad.data}
          initial={editing}
          onClose={() => setEditing(undefined)}
          onSave={async (payload) => {
            if (editing)
              await api.patch(`/api/contacts/${editing.id}`, payload);
            else await api.post("/api/contacts", payload);
            setEditing(undefined);
            await contactsLoad.reload();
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
              .delete(`/api/contacts/${preview.record.id}`)
              .then(async () => {
                setPreview(null);
                await contactsLoad.reload();
              })
          }
        />
      ) : null}
    </>
  );
}
