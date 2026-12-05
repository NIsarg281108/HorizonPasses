import { useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, SlidersHorizontal } from "lucide-react";

const DEFAULT_FILTERS = {
  dateRange: "any",
  minPrice: "",
  maxPrice: "",
  availability: "all",
  rating: "all",
};

function FilterBar({
  onFilterChange,
  onSortChange,
  totalCount,
  layout = "sidebar",
}) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [sortBy, setSortBy] = useState("popular");
  const [open, setOpen] = useState(false);

  const activeFilterCount = [
    filters.dateRange !== "any",
    filters.minPrice !== "",
    filters.maxPrice !== "",
    filters.availability !== "all",
    filters.rating !== "all",
  ].filter(Boolean).length;

  const updateFilter = (key, value) => {
    const next = { ...filters, [key]: value ?? "" };
    setFilters(next);
    onFilterChange(next);
  };

  const handleSortChange = (value) => {
    const nextSort = value || "popular";
    setSortBy(nextSort);
    onSortChange(nextSort);
  };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setSortBy("popular");
    onFilterChange(DEFAULT_FILTERS);
    onSortChange("popular");
  };

  if (layout === "horizontal") {
    return (
      <div className="hp-top-filter-bar">
        <div className="hp-top-filter-primary">
          <div className="hp-top-filter-field">
            <label className="hp-top-filter-label" htmlFor="hp-filter-date">
              When
            </label>
            <select
              id="hp-filter-date"
              className="form-select hp-filter-control"
              value={filters.dateRange ?? "any"}
              onChange={(e) => updateFilter("dateRange", e.target.value)}
            >
              <option value="any">Any date</option>
              <option value="7">Next 7 days</option>
              <option value="30">Next 30 days</option>
              <option value="90">Next 3 months</option>
            </select>
          </div>

          <div className="hp-top-filter-field">
            <label className="hp-top-filter-label" htmlFor="hp-filter-avail">
              Availability
            </label>
            <select
              id="hp-filter-avail"
              className="form-select hp-filter-control"
              value={filters.availability ?? "all"}
              onChange={(e) => updateFilter("availability", e.target.value)}
            >
              <option value="all">All listings</option>
              <option value="available">Available now</option>
              <option value="limited">Limited seats</option>
              <option value="sold-out">Sold out</option>
            </select>
          </div>

          <div className="hp-top-filter-field">
            <label className="hp-top-filter-label" htmlFor="hp-filter-rating">
              Rating
            </label>
            <select
              id="hp-filter-rating"
              className="form-select hp-filter-control"
              value={filters.rating ?? "all"}
              onChange={(e) => updateFilter("rating", e.target.value)}
            >
              <option value="all">Any rating</option>
              <option value="4">4+ stars</option>
              <option value="3">3+ stars</option>
              <option value="2">2+ stars</option>
            </select>
          </div>

          <div className="hp-top-filter-field hp-top-filter-price">
            <label className="hp-top-filter-label">Price ($)</label>
            <div className="hp-price-range-pair">
              <input
                type="number"
                min="0"
                className="form-control hp-filter-control"
                placeholder="Min"
                aria-label="Minimum price"
                value={filters.minPrice ?? ""}
                onChange={(e) => updateFilter("minPrice", e.target.value)}
              />
              <span className="hp-range-sep" aria-hidden="true">–</span>
              <input
                type="number"
                min="0"
                className="form-control hp-filter-control"
                placeholder="Max"
                aria-label="Maximum price"
                value={filters.maxPrice ?? ""}
                onChange={(e) => updateFilter("maxPrice", e.target.value)}
              />
            </div>
          </div>

          <div className="hp-top-filter-field">
            <label className="hp-top-filter-label" htmlFor="hp-filter-sort">
              Sort by
            </label>
            <select
              id="hp-filter-sort"
              className="form-select hp-filter-control"
              value={sortBy ?? "popular"}
              onChange={(e) => handleSortChange(e.target.value)}
            >
              <option value="popular">Most popular</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="rating">Highest rated</option>
              <option value="date">Soonest date</option>
            </select>
          </div>
        </div>

        <div className="hp-top-filter-meta">
          <span className="hp-top-filter-count hp-tabular">
            Showing {totalCount} {totalCount === 1 ? "listing" : "listings"}
            {activeFilterCount > 0 && ` · ${activeFilterCount} active`}
          </span>
          {(activeFilterCount > 0 || sortBy !== "popular") && (
            <button
              type="button"
              className="hp-reset-link"
              onClick={handleReset}
            >
              <RotateCcw size={13} strokeWidth={1.8} aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="filter-bar hp-filter-bar">
      <div className="filter-header">
        <h5 className="mb-0 hp-filter-heading">
          <SlidersHorizontal size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>Filter & Sort</span>
        </h5>
        <div className="filter-header-right">
          <span className="text-muted hp-tabular">{totalCount} results</span>
          <button
            type="button"
            className="filter-toggle"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
          >
            <span>{open ? "Hide" : "Filters"}</span>
            {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      <div className={`filter-body ${open ? "open" : ""}`}>
        <div className="filter-section">
          <label className="filter-label">Date</label>
          <select
            className="form-select filter-select"
            value={filters.dateRange ?? "any"}
            onChange={(e) => updateFilter("dateRange", e.target.value)}
          >
            <option value="any">Any date</option>
            <option value="7">Next 7 days</option>
            <option value="30">Next 30 days</option>
            <option value="90">Next 3 months</option>
          </select>
        </div>

        <div className="filter-section">
          <label className="filter-label">Price ($)</label>
          <div className="d-flex gap-2">
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="Min"
              value={filters.minPrice ?? ""}
              onChange={(e) => updateFilter("minPrice", e.target.value)}
            />
            <input
              type="number"
              min="0"
              className="form-control"
              placeholder="Max"
              value={filters.maxPrice ?? ""}
              onChange={(e) => updateFilter("maxPrice", e.target.value)}
            />
          </div>
        </div>

        <div className="filter-section">
          <label className="filter-label">Availability</label>
          <select
            className="form-select filter-select"
            value={filters.availability ?? "all"}
            onChange={(e) => updateFilter("availability", e.target.value)}
          >
            <option value="all">All</option>
            <option value="available">Available now</option>
            <option value="limited">Limited tickets</option>
            <option value="sold-out">Sold out</option>
          </select>
        </div>

        <div className="filter-section">
          <label className="filter-label">Minimum rating</label>
          <select
            className="form-select filter-select"
            value={filters.rating ?? "all"}
            onChange={(e) => updateFilter("rating", e.target.value)}
          >
            <option value="all">All ratings</option>
            <option value="4">4+ stars</option>
            <option value="3">3+ stars</option>
            <option value="2">2+ stars</option>
          </select>
        </div>

        <div className="filter-section">
          <label className="filter-label">Sort by</label>
          <select
            className="form-select filter-select"
            value={sortBy ?? "popular"}
            onChange={(e) => handleSortChange(e.target.value)}
          >
            <option value="popular">Most popular</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
            <option value="rating">Highest rated</option>
            <option value="date">Soonest date</option>
          </select>
        </div>

        <button
          type="button"
          className="btn btn-outline-secondary btn-sm w-100 mt-2"
          onClick={handleReset}
        >
          Reset filters
        </button>
      </div>
    </div>
  );
}

export default FilterBar;