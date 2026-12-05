import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { Bell, Clock, Ticket, X } from "lucide-react";
import { useAuth } from "../../Context/AuthContext";
import { useBookings } from "../../Context/BookingContext";
import { parseEventDateTime } from "../../Utils/useModalBehavior";

const DISMISSED_KEY = "horizon_dismissed_notifications";
const REMINDERS_KEY = "horizon_reminders";

function readJsonArray(key) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonSafe(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

function NotificationBell() {
  const { user } = useAuth();
  const { state } = useBookings();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [reminders, setReminders] = useState(() =>
    readJsonArray(REMINDERS_KEY),
  );
  const [dismissed, setDismissed] = useState(() =>
    readJsonArray(DISMISSED_KEY),
  );
  const ref = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const handleKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleDown);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleDown);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const toggleOpen = () => {
    if (!open) {
      setReminders(readJsonArray(REMINDERS_KEY));
      setNow(Date.now());
    }
    setOpen((o) => !o);
  };

  const dismissedSet = useMemo(() => new Set(dismissed), [dismissed]);

  const items = useMemo(() => {
    if (!user) return [];

    const weekAhead = now + 7 * 86400000;
    const list = [];

    reminders.forEach((r) => {
      const eventTime = parseEventDateTime(r.eventDate, r.eventTime).getTime();
      const due = new Date(r.reminderDate).getTime();
      if (!Number.isNaN(due) && due <= now && eventTime >= now) {
        list.push({
          id: `rem-${r.eventId}-${r.eventDate}-${r.eventTime || ""}`,
          kind: "reminder",
          title: `Reminder: ${r.eventTitle}`,
          text: `Starts ${r.eventDate}${r.eventTime ? ` at ${r.eventTime}` : ""}`,
        });
      }
    });

    (state.bookings || []).forEach((b) => {
      if (b.userId !== user.id || b.status !== "confirmed") return;
      const start = parseEventDateTime(b.date, b.time).getTime();
      if (start >= now && start <= weekAhead) {
        list.push({
          id: `bk-${b.id}`,
          kind: "booking",
          title: b.title,
          text: `Upcoming: ${b.date}${b.time ? ` at ${b.time}` : ""}`,
        });
      }
    });

    return list.filter((item) => !dismissedSet.has(item.id));
  }, [user, reminders, state.bookings, dismissedSet, now]);

  if (!user) return null;

  const dismissAll = () => {
    const ids = Array.from(new Set([...dismissed, ...items.map((i) => i.id)]));
    setDismissed(ids);
    writeJsonSafe(DISMISSED_KEY, ids);
  };

  const dismissOne = (id) => {
    const ids = Array.from(new Set([...dismissed, id]));
    setDismissed(ids);
    writeJsonSafe(DISMISSED_KEY, ids);
  };

  return (
    <div className="notif" ref={ref}>
      <button
        type="button"
        className="hp-icon-btn notif-btn"
        onClick={toggleOpen}
        aria-label="Notifications"
        aria-expanded={open}
      >
        <Bell size={17} strokeWidth={1.8} />
        {items.length > 0 && (
          <span className="hp-count-badge">{items.length}</span>
        )}
      </button>

      {open && (
        <div className="notif-panel" role="region" aria-label="Notifications">
          <div className="notif-head">
            <strong>Notifications</strong>
            {items.length > 0 && (
              <button
                type="button"
                className="notif-link-btn"
                onClick={dismissAll}
              >
                Clear all
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <p className="notif-empty">You’re all caught up.</p>
          ) : (
            items.map((item) => (
              <div key={item.id} className="notif-item">
                <span className="notif-icon" aria-hidden="true">
                  {item.kind === "reminder" ? (
                    <Clock size={16} strokeWidth={1.8} />
                  ) : (
                    <Ticket size={16} strokeWidth={1.8} />
                  )}
                </span>
                <div className="notif-body">
                  <strong>{item.title}</strong>
                  <span>{item.text}</span>
                </div>
                <button
                  type="button"
                  className="notif-link-btn"
                  onClick={() => dismissOne(item.id)}
                  aria-label="Dismiss notification"
                >
                  <X size={15} strokeWidth={1.8} />
                </button>
              </div>
            ))
          )}

          <Link
            to="/profile"
            className="notif-foot"
            onClick={() => setOpen(false)}
          >
            View my bookings
          </Link>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;