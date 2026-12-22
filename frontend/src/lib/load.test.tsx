import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ApiError } from "../api";
import { useLoad } from "./load";

function Probe({ loader }: { loader: () => Promise<string> }) {
  const { data, error, unreachable, loading } = useLoad(loader);
  if (unreachable) return <p>unreachable</p>;
  if (error) return <p>{error}</p>;
  if (loading) return <p>loading</p>;
  return <p>{data}</p>;
}

describe("useLoad", () => {
  it("returns loaded data", async () => {
    render(<Probe loader={async () => "ready"} />);
    expect(await screen.findByText("ready")).toBeInTheDocument();
  });

  it("records unreachable, Error, and unknown failures", async () => {
    const unreachable = render(
      <Probe
        loader={async () => {
          throw new ApiError("The server is not running.", 0, undefined, true);
        }}
      />,
    );
    expect(await screen.findByText("unreachable")).toBeInTheDocument();
    unreachable.unmount();

    const failed = render(
      <Probe
        loader={async () => {
          throw new Error("Could not load");
        }}
      />,
    );
    expect(await screen.findByText("Could not load")).toBeInTheDocument();
    failed.unmount();

    render(
      <Probe
        loader={async () => {
          throw "nope";
        }}
      />,
    );
    expect(
      await screen.findByText("Something went wrong."),
    ).toBeInTheDocument();
  });
});
