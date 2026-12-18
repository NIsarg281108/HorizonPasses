import { useWishlist } from "../Context/WishlistContext";
import { useEvents } from "../Context/EventContext";
import { useReviews } from "../Context/ReviewContext";
import { Link } from "react-router";
import PhotoAttribution from "../Components/Common/PhotoAttribution";
import { Heart, BarChart3, Star, MapPin, Calendar, Trash2 } from "lucide-react";
import EventComparison from "../Components/Common/EventComparison";
import { getEventImages, handleImageError } from "../Data/eventImages";
import { useState } from "react";

function Wishlist() {
  const { wishlist, toggleWishlist } = useWishlist();
  const { state } = useEvents();
  const { getAverageRating } = useReviews();
  const [showComparison, setShowComparison] = useState(false);
  const [selectedForComparison, setSelectedForComparison] = useState([]);

  const wishlistEvents = state.events.filter((event) =>
    wishlist.includes(event.id),
  );

  const handleRemoveFromWishlist = (e, eventId) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(eventId);
  };

  return (
    <div className="wishlist-page">
      <div className="wishlist-header hp-page-header">
        <div className="wishlist-title-section">
          <span className="wishlist-icon hp-page-icon" aria-hidden="true">
            <Heart size={24} strokeWidth={1.7} />
          </span>
          <div>
            <h1 className="wishlist-title hp-page-title">Saved Wishlist</h1>
            <p className="wishlist-subtitle hp-tabular">
              {wishlistEvents.length}{" "}
              {wishlistEvents.length === 1 ? "experience" : "experiences"} saved
            </p>
          </div>
        </div>
      </div>

      {wishlistEvents.length === 0 ? (
        <div className="empty-wishlist hp-empty-panel">
          <Heart size={32} strokeWidth={1.5} className="hp-empty-icon" />
          <h3>Your wishlist is empty</h3>
          <p className="text-muted mb-4">
            Save films, performances, and resorts as you browse to compare and
            book later.
          </p>
          <Link to="/movies" className="btn btn-primary">
            Explore Collection
          </Link>
        </div>
      ) : (
        <>
          <div className="wishlist-actions">
            <div className="wishlist-summary">
              <span className="summary-item hp-tabular">
                <strong>{wishlistEvents.length}</strong> saved
              </span>
              <span className="summary-item hp-tabular">
                <strong>
                  ₹
                  {wishlistEvents
                    .reduce((sum, event) => sum + event.price, 0)
                    .toFixed(2)}
                </strong>{" "}
                total value
              </span>
            </div>
            {wishlistEvents.length >= 2 && (
              <button
                type="button"
                className="btn btn-compare hp-btn-inline-icon"
                onClick={() => {
                  setSelectedForComparison(wishlistEvents.slice(0, 4));
                  setShowComparison(true);
                }}
              >
                <BarChart3 size={16} strokeWidth={1.8} />
                <span>Compare Events</span>
              </button>
            )}
          </div>

          <div className="wishlist-grid">
            {wishlistEvents.map((event) => (
              <div key={event.id} className="wishlist-item">
                <div className="wishlist-item-content">
                  <Link
                    to={`/event/${event.id}`}
                    className="wishlist-item-link"
                  >
                    <img
                      src={getEventImages(event).main}
                      alt={event.title}
                      className="wishlist-item-image"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) =>
                        handleImageError(e, event.title, event.category)
                      }
                    />
                    <div className="wishlist-item-details">
                      <span className="wishlist-item-category">
                        {event.category}
                      </span>
                      <h4 className="wishlist-item-title">{event.title}</h4>
                      <p className="wishlist-item-venue hp-inline-meta">
                        <MapPin size={13} strokeWidth={1.8} />
                        <span>{event.venue}</span>
                      </p>
                      <div className="wishlist-item-meta hp-tabular">
                        <span className="wishlist-item-date hp-inline-meta">
                          <Calendar size={13} strokeWidth={1.8} />
                          <span>
                            {event.date}
                            {event.time ? ` · ${event.time}` : ""}
                          </span>
                        </span>
                      </div>
                      <div className="wishlist-item-rating hp-tabular">
                        <Star
                          size={14}
                          strokeWidth={1.8}
                          fill="currentColor"
                          className="hp-star-icon"
                        />
                        <span className="rating-score">
                          {getAverageRating(event.id).toFixed(1)}
                        </span>
                      </div>
                      <div className="wishlist-item-price hp-tabular">
                        <span className="price-amount">₹{event.price}</span>
                        {event.category === "Resorts & Hotels" && (
                          <span className="price-unit">/night</span>
                        )}
                      </div>
                    </div>
                  </Link>
                  <PhotoAttribution event={event} />
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm wishlist-remove-btn hp-btn-inline-icon"
                    onClick={(e) => handleRemoveFromWishlist(e, event.id)}
                  >
                    <Trash2 size={14} strokeWidth={1.8} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {showComparison && (
        <EventComparison
          events={selectedForComparison}
          onClose={() => setShowComparison(false)}
        />
      )}
    </div>
  );
}

export default Wishlist;
