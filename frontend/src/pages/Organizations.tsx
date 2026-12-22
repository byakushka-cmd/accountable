import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { money } from "../lib/format";
import { useLoad } from "../lib/load";
import type { DeletePreview, Organization } from "../lib/types";
import { ConfirmDelete } from "../ui/ConfirmDelete";
import { DataTable } from "../ui/DataTable";
import { NoServer } from "../ui/NoServer";
import { OrganizationForm } from "../ui/OrganizationForm";

export function Organizations() {
  const navigate = useNavigate();
  const { data, unreachable, reload } = useLoad(() =>
    api.get<Organization[]>("/api/organizations"),
  );
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Organization | null | undefined>(
    undefined,
  );
  const [preview, setPreview] = useState<DeletePreview | null>(null);

  if (unreachable) return <NoServer />;
  if (!data) return <p className="muted">Loading organizations.</p>;

  return (
    <>
      <div className="page-head">
        <h1>Organizations</h1>
      </div>
      <DataTable
        rows={data}
        search={search}
        onSearch={setSearch}
        initialSort={{ id: "name", desc: false }}
        emptyMessage="No organizations yet."
        addLabel="Add organization"
        onAdd={() => setEditing(null)}
        onOpen={(row) => navigate(`/organizations/${row.id}`)}
        onEdit={(row) => setEditing(row)}
        onDelete={(row) =>
          void api
            .get<DeletePreview>(`/api/organizations/${row.id}/delete-preview`)
            .then(setPreview)
        }
        columns={[
          { key: "name", header: "Name", value: (row) => row.name },
          { key: "industry", header: "Industry", value: (row) => row.industry },
          { key: "website", header: "Website", value: (row) => row.website },
          {
            key: "contacts",
            header: "Contacts",
            value: (row) => row.contact_count ?? 0,
          },
          {
            key: "open_deals",
            header: "Open deals",
            value: (row) => row.open_deal_count ?? 0,
          },
          {
            key: "open_value",
            header: "Open value",
            value: (row) => row.open_value ?? 0,
            render: (row) => money(row.open_value ?? 0),
          },
        ]}
      />
      {editing !== undefined ? (
        <OrganizationForm
          initial={editing}
          onClose={() => setEditing(undefined)}
          onSave={async (payload) => {
            if (editing)
              await api.patch(`/api/organizations/${editing.id}`, payload);
            else await api.post("/api/organizations", payload);
            setEditing(undefined);
            await reload();
          }}
        />
      ) : null}
      {preview ? (
        <ConfirmDelete
          preview={preview}
          kind="organization"
          onCancel={() => setPreview(null)}
          onConfirm={() =>
            void api
              .delete(`/api/organizations/${preview.record.id}`)
              .then(async () => {
                setPreview(null);
                await reload();
              })
          }
        />
      ) : null}
    </>
  );
}
