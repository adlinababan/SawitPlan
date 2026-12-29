import { expect, test } from "vitest";
import {
  apply,
  book,
  balance,
  gaps,
  project,
  schema,
  day,
  Entry,
} from "../app/ledger";
const d = "2026-12-29",
  b = book(true, d);
const transfer: Entry = {
  ...b.items[0],
  id: "transfer",
  type: "Transfer",
  value: 200000,
};
test("H3 • finds the day 3 family shortfall before harvest", () => {
  const base = project(b, d, 5),
    est = project(b, d, 5, true);
  expect(gaps(base)).toEqual([
    { side: "Keluarga", date: "2026-12-31", value: 200000 },
  ]);
  expect(est[4].p).toEqual([2300000, -200000]);
  expect(base[4].p).toEqual([300000, -200000]);
  expect(balance(b)).toEqual([1200000, 300000]);
});
test("IV.D • planned transfer avoids the shortfall without changing cash", () => {
  const next = { ...b, items: [...b.items, transfer] };
  expect(gaps(project(next, d, 5, true))).toEqual([]);
  expect(project(next, d, 5)[2].p).toEqual([100000, 0]);
  expect(balance(next)).toEqual(balance(b));
});
test("H2 • both transfer directions conserve cash and undo", () => {
  for (let i = 0; i < 100; i++) {
    const value = i * 255,
      after = apply([123456, 98765], { ...transfer, value });
    expect(after[0] + after[1]).toBe(222221);
    expect(apply(after, { ...transfer, value, side: "Keluarga" })).toEqual([
      123456, 98765,
    ]);
  }
});
test("settlement and cancellation do not double-count", () => {
  const x = structuredClone(b);
  x.items[0].status = "Aktual";
  expect(balance(x)[0]).toBe(300000);
  expect(project(x, d, 5)[2].p[0]).toBe(300000);
  x.items[0].status = "Batal";
  expect(project(x, d, 5)[2].p[0]).toBe(1200000);
});
test("exclude a receipt that is delayed or unchecked", () => {
  const x = structuredClone(b);
  x.items[4].date = day(d, 7);
  expect(project(x, d, 5, true)[4].p[0]).toBe(300000);
  x.items[4].include = false;
  expect(project(x, d, 9, true)[8].p[0]).toBe(300000);
});
test("reject invalid backup entries and duplicate ids", () => {
  expect(schema.safeParse({ ...b, items: [transfer, transfer] }).success).toBe(
    false,
  );
  for (const value of [-1, 0, 0.5])
    expect(
      schema.safeParse({ ...b, items: [{ ...transfer, value }] }).success,
    ).toBe(false);
});
test("same day receipts and outflows net before end-of-day warning", () => {
  const x = book(false, d);
  x.items = [
    { ...b.items[0], date: d },
    { ...b.items[4], date: d },
  ];
  expect(gaps(project(x, d, 5, true))).toEqual([]);
  expect(gaps(project(x, d, 5))[0].date).toBe(d);
});
