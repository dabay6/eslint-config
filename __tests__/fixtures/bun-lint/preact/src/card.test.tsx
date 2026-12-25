import { render, screen } from "@testing-library/preact";

declare const expect: (value: unknown) => { toBe: (expected: unknown) => void; toBeTruthy: () => void };
declare const test: (name: string, run: () => void) => void;

test("shows the card", () => {
  const { container } = render(<section />);
  const button = container.querySelector("button");

  screen.debug();
  expect(screen.queryByText("card")).toBeTruthy();
  expect(button.disabled).toBe(true);
  screen.findByText("late");
});
