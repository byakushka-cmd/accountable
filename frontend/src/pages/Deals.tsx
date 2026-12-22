import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { money, percent } from "../lib/format";
import { useLoad } from "../lib/load";
import type {
  Contact,
  Deal,
  DeletePreview,
  Meta,
  Organization,
} from "../lib/types";
import { ConfirmDelete } from "../ui/ConfirmDelete";
import { DataTable } from "../ui/DataTable";
import { DealForm } from "../ui/DealForm";
import { NoServer } from "../ui/NoServer";

export function Deals() {
  const navigate = useNavigate();
  const dealsLoad = useLoad(() => api.get<Deal[]>("/api/deals"));
  const orgsLoad = useLoad(() => api.get<Organization[]>("/api/organizations"));
  const contactsLoad = useLoad(() => api.get<Contact[]>("/api/contacts"));
  const metaLoad = useLoad(() => api.get<Meta>("/api/meta"));
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Deal | null | undefined>(undefined);
  const [preview, setPreview] = useState<DeletePreview | null>(null);

  if (dealsLoad.unreachable) return <NoServer />;
  if (!dealsLoad.data || !orgsLoad.data || !contactsLoad.data || !metaLoad.data)
    return <p className="muted">Loading deals.</p>;

  return (
    <>
      <div className="page-head">
        <h1>Deals</h1>
      </div>
      <DataTable
        rows={dealsLoad.data}
        search={search}
        onSearch={setSearch}
        initialSort={{ id: "close_date", desc: false }}
        emptyMessage="No deals yet."
        addLabel="Add deal"
        onAdd={() => setEditing(null)}
        onOpen={(row) => navigate(`/deals/${row.id}`)}
        onEdit={(row) => setEditing(row)}
        onDelete={(row) =>
          void api
            .get<DeletePreview>(`/api/deals/${row.id}/delete-preview`)
            .then(setPreview)
        }
        rowClass={(row) => (row.late ? "row-late" : "")}
        columns={[
          { key: "name", header: "Name", value: (row) => row.name },
          {
            key: "organization",
            header: "Organization",
            value: (row) => row.organization_name,
          },
          {
            key: "main_contact",
            header: "Main contact",
            value: (row) => row.main_contact_name,
          },
          {
            key: "stage",
            header: "Stage",
            value: (row) => row.stage_label ?? row.stage,
          },
          {
            key: "value",
            header: "Value",
            value: (row) => row.value,
            render: (row) => money(row.value),
          },
          {
            key: "probability",
            header: "Probability",
            value: (row) => row.probability,
            render: (row) =>
              `${percent(row.probability)}${row.set_by_hand ? " · Set by hand" : ""}`,
          },
          {
            key: "close_date",
            header: "Close date",
            value: (row) => row.close_date,
            render: (row) =>
              `${row.close_date}${row.late ? ` · Late ${row.days_late} days` : ""}`,
          },
        ]}
      />
      {editing !== undefined ? (
        <DealForm
          organizations={orgsLoad.data}
          contacts={contactsLoad.data}
          initial={editing}
          today={metaLoad.data.today}
          onClose={() => setEditing(undefined)}
          onSave={async (payload) => {
            if (editing) await api.patch(`/api/deals/${editing.id}`, payload);
            else await api.post("/api/deals", payload);
            setEditing(undefined);
            await dealsLoad.reload();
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
              .delete(`/api/deals/${preview.record.id}`)
              .then(async () => {
                setPreview(null);
                await dealsLoad.reload();
              })
          }
        />
      ) : null}
    </>
  );
}
