import { arrayMove } from "@dnd-kit/sortable";
import {
  STAGE_PROBABILITY,
  type Deal,
  type PipelineBoard,
  type PipelineColumn,
  type Stage,
} from "./types";

const OPEN_STAGES: Stage[] = ["new", "qualified", "proposal", "negotiation"];

export function isStageId(id: string): id is Stage {
  return id in STAGE_PROBABILITY;
}

export function halfUpPercent(total: number): number {
  return Math.floor((total + 50) / 100);
}

export function findCard(board: PipelineBoard, id: string) {
  for (const column of board.columns) {
    const index = column.cards.findIndex((card) => String(card.id) === id);
    if (index >= 0) {
      return { column, index, card: column.cards[index] };
    }
  }
  return null;
}

export function containerOf(board: PipelineBoard, id: string): Stage | null {
  if (isStageId(id) && board.columns.some((column) => column.stage === id)) {
    return id;
  }
  return findCard(board, id)?.column.stage ?? null;
}

function withStage(card: Deal, stage: Stage): Deal {
  if (card.stage === stage) {
    return card;
  }
  const probability = card.set_by_hand
    ? card.probability
    : STAGE_PROBABILITY[stage];
  const open = OPEN_STAGES.includes(stage);
  return {
    ...card,
    stage,
    probability,
    expected_revenue: halfUpPercent(card.value * probability),
    late: open ? card.late : false,
    days_late: open ? card.days_late : null,
  };
}

function refreshColumn(column: PipelineColumn): PipelineColumn {
  return {
    ...column,
    count: column.cards.length,
    value: column.cards.reduce((sum, card) => sum + card.value, 0),
    expected_revenue: halfUpPercent(
      column.cards.reduce(
        (sum, card) => sum + card.value * card.probability,
        0,
      ),
    ),
    cards: column.cards.map((card, position) => ({ ...card, position })),
  };
}

export function refreshBoard(board: PipelineBoard): PipelineBoard {
  const columns = board.columns.map(refreshColumn);
  const openCards = columns
    .filter((column) => OPEN_STAGES.includes(column.stage))
    .flatMap((column) => column.cards);
  return {
    ...board,
    columns,
    open_count: openCards.length,
    open_value: openCards.reduce((sum, card) => sum + card.value, 0),
    expected_revenue: halfUpPercent(
      openCards.reduce((sum, card) => sum + card.value * card.probability, 0),
    ),
  };
}

export function moveDeal(
  board: PipelineBoard,
  dealId: number,
  stage: Stage,
  position: number,
): PipelineBoard {
  const found = findCard(board, String(dealId));
  if (!found) {
    return board;
  }
  const columns = board.columns.map((column) => ({
    ...column,
    cards: column.cards.filter((card) => card.id !== dealId),
  }));
  const target = columns.find((column) => column.stage === stage);
  if (!target) {
    return board;
  }
  const index = Math.max(0, Math.min(position, target.cards.length));
  target.cards = [
    ...target.cards.slice(0, index),
    withStage(found.card, stage),
    ...target.cards.slice(index),
  ];
  return refreshBoard({ ...board, columns });
}

export function placeOver(
  board: PipelineBoard,
  activeId: string,
  overId: string,
): PipelineBoard {
  const from = findCard(board, activeId);
  const stage = containerOf(board, overId);
  if (!from || !stage) {
    return board;
  }
  const overCard = findCard(board, overId);
  if (from.column.stage === stage) {
    const nextIndex = overCard ? overCard.index : from.column.cards.length - 1;
    if (nextIndex === from.index) {
      return board;
    }
    const columns = board.columns.map((column) =>
      column.stage === stage
        ? { ...column, cards: arrayMove(column.cards, from.index, nextIndex) }
        : column,
    );
    return refreshBoard({ ...board, columns });
  }
  const position = overCard
    ? overCard.index
    : board.columns.find((column) => column.stage === stage)!.cards.length;
  return moveDeal(board, from.card.id, stage, position);
}
