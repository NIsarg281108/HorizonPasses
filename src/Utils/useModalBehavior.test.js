import test from "node:test";
import assert from "node:assert/strict";
import { parseEventDateTime } from "./useModalBehavior";

test("parseEventDateTime parses 24-hour times accurately", () => {
  const dt = parseEventDateTime("2026-07-15", "18:30");
  assert.equal(Number.isNaN(dt.getTime()), false);
  assert.equal(dt.getHours(), 18);
  assert.equal(dt.getMinutes(), 30);
});

test("parseEventDateTime parses 12-hour AM/PM times accurately", () => {
  const pm = parseEventDateTime("2026-07-15", "7:45 PM");
  assert.equal(pm.getHours(), 19);
  assert.equal(pm.getMinutes(), 45);

  const midnight = parseEventDateTime("2026-07-15", "12:15 AM");
  assert.equal(midnight.getHours(), 0);
  assert.equal(midnight.getMinutes(), 15);
});

test("parseEventDateTime never throws on missing or malformed inputs", () => {
  const missingTime = parseEventDateTime("2026-07-15", undefined);
  assert.equal(Number.isNaN(missingTime.getTime()), false);
  assert.equal(missingTime.getHours(), 19);

  const badDate = parseEventDateTime("not-a-date", "Check-in anytime");
  assert.equal(Number.isNaN(badDate.getTime()), false);
});
