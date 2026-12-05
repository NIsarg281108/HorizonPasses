// Realistic tiered venue seating plans, O(1) section lookups, and pure
// semi-circular amphitheatre geometry calculations.

const CONCERT_PATTERN =
  /\b(concert|tour|tribute|live in concert|festival|stadium|arena)\b/i;

const VIP_SECTION_IDS = new Set(["box", "recliner", "cabaret"]);

const DEG_TO_RAD = Math.PI / 180;

export const SEMICIRCLE_VIEWBOX = Object.freeze({
  width: 360,
  height: 316,
  cx: 180,
  cy: 24,
});

const SEMICIRCLE_ROW_GEOMETRY = Object.freeze({
  A: Object.freeze({ r: 102, seatStep: 17.5, aisleGap: 26 }),
  B: Object.freeze({ r: 146, seatStep: 12.2, aisleGap: 18 }),
  C: Object.freeze({ r: 190, seatStep: 9.6, aisleGap: 14.5 }),
  D: Object.freeze({ r: 258, seatStep: 8.4, aisleGap: 13.0 }),
});

const DEFAULT_ROW_GEOMETRY = Object.freeze({
  r: 160,
  seatStep: 12,
  aisleGap: 18,
});

const NO_SEAT_PLAN = Object.freeze({
  hasSeats: false,
  isStandingConcert: false,
  usesSectionPricing: false,
  sections: Object.freeze([]),
});

const STANDING_CONCERT_PLAN = Object.freeze({
  hasSeats: false,
  isStandingConcert: true,
  usesSectionPricing: false,
  standingNote:
    "General admission standing arena — no assigned seat numbers. Pick your standing pass zone and quantity below.",
  tierOptions: Object.freeze([
    "General Admission Standing",
    "Fan Pit",
    "VIP Deck",
  ]),
  tierDetails: Object.freeze({
    "General Admission Standing": Object.freeze({
      multiplier: 1.0,
      note: "Main floor standing access",
    }),
    "Fan Pit": Object.freeze({
      multiplier: 1.45,
      note: "Front-of-stage barrier access",
    }),
    "VIP Deck": Object.freeze({
      multiplier: 2.0,
      note: "Elevated viewing deck + lounge bar",
    }),
  }),
  sections: Object.freeze([]),
});

const MOVIES_PLAN = Object.freeze({
  hasSeats: true,
  isStandingConcert: false,
  usesSectionPricing: true,
  stageLabel: "IMAX CURVED SCREEN",
  venueLabel: "3 Sightline Tiers · Center & Side Aisles",
  sections: Object.freeze([
    Object.freeze({
      id: "classic",
      name: "Front · Classic",
      tier: "Classic",
      multiplier: 1.0,
      note: "Close to screen · standard cinema seats",
      rows: [{ label: "A", blocks: [[1, 2, 3], [4, 5, 6]] }],
    }),
    Object.freeze({
      id: "prime",
      name: "Center · Prime View",
      tier: "Prime",
      multiplier: 1.25,
      note: "Balanced sightlines & Dolby sound sweet spot",
      rows: [
        { label: "B", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] },
        { label: "C", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] },
      ],
    }),
    Object.freeze({
      id: "recliner",
      name: "Back · VIP Recliners",
      tier: "Recliner",
      multiplier: 1.55,
      note: "Extra legroom & motorized leather loungers",
      rows: [{ label: "D", blocks: [[1, 2], [3, 4], [5, 6]] }],
    }),
  ]),
});

const PLAYS_PLAN = Object.freeze({
  hasSeats: true,
  layout: "semicircle",
  isStandingConcert: false,
  usesSectionPricing: true,
  stageLabel: "THRUST STAGE",
  venueLabel: "Semi-Circular Amphitheatre · Orchestra, Dress Circle & Royal Box",
  sections: Object.freeze([
    Object.freeze({
      id: "stalls",
      name: "Orchestra Stalls",
      tier: "Classic",
      multiplier: 1.0,
      note: "Front inner arc closest to the stage",
      rows: [{ label: "A", blocks: [[1, 2, 3], [4, 5, 6]] }],
    }),
    Object.freeze({
      id: "circle",
      name: "Prime Dress Circle",
      tier: "Prime",
      multiplier: 1.25,
      note: "Curved elevated sightlines & ideal acoustics",
      rows: [
        { label: "B", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] },
        { label: "C", blocks: [[1, 2, 3], [4, 5, 6, 7], [8, 9, 10]] },
      ],
    }),
    Object.freeze({
      id: "box",
      name: "Royal Box · Balcony",
      tier: "VIP Box",
      multiplier: 1.55,
      note: "Outer grand semi-circle with panoramic stage view",
      rows: [{ label: "D", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] }],
    }),
  ]),
});

