import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import App from "../App";
import { N } from "../data";
import { resetState, STORAGE_KEY } from "../lib/store";

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

beforeEach(() => {
  window.scrollTo = () => {};
  localStorage.clear();
  resetState();
});
afterEach(cleanup);

describe("app", () => {
  it("renders every tab and every day without crashing", () => {
    for (const p of ["/", "/plan", "/resources", "/log", "/checkpoints", "/playbook"]) {
      const { container, unmount } = renderAt(p);
      expect(container.querySelector("main")?.textContent?.length).toBeGreaterThan(20);
      unmount();
    }
    for (let n = 1; n <= N; n++) {
      const { container, unmount } = renderAt(`/day/${n}`);
      expect(container.querySelector("h1")?.textContent).toBeTruthy();
      unmount();
    }
  });

  it("ticks a task, updates the badge, completes the day and persists", () => {
    renderAt("/day/3");
    expect(screen.getByText("0 / 10")).toBeTruthy();
    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    expect(screen.getByText("1 / 10")).toBeTruthy();
    fireEvent.click(screen.getByText("Complete day"));
    expect(screen.getByText("10 / 10")).toBeTruthy();
    expect(screen.getByText(/Minimum viable day met/)).toBeTruthy();
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).checks.d3h).toBeTruthy();
  });

  it("starts, pauses and logs the timer", () => {
    renderAt("/day/2");
    expect(screen.getByText("50:00")).toBeTruthy();
    act(() => { fireEvent.click(screen.getByText("Start")); });
    expect(screen.getByText("Pause")).toBeTruthy();
    fireEvent.click(screen.getByText("Pause"));
    fireEvent.click(screen.getByText("+15 min Build"));
    expect(screen.getByText(/Build 15m/)).toBeTruthy();
  });

  it("saves a log entry and filters resources", () => {
    const a = renderAt("/log");
    fireEvent.change(a.container.querySelector("#lg-ship")!, { target: { value: "Shipped the thing" } });
    fireEvent.click(screen.getByText("Save entry"));
    expect(screen.getByText("Shipped the thing")).toBeTruthy();
    a.unmount();

    const b = renderAt("/resources");
    fireEvent.change(b.container.querySelector("#res-q")!, { target: { value: "mcp" } });
    expect(b.container.querySelectorAll(".reslist li").length).toBeGreaterThan(0);
    fireEvent.change(b.container.querySelector("#res-q")!, { target: { value: "zzzz-nothing" } });
    expect(screen.getByText("No resources match.")).toBeTruthy();
  });
});
