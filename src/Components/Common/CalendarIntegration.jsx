import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useToast } from "../../Context/ToastContext";
import {
  parseEventDateTime,
  useModalBehavior,
} from "../../Utils/useModalBehavior";

const CALENDARS = [
  { id: "google", name: "Google Calendar", icon: "📅", color: "#4285f4" },
  { id: "outlook", name: "Outlook", icon: "📧", color: "#0078d4" },
  { id: "yahoo", name: "Yahoo Calendar", icon: "📆", color: "#6001d2" },
  { id: "ics", name: "Download ICS", icon: "📥", color: "#28a745" },
];

const REMINDER_OPTIONS = [
  { value: "1hour", label: "1 hour before", ms: 60 * 60 * 1000 },
  { value: "1day", label: "1 day before", ms: 24 * 60 * 60 * 1000 },
  { value: "3days", label: "3 days before", ms: 3 * 24 * 60 * 60 * 1000 },
  { value: "1week", label: "1 week before", ms: 7 * 24 * 60 * 60 * 1000 },
];

function formatCompactUtc(date) {
  return date.toISOString().replace(/-|:|\.\d{3}/g, "");
}

function CalendarIntegration({ event, onClose }) {
  const { showToast } = useToast();
  const [selectedCalendar, setSelectedCalendar] = useState("google");
  const [reminderTime, setReminderTime] = useState("1day");

  useModalBehavior(onClose, { disabled: !event });

  const { startDate, endDate, links } = useMemo(() => {
    if (!event) return { startDate: null, endDate: null, links: {} };
    const start = parseEventDateTime(event.date, event.time);
    const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);

    const title = encodeURIComponent(event.title || "Horizon Pass Event");
    const details = encodeURIComponent(
      `${event.description || ""}\n\nVenue: ${event.venue || ""}\nCategory: ${event.category || ""}`,
    );
    const location = encodeURIComponent(event.venue || "");
    const dates = `${formatCompactUtc(start)}/${formatCompactUtc(end)}`;

    return {
      startDate: start,
      endDate: end,
      links: {
        google: `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}&location=${location}`,
        outlook: `https://outlook.live.com/calendar/0/deeplink/compose?subject=${title}&startdt=${start.toISOString()}&enddt=${end.toISOString()}&location=${location}&body=${details}`,
        yahoo: `https://calendar.yahoo.com/?v=60&view=d&type=20&title=${title}&st=${formatCompactUtc(start)}&et=${formatCompactUtc(end)}&desc=${details}&in_loc=${location}`,
      },
    };
  }, [event]);

  if (!event) return null;

  const handleDownloadIcs = () => {
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Horizon Pass//Event Calendar//EN",
      "BEGIN:VEVENT",
      `UID:${Date.now()}@horizonpass.com`,
      `DTSTAMP:${formatCompactUtc(new Date())}`,
      `DTSTART:${formatCompactUtc(startDate)}`,
      `DTEND:${formatCompactUtc(endDate)}`,
      `SUMMARY:${event.title || "Event"}`,
      `DESCRIPTION:${(event.description || "").replace(/\r?\n/g, "\\n")}\\n\\nVenue: ${event.venue || ""}\\nCategory: ${event.category || ""}`,
      `LOCATION:${event.venue || ""}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsContent], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(event.title || "event").replace(/\s+/g, "_")}.ics`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("Calendar file (.ics) downloaded.", "success");
  };

  const handleSetReminder = () => {
    const selectedOption =
      REMINDER_OPTIONS.find((o) => o.value === reminderTime) ||
      REMINDER_OPTIONS[1];
    const reminderDate = new Date(startDate.getTime() - selectedOption.ms);

    try {
      const existing = JSON.parse(
        localStorage.getItem("horizon_reminders") || "[]",
      );
      const reminders = Array.isArray(existing) ? existing : [];
      reminders.push({
        eventId: event.id,
        eventTitle: event.title,
        eventDate: event.date,
        eventTime: event.time,
        reminderDate: reminderDate.toISOString(),
        reminderTime,
        created: new Date().toISOString(),
      });
      localStorage.setItem("horizon_reminders", JSON.stringify(reminders));
    } catch {
      // Ignore storage quota or sandbox restrictions
    }

    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().catch(() => {});
    }

    showToast(
      `Reminder set for ${selectedOption.label} (${event.title}).`,
      "success",
    );
    onClose();
  };

  const activeCal =
    CALENDARS.find((c) => c.id === selectedCalendar) || CALENDARS[0];

  return createPortal(
    <div
      className="calendar-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-calendar-modal-title"
      onClick={onClose}
    >
      <div className="calendar-modal" onClick={(e) => e.stopPropagation()}>
        <div className="calendar-header">
          <h3 id="hp-calendar-modal-title">📅 Add to Calendar</h3>
          <button
            type="button"
            className="close-btn"
            onClick={onClose}
            aria-label="Close calendar dialog"
          >
            ×
          </button>
        </div>

        <div className="event-summary">
          <h4>{event.title}</h4>
          <p className="event-details">
            📅 {event.date} {event.time ? `at ${event.time}` : ""}
            <br />
            📍 {event.venue}
          </p>
        </div>

        <div className="calendar-section">
          <h4>Choose Calendar</h4>
          <div className="calendar-options">
            {CALENDARS.map((calendar) => (
              <button
                key={calendar.id}
                type="button"
                className={`calendar-option ${selectedCalendar === calendar.id ? "active" : ""}`}
                onClick={() => setSelectedCalendar(calendar.id)}
                style={{ "--calendar-color": calendar.color }}
              >
                <span className="calendar-icon">{calendar.icon}</span>
                <span className="calendar-name">{calendar.name}</span>
              </button>
            ))}
          </div>

          {selectedCalendar === "ics" ? (
            <button
              type="button"
              className="btn btn-add-calendar w-100"
              onClick={handleDownloadIcs}
            >
              Download {activeCal.name}
            </button>
          ) : (
            <a
              href={links[selectedCalendar]}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-add-calendar w-100"
              onClick={onClose}
            >
              Add to {activeCal.name}
            </a>
          )}
        </div>

        <div className="reminder-section">
          <h4>Set Reminder</h4>
          <div className="reminder-options">
            {REMINDER_OPTIONS.map((option) => (
              <label key={option.value} className="reminder-option">
                <input
                  type="radio"
                  name="reminder"
                  value={option.value}
                  checked={reminderTime === option.value}
                  onChange={(e) => setReminderTime(e.target.value)}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-set-reminder w-100"
            onClick={handleSetReminder}
          >
            🔔 Set Reminder
          </button>
        </div>

        <div className="calendar-note">
          <small className="text-muted">
            💡 Tip: You can also add this event to any calendar app using the
            ICS file.
          </small>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default CalendarIntegration;
