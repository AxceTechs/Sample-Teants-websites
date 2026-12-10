import { expect, test } from "vitest";
import { arrears, charges, paidUntil, type Terms } from "../lib/rent";
const t: Terms = { start: "2026-01-31", count: 1, unit: "month", amount: 100 };
test("no month-end drift", () => {
  expect(charges(t, "2026-03-31", 0).map((c) => c.start)).toEqual(["2026-01-31", "2026-02-28", "2026-03-31"]);
});
test("track from skips old periods", () => {
  expect(arrears(charges({ ...t, trackFrom: "2026-03-01" }, "2026-03-31", 0), "2026-03-31")).toBe(100);
});
test("partial and advance", () => {
  const cs = charges(t, "2026-01-31", 250);
  expect(cs.map((c) => c.paid)).toEqual([100, 100, 50]);
  expect(paidUntil(cs)).toBe("2026-03-30");
});
test("rent change keeps old periods", () => {
  const cs = charges({ ...t, amount: 150, history: [{ until: "2026-03-01", amount: 100 }] }, "2026-03-31", 0);
  expect(cs.map((c) => c.due)).toEqual([100, 100, 150]);
});
