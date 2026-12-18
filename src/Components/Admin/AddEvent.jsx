import { useState } from "react";
import { useNavigate } from "react-router";
import { useEvents } from "../../Context/EventContext";
import { EDITORIAL_ASSETS } from "../../Data/eventImages";
import { fetchMoviePosterByTitle } from "../../Services/moviePosterService";
import EventCoverStudio from "./EventCoverStudio";
import { getLocalDateInputValue } from "../../Utils/Helpers";

function AddEvent() {
  const { dispatch } = useEvents();
  const navigate = useNavigate();
  const [fetchingPoster, setFetchingPoster] = useState(false);
  const [posterNotice, setPosterNotice] = useState("");
  const [submitError, setSubmitError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    category: "Movies",
    description: "",
    date: "",
    time: "",
    venue: "",
    price: 0,
    totalTickets: 0,
    imageUrl: "",
    imagePhotographerName: "",
    imagePhotographerUrl: "",
    imageSourceUrl: "",
    showtimes: "",
    roomTypes: "",
    facilities: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value ?? "",
      ...(name === "imageUrl"
        ? {
            imagePhotographerName: "",
            imagePhotographerUrl: "",
            imageSourceUrl: "",
          }
        : {}),
    }));
    if (name === "title" || name === "category") {
      setPosterNotice("");
    }
  };

  const handleFetchMoviePoster = async () => {
    if (!formData.title.trim()) {
      setPosterNotice("Enter a movie title first to fetch its official poster.");
      return;
    }
    setFetchingPoster(true);
    setPosterNotice("");
    try {
      const result = await fetchMoviePosterByTitle(formData.title);
      if (result.found && result.posterUrl) {
        setFormData((prev) => ({
          ...prev,
          imageUrl: result.posterUrl,
          imagePhotographerName: "",
          imagePhotographerUrl: "",
          imageSourceUrl: "",
        }));
        setPosterNotice(
          `Loaded official poster for ${result.matchedTitle || formData.title}${
            result.year ? ` (${result.year})` : ""
          }.`,
        );
      } else {
        setPosterNotice(
          "No online poster found for that title — a branded Horizon Pass cover will be used.",
        );
      }
    } finally {
      setFetchingPoster(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const today = getLocalDateInputValue();
    if (!formData.date || formData.date < today) {
      setSubmitError(
        formData.date
          ? "Event date must be today or later."
          : "Event date is required.",
      );
      return;
    }

    let resolvedImageUrl = formData.imageUrl.trim();
    if (!resolvedImageUrl && formData.category === "Movies" && formData.title.trim()) {
      const fetched = await fetchMoviePosterByTitle(formData.title);
      if (fetched.found && fetched.posterUrl) {
        resolvedImageUrl = fetched.posterUrl;
      }
    }
    if (/^data:image\//i.test(resolvedImageUrl)) {
      setSubmitError(
        "Inline image data cannot be saved in the database. Choose an Unsplash photo or enter an image URL.",
      );
      return;
    }

    const newEvent = {
      ...formData,
      id: Date.now().toString(),
      availableTickets: Number(formData.totalTickets),
      price: Number(formData.price),
      totalTickets: Number(formData.totalTickets),
      showtimes: formData.showtimes
        ? formData.showtimes.split(",").map((s) => s.trim())
        : undefined,
      roomTypes: formData.roomTypes
        ? formData.roomTypes.split(",").map((r) => r.trim())
        : undefined,
      facilities: formData.facilities
        ? formData.facilities.split(",").map((f) => f.trim())
        : undefined,
      customCover: Boolean(formData.imageUrl.trim()),
      imageUrl:
        resolvedImageUrl ||
        EDITORIAL_ASSETS[formData.category] ||
        EDITORIAL_ASSETS.Movies,
    };
    setSubmitError("");
    try {
      await dispatch({ type: "ADD_EVENT", payload: newEvent });
      navigate("/admin");
    } catch (error) {
      setSubmitError(error.message || "Could not create the event.");
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-lg-9">
        <div className="mb-4">
          <span className="hp-section-kicker">Admin Catalog</span>
          <h2 className="mb-1">Add New Event</h2>
          <p className="text-muted mb-0">
            Configure listing details and choose remotely hosted cover
            photography.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Event Title</label>
              <input
                name="title"
                className="form-control"
                placeholder="e.g., Sunset Symphony Live"
                value={formData.title ?? ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col-md-6">
              <label className="form-label">Category</label>
              <select
                name="category"
                className="form-select"
                value={formData.category ?? "Movies"}
                onChange={handleChange}
              >
                <option>Movies</option>
                <option>Plays</option>
                <option>Activities</option>
                <option>Shows</option>
                <option>Resorts & Hotels</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label">Description</label>
              <textarea
                name="description"
                className="form-control"
                placeholder="Describe what makes this experience special..."
                value={formData.description ?? ""}
                onChange={handleChange}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Date</label>
              <input
                name="date"
                type="date"
                className="form-control"
                value={formData.date ?? ""}
                onChange={handleChange}
                min={getLocalDateInputValue()}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Time</label>
              <input
                name="time"
                type="time"
                className="form-control"
                value={formData.time ?? ""}
                onChange={handleChange}
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Venue</label>
              <input
                name="venue"
                className="form-control"
                placeholder="e.g., National Theatre"
                value={formData.venue ?? ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Base Price (₹)</label>
              <input
                name="price"
                type="number"
                min="0"
                className="form-control"
                placeholder="45"
                value={formData.price ?? ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Total Capacity</label>
              <input
                name="totalTickets"
                type="number"
                min="1"
                className="form-control"
                placeholder="150"
                value={formData.totalTickets ?? ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Cover Image URL (optional)</label>
              <div className="d-flex gap-2">
                <input
                  name="imageUrl"
                  className="form-control"
                  placeholder="Auto-fetched or paste URL"
                  value={formData.imageUrl ?? ""}
                  onChange={handleChange}
                />
                {formData.category === "Movies" && (
                  <button
                    type="button"
                    className="btn btn-outline-primary flex-shrink-0"
                    onClick={handleFetchMoviePoster}
                    disabled={fetchingPoster}
                  >
                    {fetchingPoster ? "Fetching..." : "Fetch Poster"}
                  </button>
                )}
              </div>
              {posterNotice && (
                <p className="small text-muted mt-1 mb-0">{posterNotice}</p>
              )}
            </div>

            <div className="col-12">
              <EventCoverStudio
                title={formData.title}
                category={formData.category}
                venue={formData.venue}
                currentImageUrl={formData.imageUrl}
                onApplyImage={(url, photo) =>
                  setFormData((prev) => ({
                    ...prev,
                    imageUrl: url ?? "",
                    imagePhotographerName: photo?.photographerName || "",
                    imagePhotographerUrl: photo?.photographerUrl || "",
                    imageSourceUrl: photo?.sourceUrl || "",
                  }))
                }
              />
            </div>

            {formData.category !== "Resorts & Hotels" ? (
              <div key="add-showtimes" className="col-12">
                <label className="form-label">Showtimes (comma separated)</label>
                <input
                  name="showtimes"
                  className="form-control"
                  placeholder="10:00, 13:00, 19:00"
                  value={formData.showtimes ?? ""}
                  onChange={handleChange}
                />
              </div>
            ) : (
              <>
                <div key="add-roomTypes" className="col-md-6">
                  <label className="form-label">Room Types (comma separated)</label>
                  <input
                    name="roomTypes"
                    className="form-control"
                    placeholder="Standard, Deluxe, Suite"
                    value={formData.roomTypes ?? ""}
                    onChange={handleChange}
                  />
                </div>
                <div key="add-facilities" className="col-md-6">
                  <label className="form-label">Facilities (comma separated)</label>
                  <input
                    name="facilities"
                    className="form-control"
                    placeholder="Pool, Spa, Fine Dining"
                    value={formData.facilities ?? ""}
                    onChange={handleChange}
                  />
                </div>
              </>
            )}
          </div>

          {submitError && (
            <div className="alert alert-danger mt-3" role="alert">
              {submitError}
            </div>
          )}

          <div className="d-flex gap-2 mt-4">
            <button type="submit" className="btn btn-primary">
              Publish Listing
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary"
              onClick={() => navigate("/admin")}
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddEvent;
