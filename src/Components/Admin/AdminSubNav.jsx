import { Link, useLocation } from "react-router";
import {
  LayoutDashboard,
  SlidersHorizontal,
  PlusCircle,
  Users,
  CalendarCheck,
  Wand2,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../../Context/AuthContext";
import { useEvents } from "../../Context/EventContext";
import { useBookings } from "../../Context/BookingContext";

function AdminSubNav() {
  const { user, registeredUsers } = useAuth();
  const { state: eventState } = useEvents();
  const { state: bookingState } = useBookings();
  const location = useLocation();

  if (!user || user.role !== "admin") return null;

  const isAdminRoute =
    location.pathname.startsWith("/admin") ||
    location.pathname.startsWith("/studio");

  if (!isAdminRoute) return null;

  const totalUsers = 2 + (registeredUsers?.length || 0);

  const tabs = [
    {
      label: "Overview",
      to: "/admin",
      icon: LayoutDashboard,
      isActive: location.pathname === "/admin",
    },
    {
      label: "Manage & Edit Events",
      to: "/admin/manage-events",
      icon: SlidersHorizontal,
      badge: eventState.events.length,
      isActive:
        location.pathname === "/admin/manage-events" ||
        location.pathname.startsWith("/admin/edit-event"),
    },
    {
      label: "Add Event",
      to: "/admin/add-event",
      icon: PlusCircle,
      isActive: location.pathname === "/admin/add-event",
    },
    {
      label: "Users",
      to: "/admin/manage-users",
      icon: Users,
      badge: totalUsers,
      isActive: location.pathname === "/admin/manage-users",
    },
    {
      label: "Bookings",
      to: "/admin/bookings",
      icon: CalendarCheck,
      badge: bookingState.bookings.length,
      isActive: location.pathname === "/admin/bookings",
    },
    {
      label: "Poster Studio",
      to: "/studio",
      icon: Wand2,
      isActive: location.pathname.startsWith("/studio"),
    },
  ];

  return (
    <div className="hp-admin-subnav" role="navigation" aria-label="Admin workspace sections">
      <div className="hp-admin-subnav-inner">
        <span className="hp-admin-subnav-brand">
          <ShieldCheck size={14} strokeWidth={2} aria-hidden="true" />
          <span>Admin Console</span>
        </span>

        <div className="hp-admin-subnav-tabs">
          {tabs.map(({ label, to, icon: Icon, badge, isActive }) => (
            <Link
              key={to}
              to={to}
              className={`hp-admin-tab ${isActive ? "is-active" : ""}`}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon size={15} strokeWidth={1.9} aria-hidden="true" />
              <span>{label}</span>
              {typeof badge === "number" && (
                <span className="hp-admin-tab-badge hp-tabular">{badge}</span>
              )}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export default AdminSubNav;
