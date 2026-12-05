import test from "node:test";
import assert from "node:assert/strict";
import {
  getVenueSeatingPlan,
  getSeatSection,
  getSeatPricingBreakdown,
  getTakenSeats,
} from "./seats";

test("Plays use semi-circular amphitheatre seating with 3 tiered sections and 32 seats", () => {
  const plan = getVenueSeatingPlan({
    id: 3,
    title: "Hamlet - Live Theatre",
    category: "Plays",
  });

  assert.equal(plan.hasSeats, true);
  assert.equal(plan.layout, "semicircle");
  assert.equal(plan.stageLabel, "THRUST STAGE");
  assert.equal(plan.sections.length, 3);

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
  assert.equal(getSeatSection(plan, "C10")?.id, "circle");
  assert.equal(getSeatSection(plan, "D4")?.id, "box");
});

test("Tiered pricing calculates accurately across semi-circle play tiers", () => {
  const plan = getVenueSeatingPlan({ category: "Plays" });
  const breakdown = getSeatPricingBreakdown(plan, ["A1", "C1", "D4"], 40);

  // Classic (1.0 * 40 = 40) + Prime (1.25 * 40 = 50) + VIP Box (1.55 * 40 = 62) = 152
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

test("getTakenSeats collects only confirmed bookings for the matching event and showtime", () => {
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
