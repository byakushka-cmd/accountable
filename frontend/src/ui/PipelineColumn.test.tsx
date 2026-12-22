import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { TestDnd } from "../test/dnd";
import { deal, lateDeal, pipelineBoard } from "../test/fixtures";
import { PipelineColumn } from "./PipelineColumn";

describe("PipelineColumn", () => {
  it("shows open-column totals and adds a deal", async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const onOpen = vi.fn();
    const column = pipelineBoard().columns[2];
    render(
      <MemoryRouter>
        <TestDnd>
          <PipelineColumn column={column} onAdd={onAdd} onOpen={onOpen} />
        </TestDnd>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: "Proposal" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/exp\./).length).toBeGreaterThan(0);
    expect(screen.getByText(deal.name)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Add deal" }));
    expect(onAdd).toHaveBeenCalledWith("proposal");
    fireEvent.click(screen.getByTestId(`deal-card-${deal.id}`));
    expect(onOpen).toHaveBeenCalled();
  });

  it("shows this-quarter totals and a link for earlier wins", () => {
    const column = {
      ...pipelineBoard().columns[4],
      cards: [{ ...deal, stage: "won" as const, late: false }],
      count: 1,
      value: 12000,
    };
    render(
      <MemoryRouter>
        <TestDnd>
          <PipelineColumn
            column={column}
            onAdd={() => undefined}
            onOpen={() => undefined}
          />
        </TestDnd>
      </MemoryRouter>,
    );
    expect(screen.getByText(/This quarter/)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See earlier wins in Deals" }),
    ).toHaveAttribute("href", "/deals");
  });

  it("links to earlier losses", () => {
    render(
      <MemoryRouter>
        <TestDnd>
          <PipelineColumn
            column={pipelineBoard().columns[5]}
            onAdd={() => undefined}
            onOpen={() => undefined}
          />
        </TestDnd>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("link", { name: "See earlier losses in Deals" }),
    ).toBeInTheDocument();
    expect(lateDeal.late).toBe(true);
  });
});
