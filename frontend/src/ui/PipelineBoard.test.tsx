import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { deal as sampleDeal, pipelineBoard } from "../test/fixtures";
import { PipelineBoard } from "./PipelineBoard";

function renderBoard(
  board = pipelineBoard(),
  handlers?: {
    onMove?: (dealId: number, stage: string, position: number) => Promise<void>;
    onAdd?: (stage: string) => void;
    onOpen?: (deal: typeof sampleDeal) => void;
  },
) {
  const onMove = handlers?.onMove ?? vi.fn().mockResolvedValue(undefined);
  const onAdd = handlers?.onAdd ?? vi.fn();
  const onOpen = handlers?.onOpen ?? vi.fn();
  const view = render(
    <MemoryRouter>
      <PipelineBoard
        board={board}
        onMove={onMove}
        onAdd={onAdd}
        onOpen={onOpen}
      />
    </MemoryRouter>,
  );
  return { ...view, onMove, onAdd, onOpen };
}

describe("PipelineBoard", () => {
  it("shows the board totals and opens or adds deals", async () => {
    const user = userEvent.setup();
    const { onAdd, onOpen } = renderBoard();
    expect(
      screen.getByRole("heading", { name: "Pipeline" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Open value")).toBeInTheDocument();
    expect(screen.getByText("$30,500")).toBeInTheDocument();
    await user.click(screen.getAllByRole("button", { name: "Add deal" })[0]);
    expect(onAdd).toHaveBeenCalledWith("new");
    await user.click(screen.getByTestId(`deal-card-${sampleDeal.id}`));
    expect(onOpen).toHaveBeenCalledWith(sampleDeal);
  });

  it("updates the draft when the board prop changes", () => {
    const { rerender } = renderBoard();
    const next = pipelineBoard();
    next.open_value = 1000;
    rerender(
      <MemoryRouter>
        <PipelineBoard
          board={next}
          onMove={vi.fn()}
          onAdd={vi.fn()}
          onOpen={vi.fn()}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText("$1,000")).toBeInTheDocument();
  });
});
