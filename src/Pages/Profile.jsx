import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router";
import {
  Calendar,
  Clock,
  IndianRupee,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Settings,
  ShieldCheck,
  Star,
  Ticket,
  User,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { useAuth } from "../Context/AuthContext";
import { useBookings } from "../Context/BookingContext";
import { useWishlist } from "../Context/WishlistContext";
import { useEvents } from "../Context/EventContext";
import { useReviews } from "../Context/ReviewContext";
import EventCard from "../Components/Common/EventCard";
import PhotoAttribution from "../Components/Common/PhotoAttribution";
import AccountSettings from "../Components/Profile/AccountSettings";
import FoodOrderModal from "../Components/Profile/FoodOrderModal";
import PrintableTicket from "../Components/Profile/PrintableTicket";
import { cancelBookingAndRelease } from "../Utils/bookingActions";
import { getEventImages, handleImageError } from "../Data/eventImages";
import { getAddOnButtonLabel } from "../Data/mockFoodMenu";

function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { state: bookingState, dispatch: bookingDispatch } = useBookings();
  const { wishlist } = useWishlist();
  const { state: eventState, dispatch: eventDispatch } = useEvents();
  const { getReviewsForEvent } = useReviews();
  const [activeTab, setActiveTab] = useState("overview");
  const [orderingBooking, setOrderingBooking] = useState(null);
  const [ticketBooking, setTicketBooking] = useState(null);
  const [confirmCancelId, setConfirmCancelId] = useState(null);

  const favoriteEvents = useMemo(
    () => eventState.events.filter((event) => wishlist.includes(event.id)),
    [eventState.events, wishlist],
  );

  const userBookings = useMemo(
    () => bookingState.bookings.filter((b) => b.userId === user?.id),
    [bookingState.bookings, user?.id],
  );

  const getBookingCover = (booking) => {
    const matched = eventState.events.find((e) => e.id === booking.eventId);
    if (matched) return getEventImages(matched).main;
    return booking.imageUrl;
  };

  const stats = useMemo(() => {
    const totalBookings = userBookings.length;
    const totalSpent = userBookings.reduce(
      (sum, b) => sum + (b.totalPrice || 0),
      0,
    );
    const upcomingBookings = userBookings.filter(
      (b) => b.status === "confirmed" && new Date(b.date) > new Date(),
    ).length;
    const completedBookings = userBookings.filter(
      (b) => b.status === "confirmed" && new Date(b.date) <= new Date(),
    ).length;
    const reviewsCount = userBookings.reduce(
      (count, b) =>
        count +
        getReviewsForEvent(b.eventId, { includeHidden: true }).filter(
          (r) => r.userId === user?.id,
        ).length,
      0,
    );

    return {
      totalBookings,
      totalSpent,
      upcomingBookings,
      completedBookings,
      reviewsCount,
      favoriteCount: favoriteEvents.length,
    };
  }, [userBookings, favoriteEvents, getReviewsForEvent, user?.id]);

  const memberSince = useMemo(() => {
    const timestamp = Number(user?.id);
    if (Number.isFinite(timestamp) && timestamp > 1e12) {
      return new Date(timestamp).toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      });
    }
    return "Demo member";
  }, [user?.id]);

  const favoriteCategories = useMemo(() => {
    const counts = {};
    const add = (category) => {
      if (category) counts[category] = (counts[category] || 0) + 1;
    };
    userBookings.forEach((b) => add(b.category));
    favoriteEvents.forEach((e) => add(e.category));

    const top = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([category]) => category);

    return top.length ? top.join(", ") : "None yet";
  }, [userBookings, favoriteEvents]);

  const handleConfirmCancel = (booking) => {
    cancelBookingAndRelease(bookingDispatch, eventDispatch, booking);
    setConfirmCancelId(null);
  };

  if (!user) {
    return (
      <div className="profile-login-prompt">
        <div className="login-prompt-content hp-empty-panel">
          <h3>Sign in to view your passes</h3>
          <p className="text-muted">
            Access your tickets, saved events, and preferences in one place.
          </p>
          <Link to="/login" className="btn btn-primary">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="profile-page hp-profile-page">
      {/* Clean Editorial Member Header */}
      <div className="profile-header hp-profile-header">
        <div className="profile-avatar">
          <div className="avatar-circle">
            {user.name.charAt(0).toUpperCase()}
          </div>
        </div>
        <div className="profile-info">
          <div className="hp-profile-role-line">
            {user.role === "admin" ? (
              <>
                <ShieldCheck size={14} strokeWidth={1.9} aria-hidden="true" />
                <span>Administrator</span>
              </>
            ) : (
              <>
                <User size={14} strokeWidth={1.9} aria-hidden="true" />
                <span>Horizon Pass Member</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{memberSince}</span>
          </div>
          <h1 className="profile-name">{user.name}</h1>
          <p className="profile-email">{user.email}</p>
        </div>
        <div className="profile-actions d-flex gap-2 flex-wrap">
          <Link to="/wishlist" className="btn btn-outline-primary hp-btn-icon">
            <Heart size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Wishlist ({stats.favoriteCount})</span>
          </Link>
          <button
            type="button"
            className="btn btn-outline-secondary hp-btn-icon"
            onClick={() => {
              navigate("/", { replace: true });
              logout();
            }}
          >
            <LogOut size={15} strokeWidth={1.8} aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>

      {/* 4-Column Tabular Stats Strip */}
      <div className="stats-grid hp-stats-grid">
        <div className="stat-card">
          <div className="stat-icon hp-stat-icon">
            <Ticket size={20} strokeWidth={1.8} />
          </div>
          <div className="stat-content">
            <div className="stat-number hp-tabular">{stats.totalBookings}</div>
            <div className="stat-label">Total Bookings</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon hp-stat-icon">
            <IndianRupee size={20} strokeWidth={1.8} />
          </div>
          <div className="stat-content">
            <div className="stat-number hp-tabular">
              ₹{stats.totalSpent.toFixed(2)}
            </div>
            <div className="stat-label">Total Spent</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon hp-stat-icon">
            <Calendar size={20} strokeWidth={1.8} />
          </div>
          <div className="stat-content">
            <div className="stat-number hp-tabular">
              {stats.upcomingBookings}
            </div>
            <div className="stat-label">Upcoming Passes</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon hp-stat-icon">
            <Star size={20} strokeWidth={1.8} />
          </div>
          <div className="stat-content">
            <div className="stat-number hp-tabular">{stats.reviewsCount}</div>
            <div className="stat-label">Reviews Written</div>
          </div>
        </div>
      </div>

      {/* Segmented Profile Tabs */}
      <div className="profile-tabs hp-profile-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          className={`tab-button hp-tab-btn ${activeTab === "overview" ? "active" : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          <LayoutDashboard size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>Overview</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bookings"}
          className={`tab-button hp-tab-btn ${activeTab === "bookings" ? "active" : ""}`}
          onClick={() => setActiveTab("bookings")}
        >
          <Ticket size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>My Tickets ({userBookings.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "favorites"}
          className={`tab-button hp-tab-btn ${activeTab === "favorites" ? "active" : ""}`}
          onClick={() => setActiveTab("favorites")}
        >
          <Heart size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>Saved ({stats.favoriteCount})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "settings"}
          className={`tab-button hp-tab-btn ${activeTab === "settings" ? "active" : ""}`}
          onClick={() => setActiveTab("settings")}
        >
          <Settings size={15} strokeWidth={1.8} aria-hidden="true" />
          <span>Settings</span>
        </button>
      </div>

      <div className="profile-content">
        {activeTab === "overview" && (
          <div className="overview-section">
            <div className="info-grid">
              <div className="info-card">
                <h3>Personal Information</h3>
                <div className="info-item">
                  <span className="info-label">Full Name</span>
                  <span className="info-value">{user.name}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Email</span>
                  <span className="info-value">{user.email}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Phone</span>
                  <span className="info-value">
                    {user.phone || "Not provided"}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Date of Birth</span>
                  <span className="info-value">
                    {user.dob || "Not provided"}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Age</span>
                  <span className="info-value">
                    {user.age !== undefined
                      ? `${user.age} years`
                      : "Not provided"}
                  </span>
                </div>
              </div>

              <div className="info-card">
                <h3>Account Activity</h3>
                <div className="info-item">
                  <span className="info-label">Member Since</span>
                  <span className="info-value">{memberSince}</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Account Type</span>
                  <span className="info-value">
                    {user.role === "admin" ? "Administrator" : "Member"}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Events Attended</span>
                  <span className="info-value hp-tabular">
                    {stats.completedBookings}
                  </span>
                </div>
                <div className="info-item">
                  <span className="info-label">Top Categories</span>
                  <span className="info-value">{favoriteCategories}</span>
                </div>
              </div>
            </div>

            {userBookings.length > 0 && (
              <div className="recent-bookings">
                <div className="hp-section-head-compact">
                  <h3>Recent passes</h3>
                  {userBookings.length > 3 && (
                    <button
                      type="button"
                      className="hp-section-link"
                      onClick={() => setActiveTab("bookings")}
                    >
                      View all ({userBookings.length})
                    </button>
                  )}
                </div>
                <div className="bookings-list">
                  {userBookings.slice(0, 3).map((booking) => (
                    <Link
                      key={booking.id}
                      to={`/event/${booking.eventId}`}
                      className="booking-item"
                    >
                      <img
                        src={getBookingCover(booking)}
                        alt={booking.title}
                        className="booking-thumb"
                        referrerPolicy="no-referrer"
                        onError={(e) =>
                          handleImageError(e, booking.title, booking.category)
                        }
                      />
                      <div className="booking-details">
                        <strong>{booking.title}</strong>
                        <p className="booking-meta">
                          {booking.venue} · {booking.date}
                        </p>
                        <span className={`booking-status ${booking.status}`}>
                          {booking.status}
                        </span>
                      </div>
                      <div className="booking-price hp-tabular">
                        ₹{booking.totalPrice?.toFixed(2) || "0.00"}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "bookings" && (
          <div className="bookings-section">
            <div className="hp-section-head-compact">
              <h2>My Passes & Bookings</h2>
            </div>

            {userBookings.length === 0 ? (
              <div className="empty-state hp-empty-panel">
                <Ticket size={32} strokeWidth={1.5} className="hp-empty-icon" />
                <h3>No passes booked yet</h3>
                <p className="text-muted">
                  Explore upcoming cinema premieres, live concerts, and weekend
                  getaways to book your first pass.
                </p>
                <Link to="/movies" className="btn btn-primary">
                  Explore Events
                </Link>
              </div>
            ) : (
              <div className="hp-pass-list">
                {userBookings.map((booking) => (
                  <article key={booking.id} className="hp-pass-card">
                    <Link
                      to={`/event/${booking.eventId}`}
                      className="hp-pass-media"
                    >
                      <img
                        src={getBookingCover(booking)}
                        alt={booking.title}
                        className="hp-pass-img"
                        referrerPolicy="no-referrer"
                        onError={(e) =>
                          handleImageError(e, booking.title, booking.category)
                        }
                      />
                    </Link>

                    <div className="hp-pass-body">
                      <div className="hp-pass-top">
                        <span className="hp-pass-tier">
                          {booking.tier} · ×{booking.quantity}
                        </span>
                        <span
                          className={`status-badge ${
                            booking.status === "cancelled" ? "cancelled" : ""
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <Link
                        to={`/event/${booking.eventId}`}
                        className="hp-pass-title"
                      >
                        {booking.title}
                      </Link>
                      <PhotoAttribution
                        event={
                          eventState.events.find(
                            (item) => String(item.id) === String(booking.eventId),
                          ) || booking
                        }
                      />

                      <div className="hp-pass-meta">
                        <span>
                          <MapPin size={13} strokeWidth={1.8} aria-hidden="true" />
                          {booking.venue}
                        </span>
                        <span className="hp-tabular">
                          <Calendar size={13} strokeWidth={1.8} aria-hidden="true" />
                          {booking.date}
                        </span>
                        <span className="hp-tabular">
                          <Clock size={13} strokeWidth={1.8} aria-hidden="true" />
                          {booking.time}
                        </span>
                      </div>

                      {booking.seats?.length > 0 && (
                        <p className="hp-pass-seats hp-tabular">
                          Seats: <strong>{booking.seats.join(", ")}</strong>
                        </p>
                      )}

                      {booking.foodOrders && booking.foodOrders.length > 0 && (
                        <p className="text-muted small mb-0">
                          {booking.foodOrders.length} add-on{" "}
                          {booking.foodOrders.length === 1 ? "order" : "orders"}{" "}
                          included
                        </p>
                      )}
                    </div>

                    <div className="hp-pass-stub">
                      <div className="hp-pass-total hp-tabular">
                        <span className="hp-pass-total-label">Paid</span>
                        <strong>
                          ₹{booking.totalPrice?.toFixed(2) || "0.00"}
                        </strong>
                      </div>

                      {booking.status === "confirmed" && (
                        <div className="hp-pass-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm hp-btn-icon"
                            onClick={() => setTicketBooking(booking)}
                          >
                            <Ticket size={14} aria-hidden="true" />
                            <span>View Pass</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm hp-btn-icon"
                            onClick={() => setOrderingBooking(booking)}
                          >
                            <UtensilsCrossed size={14} aria-hidden="true" />
                            <span>
                              {getAddOnButtonLabel(
                                eventState.events.find(
                                  (e) => e.id === booking.eventId,
                                ) || booking,
                              )}
                            </span>
                          </button>
                          {confirmCancelId === booking.id ? (
                            <div className="hp-cancel-confirm">
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleConfirmCancel(booking)}
                              >
                                Confirm cancel
                              </button>
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm"
                                onClick={() => setConfirmCancelId(null)}
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm hp-btn-icon"
                              onClick={() => setConfirmCancelId(booking.id)}
                            >
                              <XCircle size={14} aria-hidden="true" />
                              <span>Cancel</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "favorites" && (
          <div className="favorites-section">
            <h2>Saved Events & Getaways</h2>
            {favoriteEvents.length === 0 ? (
              <div className="empty-state hp-empty-panel">
                <Heart size={32} strokeWidth={1.5} className="hp-empty-icon" />
                <h3>No saved listings yet</h3>
                <p className="text-muted">
                  Tap the heart icon on any movie, show, or resort to build your
                  shortlist.
                </p>
                <Link to="/movies" className="btn btn-primary">
                  Explore Events
                </Link>
              </div>
            ) : (
              <div className="events-grid hp-grid-poster">
                {favoriteEvents.map((event) => (
                  <div key={event.id} className="event-card-wrapper">
                    <EventCard event={event} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "settings" && <AccountSettings />}
      </div>

      {orderingBooking && (
        <FoodOrderModal
          bookingId={orderingBooking.id}
          booking={orderingBooking}
          onClose={() => setOrderingBooking(null)}
        />
      )}

      {ticketBooking && (
        <PrintableTicket
          booking={ticketBooking}
          onClose={() => setTicketBooking(null)}
        />
      )}
    </div>
  );
}

export default Profile;