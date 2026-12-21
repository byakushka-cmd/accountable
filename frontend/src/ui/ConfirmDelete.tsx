import type { DeletePreview } from "../lib/types";
import { Dialog } from "./Dialog";

type Props = {
  preview: DeletePreview;
  kind: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDelete({ preview, kind, onCancel, onConfirm }: Props) {
  if (preview.blocked) {
    return (
      <Dialog title={`Cannot delete ${preview.record.name}`} onClose={onCancel}>
        <p>
          {preview.record.name} is the main contact on{" "}
          {preview.blocking_deals.map((deal) => deal.name).join(", ")}. Give those deals another
          main contact, or delete them, first.
        </p>
        <div className="dialog-actions">
          <button className="btn" type="button" onClick={onCancel}>
            Close
          </button>
        </div>
      </Dialog>
    );
  }

  const lines = [
    ...preview.contacts.map((item) => `Contact: ${item.name}`),
    ...preview.deals.map((item) => `Deal: ${item.name}`),
    ...preview.activities.map((item) => `Activity: ${item.name}`),
  ];

  return (
    <Dialog title={`Delete ${kind}`} onClose={onCancel}>
      <p>
        Delete {preview.record.name}? This cannot be undone.
      </p>
      {lines.length ? (
        <ul>
          {lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : (
        <p className="muted">No linked records will be removed.</p>
      )}
      <div className="dialog-actions">
        <button className="btn" type="button" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn btn-danger" type="button" onClick={onConfirm}>
          Delete {kind}
        </button>
      </div>
    </Dialog>
  );
}
