import { useParams, useNavigate, useLocation, Link } from "react-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Heart,
  Share2,
  CalendarPlus,
  MapPin,
  Calendar,
  Clock,
  Ticket,
  Star,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Wand2,
  ArrowLeft,
  Minus,
  Plus,
  Play,
  Film,
} from "lucide-react";
import { useEvents } from "../Context/EventContext";
import { useAuth } from "../Context/AuthContext";
import { useBookings } from "../Context/BookingContext";
import { useReviews } from "../Context/ReviewContext";
import { useWishlist } from "../Context/WishlistContext";
import SocialShare from "../Components/Common/SocialShare";
import Recommendations from "../Components/Common/Recommendations";
import CalendarIntegration from "../Components/Common/CalendarIntegration";
import PriceChart from "../Components/Common/PriceChart";
import SeatMap from "../Components/Common/SeatMap";
import PhotoAttribution from "../Components/Common/PhotoAttribution";
import {
  getVenueSeatingPlan,
  getTakenSeats,
  getSeatPricingBreakdown,
} from "../Utils/seats";
import {
  getEventImages,
  hasBuiltInMovieMediaForEvent,
  getMovieTrailer,
  handleImageError,
} from "../Data/eventImages";
import { useDynamicMoviePoster } from "../Services/moviePosterService";

const MAX_SEATS = 10;

