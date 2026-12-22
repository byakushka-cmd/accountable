import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FieldError } from "./FieldError";

describe("FieldError", () => {
  it("renders nothing without a message", () => {
    const { container } = render(<FieldError />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the message", () => {
    render(<FieldError message="Name is required" />);
    expect(screen.getByText("Name is required")).toBeInTheDocument();
  });
});
