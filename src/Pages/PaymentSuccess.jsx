// src/Pages/PaymentSuccess.jsx
import { useLocation, Link } from "react-router";
import { useEffect, useRef } from "react";
import { CheckCircle2 } from "lucide-react";
import { useBookings } from "../Context/BookingContext";
import { useAuth } from "../Context/AuthContext";
import { useEvents } from "../Context/EventContext";
import { confirmBookingTickets } from "../Utils/bookingActions";

const PROCESSED_KEY = "horizon_processed_payments";

function PaymentSuccess() {
  const location = useLocation();
  const { bookingData, paymentId, persistedBookingId } = location.state || {};
  const { dispatch, refresh } = useBookings();
  const { dispatch: eventDispatch } = useEvents();
  const { user } = useAuth();
  const hasRun = useRef(false);

  useEffect(() => {
    if (!bookingData || !user || !paymentId || hasRun.current) return;
    hasRun.current = true;

    // Each payment is recorded once, even if the page is refreshed
    const processed = JSON.parse(localStorage.getItem(PROCESSED_KEY) || "[]");
    if (processed.includes(paymentId)) return;
    localStorage.setItem(
      PROCESSED_KEY,
      JSON.stringify([...processed, paymentId]),
    );

    if (persistedBookingId) {
      refresh();
    } else {
      const { initialFoodOrder, ...cleanBooking } = bookingData;
      const newBooking = {
        ...cleanBooking,
        id: Date.now().toString(),
        userId: user.id,
        bookingDate: new Date().toISOString().split("T")[0],
        status: "confirmed",
        barcode: Math.random().toString().substring(2, 12),
        foodOrders: initialFoodOrder ? [initialFoodOrder] : [],
      };
      dispatch({ type: "ADD_BOOKING", payload: newBooking });
    }

    confirmBookingTickets(
      eventDispatch,
      bookingData.eventId,
      bookingData.quantity,
    );
  }, [
    bookingData,
    paymentId,
    persistedBookingId,
    user,
    dispatch,
    refresh,
    eventDispatch,
  ]);

  if (!bookingData) {
    return (
      <div className="hp-empty-panel text-center">
        <h2>No booking information found</h2>
        <p className="text-muted">
          Please check your digital passes in your Profile.
        </p>
        <Link to="/profile" className="btn btn-primary">
          Go to My Tickets
        </Link>
      </div>
    );
  }

  const preOrderedItems = bookingData.initialFoodOrder?.items || [];

  return (
    <div className="hp-success-page">
      <div className="hp-success-card">
        <div className="hp-success-head">
          <span className="hp-success-icon" aria-hidden="true">
            <CheckCircle2 size={28} strokeWidth={2} />
          </span>
          <div>
            <span className="hp-section-kicker">Pass Issued</span>
            <h2>Booking confirmed</h2>
            <p className="text-muted mb-0">
              Your digital pass is ready anytime inside Profile → My Tickets.
            </p>
          </div>
        </div>

        <div className="hp-success-summary hp-tabular">
          <div className="confirm-item">
            <span className="confirm-label">Experience</span>
            <span className="confirm-value">{bookingData.title}</span>
          </div>
          <div className="confirm-item">
            <span className="confirm-label">Venue & Schedule</span>
            <span className="confirm-value">
              {bookingData.venue} · {bookingData.date} · {bookingData.time}
            </span>
          </div>
          <div className="confirm-item">
            <span className="confirm-label">Tier & Quantity</span>
            <span className="confirm-value">
              {bookingData.tier} · ×{bookingData.quantity}
            </span>
          </div>
          {bookingData.seats?.length > 0 && (
            <div className="confirm-item">
              <span className="confirm-label">Assigned Seats</span>
              <span className="confirm-value">
                {bookingData.seats.join(", ")}
              </span>
            </div>
          )}
          {preOrderedItems.length > 0 && (
            <div className="confirm-item">
              <span className="confirm-label">Pre-Ordered Add-Ons</span>
              <span className="confirm-value">
                {preOrderedItems
                  .map((i) => `${i.quantity}× ${i.name}`)
                  .join(", ")}
              </span>
            </div>
          )}
          <div className="confirm-item total">
            <span className="confirm-label">Total Paid</span>
            <span className="confirm-value total-amount">
              ₹
              {Number(bookingData.totalPrice || 0).toFixed(2)}
            </span>
          </div>
        </div>

        <div className="hp-success-actions">
          <Link to="/profile" className="btn btn-primary">
            View My Tickets
          </Link>
          <Link to="/" className="btn btn-outline-secondary">
            Back to Discover
          </Link>
        </div>
      </div>
    </div>
  );
}

export default PaymentSuccess;