import { Link } from "react-router";
import { motion } from "motion/react";
import { MapPin, Calendar, Star, Heart, Ticket } from "lucide-react";
import { useWishlist } from "../../Context/WishlistContext";
import { useReviews } from "../../Context/ReviewContext";
import ProgressiveImage from "./ProgressiveImage";
import PhotoAttribution from "./PhotoAttribution";
import {
  getEventImages,
  hasBuiltInMovieMedia,
  hasBuiltInMovieMediaForEvent,
} from "../../Data/eventImages";
import { useDynamicMoviePoster } from "../../Services/moviePosterService";

function EventCard({ event }) {
  const { wishlist, toggleWishlist } = useWishlist();
  const { getAverageRating } = useReviews();

  const needsDynamicPoster =
    event.category === "Movies" &&
    (event.backendManaged
      ? !event.imageUrl && !hasBuiltInMovieMediaForEvent(event)
      : !hasBuiltInMovieMedia(event.id) && !event.customCover);
  const dynamicMedia = useDynamicMoviePoster(event, {
    enabled: needsDynamicPoster,
  });

  const resolvedImageUrl =
    needsDynamicPoster && dynamicMedia.posterUrl
      ? dynamicMedia.posterUrl
      : event.imageUrl || getEventImages(event).main;

  const isWished = wishlist.includes(event.id);
  const avgRating = getAverageRating(event.id);
  const isResort = event.category === "Resorts & Hotels";
  const isSoldOut = event.availableTickets === 0;
  const isLimited = !isSoldOut && event.availableTickets < 20;

  return (
    <motion.article
      className={`hp-card event-card ${
        isResort ? "hp-card-landscape" : "hp-card-poster"
      }`}
      whileHover={{ y: -6 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
    >
      <div className="hp-card-media">
        <ProgressiveImage
          src={resolvedImageUrl}
          alt={event.title}
          category={event.category}
          className="hp-card-img"
        />
        <div className="hp-card-scrim" aria-hidden="true" />

        {/* Top Row: VIP/Resort or Status Tag + Wishlist Toggle */}
        <div className="hp-card-top-bar">
          {isResort ? (
            <span className="hp-card-badge hp-badge-vip">VIP Stay</span>
          ) : isSoldOut ? (
            <span className="hp-card-badge hp-badge-sold">Sold out</span>
          ) : isLimited ? (
            <span className="hp-card-badge hp-badge-limited">Few seats left</span>
          ) : (
            <span />
          )}

          <button
            type="button"
            className={`hp-wish-btn ${isWished ? "is-active" : ""}`}
            onClick={() => toggleWishlist(event.id)}
            aria-label={isWished ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={isWished}
          >
            <Heart
              size={16}
              strokeWidth={1.9}
              fill={isWished ? "currentColor" : "none"}
            />
          </button>
        </div>

        {/* Floating Subtle Rating Badge */}
        <div className="hp-card-rating-float hp-tabular">
          <Star size={12} strokeWidth={2} fill="currentColor" aria-hidden="true" />
          <span>{avgRating.toFixed(1)}</span>
        </div>
        <PhotoAttribution event={event} overlay />
      </div>

      <div className="hp-card-body">
        <div className="hp-card-kicker">
          <span>{event.category}</span>
          {event.time && (
            <>
              <span aria-hidden="true">·</span>
              <span className="hp-tabular">{event.time}</span>
            </>
          )}
        </div>

        <h3 className="hp-card-title">
          <Link to={`/event/${event.id}`} className="hp-card-title-link">
            {event.title}
          </Link>
        </h3>

        <div className="hp-card-meta-list">
          <p className="hp-card-meta">
            <MapPin size={13} strokeWidth={1.8} aria-hidden="true" />
            <span>{event.venue}</span>
          </p>
          <p className="hp-card-meta hp-tabular">
            <Calendar size={13} strokeWidth={1.8} aria-hidden="true" />
            <span>{event.date}</span>
          </p>
        </div>

        <div className="hp-card-footer">
          <div className="hp-card-price-block">
            <span className="hp-card-price hp-tabular">
              ₹{event.price}
              {isResort && <small>/night</small>}
            </span>
          </div>

          <Link to={`/event/${event.id}`} className="hp-card-cta">
            <Ticket size={14} strokeWidth={2} aria-hidden="true" />
            <span>{isResort ? "Reserve" : "Book"}</span>
          </Link>
        </div>
      </div>
    </motion.article>
  );
}

export default EventCard;