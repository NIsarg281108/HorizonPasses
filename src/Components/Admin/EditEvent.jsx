import { useState } from "react";
import { useParams, useNavigate } from "react-router";
import { useEvents } from "../../Context/EventContext";
import { EDITORIAL_ASSETS } from "../../Data/eventImages";
import EventCoverStudio from "./EventCoverStudio";
import { getLocalDateInputValue } from "../../Utils/Helpers";

const EMPTY_FORM = {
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
};

function toFormData(event) {
  if (!event) return EMPTY_FORM;
  return {
    title: event.title ?? "",
    category: event.category ?? "Movies",
    description: event.description ?? "",
    date: event.date ?? "",
    time: event.time ?? "",
    venue: event.venue ?? "",
    price: event.price ?? 0,
    totalTickets: event.totalTickets ?? 0,
    imageUrl: event.imageUrl ?? "",
    imagePhotographerName: event.imagePhotographerName ?? "",
    imagePhotographerUrl: event.imagePhotographerUrl ?? "",
    imageSourceUrl: event.imageSourceUrl ?? "",
    showtimes: Array.isArray(event.showtimes) ? event.showtimes.join(", ") : "",
    roomTypes: Array.isArray(event.roomTypes) ? event.roomTypes.join(", ") : "",
    facilities: Array.isArray(event.facilities)
      ? event.facilities.join(", ")
      : "",
  };
}

function EditEvent() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { state, dispatch } = useEvents();

  const event = state.events.find((e) => String(e.id) === String(id));
  const [previousEvent, setPreviousEvent] = useState(event);
  const [formData, setFormData] = useState(() => toFormData(event));
  const [submitError, setSubmitError] = useState("");

  if (event && event !== previousEvent) {
    setPreviousEvent(event);
    setFormData(toFormData(event));
    setSubmitError("");
  }

  if (!event && state.loading) {
    return (
      <div className="row justify-content-center">
        <div className="col-lg-9" role="status">
          Loading event details...
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="alert alert-danger" role="alert">
            {state.error || "This event could not be found."}
          </div>
        </div>
      </div>
    );
  }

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

    if (/^data:image\//i.test(formData.imageUrl.trim())) {
      setSubmitError(
        "Inline image data cannot be saved in the database. Choose an Unsplash photo or enter an image URL.",
      );
      return;
    }

    const original = state.events.find((ev) => String(ev.id) === String(id));
    const soldTickets = original
      ? original.totalTickets - original.availableTickets
      : 0;

    const updatedEvent = {
      ...formData,
      id: event.id,
      availableTickets: Math.max(0, Number(formData.totalTickets) - soldTickets),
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
      imageUrl:
        formData.imageUrl ||
        EDITORIAL_ASSETS[formData.category] ||
        EDITORIAL_ASSETS.Movies,
    };

    setSubmitError("");
    try {
      await dispatch({ type: "UPDATE_EVENT", payload: updatedEvent });
      navigate("/admin");
    } catch (error) {
      setSubmitError(error.message || "Could not update the event.");
    }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-lg-9">
        <div className="mb-4">
          <span className="hp-section-kicker">Admin Catalog</span>
          <h2 className="mb-1">Edit Event</h2>
          <p className="text-muted mb-0">
            Update event details or choose a remotely hosted cover photo.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label">Event Title</label>
              <input
                name="title"
                className="form-control"
                placeholder="Title"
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
                placeholder="Description"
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
                placeholder="Venue"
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
                placeholder="Price"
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
                placeholder="Total Tickets"
                value={formData.totalTickets ?? ""}
                onChange={handleChange}
                required
              />
            </div>
            <div className="col-md-4">
              <label className="form-label">Cover Image URL</label>
              <input
                name="imageUrl"
                className="form-control"
                placeholder="Image URL (optional)"
                value={formData.imageUrl ?? ""}
                onChange={handleChange}
              />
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
              <div key="edit-showtimes" className="col-12">
                <label className="form-label">Showtimes (comma separated)</label>
                <input
                  name="showtimes"
                  className="form-control"
                  placeholder="Showtimes (comma separated)"
                  value={formData.showtimes ?? ""}
                  onChange={handleChange}
                />
              </div>
            ) : (
              <>
                <div key="edit-roomTypes" className="col-md-6">
                  <label className="form-label">Room Types (comma separated)</label>
                  <input
                    name="roomTypes"
                    className="form-control"
                    placeholder="Room types (comma separated)"
                    value={formData.roomTypes ?? ""}
                    onChange={handleChange}
                  />
                </div>
                <div key="edit-facilities" className="col-md-6">
                  <label className="form-label">Facilities (comma separated)</label>
                  <input
                    name="facilities"
                    className="form-control"
                    placeholder="Facilities (comma separated)"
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
              Save Changes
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

export default EditEvent;