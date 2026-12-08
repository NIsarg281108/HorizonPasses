import { memo, useMemo } from "react";
import {
  SEMICIRCLE_VIEWBOX,
  buildSemicircleLayout,
  isVipSeatingSection,
} from "../../Utils/seats";

const VIEWBOX_STR = `0 0 ${SEMICIRCLE_VIEWBOX.width} ${SEMICIRCLE_VIEWBOX.height}`;

function SemicircleArena({
  seatingPlan,
  basePrice,
  takenSeats,
  selectedSeatSet,
  onToggleSeat,
  selectionDisabled,
}) {
  const placedRows = useMemo(
    () => buildSemicircleLayout(seatingPlan, basePrice),
    [seatingPlan, basePrice],
  );

  return (
    <>
      <div
        className="hp-semicircle-arena"
        role="group"
        aria-label="Semi-circular theatre seating chart"
      >
        <svg
          className="hp-semicircle-svg"
          viewBox={VIEWBOX_STR}
          aria-hidden="true"
        >
          <path
            d="M 102 8 L 258 8 A 78 52 0 0 1 102 8 Z"
            className="hp-semicircle-stage-fill"
          />
          <path
            d="M 102 8 A 78 52 0 0 0 258 8"
            className="hp-semicircle-stage-rim"
          />
          <path
            d="M 77.2 93.3 A 124 124 0 0 0 282.8 93.3"
            className="hp-semicircle-arc-guide"
          />
          <path
            d="M 8.4 168 A 224 224 0 0 0 351.6 168"
            className="hp-semicircle-arc-guide is-balcony"
          />
        </svg>

        <div className="hp-semicircle-stage-label" aria-hidden="true">
          <span>{seatingPlan.stageLabel || "THRUST STAGE"}</span>
        </div>

        <span className="hp-semicircle-band-tag is-stalls" aria-hidden="true">
          Orchestra Stalls
        </span>
        <span className="hp-semicircle-band-tag is-balcony" aria-hidden="true">
          Royal Box · Balcony
        </span>

        {placedRows.map((row) => (
          <div key={row.label}>
            <span
              className="hp-semicircle-row-tag"
              style={{ left: row.leftTag.leftPct, top: row.leftTag.topPct }}
              aria-hidden="true"
            >
              {row.label}
            </span>
            <span
              className="hp-semicircle-row-tag"
              style={{ left: row.rightTag.leftPct, top: row.rightTag.topPct }}
              aria-hidden="true"
            >
              {row.label}
            </span>

            {row.seats.map((item) => {
              const isTaken = takenSeats.has(item.seat);
              const isSelected = selectedSeatSet.has(item.seat);
              return (
                <button
                  key={item.seat}
                  type="button"
                  className={`hp-seat-btn hp-semicircle-seat ${
                    item.isVipSection ? "is-vip" : ""
                  } ${isTaken ? "taken" : ""} ${isSelected ? "selected" : ""}`}
                  style={{
                    left: item.leftPct,
                    top: item.topPct,
                    "--seat-tilt": item.tiltCss,
                  }}
                  disabled={isTaken || selectionDisabled}
                  onClick={() => onToggleSeat(item.seat)}
                  aria-label={`Seat ${item.seat}, ${item.sectionName}, ₹${item.secPrice}${
                    isTaken ? ", unavailable" : ""
                  }`}
                  aria-pressed={isSelected}
                >
                  <span style={{ transform: item.counterTiltCss }}>
                    {item.seatNum}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="hp-semicircle-tier-legend">
        {seatingPlan.sections.map((section) => (
          <div key={section.id} className="hp-semicircle-tier-pill">
            <span
              className={`hp-tier-dot is-${section.id}`}
              aria-hidden="true"
            />
            <span>
              <strong>
                Row {section.rows.map((r) => r.label).join("–")}
              </strong>{" "}
              · {section.name}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function TieredGridArena({
  seatingPlan,
  basePrice,
  takenSeats,
  selectedSeatSet,
  onToggleSeat,
  selectionDisabled,
}) {
  return (
    <>
      <div className="hp-screen-arc" aria-hidden="true">
        <span>{seatingPlan.stageLabel || "SCREEN"}</span>
      </div>

      <div className="hp-seat-sections">
        {seatingPlan.sections.map((section, sectionIdx) => {
          const secPrice = (basePrice * (section.multiplier ?? 1)).toFixed(2);
          const isVipSection = isVipSeatingSection(section.id);

          return (
            <div key={section.id} className="hp-seat-section">
              {sectionIdx > 0 && (
                <div className="hp-aisle-walkway" aria-hidden="true">
                  <span>Walking aisle</span>
                </div>
              )}
              <div className="hp-seat-section-header">
                <span className="hp-seat-section-name">{section.name}</span>
                <span className="hp-seat-section-tier hp-tabular">
                  {section.tier} · ₹{secPrice}
                </span>
              </div>

              <div className="hp-seat-rows">
                {section.rows.map((row) => (
                  <div key={row.label} className="hp-seat-row">
                    <span className="hp-seat-row-label" aria-hidden="true">
                      {row.label}
                    </span>
                    <div className="hp-seat-blocks">
                      {row.blocks.map((block, blockIdx) => (
                        <div
                          key={`${row.label}-b${blockIdx}`}
                          className="hp-seat-block"
                        >
                          {block.map((seatNum) => {
                            const seat = `${row.label}${seatNum}`;
                            const isTaken = takenSeats.has(seat);
                            const isSelected = selectedSeatSet.has(seat);
                            return (
                              <button
                                key={seat}
                                type="button"
                                className={`hp-seat-btn ${
                                  isVipSection ? "is-vip" : ""
                                } ${isTaken ? "taken" : ""} ${
                                  isSelected ? "selected" : ""
                                }`}
                                disabled={isTaken || selectionDisabled}
                                onClick={() => onToggleSeat(seat)}
                                aria-label={`Seat ${seat}, ${section.name}, ₹${secPrice}${
                                  isTaken ? ", unavailable" : ""
                                }`}
                                aria-pressed={isSelected}
                              >
                                {seatNum}
                              </button>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                    <span
                      className="hp-seat-row-label hp-seat-row-label-end"
                      aria-hidden="true"
                    >
                      {row.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

const SeatMap = memo(function SeatMap({
  seatingPlan,
  basePrice,
  takenSeats,
  selectedSeats,
  onToggleSeat,
  selectionDisabled = false,
}) {
  const selectedSeatSet = useMemo(
    () => new Set(selectedSeats),
    [selectedSeats],
  );
  const isSemicircle = seatingPlan.layout === "semicircle";

  return (
    <div className="hp-theatre-scroll">
      <div className={`hp-theatre-shell ${isSemicircle ? "is-semicircle" : ""}`}>
        {isSemicircle ? (
          <SemicircleArena
            seatingPlan={seatingPlan}
            basePrice={basePrice}
            takenSeats={takenSeats}
            selectedSeatSet={selectedSeatSet}
            onToggleSeat={onToggleSeat}
            selectionDisabled={selectionDisabled}
          />
        ) : (
          <TieredGridArena
            seatingPlan={seatingPlan}
            basePrice={basePrice}
            takenSeats={takenSeats}
            selectedSeatSet={selectedSeatSet}
            onToggleSeat={onToggleSeat}
            selectionDisabled={selectionDisabled}
          />
        )}

        <div className="seat-legend hp-seat-legend">
          <span>
            <i className="seat-key available" /> Available
          </span>
          <span>
            <i className="seat-key selected" /> Selected
          </span>
          <span>
            <i className="seat-key taken" /> Unavailable
          </span>
        </div>
      </div>
    </div>
  );
});

export default SeatMap;
