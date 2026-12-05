import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { Search, X } from "lucide-react";
import { useEvents } from "../Context/EventContext";
import { useReviews } from "../Context/ReviewContext";
import EventCard from "../Components/Common/EventCard";
import FilterBar from "../Components/Common/FilterBar";
import {
  DEFAULT_FILTERS,
  applyEventFilters,
  sortEvents,
} from "../Utils/filters";

const CATEGORY_TABS = [
  "All",
  "Movies",
  "Plays",
  "Shows",
  "Activities",
  "Resorts & Hotels",
];

function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = (searchParams.get("q") || "").trim();
  const [draftState, setDraftState] = useState({ synced: query, value: query });
  const [activeCategory, setActiveCategory] = useState("All");
  const { state } = useEvents();
  const { getAverageRating } = useReviews();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState("popular");
  const [filterKey, setFilterKey] = useState(0);

  const inputValue = draftState.synced === query ? draftState.value : query;

  const matchedByQuery = useMemo(() => {
    if (!query) return state.events;
    const q = query.toLowerCase();
    return state.events.filter((event) =>
      [event.title, event.venue, event.category, event.description].some(
        (text) => text?.toLowerCase().includes(q),
      ),
    );
  }, [query, state.events]);

  const categoryCounts = useMemo(() => {
    const counts = { All: matchedByQuery.length };
    for (const ev of matchedByQuery) {
      counts[ev.category] = (counts[ev.category] || 0) + 1;
    }
    return counts;
  }, [matchedByQuery]);

  const results = useMemo(() => {
    const scoped =
      activeCategory === "All"
        ? matchedByQuery
        : matchedByQuery.filter((ev) => ev.category === activeCategory);
    const filtered = applyEventFilters(scoped, filters, getAverageRating);
    return sortEvents(filtered, sortBy, getAverageRating);
  }, [matchedByQuery, activeCategory, filters, sortBy, getAverageRating]);

  const handleSubmitSearch = (e) => {
    e.preventDefault();
    const cleaned = inputValue.trim();
    if (cleaned) {
      setSearchParams({ q: cleaned });
    } else {
      setSearchParams({});
    }
  };

  const handleClearSearch = () => {
    setDraftState({ synced: "", value: "" });
    setSearchParams({});
    setActiveCategory("All");
  };

  const clearFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSortBy("popular");
    setActiveCategory("All");
    setFilterKey((k) => k + 1);
  };

  return (
    <div className="search-results-page hp-search-page">
      {/* Editorial Search Hero Header */}
      <header className="hp-search-hero">
        <div className="hp-search-hero-top">
          <div>
            <span className="hp-section-kicker">Discover Horizon Pass</span>
            <h1 className="hp-page-title">
              {query ? `Results for "${query}"` : "Search All Experiences"}
            </h1>
            <p className="hp-search-sub hp-tabular">
              {results.length}{" "}
              {results.length === 1 ? "experience" : "experiences"} available
              {activeCategory !== "All" ? ` in ${activeCategory}` : ""}
            </p>
          </div>

          <form
            className="hp-search-page-form"
            onSubmit={handleSubmitSearch}
            role="search"
          >
            <Search
              size={17}
              strokeWidth={1.9}
              className="hp-search-page-icon"
              aria-hidden="true"
            />
            <input
              type="search"
              className="hp-search-page-input"
              placeholder="Search movies, plays, shows, activities, or resorts..."
              value={inputValue}
              onChange={(e) =>
                setDraftState({ synced: query, value: e.target.value })
              }
              aria-label="Search listings"
            />
            {inputValue && (
              <button
                type="button"
                className="hp-search-page-clear"
                onClick={handleClearSearch}
                aria-label="Clear search query"
              >
                <X size={15} />
              </button>
            )}
            <button type="submit" className="btn btn-primary hp-search-page-btn">
              Search
            </button>
          </form>
        </div>

        {/* Category Filter Strip */}
        <div
          className="hp-search-category-strip"
          role="tablist"
          aria-label="Filter search results by category"
        >
          {CATEGORY_TABS.map((cat) => {
            const count = categoryCounts[cat] || 0;
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                className={`hp-search-cat-tab ${isActive ? "is-active" : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                <span>{cat}</span>
                <span className="hp-search-cat-count hp-tabular">{count}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Full-Width Horizontal Filter Bar */}
      <div className="hp-search-filter-row">
        <FilterBar
          key={filterKey}
          onFilterChange={setFilters}
          onSortChange={setSortBy}
          totalCount={results.length}
        />
      </div>

      {/* Uniform Responsive Results Grid */}
      <section className="hp-search-results-section" aria-live="polite">
        {results.length === 0 ? (
          <div className="no-results hp-empty-panel">
            <Search size={32} strokeWidth={1.5} className="hp-empty-icon" />
            <h3>No matching experiences</h3>
            <p className="text-muted">
              {query
                ? `Nothing matched "${query}" with your current filters. Try another keyword or reset filters.`
                : "Try adjusting your filters to see available movies, plays, shows, activities, or resorts."}
            </p>
            <div className="hp-search-empty-actions">
              <button
                type="button"
                className="btn btn-outline-primary"
                onClick={clearFilters}
              >
                Reset filters
              </button>
              {query && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleClearSearch}
                >
                  Browse all listings
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="hp-search-results-grid">
            {results.map((event) => (
              <div key={event.id} className="hp-search-card-slot">
                <EventCard event={event} />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default SearchResultsPage;