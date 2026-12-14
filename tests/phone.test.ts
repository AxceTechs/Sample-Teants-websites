import { expect, test } from "vitest";
import { nameKey, phoneKey, showPhone } from "../lib/phone";
test("phone with country code", () => {
  expect(showPhone("677001122", "XAF")).toBe("+237677001122");
  expect(showPhone("6 77 00 11 22", "XAF")).toBe("+237677001122");
  expect(showPhone("237677001122", "XAF")).toBe("+237677001122");
  expect(showPhone("0803 123 4567", "NGN")).toBe("+2348031234567");
  expect(showPhone("+2348031234567", "XAF")).toBe("+2348031234567");
  expect(showPhone("00237677001122", "NGN")).toBe("+237677001122");
});
test("duplicate keys", () => {
  expect(phoneKey("+237 6 77 00 11 22")).toBe(phoneKey("0677001122"));
  expect(nameKey("  José  MBAH ")).toBe(nameKey("jose mbah"));
});
