import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NoServer } from "./NoServer";

describe("NoServer", () => {
  it("tells the user to start the app", () => {
    render(<NoServer />);
    expect(
      screen.getByRole("heading", { name: "The server is not running" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Start Accountable with npm run dev, then refresh this page.",
      ),
    ).toBeInTheDocument();
  });
});
