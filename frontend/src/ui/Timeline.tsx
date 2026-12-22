import { dateTime } from "../lib/format";
import type { TimelineItem } from "../lib/types";
import { EmptyState } from "./EmptyState";

type Props = {
  items: TimelineItem[];
  onAdd: () => void;
  onEdit: (item: TimelineItem) => void;
  onDelete: (item: TimelineItem) => void;
  onToggleDone: (item: TimelineItem) => void;
};

export function Timeline({
  items,
  onAdd,
  onEdit,
  onDelete,
  onToggleDone,
}: Props) {
  if (!items.length) {
    return (
      <EmptyState
        message="No activity yet."
        actionLabel="Log activity"
        onAction={onAdd}
      />
    );
  }
  return (
    <div className="timeline">
      {items.map((item) => (
        <article className="timeline-item" key={`${item.kind}-${item.id}`}>
          {item.kind === "stage_change" ? (
            <>
              <strong>
                {item.label}
                {item.deal_name ? ` · ${item.deal_name}` : ""}
              </strong>
              <div className="muted num">{dateTime(item.at)}</div>
            </>
          ) : (
            <>
              <strong>
                {item.type_label ?? item.type}: {item.description}
              </strong>
              <div className="muted num">{dateTime(item.happened_at)}</div>
              {item.follow_up_date ? (
                <label>
                  <input
                    type="checkbox"
                    checked={item.done}
                    onChange={() => onToggleDone(item)}
                  />{" "}
                  Follow-up {item.follow_up_date}
                  {item.done ? " · Done" : ""}
                </label>
              ) : null}
              <div className="toolbar">
                <button
                  className="btn"
                  type="button"
                  onClick={() => onEdit(item)}
                >
                  Edit
                </button>
                <button
                  className="btn"
                  type="button"
                  onClick={() => onDelete(item)}
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
