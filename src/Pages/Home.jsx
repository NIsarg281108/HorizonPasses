import { Link, useNavigate } from "react-router";
import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  MapPin,
  Calendar,
  Search,
  Star,
  Ticket,
  Film,
  Theater,
  Compass,
  Mic2,
  Palmtree,
  ArrowRight,
  Flame,
  RotateCcw,
} from "lucide-react";
import { useAuth } from "../Context/AuthContext";
import { useEvents } from "../Context/EventContext";
import { useWishlist } from "../Context/WishlistContext";
import { useReviews } from "../Context/ReviewContext";
import EventCard from "../Components/Common/EventCard";
import PhotoAttribution from "../Components/Common/PhotoAttribution";
import { EDITORIAL_ASSETS, handleImageError } from "../Data/eventImages";

const CATEGORIES = [
  {
    name: "Movies",
    path: "/movies",
    icon: Film,
    match: "Movies",
    group: "Entertainment",
  },
  {
    name: "Plays",
    path: "/plays",
    icon: Theater,
    match: "Plays",
    group: "Entertainment",
  },
  {
    name: "Shows",
    path: "/shows",
    icon: Mic2,
    match: "Shows",
    group: "Entertainment",
  },
  {
    name: "Activities",
    path: "/activities",
    icon: Compass,
    match: "Activities",
    group: "Entertainment",
  },
  {
    name: "Resorts & Hotels",
    path: "/resorts",
    icon: Palmtree,
    match: "Resorts & Hotels",
    group: "Getaways",
  },
];

const HERO_PILLS = [
  { id: "all", label: "All Curated" },
  { id: "Movies", label: "Movies" },
  { id: "Shows", label: "Live Shows" },
  { id: "Plays", label: "Theatre" },
  { id: "Activities", label: "Activities" },
  { id: "Resorts & Hotels", label: "Resorts & Hotels" },
];

