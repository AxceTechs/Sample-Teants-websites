import { expect, test } from "vitest";
import { arrears, charges, paidUntil, redOn, rentColour, sinceText, type Terms } from "../lib/rent";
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
const r: Terms = { start: "2026-10-01", count: 1, unit: "month", amount: 150000 };
const col = (today: string, paid: number, t = r) => charges(t, today, paid).map((c) => rentColour(c, today));
test("grace period colours", () => {
  expect(col("2026-12-14", 0)).toEqual(["notpaid", "notpaid", "pending"]);
  expect(col("2026-12-14", 300000)).toEqual(["paid", "paid", "pending"]);
  expect(col("2026-12-14", 600000)).toEqual(["paid", "paid", "paid", "ahead"]);
  expect(col("2026-10-31", 0)).toEqual(["pending"]);
  expect(col("2026-11-01", 0)).toEqual(["notpaid", "pending"]);
});
test("4 month rent and since text", () => {
  expect(col("2027-01-15", 0, { ...r, start: "2026-09-01", count: 4 })).toEqual(["notpaid", "pending"]);
  expect(redOn(charges({ ...r, start: "2026-09-01", count: 4 }, "2027-01-15", 0)[1])).toBe("2027-02-01");
  expect(sinceText("2026-10-01", "2026-12-14")).toBe("2 months 13 days");
});