const SEATED_SHOWS_PLAN = Object.freeze({
  hasSeats: true,
  isStandingConcert: false,
  usesSectionPricing: true,
  stageLabel: "CLUB STAGE",
  venueLabel: "Front Cabaret Tables & Main Club Floor",
  sections: Object.freeze([
    Object.freeze({
      id: "cabaret",
      name: "Front Cabaret Tables",
      tier: "Prime Table",
      multiplier: 1.35,
      note: "Intimate front-row cocktail tables",
      rows: [{ label: "A", blocks: [[1, 2], [3, 4], [5, 6]] }],
    }),
    Object.freeze({
      id: "floor",
      name: "Main Club Floor",
      tier: "Classic",
      multiplier: 1.0,
      note: "Clear raised sightlines across the room",
      rows: [
        { label: "B", blocks: [[1, 2, 3], [4, 5, 6]] },
        { label: "C", blocks: [[1, 2, 3], [4, 5, 6]] },
      ],
    }),
  ]),
});

const CATEGORY_PLAN_MAP = Object.freeze({
  Movies: MOVIES_PLAN,
  Plays: PLAYS_PLAN,
  Shows: SEATED_SHOWS_PLAN,
});

// WeakMap prevents memory leaks if transient custom seating plans are passed.
const rowToSectionCache = new WeakMap();

function getRowToSectionIndex(seatingPlan) {
  let index = rowToSectionCache.get(seatingPlan);
  if (index) return index;

  index = new Map();
  for (const section of seatingPlan.sections) {
    for (const row of section.rows) {
      index.set(row.label.toUpperCase(), section);
    }
  }
  rowToSectionCache.set(seatingPlan, index);
  return index;
}

function polarToPercent(radius, angleDeg) {
  const rad = angleDeg * DEG_TO_RAD;
  const x = SEMICIRCLE_VIEWBOX.cx + radius * Math.cos(rad);
  const y = SEMICIRCLE_VIEWBOX.cy + radius * Math.sin(rad);
  return {
    leftPct: `${((x / SEMICIRCLE_VIEWBOX.width) * 100).toFixed(3)}%`,
    topPct: `${((y / SEMICIRCLE_VIEWBOX.height) * 100).toFixed(3)}%`,
  };
}

export function isVipSeatingSection(sectionId) {
  return VIP_SECTION_IDS.has(sectionId);
}

export function isStandingConcert(event) {
  if (!event || event.category !== "Shows") return false;
  const text = `${event.title || ""} ${event.description || ""} ${event.venue || ""}`;
  return CONCERT_PATTERN.test(text);
}

/**
 * Returns an immutable, venue-appropriate seating plan with sightline,
 * acoustic, and comfort tiers.
 */
export function getVenueSeatingPlan(event) {
  if (!event) return NO_SEAT_PLAN;
  if (isStandingConcert(event)) return STANDING_CONCERT_PLAN;
  return CATEGORY_PLAN_MAP[event.category] || NO_SEAT_PLAN;
}

/**
 * O(1) amortized lookup of section metadata for a seat code like "B4".
 */
export function getSeatSection(seatingPlan, seatCode) {
  if (!seatingPlan?.sections?.length || !seatCode) return null;
  const rowLabel = seatCode.charAt(0).toUpperCase();
  return getRowToSectionIndex(seatingPlan).get(rowLabel) || null;
}

/**
 * Computes itemized pricing for selected seats based on each seat's section tier.
 */