function Home() {
  const { user } = useAuth();
  const { state } = useEvents();
  const { wishlist } = useWishlist();
  const { getAverageRating } = useReviews();
  const navigate = useNavigate();

  const [heroIndex, setHeroIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [locationFilter, setLocationFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  // Spotlight candidates: prioritize mix of resorts + top-rated entertainment
  const spotlightEvents = useMemo(() => {
    const available = state.events.filter((event) => event.availableTickets > 0);
    const resorts = available.filter(
      (event) => event.category === "Resorts & Hotels",
    );
    const entertainment = available
      .filter((event) => event.category !== "Resorts & Hotels")
      .sort((a, b) => getAverageRating(b.id) - getAverageRating(a.id));

    const combined = [];
    if (resorts[0]) combined.push(resorts[0]);
    if (entertainment[0]) combined.push(entertainment[0]);
    if (entertainment[1]) combined.push(entertainment[1]);
    if (resorts[1]) combined.push(resorts[1]);
    return combined.length > 0 ? combined : available.slice(0, 4);
  }, [state.events, getAverageRating]);

  useEffect(() => {
    if (spotlightEvents.length <= 1) return undefined;
    const timer = setInterval(() => {
      setHeroIndex((i) => (i + 1) % spotlightEvents.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [spotlightEvents.length]);

  const activeSpotlight =
    spotlightEvents[heroIndex % Math.max(spotlightEvents.length, 1)] || null;

  // Mixed-aspect featured showcase reacting to hero quick-filter & category pills
  const featuredEvents = useMemo(() => {
    const query = locationFilter.trim().toLowerCase();

    const filtered = state.events
      .filter((event) => event.availableTickets > 0)
      .filter((event) =>
        selectedCategory === "all"
          ? true
          : event.category === selectedCategory,
      )
      .filter((event) => {
        if (!query) return true;
        return (
          event.venue.toLowerCase().includes(query) ||
          event.title.toLowerCase().includes(query) ||
          event.category.toLowerCase().includes(query)
        );
      })
      .filter((event) => {
        if (!dateFilter) return true;
        return event.date >= dateFilter;
      })
      .sort((a, b) => getAverageRating(b.id) - getAverageRating(a.id));

    if (selectedCategory === "all" && !query && !dateFilter) {
      // Curate balanced mixed-aspect set: 4 poster events + 2 wide resorts
      const posters = filtered
        .filter((e) => e.category !== "Resorts & Hotels")
        .slice(0, 4);
      const getaways = filtered
        .filter((e) => e.category === "Resorts & Hotels")
        .slice(0, 2);
      return [
        posters[0],
        posters[1],
        getaways[0],
        posters[2],
        posters[3],
        getaways[1],
      ].filter(Boolean);
    }

    return filtered.slice(0, 8);
  }, [
    state.events,
    selectedCategory,
    locationFilter,
    dateFilter,
    getAverageRating,
  ]);

  const trendingEvents = useMemo(
    () =>
      state.events
        .filter(
          (event) =>
            event.availableTickets > 0 &&
            event.availableTickets < event.totalTickets * 0.3,
        )
        .slice(0, 4),
    [state.events],
  );

  const countFor = (match) =>
    state.events.filter((event) => event.category === match).length;

  const handleQuickFilterSubmit = (e) => {
    e.preventDefault();
    const target = document.getElementById("hp-curated-grid");
    if (user && locationFilter.trim() && featuredEvents.length === 0) {
      navigate(`/search?q=${encodeURIComponent(locationFilter.trim())}`);
      return;
    }
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const resetQuickFilters = () => {
    setSelectedCategory("all");
    setLocationFilter("");
    setDateFilter("");
  };

  const hasActiveFilter =
    selectedCategory !== "all" || Boolean(locationFilter.trim()) || Boolean(dateFilter);

  return (
    <div className="hp-home">
      {/* Asymmetric Split Hero */}
      <section className="hp-hero" aria-label="Featured discovery">
        <motion.div
          className="hp-hero-left"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="hp-hero-eyebrow">
            Horizon Pass · Curated Culture & Boutique Stays
          </p>

          <h1 className="hp-hero-title">
            Book the show.{" "}
            <em className="hp-hero-title-accent">Stay the night.</em>
          </h1>

          <p className="hp-hero-subtitle">
            One editorial pass for opening-night cinema, live stage
            performances, intimate workshops, and handpicked coastal resorts.
          </p>

          {/* Location & Date Quick-Filter Bar */}
          <form
            className="hp-quick-filter"
            onSubmit={handleQuickFilterSubmit}
            role="search"
            aria-label="Quick filter events and getaways"
          >
            <label className="hp-qf-field">
              <MapPin size={16} strokeWidth={1.8} className="hp-qf-icon" />
              <span className="visually-hidden">Location or venue</span>
              <input
                type="text"
                className="hp-qf-input"
                placeholder="City, venue, or experience"
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
              />
            </label>

            <span className="hp-qf-divider" aria-hidden="true" />

            <label className="hp-qf-field hp-qf-date">
              <Calendar size={16} strokeWidth={1.8} className="hp-qf-icon" />
              <span className="visually-hidden">From date</span>
              <input
                type="date"
                className="hp-qf-input"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date"
              />
            </label>

            <button type="submit" className="hp-qf-submit">
              <Search size={16} strokeWidth={2} />
              <span>Explore</span>
            </button>
          </form>

          {/* Sliding Category Pills */}
          <div
            className="hp-category-pills"
            role="tablist"
            aria-label="Filter curated collection by category"
          >
            {HERO_PILLS.map((pill) => {
              const isSelected = selectedCategory === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`hp-pill-btn ${isSelected ? "is-active" : ""}`}
                  onClick={() => setSelectedCategory(pill.id)}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="hp-hero-pill-bg"
                      className="hp-pill-indicator"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                    />
                  )}
                  <span className="hp-pill-text">{pill.label}</span>
                </button>
              );
            })}
          </div>

          {/* Primary User/Guest Actions & Quiet Metrics */}
          <div className="hp-hero-footer">
            <div className="hp-hero-actions">
              {user ? (
                <>
                  <Link className="hp-btn-secondary" to="/profile">
                    <Ticket size={15} strokeWidth={1.8} />
                    <span>My Bookings</span>
                  </Link>
                  <Link className="hp-btn-ghost" to="/wishlist">
                    <span>
                      Wishlist{wishlist.length > 0 ? ` (${wishlist.length})` : ""}
                    </span>
                  </Link>
                </>
              ) : (
                <>
                  <Link className="hp-btn-secondary" to="/register">
                    <span>Create Free Pass</span>
                    <ArrowRight size={15} strokeWidth={1.8} />
                  </Link>
                  <Link className="hp-btn-ghost" to="/login">
                    Sign in
                  </Link>
                </>
              )}
            </div>

            <div className="hp-hero-metrics">
              <div className="hp-metric">
                <strong className="hp-tabular">{state.events.length}+</strong>
                <span>Curated listings</span>
              </div>
              <span className="hp-metric-sep" aria-hidden="true">
                ·
              </span>
              <div className="hp-metric">
                <strong className="hp-tabular">{CATEGORIES.length}</strong>
                <span>Collections</span>
              </div>
              <span className="hp-metric-sep" aria-hidden="true">
                ·
              </span>
              <div className="hp-metric">
                <strong>24/7</strong>
                <span>Concierge</span>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Featured Spotlight Card */}
        <motion.div
          className="hp-hero-right"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.52, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeSpotlight && (
            <div className="hp-spotlight-card">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeSpotlight.id}
                  className="hp-spotlight-stage"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="hp-spotlight-media">
                    <img
                      src={activeSpotlight.imageUrl}
                      alt={activeSpotlight.title}
                      className="hp-spotlight-img"
                      referrerPolicy="no-referrer"
                      onError={(e) =>
                        handleImageError(
                          e,
                          activeSpotlight.title,
                          activeSpotlight.category,
                        )
                      }
                    />
                    <div className="hp-spotlight-scrim" aria-hidden="true" />
                    <PhotoAttribution event={activeSpotlight} overlay />
                  </div>

                  {/* Subtle Floating Price & Rating Badges */}
                  <div className="hp-spotlight-badges">
                    <span className="hp-float-badge hp-float-rating hp-tabular">
                      <Star
                        size={13}
                        strokeWidth={2}
                        fill="currentColor"
                        aria-hidden="true"
                      />
                      <span>
                        {getAverageRating(activeSpotlight.id).toFixed(1)}
                      </span>
                    </span>
                    <span className="hp-float-badge hp-float-price hp-tabular">
                      ₹{activeSpotlight.price}
                      {activeSpotlight.category === "Resorts & Hotels"
                        ? "/night"
                        : ""}
                    </span>
                  </div>

                  {/* Spotlight Editorial Copy */}
                  <div className="hp-spotlight-body">
                    <div className="hp-spotlight-kicker">
                      <span
                        className={
                          activeSpotlight.category === "Resorts & Hotels"
                            ? "hp-vip-label"
                            : ""
                        }
                      >
                        {activeSpotlight.category === "Resorts & Hotels"
                          ? "VIP Getaway"
                          : activeSpotlight.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Editor’s Spotlight</span>
                    </div>

                    <h2 className="hp-spotlight-title">
                      {activeSpotlight.title}
                    </h2>

                    <div className="hp-spotlight-meta">
                      <span>
                        <MapPin size={14} strokeWidth={1.8} />
                        {activeSpotlight.venue}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        <Calendar size={14} strokeWidth={1.8} />
                        {activeSpotlight.date}
                      </span>
                    </div>

                    <div className="hp-spotlight-cta-row">
                      <Link
                        to={`/event/${activeSpotlight.id}`}
                        className="hp-btn-primary hp-spotlight-cta"
                      >
                        <Ticket size={15} strokeWidth={2} />
                        <span>
                          {activeSpotlight.category === "Resorts & Hotels"
                            ? "Reserve Stay"
                            : "Book Tickets"}
                        </span>
                      </Link>

                      <div
                        className="hp-spotlight-dots"
                        role="tablist"
                        aria-label="Spotlight slides"
                      >
                        {spotlightEvents.map((ev, idx) => (
                          <button
                            key={ev.id}
                            type="button"
                            role="tab"
                            aria-selected={idx === heroIndex}
                            aria-label={`Spotlight: ${ev.title}`}
                            className={`hp-dot-btn ${
                              idx === heroIndex ? "is-active" : ""
                            }`}
                            onClick={() => setHeroIndex(idx)}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </motion.div>
      </section>

      {/* Subtle Member Greeting Strip */}
      {user && (
        <div className="hp-member-strip">
          <div className="hp-member-strip-copy">
            <strong>Welcome back, {user.name}</strong>
            <span>
              {wishlist.length > 0
                ? `${wishlist.length} saved ${
                    wishlist.length === 1 ? "experience" : "experiences"
                  } waiting in your wishlist.`
                : "Your Horizon Pass is ready for tonight’s bookings and weekend stays."}
            </span>
          </div>
          <Link to="/profile" className="hp-text-link">
            <span>View Passes</span>
            <ArrowRight size={15} strokeWidth={1.8} />
          </Link>
        </div>
      )}

      {/* Mixed-Aspect Curated Grid */}
      <section className="hp-section" id="hp-curated-grid">
        <div className="hp-section-header">
          <div>
            <h2 className="hp-section-title">
              {selectedCategory === "all"
                ? "Curated Now"
                : selectedCategory}
            </h2>
            <p className="hp-section-subtitle">
              {selectedCategory === "Resorts & Hotels"
                ? "Architectural stays and coastal retreats ready for check-in."
                : "Vertical stage posters paired with wide getaway escapes."}
            </p>
          </div>

          <div className="hp-section-actions">
            {hasActiveFilter && (
              <button
                type="button"
                className="hp-btn-ghost hp-btn-sm"
                onClick={resetQuickFilters}
              >
                <RotateCcw size={14} strokeWidth={1.8} />
                <span>Reset</span>
              </button>
            )}
            <Link
              to={
                selectedCategory === "Resorts & Hotels" ? "/resorts" : "/movies"
              }
              className="hp-text-link"
            >
              <span>Browse all</span>
              <ArrowRight size={15} strokeWidth={1.8} />
            </Link>
          </div>
        </div>

        {featuredEvents.length === 0 ? (
          <div className="hp-empty-panel">
            <Search size={28} strokeWidth={1.5} className="hp-empty-icon" />
            <h3>No matching listings</h3>
            <p>
              Try clearing your date or venue filter to view all upcoming
              experiences and stays.
            </p>
            <button
              type="button"
              className="hp-btn-primary"
              onClick={resetQuickFilters}
            >
              Show all listings
            </button>
          </div>
        ) : (
          <div className="hp-mixed-grid">
            {featuredEvents.map((event) => (
              <div
                key={event.id}
                className={`hp-grid-slot ${
                  event.category === "Resorts & Hotels"
                    ? "hp-slot-wide"
                    : "hp-slot-poster"
                }`}
              >
                <EventCard event={event} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Collections Directory */}
      <section className="hp-section">
        <div className="hp-section-header">
          <div>
            <h2 className="hp-section-title">Explore by Collection</h2>
            <p className="hp-section-subtitle">
              Five curated verticals across entertainment and hospitality.
            </p>
          </div>
        </div>

        <div className="hp-collection-grid">
          {CATEGORIES.map((category) => {
            const Icon = category.icon;
            const thumb = EDITORIAL_ASSETS[category.match];
            return (
              <Link
                key={category.name}
                to={category.path}
                className="hp-collection-tile hp-collection-tile-photo"
              >
                <div className="hp-collection-thumb">
                  <img
                    src={thumb}
                    alt={category.name}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) =>
                      handleImageError(e, category.name, category.match)
                    }
                  />
                  <span className="hp-collection-thumb-icon" aria-hidden="true">
                    <Icon size={15} strokeWidth={1.9} />
                  </span>
                </div>
                <div className="hp-collection-meta">
                  <span className="hp-collection-group">{category.group}</span>
                  <h3 className="hp-collection-name">{category.name}</h3>
                  <span className="hp-collection-count hp-tabular">
                    {countFor(category.match)} available
                  </span>
                </div>
                <ArrowRight
                  size={16}
                  strokeWidth={1.7}
                  className="hp-collection-arrow"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Selling Fast */}
      {trendingEvents.length > 0 && (
        <section className="hp-section">
          <div className="hp-section-header">
            <div className="hp-title-with-icon">
              <Flame size={20} strokeWidth={1.8} className="hp-accent-icon" />
              <h2 className="hp-section-title">Final Seats & Rooms</h2>
            </div>
            <Link to="/shows" className="hp-text-link">
              <span>See more</span>
              <ArrowRight size={15} strokeWidth={1.8} />
            </Link>
          </div>

          <div className="hp-trending-grid">
            {trendingEvents.map((event) => (
              <div className="hp-trending-item" key={event.id}>
                <Link
                  to={`/event/${event.id}`}
                  className="hp-trending-card"
                >
                  <img
                    src={event.imageUrl}
                    alt={event.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) =>
                      handleImageError(e, event.title, event.category)
                    }
                  />
                  <div className="hp-trending-scrim" aria-hidden="true" />
                  <div className="hp-trending-body">
                    <span className="hp-trending-tag">Limited availability</span>
                    <h3>{event.title}</h3>
                    <p className="hp-tabular">
                      {event.availableTickets} left · ₹{event.price}
                    </p>
                  </div>
                </Link>
                <PhotoAttribution event={event} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Guest Editorial Invitation */}
      {!user && (
        <section className="hp-cta-band">
          <div className="hp-cta-copy">
            <h2>One pass for evenings out and weekends away.</h2>
            <p>
              Save favourites, choose exact auditorium seats, and unlock instant
              digital passes with Horizon Pass.
            </p>
          </div>
          <Link className="hp-btn-primary hp-cta-btn" to="/register">
            <span>Get Your Free Pass</span>
            <ArrowRight size={16} strokeWidth={2} />
          </Link>
        </section>
      )}
    </div>
  );
}

export default Home;