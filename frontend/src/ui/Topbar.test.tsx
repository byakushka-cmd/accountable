import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { Topbar } from "./Topbar";

describe("Topbar", () => {
  it("marks the current page in the navigation", () => {
    render(
      <MemoryRouter initialEntries={["/contacts"]}>
        <Topbar />
      </MemoryRouter>,
    );
    expect(screen.getByText("Accountable")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Contacts" })).toHaveClass(
      "is-active",
    );
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveClass(
      "is-active",
    );
    expect(screen.getByRole("link", { name: "Organizations" })).toHaveAttribute(
      "href",
      "/organizations",
    );
  });

  it("puts the mode toggle after the navigation", () => {
    render(
      <MemoryRouter>
        <Topbar />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation");
    const toggle = screen.getByRole("button", { name: "Dark mode" });
    expect(nav.nextElementSibling).toBe(toggle);
    expect(screen.getByRole("banner")).toContainElement(toggle);
  });
});
