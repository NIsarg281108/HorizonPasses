import test from "node:test";
import assert from "node:assert/strict";
import {
  getVenueSeatingPlan,
  getSeatSection,
  getSeatPricingBreakdown,
  getTakenSeats,
  buildSemicircleLayout,
  isVipSeatingSection,
} from "./seats";

test("Plays use immutable semi-circular amphitheatre plan with 3 tiered sections and 32 seats", () => {
  const plan = getVenueSeatingPlan({
    id: 3,
    title: "Hamlet - Live Theatre",
    category: "Plays",
  });

  assert.equal(plan.hasSeats, true);
  assert.equal(plan.layout, "semicircle");
  assert.equal(plan.stageLabel, "THRUST STAGE");
  assert.equal(plan.sections.length, 3);
  assert.equal(
    plan,
    getVenueSeatingPlan({ id: 4, title: "Macbeth", category: "Plays" }),
  );

  const totalSeats = plan.sections.reduce(
    (sum, sec) =>
      sum +
      sec.rows.reduce(
        (rowSum, row) =>
          rowSum + row.blocks.reduce((bSum, b) => bSum + b.length, 0),
        0,
      ),
    0,
  );
  assert.equal(totalSeats, 32);

  assert.equal(getSeatSection(plan, "A1")?.id, "stalls");
  assert.equal(getSeatSection(plan, "c10")?.id, "circle");
  assert.equal(getSeatSection(plan, "D4")?.id, "box");
  assert.equal(getSeatSection(plan, "Z9"), null);
});

test("buildSemicircleLayout computes symmetric arc coordinates, tilts, and VIP flags", () => {
  const plan = getVenueSeatingPlan({ category: "Plays" });
  const rows = buildSemicircleLayout(plan, 45);

  assert.equal(rows.length, 4);
  assert.deepEqual(
    rows.map((r) => r.seats.length),
    [6, 8, 10, 8],
  );
  assert.equal(rows[0].seats[0].seat, "A1");
  assert.equal(rows[0].seats[0].secPrice, "45.00");
  assert.equal(rows[0].seats[0].isVipSection, false);
  assert.equal(rows[3].seats[0].isVipSection, true);
  assert.equal(rows[3].seats[0].secPrice, "69.75");
  assert.match(rows[0].seats[0].leftPct, /%$/);
  assert.match(rows[0].seats[0].topPct, /%$/);
  assert.deepEqual(buildSemicircleLayout(null, 45), []);
});

test("isVipSeatingSection identifies VIP tiers consistently", () => {
  assert.equal(isVipSeatingSection("box"), true);
  assert.equal(isVipSeatingSection("recliner"), true);
  assert.equal(isVipSeatingSection("cabaret"), true);
  assert.equal(isVipSeatingSection("stalls"), false);
});

test("Tiered pricing calculates accurately across semi-circle play tiers", () => {
  const plan = getVenueSeatingPlan({ category: "Plays" });
  const breakdown = getSeatPricingBreakdown(plan, ["A1", "C1", "D4"], 40);

  assert.equal(breakdown.subtotal, 152);
  assert.equal(breakdown.tierCounts.length, 3);
});

test("Movies retain tiered cinema rows without semicircle layout", () => {
  const plan = getVenueSeatingPlan({
    id: 1,
    title: "Dune: Part Two",
    category: "Movies",
  });

  assert.equal(plan.hasSeats, true);
  assert.equal(plan.layout, undefined);
  assert.equal(plan.stageLabel, "IMAX CURVED SCREEN");
});

test("Standing concerts disable assigned seats", () => {
  const plan = getVenueSeatingPlan({
    id: 9,
    title: "Neon Horizon Live in Concert",
    category: "Shows",
  });

  assert.equal(plan.hasSeats, false);
  assert.equal(plan.isStandingConcert, true);
});

test("getTakenSeats handles invalid input and filters confirmed bookings", () => {
  assert.equal(getTakenSeats(null, 3, "7:00 PM").size, 0);

  const taken = getTakenSeats(
    [
      { eventId: 3, time: "7:00 PM", status: "confirmed", seats: ["A1", "C10"] },
      { eventId: 3, time: "7:00 PM", status: "cancelled", seats: ["B2"] },
      { eventId: 3, time: "9:30 PM", status: "confirmed", seats: ["D4"] },
    ],
    3,
    "7:00 PM",
  );

  assert.deepEqual([...taken].sort(), ["A1", "C10"]);
});
