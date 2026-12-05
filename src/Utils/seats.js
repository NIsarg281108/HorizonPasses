// Realistic tiered venue seating plans for Movies, Plays, and Seated Club Shows.
// Standing concerts & festivals use standing zones (no assigned seat grid).

export const SEAT_ROWS = ["A", "B", "C", "D"];
export const SEATS_PER_ROW = 8;

const CONCERT_PATTERN =
  /\b(concert|tour|tribute|live in concert|festival|stadium|arena)\b/i;

export function isStandingConcert(event) {
  if (!event) return false;
  if (event.category !== "Shows") return false;
  const text = `${event.title || ""} ${event.description || ""} ${event.venue || ""}`;
  return CONCERT_PATTERN.test(text);
}

/**
 * Returns a venue-appropriate seating plan with sightline, acoustic, and comfort tiers:
 * - Movies: 3 tiered cinema sections (Classic Front, Prime Center, VIP Recliners)
 *   separated by clear horizontal walkways and vertical aisles.
 * - Plays: 3 structured auditorium tiers (Orchestra Stalls, Prime Dress Circle, Royal Box)
 *   separated by center & side aisles.
 * - Seated Shows (Comedy / Cabaret): 2 intimate club sections (Front Cabaret Tables & Main Club Floor).
 * - Standing Concerts & Festivals: hasSeats = false; uses standing pass zones + quantity stepper.
 * - Activities & Resorts: hasSeats = false.
 */
export function getVenueSeatingPlan(event) {
  if (!event) {
    return {
      hasSeats: false,
      isStandingConcert: false,
      usesSectionPricing: false,
      sections: [],
    };
  }

  if (isStandingConcert(event)) {
    return {
      hasSeats: false,
      isStandingConcert: true,
      usesSectionPricing: false,
      standingNote:
        "General admission standing arena — no assigned seat numbers. Pick your standing pass zone and quantity below.",
      tierOptions: ["General Admission Standing", "Fan Pit", "VIP Deck"],
      tierDetails: {
        "General Admission Standing": {
          multiplier: 1.0,
          note: "Main floor standing access",
        },
        "Fan Pit": {
          multiplier: 1.45,
          note: "Front-of-stage barrier access",
        },
        "VIP Deck": {
          multiplier: 2.0,
          note: "Elevated viewing deck + lounge bar",
        },
      },
      sections: [],
    };
  }

  if (event.category === "Movies") {
    return {
      hasSeats: true,
      isStandingConcert: false,
      usesSectionPricing: true,
      stageLabel: "IMAX CURVED SCREEN",
      venueLabel: "3 Sightline Tiers · Center & Side Aisles",
      sections: [
        {
          id: "classic",
          name: "Front · Classic",
          tier: "Classic",
          multiplier: 1.0,
          note: "Close to screen · standard cinema seats",
          rows: [{ label: "A", blocks: [[1, 2, 3], [4, 5, 6]] }],
        },
        {
          id: "prime",
          name: "Center · Prime View",
          tier: "Prime",
          multiplier: 1.25,
          note: "Balanced sightlines & Dolby sound sweet spot",
          rows: [
            { label: "B", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] },
            { label: "C", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] },
          ],
        },
        {
          id: "recliner",
          name: "Back · VIP Recliners",
          tier: "Recliner",
          multiplier: 1.55,
          note: "Extra legroom & motorized leather loungers",
          rows: [{ label: "D", blocks: [[1, 2], [3, 4], [5, 6]] }],
        },
      ],
    };
  }

  if (event.category === "Plays") {
    return {
      hasSeats: true,
      layout: "semicircle",
      isStandingConcert: false,
      usesSectionPricing: true,
      stageLabel: "THRUST STAGE",
      venueLabel: "Semi-Circular Amphitheatre · Orchestra, Dress Circle & Royal Box",
      sections: [
        {
          id: "stalls",
          name: "Orchestra Stalls",
          tier: "Classic",
          multiplier: 1.0,
          note: "Front inner arc closest to the stage",
          rows: [{ label: "A", blocks: [[1, 2, 3], [4, 5, 6]] }],
        },
        {
          id: "circle",
          name: "Prime Dress Circle",
          tier: "Prime",
          multiplier: 1.25,
          note: "Curved elevated sightlines & ideal acoustics",
          rows: [
            { label: "B", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] },
            { label: "C", blocks: [[1, 2, 3], [4, 5, 6, 7], [8, 9, 10]] },
          ],
        },
        {
          id: "box",
          name: "Royal Box · Balcony",
          tier: "VIP Box",
          multiplier: 1.55,
          note: "Outer grand semi-circle with panoramic stage view",
          rows: [{ label: "D", blocks: [[1, 2], [3, 4, 5, 6], [7, 8]] }],
        },
      ],
    };
  }

  if (event.category === "Shows") {
    // Non-concert seated shows (Standup Comedy, Cabaret, Club Performances)
    return {
      hasSeats: true,
      isStandingConcert: false,
      usesSectionPricing: true,
      stageLabel: "CLUB STAGE",
      venueLabel: "Front Cabaret Tables & Main Club Floor",
      sections: [
        {
          id: "cabaret",
          name: "Front Cabaret Tables",
          tier: "Prime Table",
          multiplier: 1.35,
          note: "Intimate front-row cocktail tables",
          rows: [{ label: "A", blocks: [[1, 2], [3, 4], [5, 6]] }],
        },
        {
          id: "floor",
          name: "Main Club Floor",
          tier: "Classic",
          multiplier: 1.0,
          note: "Clear raised sightlines across the room",
          rows: [
            { label: "B", blocks: [[1, 2, 3], [4, 5, 6]] },
            { label: "C", blocks: [[1, 2, 3], [4, 5, 6]] },
          ],
        },
      ],
    };
  }

  return {
    hasSeats: false,
    isStandingConcert: false,
    usesSectionPricing: false,
    sections: [],
  };
}

/**
 * Looks up the section metadata for a seat code like "B4".
 */
export function getSeatSection(seatingPlan, seatCode) {
  if (!seatingPlan?.sections?.length || !seatCode) return null;
  const rowLabel = seatCode.charAt(0).toUpperCase();
  return (
    seatingPlan.sections.find((sec) =>
      sec.rows.some((r) => r.label === rowLabel),
    ) || null
  );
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

  const countsByTier = new Map();
  let subtotal = 0;

  selectedSeats.forEach((seat) => {
    const sec = getSeatSection(seatingPlan, seat);
    const tierName = sec?.tier || "Classic";
    const mult = sec?.multiplier ?? 1.0;
    const seatPrice = unitBase * mult;
    subtotal += seatPrice;

    const existing = countsByTier.get(tierName) || {
      tier: tierName,
      count: 0,
      unitPrice: seatPrice,
      subtotal: 0,
    };
    existing.count += 1;
    existing.subtotal += seatPrice;
    countsByTier.set(tierName, existing);
  });

  const tierCounts = Array.from(countsByTier.values());
  const tierLabel =
    tierCounts.length === 1
      ? tierCounts[0].tier
      : tierCounts.map((t) => `${t.count}× ${t.tier}`).join(" · ");

  return { subtotal, tierLabel, tierCounts };
}

// Returns a Set of seat codes already booked for this event and showtime
export function getTakenSeats(bookings, eventId, time) {
  const taken = new Set();
  if (!eventId) return taken;

  bookings.forEach((booking) => {
    if (
      booking.eventId === eventId &&
      booking.time === time &&
      booking.status === "confirmed" &&
      Array.isArray(booking.seats)
    ) {
      booking.seats.forEach((seat) => taken.add(seat));
    }
  });

  return taken;
}