export function getSeatPricingBreakdown(seatingPlan, selectedSeats, basePrice) {
  const unitBase = Number(basePrice) || 0;
  if (!seatingPlan?.usesSectionPricing || !selectedSeats?.length) {
    return {
      subtotal: unitBase,
      tierLabel: seatingPlan?.sections?.[0]?.tier || "Standard",
      tierCounts: [],
    };
  }

  const rowIndex = getRowToSectionIndex(seatingPlan);
  const countsByTier = new Map();
  let subtotal = 0;

  for (const seat of selectedSeats) {
    const sec = seat ? rowIndex.get(seat.charAt(0).toUpperCase()) : null;
    const tierName = sec?.tier || "Classic";
    const seatPrice = unitBase * (sec?.multiplier ?? 1.0);
    subtotal += seatPrice;

    let entry = countsByTier.get(tierName);
    if (!entry) {
      entry = { tier: tierName, count: 0, unitPrice: seatPrice, subtotal: 0 };
      countsByTier.set(tierName, entry);
    }
    entry.count += 1;
    entry.subtotal += seatPrice;
  }

  const tierCounts = Array.from(countsByTier.values());
  const tierLabel =
    tierCounts.length === 1
      ? tierCounts[0].tier
      : tierCounts.map((t) => `${t.count}× ${t.tier}`).join(" · ");

  return { subtotal, tierLabel, tierCounts };
}

/**
 * Precomputes percentage coordinates and stage-facing tilt angles for every
 * row and seat in a semi-circular amphitheatre seating plan.
 */
export function buildSemicircleLayout(seatingPlan, basePrice) {
  if (!seatingPlan?.sections?.length) return [];

  const unitBase = Number(basePrice) || 0;
  const placedRows = [];

  for (const section of seatingPlan.sections) {
    const secPrice = (unitBase * (section.multiplier ?? 1)).toFixed(2);
    const isVipSection = isVipSeatingSection(section.id);

    for (const row of section.rows) {
      const geom = SEMICIRCLE_ROW_GEOMETRY[row.label] || DEFAULT_ROW_GEOMETRY;
      const { blocks } = row;

      let seatCount = 0;
      for (const block of blocks) seatCount += block.length;

      const aisleCount = Math.max(0, blocks.length - 1);
      const totalSpan =
        Math.max(0, seatCount - 1) * geom.seatStep +
        aisleCount * (geom.aisleGap - geom.seatStep);
      let angle = 90 + totalSpan / 2;

      const seats = [];
      const lastBlockIdx = blocks.length - 1;

      for (let bIdx = 0; bIdx <= lastBlockIdx; bIdx++) {
        const block = blocks[bIdx];
        const lastSeatIdx = block.length - 1;

        for (let sIdx = 0; sIdx <= lastSeatIdx; sIdx++) {
          const seatNum = block[sIdx];
          const tilt = angle - 90;
          const { leftPct, topPct } = polarToPercent(geom.r, angle);

          seats.push({
            seat: `${row.label}${seatNum}`,
            seatNum,
            leftPct,
            topPct,
            tiltCss: `${tilt.toFixed(1)}deg`,
            counterTiltCss: `rotate(${(-tilt).toFixed(1)}deg)`,
            sectionName: section.name,
            secPrice,
            isVipSection,
          });

          if (sIdx < lastSeatIdx) {
            angle -= geom.seatStep;
          } else if (bIdx < lastBlockIdx) {
            angle -= geom.aisleGap;
          }
        }
      }

      const tagOffset = Math.max(7.5, geom.seatStep * 0.72);
      const firstAngle = 90 + totalSpan / 2;
      const lastAngle = 90 - totalSpan / 2;

      placedRows.push({
        label: row.label,
        seats,
        leftTag: polarToPercent(geom.r, firstAngle + tagOffset),
        rightTag: polarToPercent(geom.r, lastAngle - tagOffset),
      });
    }
  }

  return placedRows;
}

/**
 * Returns a Set of seat codes already booked for this event and showtime.
 */
export function getTakenSeats(bookings, eventId, time) {
  const taken = new Set();
  if (!eventId || !Array.isArray(bookings)) return taken;

  for (const booking of bookings) {
    if (
      booking.eventId !== eventId ||
      booking.time !== time ||
      booking.status !== "confirmed" ||
      !Array.isArray(booking.seats)
    ) {
      continue;
    }
    for (const seat of booking.seats) {
      taken.add(seat);
    }
  }

  return taken;
}