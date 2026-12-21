import { DndContext } from "@dnd-kit/core";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DealCard } from "./DealCard";

describe("DealCard", () => {
  it("shows late days and set by hand", () => {
    render(
      <DndContext>
        <DealCard
          deal={{
            id: 1,
            name: "Intake upgrade",
            organization_id: 1,
            main_contact_id: 1,
            organization_name: "Brightwell Clinics",
            stage: "qualified",
            value: 18500,
            probability: 40,
            close_date: "2026-12-10",
            position: 0,
            expected_revenue: 7400,
            late: true,
            days_late: 11,
            set_by_hand: true,
          }}
          onOpen={() => undefined}
        />
      </DndContext>,
    );
    expect(screen.getByText("Late 11 days")).toBeInTheDocument();
  });

  it("shows set by hand when the probability differs from the stage default", () => {
    render(
      <DndContext>
        <DealCard
          deal={{
            id: 2,
            name: "Pilot seats",
            organization_id: 1,
            main_contact_id: 1,
            organization_name: "Fieldnote Labs",
            stage: "qualified",
            value: 12000,
            probability: 40,
            close_date: "2026-12-30",
            position: 0,
            expected_revenue: 4800,
            late: false,
            days_late: null,
            set_by_hand: true,
          }}
          onOpen={() => undefined}
        />
      </DndContext>,
    );
    expect(screen.getByText("Set by hand")).toBeInTheDocument();
  });
});
