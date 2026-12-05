import { useMemo, useState } from "react";
import {
  Film,
  Theater,
  Compass,
  Mic2,
  Palmtree,
  SearchX,
} from "lucide-react";
import { useEvents } from "../../Context/EventContext";
import { useReviews } from "../../Context/ReviewContext";
import EventCard from "./EventCard";
import FilterBar from "./FilterBar";
import { CATEGORY_BANNERS, handleImageError } from "../../Data/eventImages";
import {
  DEFAULT_FILTERS,
  applyEventFilters,
  sortEvents,
} from "../../Utils/filters";

const CATEGORY_ICONS = {
  Movies: Film,
  Plays: Theater,
  Activities: Compass,
  Shows: Mic2,
  Resorts: Palmtree,
};

function CategoryPage({ category, title, icon }) {
  const { state } = useEvents();
  const { getAverageRating } = useReviews();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState("popular");

  const isResortPage = category === "Resorts";
  const CategoryIcon = CATEGORY_ICONS[category] || null;
  const banner = CATEGORY_BANNERS[category] || CATEGORY_BANNERS.Movies;

  const categoryEvents = useMemo(() => {
    const inCategory = state.events.filter((event) =>
      category === "Resorts"
        ? event.category === "Resorts & Hotels"
        : event.category === category,
    );
    const filtered = applyEventFilters(inCategory, filters, getAverageRating);
    return sortEvents(filtered, sortBy, getAverageRating);
  }, [state.events, category, filters, sortBy, getAverageRating]);

  return (
    <div className="category-page hp-category-page">
      {/* Editorial Category Banner */}
      <section className="hp-category-banner">
        <div className="hp-category-banner-media">
          <img
            src={banner.image}
            alt={title}
            className="hp-category-banner-img"
            referrerPolicy="no-referrer"
            onError={(e) => handleImageError(e, title, category)}
          />
          <div className="hp-category-banner-scrim" aria-hidden="true" />
        </div>
        <div className="hp-category-banner-body">
          <div className="hp-category-banner-eyebrow">
            {CategoryIcon ? (
              <CategoryIcon size={16} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              icon
            )}
            <span>{banner.eyebrow}</span>
            <span aria-hidden="true">·</span>
            <span className="hp-tabular">
              {categoryEvents.length}{" "}
              {categoryEvents.length === 1 ? "listing" : "listings"}
            </span>
          </div>
          <h1 className="hp-category-banner-title">{title}</h1>
          <p className="hp-category-banner-caption">{banner.caption}</p>
        </div>
      </section>

      {/* Clean Horizontal Top Filter Bar */}
      <FilterBar
        layout="horizontal"
        onFilterChange={setFilters}
        onSortChange={setSortBy}
        totalCount={categoryEvents.length}
      />

      {/* Full-Width Responsive Event Grid */}
      <div className="hp-category-grid-wrap">
        {categoryEvents.length === 0 ? (
          <div className="no-events hp-empty-panel">
            <SearchX size={32} strokeWidth={1.5} className="hp-empty-icon" />
            <h3>No listings match these filters</h3>
            <p className="text-muted">
              Try widening your price range, date window, or rating filter.
            </p>
          </div>
        ) : (
          <div
            className={`events-grid ${
              isResortPage ? "hp-grid-landscape" : "hp-grid-poster"
            }`}
          >
            {categoryEvents.map((event) => (
              <div key={event.id} className="event-card-wrapper">
                <EventCard event={event} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default CategoryPage;