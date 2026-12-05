import { useState } from "react";
import { Link } from "react-router";
import { useEvents } from "../../Context/EventContext";
import { useToast } from "../../Context/ToastContext";
import ConfirmModal from "../Common/ConfirmModal";

function ManageEvents() {
  const { state, dispatch } = useEvents();
  const { showToast } = useToast();
  const [pendingDelete, setPendingDelete] = useState(null);

  const confirmDelete = () => {
    if (!pendingDelete) return;
    dispatch({ type: "DELETE_EVENT", payload: pendingDelete.id });
    showToast(`Deleted "${pendingDelete.title}".`, "info");
    setPendingDelete(null);
  };

  const updateTickets = (event, delta) => {
    const maxCap = Math.max(0, Number(event.totalTickets) || 0);
    const current = Number(event.availableTickets) || 0;
    const newAvailable = Math.min(maxCap, Math.max(0, current + delta));
    if (newAvailable === current) return;
    dispatch({
      type: "UPDATE_TICKETS",
      payload: { eventId: event.id, availableTickets: newAvailable },
    });
  };

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-4 flex-wrap gap-2">
        <h2 className="mb-0">Manage Events</h2>
        <Link to="/admin/add-event" className="btn btn-primary">
          Add New Event
        </Link>
      </div>

      <div className="table-responsive">
        <table className="table table-striped">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Date</th>
              <th>Price</th>
              <th>Available</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.events.map((event) => (
              <tr key={event.id}>
                <td>{event.title}</td>
                <td>{event.category}</td>
                <td>{event.date}</td>
                <td>${event.price}</td>
                <td>
                  <div className="d-flex align-items-center">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary me-1"
                      onClick={() => updateTickets(event, -1)}
                      disabled={event.availableTickets <= 0}
                      aria-label={`Decrease available tickets for ${event.title}`}
                    >
                      -
                    </button>
                    <span className="mx-1 hp-tabular">
                      {event.availableTickets}/{event.totalTickets}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary ms-1"
                      onClick={() => updateTickets(event, 1)}
                      disabled={event.availableTickets >= event.totalTickets}
                      aria-label={`Increase available tickets for ${event.title}`}
                    >
                      +
                    </button>
                  </div>
                </td>
                <td className="text-nowrap">
                  <Link
                    to={`/admin/edit-event/${event.id}`}
                    className="btn btn-sm btn-warning me-1"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => setPendingDelete(event)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="Delete event"
        message={
          pendingDelete
            ? `Permanently delete "${pendingDelete.title}" from the catalog?`
            : ""
        }
        confirmLabel="Delete event"
        tone="danger"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

export default ManageEvents;
