import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  Activity,
  Award,
  BarChart3,
  Calendar,
  IndianRupee,
  Download,
  Plus,
  Star,
  Ticket,
  Users,
  Wand2,
} from "lucide-react";
import { useEvents } from "../../Context/EventContext";
import { useBookings } from "../../Context/BookingContext";
import { useAuth } from "../../Context/AuthContext";
import { useReviews } from "../../Context/ReviewContext";
import { useWishlist } from "../../Context/WishlistContext";
import RevenueChart from "./RevenueChart";
import ReviewModerationPanel from "./ReviewModerationPanel";
import PlatformHealthScore from "./PlatformHealthScore";
import {
  RANGE_OPTIONS,
  comparePeriods,
  countUsersInRange,
  growth,
  fmtChange,
} from "../../Utils/analytics";
import { downloadCsv } from "../../Utils/csv";
import { getEventImages, handleImageError } from "../../Data/eventImages";

function formatBookingDate(booking) {
  const value = booking.bookingDate || booking.date || booking.createdAt;
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function AdminDashboard() {
  const { state: eventState } = useEvents();
  const { state: rawBookingState } = useBookings();
  const { registeredUsers } = useAuth();
  const { reviews, getAverageRating } = useReviews();
  const { wishlist } = useWishlist();
  const [timeRange, setTimeRange] = useState("all");
  const [exportNotice, setExportNotice] = useState("");

  const periods = useMemo(
    () => comparePeriods(rawBookingState.bookings, timeRange),
    [rawBookingState.bookings, timeRange],
  );
  const { current: scopedBookings, previous: priorBookings } = periods;
  const bookingState = { bookings: scopedBookings };

  const userCounts = useMemo(
    () => countUsersInRange(registeredUsers, timeRange),
    [registeredUsers, timeRange],
  );

  const sumRevenue = (list) =>
    list.reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  const changes = {
    revenue: growth(sumRevenue(scopedBookings), sumRevenue(priorBookings)),
    bookings: growth(scopedBookings.length, priorBookings.length),
    users: growth(userCounts.current, userCounts.previous),
  };
  const changeClass = (value) =>
    timeRange === "all" ? "neutral" : value >= 0 ? "positive" : "negative";
  const changeLabel = (value) =>
    timeRange === "all" ? "All time" : fmtChange(value);

  const exportRevenue = () => {
    setExportNotice("");
    if (!scopedBookings.length) {
      setExportNotice("No bookings recorded in the selected date range.");
      return;
    }
    const rows = scopedBookings.map((b) => ({
      booking_id: b.id,
      booking_date: b.bookingDate || "",
      event: b.title,
      category: b.category,
      quantity: b.quantity,
      total_paid: Number(b.totalPrice || 0).toFixed(2),
      status: b.status,
    }));
    downloadCsv(
      `revenue-${timeRange}-${new Date().toISOString().slice(0, 10)}.csv`,
      rows,
    );
  };

  const totalEvents = eventState.events.length;
  const totalBookings = bookingState.bookings.length;
  const totalUsers = registeredUsers.length;

  const analytics = useMemo(() => {
    const totalRevenue = bookingState.bookings.reduce(
      (sum, b) => sum + (b.totalPrice || 0),
      0,
    );
    const avgOrderValue = totalBookings > 0 ? totalRevenue / totalBookings : 0;

    const categoryStats = {};
    eventState.events.forEach((event) => {
      if (!categoryStats[event.category]) {
        categoryStats[event.category] = { count: 0, bookings: 0, revenue: 0 };
      }
      categoryStats[event.category].count++;
    });

    bookingState.bookings.forEach((booking) => {
      const event = eventState.events.find((e) => e.id === booking.eventId);
      if (event && categoryStats[event.category]) {
        categoryStats[event.category].bookings++;
        categoryStats[event.category].revenue += booking.totalPrice || 0;
      }
    });

    const eventPerformance = eventState.events
      .map((event) => {
        const eventBookings = bookingState.bookings.filter(
          (b) => b.eventId === event.id,
        );
        const ticketsSold = eventBookings.reduce(
          (sum, b) => sum + b.quantity,
          0,
        );
        const revenue = eventBookings.reduce(
          (sum, b) => sum + (b.totalPrice || 0),
          0,
        );
        const rating = getAverageRating(event.id);
        const wishlistCount = wishlist.filter((id) => id === event.id).length;

        return {
          ...event,
          ticketsSold,
          revenue,
          rating,
          wishlistCount,
          occupancyRate:
            event.totalTickets > 0
              ? (ticketsSold / event.totalTickets) * 100
              : 0,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);

    const activeUsers = new Set(bookingState.bookings.map((b) => b.userId))
      .size;
    const repeatCustomers = Object.entries(
      bookingState.bookings.reduce((acc, b) => {
        acc[b.userId] = (acc[b.userId] || 0) + 1;
        return acc;
      }, {}),
    ).filter(([, count]) => count > 1).length;

    const recentBookings = [...bookingState.bookings]
      .sort(
        (a, b) =>
          new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date),
      )
      .slice(0, 5);

    return {
      totalRevenue,
      avgOrderValue,
      categoryStats,
      eventPerformance,
      activeUsers,
      repeatCustomers,
      recentBookings,
      conversionRate: totalUsers > 0 ? (activeUsers / totalUsers) * 100 : 0,
    };
  }, [
    eventState.events,
    bookingState.bookings,
    totalUsers,
    totalBookings,
    getAverageRating,
    wishlist,
  ]);

  const bookingsByUser = {};
  bookingState.bookings.forEach((booking) => {
    if (!bookingsByUser[booking.userId]) {
      bookingsByUser[booking.userId] = [];
    }
    bookingsByUser[booking.userId].push(booking);
  });

  return (
    <div className="admin-dashboard-enhanced hp-admin-dashboard">
      <div className="dashboard-header">
        <div>
          <span className="hp-section-kicker">Operations & Moderation</span>
          <h2 className="hp-admin-heading">Admin Dashboard</h2>
        </div>

        <div className="d-flex gap-2 flex-wrap align-items-center">
          <Link to="/admin/add-event" className="btn btn-primary hp-btn-icon">
            <Plus size={15} aria-hidden="true" />
            <span>Add Event</span>
          </Link>
          <Link to="/studio" className="btn btn-outline-primary hp-btn-icon">
            <Wand2 size={15} aria-hidden="true" />
            <span>Poster Studio</span>
          </Link>
          <select
            className="form-select"
            style={{ width: "auto" }}
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            aria-label="Analytics time range"
          >
            {RANGE_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-outline-secondary hp-btn-icon"
            onClick={exportRevenue}
          >
            <Download size={15} aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {exportNotice && (
        <p className="hp-inline-notice is-error mb-0">{exportNotice}</p>
      )}

      {/* Prominent Platform Health Score Hero Card + Expandable Diagnostics */}
      <PlatformHealthScore
        events={eventState.events}
        scopedBookings={scopedBookings}
        allBookings={rawBookingState.bookings}
        totalUsers={totalUsers}
        reviews={reviews}
      />

      {/* Key Metrics */}
      <div className="metrics-grid">
        <div className="metric-card revenue">
          <div className="metric-icon">
            <IndianRupee size={20} strokeWidth={1.8} />
          </div>
          <div className="metric-content">
            <div className="metric-value hp-tabular">
              ₹{analytics.totalRevenue.toFixed(2)}
            </div>
            <div className="metric-label">Revenue in range</div>
            <div
              className={`metric-change hp-tabular ${changeClass(changes.revenue)}`}
            >
              {changeLabel(changes.revenue)}
            </div>
          </div>
        </div>
        <div className="metric-card bookings">
          <div className="metric-icon">
            <Ticket size={20} strokeWidth={1.8} />
          </div>
          <div className="metric-content">
            <div className="metric-value hp-tabular">{totalBookings}</div>
            <div className="metric-label">Bookings in range</div>
            <div
              className={`metric-change hp-tabular ${changeClass(changes.bookings)}`}
            >
              {changeLabel(changes.bookings)}
            </div>
          </div>
        </div>
        <div className="metric-card users">
          <div className="metric-icon">
            <Users size={20} strokeWidth={1.8} />
          </div>
          <div className="metric-content">
            <div className="metric-value hp-tabular">{totalUsers}</div>
            <div className="metric-label">Total users</div>
            <div
              className={`metric-change hp-tabular ${changeClass(changes.users)}`}
            >
              {changeLabel(changes.users)}
            </div>
          </div>
        </div>
        <div className="metric-card events">
          <div className="metric-icon">
            <Calendar size={20} strokeWidth={1.8} />
          </div>
          <div className="metric-content">
            <div className="metric-value hp-tabular">{totalEvents}</div>
            <div className="metric-label">Active listings</div>
            <div className="metric-change neutral">Live catalog</div>
          </div>
        </div>
      </div>

      {/* Gemini Decision 1 — Review Moderation & Quality Scoring Workbench */}
      <ReviewModerationPanel />

      {/* Secondary Metrics */}
      <div className="secondary-metrics">
        <div className="secondary-metric">
          <div className="secondary-label">Average order value</div>
          <div className="secondary-value hp-tabular">
            ₹{analytics.avgOrderValue.toFixed(2)}
          </div>
        </div>
        <div className="secondary-metric">
          <div className="secondary-label">Active buyers</div>
          <div className="secondary-value hp-tabular">
            {analytics.activeUsers}
          </div>
        </div>
        <div className="secondary-metric">
          <div className="secondary-label">Repeat customers</div>
          <div className="secondary-value hp-tabular">
            {analytics.repeatCustomers}
          </div>
        </div>
        <div className="secondary-metric">
          <div className="secondary-label">Conversion rate</div>
          <div className="secondary-value hp-tabular">
            {analytics.conversionRate.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="charts-section">
        <div className="chart-card main-chart">
          <h3 className="hp-panel-heading">
            <BarChart3 size={17} strokeWidth={1.8} aria-hidden="true" />
            <span>Revenue overview</span>
          </h3>
          <RevenueChart
            bookings={scopedBookings}
            events={eventState.events}
          />
        </div>
        <div className="chart-card category-chart">
          <h3>Category performance</h3>
          <div className="category-breakdown">
            {Object.entries(analytics.categoryStats).map(
              ([category, stats]) => (
                <div key={category} className="category-item">
                  <div className="category-info">
                    <span className="category-name">{category}</span>
                    <span className="category-stats hp-tabular">
                      {stats.bookings} bookings · ₹{stats.revenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="category-bar">
                    <div
                      className="category-progress"
                      style={{
                        width: `${stats.bookings > 0 ? (stats.bookings / totalBookings) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </div>
              ),
            )}
          </div>
        </div>
      </div>

      {/* Top Performing Events */}
      <div className="top-events-section">
        <h3 className="hp-panel-heading">
          <Award size={17} strokeWidth={1.8} aria-hidden="true" />
          <span>Top performing listings</span>
        </h3>
        <div className="top-events-grid">
          {analytics.eventPerformance.slice(0, 4).map((event, index) => (
            <div key={event.id} className="top-event-card">
              <div className="event-rank hp-tabular">#{index + 1}</div>
              <img
                src={getEventImages(event).main}
                alt={event.title}
                className="top-event-image"
                referrerPolicy="no-referrer"
                onError={(e) =>
                  handleImageError(e, event.title, event.category)
                }
              />
              <div className="top-event-info">
                <h4>{event.title}</h4>
                <p className="event-category">{event.category}</p>
                <div className="event-metrics hp-tabular">
                  <div className="metric">
                    <span className="metric-label">Revenue</span>
                    <span className="metric-value">
                      ₹{event.revenue.toFixed(2)}
                    </span>
                  </div>
                  <div className="metric">
                    <span className="metric-label">Tickets</span>
                    <span className="metric-value">{event.ticketsSold}</span>
                  </div>
                  <div className="metric">
                    <span className="metric-label">Rating</span>
                    <span className="metric-value hp-inline-rating">
                      <Star size={12} fill="currentColor" strokeWidth={1.6} aria-hidden="true" />
                      {event.rating.toFixed(1)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <div className="recent-activity-section">
        <h3 className="hp-panel-heading">
          <Activity size={17} strokeWidth={1.8} aria-hidden="true" />
          <span>Recent activity</span>
        </h3>
        <div className="activity-list">
          {analytics.recentBookings.length === 0 ? (
            <p className="text-muted mb-0">No recent activity in this range.</p>
          ) : (
            analytics.recentBookings.map((booking) => {
              const event = eventState.events.find(
                (e) => e.id === booking.eventId,
              );
              return (
                <div key={booking.id} className="activity-item">
                  <div className="activity-icon">
                    <Ticket size={16} strokeWidth={1.8} />
                  </div>
                  <div className="activity-details">
                    <strong>{event?.title || "Unknown listing"}</strong>
                    <p className="activity-meta hp-tabular">
                      User {booking.userId} · {booking.quantity} passes · ₹
                      {booking.totalPrice?.toFixed(2) || "0.00"}
                    </p>
                  </div>
                  <div className="activity-time hp-tabular">
                    {formatBookingDate(booking)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Detailed Bookings Table */}
      <div className="bookings-table-section">
        <h3>Detailed bookings</h3>
        <div className="table-responsive">
          <table className="table table-striped bookings-table hp-tabular">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Listing</th>
                <th>Category</th>
                <th>Date</th>
                <th>Qty</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {Object.keys(bookingsByUser).length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center">
                    No tickets booked in this period.
                  </td>
                </tr>
              ) : (
                Object.keys(bookingsByUser).map((userId) =>
                  bookingsByUser[userId].map((booking, idx) => {
                    const event = eventState.events.find(
                      (e) => e.id === booking.eventId,
                    );
                    return (
                      <tr key={`${userId}-${idx}`}>
                        <td>{userId}</td>
                        <td>{event ? event.title : "Unknown"}</td>
                        <td>{event?.category || "N/A"}</td>
                        <td>{formatBookingDate(booking)}</td>
                        <td>{booking.quantity}</td>
                        <td>₹{booking.totalPrice?.toFixed(2) || "0.00"}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              booking.status === "cancelled" ? "cancelled" : ""
                            }`}
                          >
                            {booking.status || "confirmed"}
                          </span>
                        </td>
                      </tr>
                    );
                  }),
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;