function parseBookingDate(value) {
  if (typeof value !== "string" || !value.trim()) return null;
  const dateValue = value.trim();
  const normalizedValue = /^\d{4}-\d{2}-\d{2}$/.test(dateValue)
    ? `${dateValue}T00:00:00`
    : dateValue;
  const date = new Date(normalizedValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

function RevenueChart({ bookings = [], events = [] }) {
  const eventsById = new Map(events.map((event) => [String(event.id), event]));
  const revenueByCategory = new Map();
  const bookingsByDate = new Map();
  const topEvents = new Map();

  bookings.forEach((booking) => {
    const event = eventsById.get(String(booking.eventId));
    const revenue = Number(booking.totalPrice) || 0;
    const quantity = Number(booking.quantity) || 0;

    if (event) {
      revenueByCategory.set(
        event.category,
        (revenueByCategory.get(event.category) || 0) + revenue,
      );
      topEvents.set(
        event.title,
        (topEvents.get(event.title) || 0) + quantity,
      );
    }

    const date = parseBookingDate(
      booking.bookingDate || booking.date || booking.createdAt,
    );
    if (date) {
      const dateKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");
      const entry = bookingsByDate.get(dateKey) || { date, revenue: 0 };
      entry.revenue += revenue;
      bookingsByDate.set(dateKey, entry);
    }
  });

  const categoryValues = [...revenueByCategory.entries()];
  const maxCategoryRevenue = Math.max(
    1,
    ...categoryValues.map(([, revenue]) => revenue),
  );
  const dateValues = [...bookingsByDate.entries()].sort(([a], [b]) =>
    a.localeCompare(b),
  );
  const maxDateRevenue = Math.max(
    1,
    ...dateValues.map(([, value]) => value.revenue),
  );
  const topEventsList = [...topEvents.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <div className="hp-revenue-chart">
      <h5 className="mb-3">Revenue by Category</h5>
      {categoryValues.length === 0 ? (
        <p className="text-muted">No revenue data in this range.</p>
      ) : (
        <div className="hp-revenue-category-chart">
          {categoryValues.map(([category, revenue]) => (
            <div className="hp-revenue-chart-item" key={category}>
              <div className="hp-revenue-bar-track">
                <div
                  className="hp-revenue-bar is-category"
                  style={{
                    height: `${Math.max(8, (revenue / maxCategoryRevenue) * 112)}px`,
                  }}
                  role="img"
                  aria-label={`${category}: ₹${revenue.toFixed(0)}`}
                />
              </div>
              <small className="hp-revenue-chart-label" title={category}>
                {category}
              </small>
              <small className="hp-revenue-chart-value">
                ₹{revenue.toFixed(0)}
              </small>
            </div>
          ))}
        </div>
      )}

      <h5 className="mb-3 mt-4">Bookings Over Time (Revenue per Date)</h5>
      {dateValues.length === 0 ? (
        <p className="text-muted">No revenue data in this range.</p>
      ) : (
        <div
          className="hp-revenue-timeline"
          role="group"
          aria-label="Revenue per booking date"
        >
          {dateValues.map(([dateKey, value]) => (
            <div className="hp-revenue-chart-item" key={dateKey}>
              <div className="hp-revenue-bar-track">
                <div
                  className="hp-revenue-bar is-date"
                  style={{
                    height: `${Math.max(8, (value.revenue / maxDateRevenue) * 112)}px`,
                  }}
                  role="img"
                  aria-label={`₹${value.revenue.toFixed(0)} on ${value.date.toLocaleDateString()}`}
                />
              </div>
              <small className="hp-revenue-chart-label">
                {value.date.toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })}
              </small>
              <small className="hp-revenue-chart-value">
                ₹{value.revenue.toFixed(0)}
              </small>
            </div>
          ))}
        </div>
      )}

      <h5 className="mb-3 mt-4">Top Selling Events</h5>
      {topEventsList.length === 0 ? (
        <p className="text-muted">No sales in this range.</p>
      ) : (
        <ul className="list-group">
          {topEventsList.map(([title, quantity]) => (
            <li
              key={title}
              className="list-group-item d-flex justify-content-between gap-3"
            >
              <span className="hp-revenue-event-title">{title}</span>
              <span className="text-nowrap">{quantity} tickets</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default RevenueChart;