const CATEGORY_ROUTE_MAP = {
  Movies: "/movies",
  Plays: "/plays",
  Shows: "/shows",
  Activities: "/activities",
  "Resorts & Hotels": "/resorts",
};

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { state } = useEvents();
  const { user } = useAuth();
  const { state: bookingState, fetchTakenSeats } = useBookings();
  const { addReview, getReviewsForEvent, getAverageRating } = useReviews();
  const { wishlist, toggleWishlist } = useWishlist();

  const event = useMemo(
    () => state.events.find((e) => String(e.id) === id),
    [state.events, id],
  );
  const pendingBooking =
    location.state?.bookingData &&
    String(location.state.bookingData.eventId) === String(id)
      ? location.state.bookingData
      : null;

  const [quantity, setQuantity] = useState(() => pendingBooking?.quantity ?? 1);
  const [selectedSeats, setSelectedSeats] = useState(
    () => pendingBooking?.seats ?? [],
  );
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewNotice, setReviewNotice] = useState(null);
  const [bookingError, setBookingError] = useState("");
  const [seatAvailabilityRetry, setSeatAvailabilityRetry] = useState(0);
  const [seatAvailabilityResult, setSeatAvailabilityResult] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [activeImage, setActiveImage] = useState(0);
  const [playingTrailerFor, setPlayingTrailerFor] = useState(null);
  const [mediaOrientations, setMediaOrientations] = useState({});

  const isWished = wishlist.includes(event?.id);

  const seatingPlan = useMemo(() => getVenueSeatingPlan(event), [event]);
  const tierOptions =
    event?.roomTypes ||
    seatingPlan.tierOptions || ["Standard", "Premium", "VIP"];
  const [tier, setTier] = useState(
    () => pendingBooking?.tier || tierOptions[0] || "",
  );
  const [selectedTime, setSelectedTime] = useState(
    () => pendingBooking?.time || event?.showtimes?.[0] || event?.time || "",
  );

  const activeTier = tierOptions.includes(tier) ? tier : tierOptions[0] || "";
  const activeTime = event?.showtimes?.includes(selectedTime)
    ? selectedTime
    : event?.showtimes?.[0] || event?.time || "";

  const usesSeatMap = seatingPlan.hasSeats;
  const usesSectionPricing = seatingPlan.usesSectionPricing;
  const seatAvailabilityKey = `${event?.id ?? ""}|${event?.date ?? ""}|${activeTime}|${seatAvailabilityRetry}`;
  const isRemoteSeatMap = Boolean(usesSeatMap && event?.backendManaged);
  const hasSeatAvailabilityResult =
    seatAvailabilityResult?.key === seatAvailabilityKey;
  const seatAvailabilityLoading =
    isRemoteSeatMap &&
    (!hasSeatAvailabilityResult || seatAvailabilityResult.status === "loading");
  const seatAvailabilityError =
    isRemoteSeatMap &&
    hasSeatAvailabilityResult &&
    seatAvailabilityResult.status === "error"
      ? seatAvailabilityResult.error
      : "";
  const serverTakenSeats = useMemo(
    () =>
      isRemoteSeatMap &&
      hasSeatAvailabilityResult &&
      seatAvailabilityResult.status === "loaded"
        ? seatAvailabilityResult.seats
        : [],
    [hasSeatAvailabilityResult, isRemoteSeatMap, seatAvailabilityResult],
  );
  const isMovie = event?.category === "Movies";
  const trailer = useMemo(() => getMovieTrailer(event), [event]);
  const isTrailerPlaying = playingTrailerFor === event?.id;
  const dynamicMovieMedia = useDynamicMoviePoster(event, {
    enabled:
      isMovie &&
      (!event?.backendManaged ||
        (!event?.imageUrl && !hasBuiltInMovieMediaForEvent(event))),
  });
  const images = useMemo(
    () => (event ? getEventImages(event, dynamicMovieMedia) : null),
    [event, dynamicMovieMedia],
  );
  const safeActiveImage =
    images && activeImage < images.gallery.length ? activeImage : 0;
  const activeMediaUrl = images
    ? images.gallery[safeActiveImage] || images.main
    : "";
  const detectedOrientation = mediaOrientations[activeMediaUrl];
  const isPosterView =
    isMovie &&
    (detectedOrientation
      ? detectedOrientation === "portrait"
      : safeActiveImage === 0 || activeMediaUrl.includes("/w780/"));

  const localTakenSeats = useMemo(
    () => getTakenSeats(bookingState.bookings, event?.id, activeTime),
    [bookingState.bookings, event?.id, activeTime],
  );
  const takenSeats = useMemo(
    () =>
      new Set([
        ...serverTakenSeats,
        ...(!event?.backendManaged ? localTakenSeats : []),
      ]),
    [event?.backendManaged, localTakenSeats, serverTakenSeats],
  );

  useEffect(() => {
    let cancelled = false;
    if (!isRemoteSeatMap) return undefined;

    Promise.resolve()
      .then(() => {
        if (!event.date || !activeTime) {
          throw new Error("Show date or time is unavailable.");
        }
        return fetchTakenSeats(event.id, event.date, activeTime);
      })
      .then((seats) => {
        if (!cancelled) {
          setSeatAvailabilityResult({
            key: seatAvailabilityKey,
            status: "loaded",
            seats,
          });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setSeatAvailabilityResult({
            key: seatAvailabilityKey,
            status: "error",
            error: `Could not check current seat availability: ${error.message}`,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeTime,
    event?.date,
    event?.id,
    fetchTakenSeats,
    isRemoteSeatMap,
    seatAvailabilityKey,
  ]);

  const effectiveQuantity = usesSeatMap ? selectedSeats.length : quantity;

  const seatPricing = useMemo(
    () =>
      usesSectionPricing
        ? getSeatPricingBreakdown(seatingPlan, selectedSeats, event?.price || 0)
        : null,
    [usesSectionPricing, seatingPlan, selectedSeats, event?.price],
  );

  const toggleSeat = useCallback(
    (seat) => {
      setBookingError("");
      if (seatAvailabilityLoading || seatAvailabilityError) return;
      if (takenSeats.has(seat)) return;

      if (selectedSeats.includes(seat)) {
        setSelectedSeats((prev) => prev.filter((s) => s !== seat));
        return;
      }
      if (selectedSeats.length >= MAX_SEATS) {
        setBookingError(`You can select up to ${MAX_SEATS} seats per booking.`);
        return;
      }
      setSelectedSeats((prev) => [...prev, seat]);
    },
    [seatAvailabilityError, seatAvailabilityLoading, takenSeats, selectedSeats],
  );

  if (!event && state.loading) {
    return (
      <div className="hp-empty-panel" role="status">
        Loading event...
      </div>
    );
  }

  if (!event) {
    return (
      <div className="hp-empty-panel">
        <AlertCircle size={32} strokeWidth={1.5} className="hp-empty-icon" />
        <h3>Listing not found</h3>
        <p className="text-muted">
          This event may have been removed or the link is outdated.
        </p>
        <Link to="/" className="btn btn-primary mt-2">
          Back to Discover
        </Link>
      </div>
    );
  }

  const getMultiplier = (selectedTier) => {
    if (seatingPlan.tierDetails?.[selectedTier]) {
      return seatingPlan.tierDetails[selectedTier].multiplier;
    }
    if (event.roomTypes) {
      if (
        selectedTier === "Suite" ||
        selectedTier === "Royal Suite" ||
        selectedTier === "Villa"
      )
        return 2;
      if (
        selectedTier === "Deluxe" ||
        selectedTier === "Deluxe Room" ||
        selectedTier === "Ocean View"
      )
        return 1.5;
      return 1;
    }
    if (selectedTier === "Premium" || selectedTier === "Fan Pit") return 1.45;
    if (selectedTier === "VIP" || selectedTier === "VIP Deck") return 2;
    return 1;
  };

  const getGroupDiscount = (qty) => {
    if (qty >= 7) return 0.15;
    if (qty >= 5) return 0.1;
    if (qty >= 4) return 0.05;
    return 0;
  };

  const basePrice = usesSectionPricing
    ? effectiveQuantity > 0
      ? seatPricing.subtotal
      : 0
    : event.price * effectiveQuantity * getMultiplier(activeTier);
  const groupDiscount = basePrice * getGroupDiscount(effectiveQuantity);
  const totalPrice = basePrice - groupDiscount;

  const selectShowtime = (time) => {
    setBookingError("");
    setSelectedTime(time);
    setSelectedSeats([]);
  };

  const handleBookNow = async () => {
    setBookingError("");
    if (effectiveQuantity === 0) {
      setBookingError(
        usesSeatMap
          ? "Select at least one seat to continue."
          : "Choose at least 1 ticket to continue.",
      );
      return;
    }
    if (effectiveQuantity > 10) {
      setBookingError(
        "For group bookings larger than 10 tickets, please contact support.",
      );
      return;
    }
    if (effectiveQuantity > event.availableTickets) {
      setBookingError(`Only ${event.availableTickets} tickets remain.`);
      return;
    }
    if (usesSeatMap && event.backendManaged) {
      setSeatAvailabilityResult({
        key: seatAvailabilityKey,
        status: "loading",
      });
      try {
        const latestTakenSeats = new Set(
          await fetchTakenSeats(event.id, event.date, activeTime),
        );
        setSeatAvailabilityResult({
          key: seatAvailabilityKey,
          status: "loaded",
          seats: [...latestTakenSeats],
        });
        const newlyTakenSeats = selectedSeats.filter((seat) =>
          latestTakenSeats.has(seat),
        );
        if (newlyTakenSeats.length > 0) {
          setSelectedSeats((prev) =>
            prev.filter((seat) => !latestTakenSeats.has(seat)),
          );
          setBookingError(
            `Seat(s) ${newlyTakenSeats.join(", ")} were just taken. Please choose other seats.`,
          );
          return;
        }
      } catch (error) {
        const message = `Could not verify seat availability: ${error.message}`;
        setSeatAvailabilityResult({
          key: seatAvailabilityKey,
          status: "error",
          error: message,
        });
        setBookingError(message);
        return;
      }
    }
    if (selectedSeats.some((seat) => takenSeats.has(seat))) {
      setBookingError("Some selected seats were just taken. Please pick again.");
      setSelectedSeats(selectedSeats.filter((seat) => !takenSeats.has(seat)));
      return;
    }

    const resolvedTier = usesSectionPricing
      ? seatPricing?.tierLabel || "Classic"
      : activeTier;

    const bookingData = {
      eventId: event.id,
      title: event.title,
      category: event.category,
      description: event.description,
      venue: event.venue,
      date: event.date,
      time: activeTime || event.time,
      tier: resolvedTier,
      quantity: effectiveQuantity,
      totalPrice,
      imageUrl: images.main,
      imagePhotographerName: event.imagePhotographerName,
      imagePhotographerUrl: event.imagePhotographerUrl,
      imageSourceUrl: event.imageSourceUrl,
      isGroupBooking: effectiveQuantity > 3,
      ...(usesSeatMap ? { seats: [...selectedSeats] } : {}),
    };

    if (!user) {
      navigate("/login", { state: { bookingData } });
      return;
    }

    navigate("/checkout", { state: { bookingData } });
  };

  const hasBooked = bookingState.bookings.some(
    (b) =>
      b.userId === user?.id &&
      b.eventId === event.id &&
      b.status === "confirmed",
  );

  const eventReviews = getReviewsForEvent(event.id);
  const avgRating = getAverageRating(event.id);
  const categoryRoute = CATEGORY_ROUTE_MAP[event.category] || "/";

  const handleSubmitReview = (e) => {
    e.preventDefault();
    setReviewNotice(null);
    if (reviewRating < 1) {
      setReviewNotice({ type: "err", text: "Please select a star rating first." });
      return;
    }
    if (!user?.id) {
      setReviewNotice({ type: "err", text: "Please sign in to post a review." });
      return;
    }
    addReview(event.id, user.id, reviewRating, reviewComment.trim(), user.name);
    setReviewRating(0);
    setReviewComment("");
    setReviewNotice({
      type: "ok",
      text: "Review published and queued for quality scoring.",
    });
  };

  return (
    <div className="event-details-page hp-event-details">
      {/* Clean Top Breadcrumb + Utility Actions */}
      <div className="hp-details-topbar">
        <nav className="hp-breadcrumb" aria-label="Breadcrumb">
          <Link to={categoryRoute} className="hp-breadcrumb-link">
            <ArrowLeft size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>{event.category}</span>
          </Link>
          <span className="hp-breadcrumb-sep" aria-hidden="true">/</span>
          <span className="hp-breadcrumb-current">{event.title}</span>
        </nav>

        <div className="hp-details-actions">
          <button
            type="button"
            className={`hp-action-chip ${isWished ? "is-active" : ""}`}
            onClick={() => toggleWishlist(event.id)}
          >
            <Heart
              size={15}
              strokeWidth={1.8}
              fill={isWished ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>{isWished ? "Saved" : "Save"}</span>
          </button>
          <button
            type="button"
            className="hp-action-chip"
            onClick={() => setShowShareModal(true)}
          >
            <Share2 size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Share</span>
          </button>
          <button
            type="button"
            className="hp-action-chip"
            onClick={() => setShowCalendarModal(true)}
          >
            <CalendarPlus size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Calendar</span>
          </button>
          {user?.role === "admin" && (
            <Link
              to={`/studio?eventId=${encodeURIComponent(event.id)}`}
              className="hp-action-chip"
            >
              <Wand2 size={15} strokeWidth={1.8} aria-hidden="true" />
              <span>Remix Poster</span>
            </Link>
          )}
        </div>
      </div>

      {/* Main Split: Editorial Details (Left) + Contiguous Sticky Booking Module (Right) */}
      <div className="event-details-content hp-details-grid">
        <div className="event-main hp-details-main">
          {/* Editorial Gallery (Original Poster Proportions for Movies, Widescreen for Stills) */}
          <div className="hp-gallery">
            <div
              className={`hp-gallery-stage ${
                isPosterView ? "is-poster-stage" : isMovie ? "is-still-stage" : ""
              }`}
            >
              <img
                src={activeMediaUrl}
                alt={event.title}
                className={`hp-gallery-hero-img ${
                  isPosterView ? "is-poster-img" : ""
                }`}
                referrerPolicy="no-referrer"
                onLoad={(e) => {
                  const { naturalWidth, naturalHeight } = e.currentTarget;
                  if (naturalWidth && naturalHeight && activeMediaUrl) {
                    const nextOrientation =
                      naturalHeight > naturalWidth ? "portrait" : "landscape";
                    setMediaOrientations((prev) =>
                      prev[activeMediaUrl] === nextOrientation
                        ? prev
                        : { ...prev, [activeMediaUrl]: nextOrientation },
                    );
                  }
                }}
                onError={(e) =>
                  handleImageError(e, event.title, event.category)
                }
              />
              {safeActiveImage === 0 && (
                <PhotoAttribution event={event} overlay />
              )}
            </div>
            {images.gallery.length > 1 && (
              <div className="hp-gallery-thumbs">
                {images.gallery.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    className={`hp-gallery-thumb ${
                      safeActiveImage === idx ? "active" : ""
                    } ${isMovie && idx === 0 ? "is-poster-thumb" : ""}`}
                    onClick={() => setActiveImage(idx)}
                    aria-label={`View photo ${idx + 1} of ${event.title}`}
                  >
                    <img
                      src={src}
                      alt={`${event.title} view ${idx + 1}`}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) =>
                        handleImageError(e, event.title, event.category)
                      }
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Official Movie Trailer (Preserves Original 16:9 Widescreen Orientation) */}
          {isMovie && trailer && (
            <section
              className="event-info-card hp-details-card hp-trailer-card"
              aria-label="Official Movie Trailer"
            >
              <div className="hp-trailer-head">
                <div className="hp-trailer-title-group">
                  <Film size={16} strokeWidth={1.9} aria-hidden="true" />
                  <div>
                    <span className="hp-section-kicker">Official Preview</span>
                    <h3 className="hp-trailer-heading">{trailer.label}</h3>
                  </div>
                </div>
                <span className="hp-trailer-studio">{trailer.studio}</span>
              </div>

              <div className="hp-trailer-frame">
                {isTrailerPlaying ? (
                  <iframe
                    src={trailer.autoplayUrl}
                    title={trailer.label}
                    className="hp-trailer-iframe"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                ) : (
                  <button
                    type="button"
                    className="hp-trailer-poster-btn"
                    onClick={() => setPlayingTrailerFor(event.id)}
                    aria-label={`Play ${trailer.label}`}
                  >
                    <img
                      src={images.gallery[1] || images.main}
                      alt={`${event.title} trailer preview`}
                      className="hp-trailer-preview-img"
                      referrerPolicy="no-referrer"
                      onError={(e) =>
                        handleImageError(e, event.title, event.category)
                      }
                    />
                    <span className="hp-trailer-scrim" aria-hidden="true" />
                    <span className="hp-trailer-play-btn" aria-hidden="true">
                      <Play size={26} fill="currentColor" strokeWidth={1.5} />
                    </span>
                    <span className="hp-trailer-caption">
                      Play Official HD Trailer · 16:9 Widescreen
                    </span>
                  </button>
                )}
              </div>
            </section>
          )}

          {/* Overview & Quick Facts */}
          <section className="event-info-card hp-details-card">
            <div className="hp-details-kicker">
              <span>{event.category}</span>
              <span aria-hidden="true">·</span>
              <span className="hp-inline-rating hp-tabular">
                <Star size={13} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
                {avgRating > 0 ? avgRating.toFixed(1) : "New"}
              </span>
              <span aria-hidden="true">·</span>
              <span className="hp-tabular">
                {event.availableTickets} left
              </span>
            </div>

            <h1 className="event-title hp-details-title">{event.title}</h1>
            <p className="event-description hp-details-desc">
              {event.description}
            </p>

            <div className="hp-facts-grid">
              <div className="hp-fact-item">
                <span className="hp-fact-icon" aria-hidden="true">
                  <MapPin size={17} strokeWidth={1.8} />
                </span>
                <div>
                  <span className="hp-fact-label">Venue</span>
                  <strong className="hp-fact-value">{event.venue}</strong>
                </div>
              </div>
              <div className="hp-fact-item">
                <span className="hp-fact-icon" aria-hidden="true">
                  <Calendar size={17} strokeWidth={1.8} />
                </span>
                <div>
                  <span className="hp-fact-label">Date</span>
                  <strong className="hp-fact-value hp-tabular">{event.date}</strong>
                </div>
              </div>
              <div className="hp-fact-item">
                <span className="hp-fact-icon" aria-hidden="true">
                  <Clock size={17} strokeWidth={1.8} />
                </span>
                <div>
                  <span className="hp-fact-label">Time</span>
                  <strong className="hp-fact-value hp-tabular">
                    {activeTime || event.time}
                  </strong>
                </div>
              </div>
              <div className="hp-fact-item">
                <span className="hp-fact-icon" aria-hidden="true">
                  <Ticket size={17} strokeWidth={1.8} />
                </span>
                <div>
                  <span className="hp-fact-label">Availability</span>
                  <strong className="hp-fact-value hp-tabular">
                    {event.availableTickets} of {event.totalTickets} remaining
                  </strong>
                </div>
              </div>
            </div>

            {event.facilities && event.facilities.length > 0 && (
              <div className="hp-amenities-block">
                <h4 className="hp-subheading">Included amenities</h4>
                <p className="hp-amenities-inline">
                  {event.facilities.join("  ·  ")}
                </p>
              </div>
            )}
          </section>

          {/* Price Trend Chart */}
          <section className="event-info-card hp-details-card">
            <PriceChart event={event} />
          </section>

          {/* Community Reviews */}
          <section className="reviews-section hp-details-card">
            <div className="hp-reviews-head">
              <h3>Guest reviews ({eventReviews.length})</h3>
              {avgRating > 0 && (
                <span className="hp-inline-rating hp-tabular">
                  <Star size={15} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
                  <strong>{avgRating.toFixed(1)}</strong> / 5
                </span>
              )}
            </div>

            {(hasBooked || user) && (
              <div className="add-review-card hp-review-composer">
                <h4>Share your experience</h4>
                <form onSubmit={handleSubmitReview}>
                  <div className="rating-input">
                    <label>Your rating</label>
                    <div className="star-rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={`hp-star-btn ${star <= reviewRating ? "active" : ""}`}
                          onClick={() => setReviewRating(star)}
                          aria-label={`Rate ${star} out of 5 stars`}
                        >
                          <Star
                            size={20}
                            strokeWidth={1.7}
                            fill={star <= reviewRating ? "currentColor" : "none"}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    className="form-control"
                    placeholder="Tell fellow guests about the seating, acoustics, atmosphere, or hospitality..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    rows="3"
                  />
                  {reviewNotice && (
                    <p
                      className={`hp-inline-notice ${
                        reviewNotice.type === "err" ? "is-error" : "is-success"
                      }`}
                    >
                      {reviewNotice.type === "err" ? (
                        <AlertCircle size={14} />
                      ) : (
                        <CheckCircle2 size={14} />
                      )}
                      <span>{reviewNotice.text}</span>
                    </p>
                  )}
                  <button type="submit" className="btn btn-primary mt-2">
                    Submit review
                  </button>
                </form>
              </div>
            )}

            <div className="reviews-list">
              {eventReviews.length === 0 ? (
                <div className="no-reviews">
                  <p className="text-muted mb-0">
                    No reviews yet. Be the first guest to share your thoughts.
                  </p>
                </div>
              ) : (
                eventReviews.map((review) => (
                  <article key={review.id} className="review-card hp-review-item">
                    <div className="review-header">
                      <div className="hp-review-author">
                        <strong>{review.authorName || `Guest ${review.userId}`}</strong>
                        {review.status === "featured" && (
                          <span className="hp-featured-note">
                            <Sparkles size={12} aria-hidden="true" />
                            Featured review
                          </span>
                        )}
                      </div>
                      <div className="hp-review-stars hp-tabular" aria-label={`${review.rating} out of 5 stars`}>
                        <Star size={13} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
                        <span>{review.rating}.0</span>
                      </div>
                    </div>
                    {review.comment && (
                      <p className="review-comment">{review.comment}</p>
                    )}
                    <small className="review-date">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </small>
                  </article>
                ))
              )}
            </div>
          </section>
        </div>

        {/* Independently Scrollable Right-Hand Booking Module with Pinned Book Footer */}
        <aside className="event-sidebar hp-sticky-booking">
          <div className="booking-card hp-booking-module">
            <div className="booking-header hp-booking-head">
              <div>
                <span className="hp-booking-eyebrow">Reserve your spot</span>
                <h3>{event.roomTypes ? "Select stay" : "Select tickets"}</h3>
              </div>
              <div className="price-display hp-tabular">
                <span className="price-amount">₹{event.price}</span>
                <span className="price-unit">
                  {event.category === "Resorts & Hotels" ? "/night" : "/ticket"}
                </span>
              </div>
            </div>

            <div className="booking-form hp-booking-scroll-body">
              {event.showtimes && (
                <div className="form-group">
                  <label>1. Choose showtime</label>
                  <div className="time-options">
                    {event.showtimes.map((time) => (
                      <button
                        key={time}
                        type="button"
                        className={`time-option hp-tabular ${activeTime === time ? "active" : ""}`}
                        onClick={() => selectShowtime(time)}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {!usesSectionPricing && (
                <div className="form-group">
                  <label>
                    {event.showtimes ? "2. " : "1. "}
                    {event.roomTypes
                      ? "Room type"
                      : seatingPlan.isStandingConcert
                        ? "Standing pass tier"
                        : "Ticket tier"}
                  </label>
                  <div className="tier-options">
                    {tierOptions.map((option) => (
                      <button
                        key={option}
                        type="button"
                        className={`tier-option ${activeTier === option ? "active" : ""}`}
                        onClick={() => setTier(option)}
                      >
                        <span>{option}</span>
                        <span className="tier-multiplier hp-tabular">
                          ₹{(event.price * getMultiplier(option)).toFixed(0)}
                        </span>
                      </button>
                    ))}
                  </div>
                  {seatingPlan.tierDetails?.[activeTier]?.note && (
                    <p className="text-muted small mt-1 mb-0">
                      {seatingPlan.tierDetails[activeTier].note}
                    </p>
                  )}
                </div>
              )}

              {seatingPlan.isStandingConcert && (
                <div className="hp-standing-note">
                  <strong>General Admission · Standing Event</strong>
                  <p className="mb-0">{seatingPlan.standingNote}</p>
                </div>
              )}

              {usesSeatMap ? (
                <div className="form-group">
                  <div className="hp-seatmap-head">
                    <label className="mb-0">
                      {event.showtimes ? "2. " : "1. "}Pick seats (up to{" "}
                      {MAX_SEATS})
                    </label>
                    <span className="hp-seatmap-sub">
                      {seatingPlan.venueLabel}
                    </span>
                  </div>

                  {/* Scannable Sightline & Comfort Rate Strip */}
                  {usesSectionPricing && (
                    <div className="hp-tier-rate-strip hp-tabular">
                      {seatingPlan.sections.map((section) => (
                        <div key={section.id} className="hp-tier-rate-item">
                          <span className="hp-tier-rate-name">
                            {section.tier}
                          </span>
                          <strong className="hp-tier-rate-price">
                            ₹{(event.price * (section.multiplier ?? 1)).toFixed(2)}
                          </strong>
                        </div>
                      ))}
                    </div>
                  )}

                  <SeatMap
                    seatingPlan={seatingPlan}
                    basePrice={event.price}
                    takenSeats={takenSeats}
                    selectedSeats={selectedSeats}
                    onToggleSeat={toggleSeat}
                    selectionDisabled={
                      seatAvailabilityLoading || Boolean(seatAvailabilityError)
                    }
                  />
                  {seatAvailabilityLoading && (
                    <p className="text-muted small mt-2 mb-0" role="status">
                      Checking current seat availability...
                    </p>
                  )}
                  {seatAvailabilityError && (
                    <div className="hp-inline-notice is-error mt-2" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      <span>{seatAvailabilityError}</span>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary ms-auto"
                        onClick={() =>
                          setSeatAvailabilityRetry((retry) => retry + 1)
                        }
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  <p className="text-muted small mt-2 mb-0">
                    Selected:{" "}
                    <strong className="hp-tabular">
                      {selectedSeats.length
                        ? selectedSeats.join(", ")
                        : "none yet"}
                    </strong>
                  </p>
                </div>
              ) : (
                <div className="form-group">
                  <label>
                    {event.showtimes ? "3. " : "2. "}
                    {event.roomTypes
                      ? "Nights / Guests"
                      : seatingPlan.isStandingConcert
                        ? "Standing Passes"
                        : "Quantity"}
                  </label>
                  <div className="quantity-selector">
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      aria-label="Decrease quantity"
                    >
                      <Minus size={15} />
                    </button>
                    <span className="qty-value hp-tabular">{quantity}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      onClick={() => setQuantity(Math.min(10, quantity + 1))}
                      aria-label="Increase quantity"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>
              )}

              {effectiveQuantity > 3 && (
                <div className="group-discount-badge hp-tabular">
                  Group savings applied:{" "}
                  {effectiveQuantity >= 7
                    ? "15% off"
                    : effectiveQuantity >= 5
                      ? "10% off"
                      : "5% off"}
                </div>
              )}
            </div>

            {/* Pinned Bottom Summary & CTA — Always Visible While Scrolling Seats */}
            <div className="hp-booking-foot">
              <div className="booking-summary hp-tabular">
                {usesSectionPricing ? (
                  seatPricing?.tierCounts?.length > 0 ? (
                    seatPricing.tierCounts.map((t) => (
                      <div key={t.tier} className="summary-row">
                        <span>
                          {t.count}× {t.tier} (₹{t.unitPrice.toFixed(2)})
                        </span>
                        <span>₹{t.subtotal.toFixed(2)}</span>
                      </div>
                    ))
                  ) : (
                    <div className="summary-row">
                      <span>Select seats to calculate total</span>
                      <span>₹0.00</span>
                    </div>
                  )
                ) : (
                  <div className="summary-row">
                    <span>
                      ₹{event.price} × {getMultiplier(activeTier)} ({activeTier}) ×{" "}
                      {effectiveQuantity}
                    </span>
                    <span>₹{basePrice.toFixed(2)}</span>
                  </div>
                )}
                {effectiveQuantity > 3 && (
                  <div className="summary-row discount">
                    <span>Group discount</span>
                    <span className="discount-amount">
                      −₹{groupDiscount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="summary-row total">
                  <strong>Total</strong>
                  <strong className="total-price">
                    ₹{totalPrice.toFixed(2)}
                  </strong>
                </div>
              </div>

              {bookingError && (
                <div className="hp-inline-notice is-error" role="alert">
                  <AlertCircle size={15} aria-hidden="true" />
                  <span>{bookingError}</span>
                </div>
              )}

              <button
                type="button"
                className="btn btn-book-now btn-lg w-100"
                onClick={handleBookNow}
                disabled={
                  event.availableTickets === 0 ||
                  (usesSeatMap && effectiveQuantity === 0) ||
                  seatAvailabilityLoading ||
                  Boolean(seatAvailabilityError)
                }
              >
                {event.availableTickets === 0
                  ? "Sold out"
                  : usesSeatMap && effectiveQuantity === 0
                    ? "Select seats to book"
                    : user
                      ? `Book now · ₹${totalPrice.toFixed(2)}`
                      : `Log in to book · ₹${totalPrice.toFixed(2)}`}
              </button>

              {event.availableTickets < 10 && event.availableTickets > 0 && (
                <p className="hp-scarcity-note hp-tabular">
                  <AlertCircle size={14} aria-hidden="true" />
                  Only {event.availableTickets} remaining
                </p>
              )}
            </div>
          </div>
        </aside>
      </div>

      <Recommendations currentEventId={event.id} limit={4} />

      {showShareModal && (
        <SocialShare event={event} onClose={() => setShowShareModal(false)} />
      )}

      {showCalendarModal && (
        <CalendarIntegration
          event={event}
          onClose={() => setShowCalendarModal(false)}
        />
      )}
    </div>
  );
}

export default EventDetails;
