import { useMemo, useState } from "react";
import { useBookings } from "../../Context/BookingContext";
import { useEvents } from "../../Context/EventContext";
import { useToast } from "../../Context/ToastContext";
import { cancelBookingAndRelease } from "../../Utils/bookingActions";
import { downloadCsv } from "../../Utils/csv";
import ConfirmModal from "../Common/ConfirmModal";

function AdminBookings() {
  const { state, dispatch } = useBookings();
  const { state: eventState, dispatch: eventDispatch } = useEvents();
  const { showToast } = useToast();
  const [pendingCancel, setPendingCancel] = useState(null);

  const eventsById = useMemo(
    () => new Map(eventState.events.map((e) => [e.id, e])),
    [eventState.events],
  );

  const confirmCancel = () => {
    if (!pendingCancel) return;
    cancelBookingAndRelease(dispatch, eventDispatch, pendingCancel);
    showToast(`Booking ${pendingCancel.id} cancelled and tickets released.`, "info");
    setPendingCancel(null);
  };

  const exportCsv = () => {
    if (!state.bookings.length) {
      showToast("There are no bookings to export.", "info");
      return;
    }
    const rows = state.bookings.map((b) => {
      const event = eventsById.get(b.eventId);
      return {
        booking_id: b.id,
        booking_date: b.bookingDate || "",
        user_id: b.userId,
        event: event?.title || b.title || "Unknown",
        category: b.category || event?.category || "",
        show_date: b.date,
        show_time: b.time,
        tier: b.tier,
        seats: (b.seats || []).join(" "),
        quantity: b.quantity,
        total_paid: Number(b.totalPrice || 0).toFixed(2),
        coupon: b.couponCode || "",
        status: b.status,
        barcode: b.barcode || "",
      };
    });
    downloadCsv(`bookings-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    showToast(`Exported ${rows.length} bookings to CSV.`, "success");
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="mb-0">Manage bookings</h2>
        <button
          type="button"
          className="btn btn-outline-primary"
          onClick={exportCsv}
        >
          ⬇ Export CSV
        </button>
      </div>

      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Booking ID</th>
              <th>User ID</th>
              <th>Event</th>
              <th>Date</th>
              <th>Seats</th>
              <th>Quantity</th>
              <th>Total</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.bookings.length === 0 && (
              <tr>
                <td colSpan="9" className="text-center text-muted">
                  No bookings yet.
                </td>
              </tr>
            )}
            {state.bookings.map((booking) => {
              const event = eventsById.get(booking.eventId);
              return (
                <tr key={booking.id}>
                  <td>{booking.id}</td>
                  <td>{booking.userId}</td>
                  <td>{event?.title || booking.title || "Unknown"}</td>
                  <td>{booking.date}</td>
                  <td>{booking.seats?.length ? booking.seats.join(", ") : "—"}</td>
                  <td>{booking.quantity}</td>
                  <td>${Number(booking.totalPrice || 0).toFixed(2)}</td>
                  <td>
                    <span
                      className={`status-badge ${booking.status === "cancelled" ? "cancelled" : ""}`}
                    >
                      {booking.status}
                    </span>
                  </td>
                  <td>
                    {booking.status === "confirmed" && (
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => setPendingCancel(booking)}
                      >
                        Cancel
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(pendingCancel)}
        title="Cancel booking"
        message={
          pendingCancel
            ? `Cancel booking ${pendingCancel.id} and return ${pendingCancel.quantity} ticket(s) to inventory?`
            : ""
        }
        confirmLabel="Cancel booking"
        tone="danger"
        onConfirm={confirmCancel}
        onCancel={() => setPendingCancel(null)}
      />
    </div>
  );
}

export default AdminBookings;