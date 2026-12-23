import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Link } from "react-router-dom";
import { money } from "../lib/format";
import type { Deal, PipelineColumn as Column } from "../lib/types";
import { DealCard } from "./DealCard";

const DOT: Record<string, string> = {
  new: "var(--sea)",
  qualified: "var(--marigold)",
  proposal: "var(--coral)",
  negotiation: "var(--cerulean)",
  won: "var(--sea-text)",
  lost: "var(--quiet)",
};

type Props = {
  column: Column;
  onAdd: (stage: Column["stage"]) => void;
  onOpen: (deal: Deal) => void;
};

export function PipelineColumn({ column, onAdd, onOpen }: Props) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.stage,
    data: { stage: column.stage },
  });
  return (
    <section
      className={isOver ? "col col-over" : "col"}
      data-testid={`column-${column.stage}`}
    >
      <header>
        <h3>
          <i className="dot" style={{ background: DOT[column.stage] }} />
          {column.label}
        </h3>
        <span className="num">{column.count}</span>
      </header>
      <div className="sum">
        {column.this_quarter ? "This quarter · " : ""}
        {money(column.value)}
        {column.this_quarter ? "" : ` · exp. ${money(column.expected_revenue)}`}
      </div>
      <button
        className="btn btn-primary"
        type="button"
        onClick={() => onAdd(column.stage)}
      >
        Add deal
      </button>
      <div className="cards" ref={setNodeRef}>
        <SortableContext
          items={column.cards.map((card) => String(card.id))}
          strategy={verticalListSortingStrategy}
        >
          {column.cards.map((card) => (
            <DealCard key={card.id} deal={card} onOpen={onOpen} />
          ))}
        </SortableContext>
        {column.stage === "won" ? (
          <Link className="more" to="/deals">
            See earlier wins in Deals
          </Link>
        ) : null}
        {column.stage === "lost" ? (
          <Link className="more" to="/deals">
            See earlier losses in Deals
          </Link>
        ) : null}
      </div>
    </section>
  );
}
