import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useRef, useState } from "react";
import { money } from "../lib/format";
import { containerOf, findCard, isStageId, placeOver } from "../lib/pipeline";
import type { Deal, PipelineBoard as Board, Stage } from "../lib/types";
import { DealCardView } from "./DealCard";
import { PipelineColumn } from "./PipelineColumn";

type Props = {
  board: Board;
  onMove: (dealId: number, stage: Stage, position: number) => Promise<void>;
  onAdd: (stage: Stage) => void;
  onOpen: (deal: Deal) => void;
};

const collisionDetection: CollisionDetection = (args) => {
  const pointerHits = pointerWithin(args);
  if (pointerHits.length > 0) {
    const cardHits = pointerHits.filter((hit) => !isStageId(String(hit.id)));
    return cardHits.length > 0 ? cardHits : pointerHits;
  }
  const intersections = rectIntersection(args);
  if (intersections.length > 0) {
    return intersections;
  }
  return closestCorners(args);
};

export function PipelineBoard({ board, onMove, onAdd, onOpen }: Props) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );
  const [draft, setDraft] = useState(board);
  const [activeId, setActiveId] = useState<string | null>(null);
  const dragged = useRef(false);
  const draftRef = useRef(board);
  const shown = activeId ? draft : board;

  function updateDraft(next: Board) {
    draftRef.current = next;
    setDraft(next);
  }

  const activeDeal = activeId
    ? (findCard(shown, activeId)?.card ?? null)
    : null;

  function onDragStart(event: DragStartEvent) {
    dragged.current = true;
    updateDraft(board);
    setActiveId(String(event.active.id));
  }

  function onDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) {
      return;
    }
    const activeKey = String(active.id);
    const overKey = String(over.id);
    if (activeKey === overKey) {
      return;
    }
    const current = draftRef.current;
    const from = containerOf(current, activeKey);
    const to = containerOf(current, overKey);
    if (!from || !to) {
      return;
    }
    updateDraft(placeOver(current, activeKey, overKey));
  }

  async function onDragEnd(event: DragEndEvent) {
    const currentId = String(event.active.id);
    const placed = findCard(draftRef.current, currentId);
    setActiveId(null);
    window.setTimeout(() => {
      dragged.current = false;
    }, 0);
    if (!placed) {
      updateDraft(board);
      return;
    }
    const original = findCard(board, currentId);
    if (
      original &&
      original.column.stage === placed.column.stage &&
      original.index === placed.index
    ) {
      updateDraft(board);
      return;
    }
    await onMove(placed.card.id, placed.column.stage, placed.index);
  }

  function onDragCancel() {
    setActiveId(null);
    updateDraft(board);
    window.setTimeout(() => {
      dragged.current = false;
    }, 0);
  }

  return (
    <>
      <div className="board-top">
        <div>
          <h1>Pipeline</h1>
          <p className="muted">
            Won and Lost show this quarter. Earlier closed deals stay in Deals.
          </p>
        </div>
        <div className="open-sum">
          <div className="figure">
            <div className="label">Open value</div>
            <div className="value">{money(shown.open_value)}</div>
          </div>
          <div className="figure">
            <div className="label">Expected revenue</div>
            <div className="value">{money(shown.expected_revenue)}</div>
          </div>
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={(event) => void onDragEnd(event)}
        onDragCancel={onDragCancel}
      >
        <div className="board">
          {shown.columns.map((column) => (
            <PipelineColumn
              key={column.stage}
              column={column}
              onAdd={onAdd}
              onOpen={(deal) => {
                if (!dragged.current) {
                  onOpen(deal);
                }
              }}
            />
          ))}
        </div>
        <DragOverlay dropAnimation={{ duration: 160, easing: "ease" }}>
          {activeDeal ? (
            <article
              className={
                activeDeal.late
                  ? "card card-late card-overlay"
                  : "card card-overlay"
              }
            >
              <DealCardView deal={activeDeal} />
            </article>
          ) : null}
        </DragOverlay>
      </DndContext>
    </>
  );
}
