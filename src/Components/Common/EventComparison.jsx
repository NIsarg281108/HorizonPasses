import { createPortal } from "react-dom";
import { Link } from "react-router";
import { useWishlist } from "../../Context/WishlistContext";
import { useReviews } from "../../Context/ReviewContext";
import { getEventImages, handleImageError } from "../../Data/eventImages";
import { useModalBehavior } from "../../Utils/useModalBehavior";

function EventComparison({ events, onClose }) {
  const { toggleWishlist, wishlist } = useWishlist();
  const { getAverageRating } = useReviews();

  const safeEvents = Array.isArray(events) ? events : [];
  useModalBehavior(onClose, { disabled: safeEvents.length === 0 });

  if (safeEvents.length === 0) {
    return null;
  }

  const formatPrice = (price, category) =>
    category === "Resorts & Hotels" ? `₹${price}/night` : `₹${price}`;

  const renderStars = (eventId) => {
    const raw = Number(getAverageRating(eventId)) || 0;
    const clamped = Math.max(0, Math.min(5, raw));
    const filled = Math.round(clamped);
    return {
      stars: "★".repeat(filled) + "☆".repeat(5 - filled),
      score: clamped.toFixed(1),
    };
  };

  return createPortal(
    <div
      className="comparison-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-compare-modal-title"
      onClick={onClose}
    >
      <div className="comparison-modal" onClick={(e) => e.stopPropagation()}>
        <div className="comparison-header">
          <h3 id="hp-compare-modal-title">📊 Compare Events</h3>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close comparison dialog"
          >
            ×
          </button>
        </div>

        <div
          className="comparison-table"
          style={{ "--compare-cols": safeEvents.length }}
        >
          <div className="comparison-row header">
            <div className="comparison-label">Feature</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                <img
                  src={getEventImages(event).main}
                  alt={event.title}
                  className="event-thumb"
                  onError={handleImageError}
                />
                <span className="event-title-compare">{event.title}</span>
              </div>
            ))}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Category</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                <span className="category-badge-small">{event.category}</span>
              </div>
            ))}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Price</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                <strong>{formatPrice(event.price, event.category)}</strong>
              </div>
            ))}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Rating</div>
            {safeEvents.map((event) => {
              const { stars, score } = renderStars(event.id);
              return (
                <div key={event.id} className="comparison-value">
                  <div className="rating-compare">
                    <span className="stars">{stars}</span>
                    <span className="rating-score">({score})</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Venue</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                {event.venue}
              </div>
            ))}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Date</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                {event.date}
              </div>
            ))}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Time</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                {event.time || "—"}
              </div>
            ))}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Availability</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                <span
                  className={`availability-badge ${event.availableTickets < 10 ? "low" : "good"}`}
                >
                  {event.availableTickets} tickets
                </span>
              </div>
            ))}
          </div>

          <div className="comparison-row">
            <div className="comparison-label">Facilities</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                {Array.isArray(event.facilities) && event.facilities.length > 0 ? (
                  <div className="facilities-compare">
                    {event.facilities.slice(0, 3).map((facility, idx) => (
                      <span key={idx} className="facility-tag-small">
                        {facility}
                      </span>
                    ))}
                    {event.facilities.length > 3 && (
                      <span className="more-facilities">
                        +{event.facilities.length - 3}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-muted">N/A</span>
                )}
              </div>
            ))}
          </div>

          <div className="comparison-row actions">
            <div className="comparison-label">Actions</div>
            {safeEvents.map((event) => (
              <div key={event.id} className="comparison-value">
                <div className="action-buttons">
                  <button
                    type="button"
                    className="btn btn-compare-wishlist"
                    onClick={() => toggleWishlist(event.id)}
                  >
                    {wishlist.includes(event.id) ? "❤️ Saved" : "🤍 Save"}
                  </button>
                  <Link
                    to={`/event/${event.id}`}
                    className="btn btn-compare-view"
                    onClick={onClose}
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="comparison-footer">
          <p className="text-muted mb-0">
            💡 Tip: Click on any event to view full details and make a booking.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default EventComparison;
