import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { money, percent } from "../lib/format";
import type { Deal } from "../lib/types";

type Props = {
  deal: Deal;
  onOpen: (deal: Deal) => void;
};

export function DealCardView({ deal }: { deal: Deal }) {
  return (
    <>
      <div className="name">{deal.name}</div>
      <div className="org">{deal.organization_name}</div>
      <div className="metrics">
        <span>{money(deal.value)}</span>
        <span className="right">exp. {money(deal.expected_revenue)}</span>
        <span>{deal.close_date}</span>
        <span className="right">{percent(deal.probability)}</span>
      </div>
      <div className="late-label">
        {deal.late
          ? `Late ${deal.days_late} days`
          : deal.set_by_hand
            ? "Set by hand"
            : ""}
      </div>
    </>
  );
}

export function DealCard({ deal, onOpen }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: String(deal.id),
    data: { stage: deal.stage },
  });

  return (
    <button
      type="button"
      ref={setNodeRef}
      className={[
        deal.late ? "card card-late" : "card",
        isDragging ? "card-dragging" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        transform: isDragging ? undefined : CSS.Transform.toString(transform),
        transition: isDragging ? undefined : transition,
      }}
      data-testid={`deal-card-${deal.id}`}
      {...attributes}
      {...listeners}
      onClick={() => {
        if (!isDragging) {
          onOpen(deal);
        }
      }}
    >
      <DealCardView deal={deal} />
    </button>
  );
}
