import { useState, useEffect, useMemo, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { motion } from "motion/react";
import {
  Sun,
  Moon,
  Search,
  Heart,
  Film,
  Theater,
  Compass,
  Mic2,
  Palmtree,
  ShieldCheck,
  User,
  LogOut,
  Ticket,
  Menu,
  X,
  Wand2,
  ChevronDown,
  LayoutDashboard,
  PlusCircle,
  SlidersHorizontal,
  Users,
  CalendarCheck,
  ArrowLeft,
} from "lucide-react";
import { useAuth } from "../../Context/AuthContext";
import { useTheme } from "../../Context/ThemeContext";
import { useWishlist } from "../../Context/WishlistContext";
import { useEvents } from "../../Context/EventContext";
import { handleImageError } from "../../Data/eventImages";
import NotificationBell from "./NotificationBell";

const ENTERTAINMENT_LINKS = [
  { label: "Movies", to: "/movies", icon: Film },
  { label: "Plays", to: "/plays", icon: Theater },
  { label: "Shows", to: "/shows", icon: Mic2 },
  { label: "Activities", to: "/activities", icon: Compass },
];

const GETAWAY_LINKS = [
  { label: "Resorts & Hotels", to: "/resorts", icon: Palmtree },
];

const ADMIN_WORKSPACE_LINKS = [
  {
    label: "Overview",
    desc: "Revenue, health score & moderation",
    to: "/admin",
    icon: LayoutDashboard,
  },
  {
    label: "Manage & Edit Events",
    desc: "Edit listings, pricing & covers",
    to: "/admin/manage-events",
    icon: SlidersHorizontal,
  },
  {
    label: "Add Event",
    desc: "Publish a new show or stay",
    to: "/admin/add-event",
    icon: PlusCircle,
  },
  {
    label: "Users",
    desc: "Accounts, roles & access",
    to: "/admin/manage-users",
    icon: Users,
  },
  {
    label: "Bookings",
    desc: "Orders, tickets & status",
    to: "/admin/bookings",
    icon: CalendarCheck,
  },
  {
    label: "Poster Studio",
    desc: "Create & remix artwork",
    to: "/studio",
    icon: Wand2,
  },
];

function Navbar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { wishlist } = useWishlist();
  const { state } = useEvents();
  const [searchQuery, setSearchQuery] = useState("");
  const [menuState, setMenuState] = useState({
    route: "",
    drawer: false,
    adminMenu: false,
    suggestions: false,
  });
  const [segmentChoice, setSegmentChoice] = useState("entertainment");
  const navRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();
  const routeKey = `${location.pathname}${location.search}`;

  const isAdmin = user?.role === "admin";
  const isAdminView =
    isAdmin &&
    (location.pathname.startsWith("/admin") ||
      location.pathname.startsWith("/studio"));

  const isSameRoute = menuState.route === routeKey;
  const drawerOpen = isSameRoute && menuState.drawer;
  const adminMenuOpen = isSameRoute && menuState.adminMenu;
  const showSuggestions = isSameRoute && menuState.suggestions;

  const setDrawerOpen = (next) =>
    setMenuState((prev) => {
      const same = prev.route === routeKey;
      const current = same && prev.drawer;
      const val = typeof next === "function" ? next(current) : next;
      return {
        route: routeKey,
        drawer: val,
        adminMenu: false,
        suggestions: val ? same && prev.suggestions : false,
      };
    });

  const setAdminMenuOpen = (next) =>
    setMenuState((prev) => {
      const same = prev.route === routeKey;
      const current = same && prev.adminMenu;
      const val = typeof next === "function" ? next(current) : next;
      return {
        route: routeKey,
        drawer: same && prev.drawer,
        adminMenu: val,
        suggestions: false,
      };
    });

  const setShowSuggestions = (val) =>
    setMenuState((prev) => {
      const same = prev.route === routeKey;
      return {
        route: routeKey,
        drawer: same && prev.drawer,
        adminMenu: false,
        suggestions: Boolean(val),
      };
    });

  const activeSegment = location.pathname.startsWith("/resorts")
    ? "getaways"
    : ["/movies", "/plays", "/shows", "/activities"].some((p) =>
          location.pathname.startsWith(p),
        )
      ? "entertainment"
      : segmentChoice;

  const closeAllMenus = () => {
    setMenuState({
      route: routeKey,
      drawer: false,
      adminMenu: false,
      suggestions: false,
    });
  };

  // Close drawer, admin command menu, or search suggestions on outside click or Escape
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setMenuState({
          route: "",
          drawer: false,
          adminMenu: false,
          suggestions: false,
        });
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuState({
          route: "",
          drawer: false,
          adminMenu: false,
          suggestions: false,
        });
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const handleSegmentSwitch = (segment) => {
    setSegmentChoice(segment);
    if (user) {
      if (segment === "getaways" && !location.pathname.startsWith("/resorts")) {
        navigate("/resorts");
      } else if (
        segment === "entertainment" &&
        location.pathname.startsWith("/resorts")
      ) {
        navigate("/movies");
      }
    } else if (location.pathname !== "/") {
      navigate("/");
    }
    setDrawerOpen(false);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
      closeAllMenus();
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    setShowSuggestions(value.trim().length > 0);
  };

  const searchSuggestions = useMemo(() => {
    if (!searchQuery || searchQuery.trim().length < 2) return [];

    const query = searchQuery.trim().toLowerCase();
    return state.events
      .filter(
        (event) =>
          event.title.toLowerCase().includes(query) ||
          event.category.toLowerCase().includes(query) ||
          event.venue.toLowerCase().includes(query),
      )
      .slice(0, 5);
  }, [searchQuery, state.events]);

  const handleSuggestionClick = (event) => {
    navigate(`/event/${event.id}`);
    setSearchQuery("");
    closeAllMenus();
  };

  const handleLogout = () => {
    closeAllMenus();
    navigate("/", { replace: true });
    logout();
  };

  const visibleCategoryLinks =
    activeSegment === "getaways" ? GETAWAY_LINKS : ENTERTAINMENT_LINKS;

  return (
    <>
      {drawerOpen && (
        <div
          className="hp-drawer-backdrop"
          aria-hidden="true"
          onClick={closeAllMenus}
        />
      )}

      <header
        className={`hp-navbar ${isAdminView ? "hp-navbar-admin-mode" : ""}`}
        ref={navRef}
      >
        <nav className="hp-navbar-inner" aria-label="Main navigation">
          {/* Top Bar Row (Brand + Tablet/Phone Quick Controls) */}
          <div className="hp-navbar-bar">
            <Link className="hp-brand" to="/" onClick={closeAllMenus}>
              <span className="hp-brand-mark" aria-hidden="true">
                <Ticket size={18} strokeWidth={2} />
              </span>
              <span className="hp-brand-wordmark">Horizon Pass</span>
            </Link>

            {isAdminView && (
              <span className="hp-navbar-admin-pill">
                <ShieldCheck size={13} strokeWidth={2} aria-hidden="true" />
                <span>Admin</span>
              </span>
            )}

            {/* Quick utility controls visible on Tablet & Phone (< 1024px) */}
            <div className="hp-mobile-actions">
              {user && !isAdminView && (
                <>
                  <NotificationBell />
                  <Link
                    className="hp-icon-btn"
                    to="/wishlist"
                    aria-label="Wishlist"
                    onClick={closeAllMenus}
                  >
                    <Heart size={18} strokeWidth={1.8} />
                    {wishlist.length > 0 && (
                      <span className="hp-count-badge">{wishlist.length}</span>
                    )}
                  </Link>
                </>
              )}
              <button
                type="button"
                className="hp-icon-btn"
                onClick={toggleTheme}
                aria-label={
                  theme === "light"
                    ? "Switch to Midnight Horizon dark mode"
                    : "Switch to Sunset Horizon light mode"
                }
              >
                {theme === "light" ? (
                  <Moon size={18} strokeWidth={1.8} />
                ) : (
                  <Sun size={18} strokeWidth={1.8} />
                )}
              </button>
              <button
                type="button"
                className={`hp-icon-btn hp-menu-toggle ${drawerOpen ? "is-open" : ""}`}
                onClick={() => setDrawerOpen((prev) => !prev)}
                aria-label={
                  drawerOpen ? "Close navigation menu" : "Open navigation menu"
                }
                aria-expanded={drawerOpen}
                aria-controls="hp-nav-drawer"
              >
                {drawerOpen ? (
                  <X size={20} strokeWidth={1.9} />
                ) : (
                  <Menu size={20} strokeWidth={1.9} />
                )}
              </button>
            </div>
          </div>

          {/* Desktop Row (>= 1024px) & Structured Tablet/Phone Sheet (< 1024px) */}
          <div
            id="hp-nav-drawer"
            className={`hp-nav-collapse ${drawerOpen ? "is-open" : ""} ${
              user ? "is-member" : "is-guest"
            } ${isAdminView ? "is-admin-console" : ""}`}
          >
            {/* Clean Storefront Back-Link when inside Admin Console (Desktop) */}
            {isAdminView && (
              <div className="hp-admin-nav-context hp-desktop-only">
                <Link
                  to="/movies"
                  className="hp-admin-storefront-link"
                  onClick={closeAllMenus}
                >
                  <ArrowLeft size={14} strokeWidth={2} aria-hidden="true" />
                  <span>Back to Storefront</span>
                </Link>
                <span className="hp-admin-nav-sep" aria-hidden="true" />
                <Link
                  to="/search"
                  className="hp-admin-storefront-link"
                  onClick={closeAllMenus}
                >
                  <Search size={14} strokeWidth={1.9} aria-hidden="true" />
                  <span>Browse Catalog</span>
                </Link>
              </div>
            )}

            {/* 1. Live Search (Shown on storefront pages; hidden on desktop Admin mode for focus) */}
            {user && !isAdminView && (
              <div className="hp-drawer-section hp-drawer-search">
                <div className="hp-search-wrap">
                  <form className="hp-search-form" onSubmit={handleSearch}>
                    <Search
                      size={15}
                      strokeWidth={1.8}
                      className="hp-search-icon"
                      aria-hidden="true"
                    />
                    <input
                      className="hp-search-input"
                      type="search"
                      placeholder="Search movies, shows, resorts..."
                      value={searchQuery}
                      onChange={handleSearchChange}
                      onFocus={() =>
                        setShowSuggestions(searchQuery.trim().length > 0)
                      }
                      onBlur={() =>
                        setTimeout(() => setShowSuggestions(false), 180)
                      }
                    />
                    <button className="hp-search-submit" type="submit">
                      Go
                    </button>
                  </form>

                  {showSuggestions && searchSuggestions.length > 0 && (
                    <div className="hp-search-suggestions">
                      {searchSuggestions.map((event) => (
                        <button
                          key={event.id}
                          type="button"
                          className="suggestion-item"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            handleSuggestionClick(event);
                          }}
                        >
                          <img
                            src={event.imageUrl}
                            alt={event.title}
                            className="suggestion-image"
                            referrerPolicy="no-referrer"
                            onError={(e) =>
                              handleImageError(e, event.title, event.category)
                            }
                          />
                          <div className="suggestion-info">
                            <div className="suggestion-title">
                              {event.title}
                            </div>
                            <div className="suggestion-meta">
                              {event.category} · {event.venue}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 2. Experience Segment Switcher (Storefront mode, or inside mobile drawer) */}
            {!isAdminView && (
              <div className="hp-drawer-section hp-drawer-segment">
                <span className="hp-drawer-section-label">Experience</span>
                <div
                  className="hp-segment-control"
                  role="tablist"
                  aria-label="Browse experience type"
                >
                  {[
                    { id: "entertainment", label: "Entertainment" },
                    { id: "getaways", label: "Getaways" },
                  ].map((seg) => {
                    const isActive = activeSegment === seg.id;
                    return (
                      <button
                        key={seg.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`hp-segment-btn ${isActive ? "is-active" : ""}`}
                        onClick={() => handleSegmentSwitch(seg.id)}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="hp-nav-segment-pill"
                            className="hp-segment-indicator"
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                          />
                        )}
                        <span className="hp-segment-label">{seg.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. Primary Explore Links + Desktop Admin Command Switcher */}
            {user && !isAdminView && (
              <div className="hp-drawer-section hp-drawer-explore">
                <span className="hp-drawer-section-label">Explore</span>
                <ul
                  className={`hp-nav-links ${
                    visibleCategoryLinks.length === 1 ? "is-single-col" : ""
                  }`}
                >
                  {visibleCategoryLinks.map(({ label, to, icon: Icon }) => {
                    const isCurrent = location.pathname === to;
                    return (
                      <li className="hp-nav-item" key={to}>
                        <Link
                          className={`hp-nav-link ${isCurrent ? "active" : ""}`}
                          to={to}
                          onClick={closeAllMenus}
                        >
                          <span className="hp-nav-link-icon" aria-hidden="true">
                            <Icon size={15} strokeWidth={1.8} />
                          </span>
                          <span>{label}</span>
                        </Link>
                      </li>
                    );
                  })}

                  {/* Desktop Admin Quick-Access Command Popover (with all 6 Admin Tabs) */}
                  {isAdmin && (
                    <li className="hp-nav-item hp-desktop-only-item hp-admin-menu-wrap">
                      <button
                        type="button"
                        className={`hp-nav-link hp-admin-menu-trigger ${
                          adminMenuOpen ? "active" : ""
                        }`}
                        onClick={() => setAdminMenuOpen((prev) => !prev)}
                        aria-expanded={adminMenuOpen}
                        aria-haspopup="menu"
                      >
                        <span className="hp-nav-link-icon" aria-hidden="true">
                          <ShieldCheck size={15} strokeWidth={1.9} />
                        </span>
                        <span>Admin</span>
                        <ChevronDown
                          size={13}
                          strokeWidth={2.2}
                          className={`hp-chevron ${adminMenuOpen ? "is-open" : ""}`}
                          aria-hidden="true"
                        />
                      </button>

                      {adminMenuOpen && (
                        <div
                          className="hp-admin-command-popover"
                          role="menu"
                          aria-label="Admin console shortcuts"
                        >
                          <div className="hp-admin-command-head">
                            <span className="hp-admin-command-title">
                              Admin Console
                            </span>
                            <span className="hp-admin-command-sub">
                              Manage catalog, users, bookings & artwork
                            </span>
                          </div>
                          <div className="hp-admin-command-grid">
                            {ADMIN_WORKSPACE_LINKS.map((item) => {
                              const ItemIcon = item.icon;
                              const isCurrent =
                                location.pathname === item.to ||
                                (item.to === "/admin/manage-events" &&
                                  location.pathname.startsWith(
                                    "/admin/edit-event",
                                  ));
                              return (
                                <Link
                                  key={item.to}
                                  to={item.to}
                                  role="menuitem"
                                  className={`hp-admin-command-item ${
                                    isCurrent ? "is-current" : ""
                                  }`}
                                  onClick={closeAllMenus}
                                >
                                  <span
                                    className="hp-admin-command-icon"
                                    aria-hidden="true"
                                  >
                                    <ItemIcon size={16} strokeWidth={1.9} />
                                  </span>
                                  <span className="hp-admin-command-copy">
                                    <strong>{item.label}</strong>
                                    <small>{item.desc}</small>
                                  </span>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </li>
                  )}
                </ul>
              </div>
            )}

            {/* Mobile/Tablet Storefront Quick-Return when in Admin View */}
            {isAdminView && (
              <div className="hp-drawer-section hp-drawer-only">
                <span className="hp-drawer-section-label">Storefront</span>
                <ul className="hp-nav-links">
                  {ENTERTAINMENT_LINKS.map(({ label, to, icon: Icon }) => (
                    <li className="hp-nav-item" key={to}>
                      <Link
                        className="hp-nav-link"
                        to={to}
                        onClick={closeAllMenus}
                      >
                        <span className="hp-nav-link-icon" aria-hidden="true">
                          <Icon size={15} strokeWidth={1.8} />
                        </span>
                        <span>{label}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* 4. Flat Admin Workspace Tile Grid inside Tablet/Phone Drawer */}
            {isAdmin && (
              <div className="hp-drawer-section hp-drawer-admin hp-drawer-only">
                <span className="hp-drawer-section-label">Admin Workspace</span>
                <ul className="hp-drawer-admin-grid">
                  {ADMIN_WORKSPACE_LINKS.map((item) => {
                    const ItemIcon = item.icon;
                    const isCurrent =
                      location.pathname === item.to ||
                      (item.to === "/admin/manage-events" &&
                        location.pathname.startsWith("/admin/edit-event"));
                    return (
                      <li key={item.to}>
                        <Link
                          className={`hp-drawer-tile ${
                            isCurrent ? "is-current" : ""
                          }`}
                          to={item.to}
                          onClick={closeAllMenus}
                        >
                          <span className="hp-drawer-tile-icon" aria-hidden="true">
                            <ItemIcon size={16} strokeWidth={1.8} />
                          </span>
                          <span className="hp-drawer-tile-label">
                            {item.label}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* 5. Desktop Direct Utility Actions & Tablet/Phone Account Card */}
            <div className="hp-nav-utilities">
              <button
                type="button"
                className="hp-icon-btn hp-desktop-only"
                onClick={toggleTheme}
                aria-label={
                  theme === "light"
                    ? "Switch to Midnight Horizon dark mode"
                    : "Switch to Sunset Horizon light mode"
                }
                title={
                  theme === "light"
                    ? "Midnight Horizon (Dark)"
                    : "Sunset Horizon (Light)"
                }
              >
                {theme === "light" ? (
                  <Moon size={17} strokeWidth={1.8} />
                ) : (
                  <Sun size={17} strokeWidth={1.8} />
                )}
              </button>

              {user ? (
                <>
                  <div className="hp-desktop-only">
                    <NotificationBell />
                  </div>
                  {!isAdminView && (
                    <Link
                      className="hp-icon-btn hp-desktop-only"
                      to="/wishlist"
                      aria-label="Wishlist"
                      title="Wishlist"
                      onClick={closeAllMenus}
                    >
                      <Heart size={17} strokeWidth={1.8} />
                      {wishlist.length > 0 && (
                        <span className="hp-count-badge">{wishlist.length}</span>
                      )}
                    </Link>
                  )}

                  {/* Direct Desktop Profile Link + Direct Sign Out Button */}
                  <Link
                    className={`hp-user-btn hp-desktop-only ${
                      location.pathname === "/profile" ? "is-active" : ""
                    }`}
                    to="/profile"
                    title={`${user.name} · Profile & Tickets`}
                    onClick={closeAllMenus}
                  >
                    <span className="hp-user-avatar">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="hp-user-name">
                      {user.name.split(" ")[0]}
                    </span>
                  </Link>

                  <button
                    type="button"
                    className="hp-icon-btn hp-logout-icon-btn hp-desktop-only"
                    onClick={handleLogout}
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut size={16} strokeWidth={1.8} />
                  </button>

                  {/* Tablet & Phone Structured Account Card inside Drawer */}
                  <div className="hp-drawer-account-card hp-drawer-only">
                    <div className="hp-drawer-account-head">
                      <span className="hp-user-avatar hp-drawer-avatar">
                        {user.name.charAt(0).toUpperCase()}
                      </span>
                      <div className="hp-drawer-account-meta">
                        <strong className="hp-drawer-account-name">
                          {user.name}
                        </strong>
                        <span className="hp-drawer-account-sub">
                          {user.email ||
                            (isAdmin ? "Administrator" : "Horizon Pass Member")}
                        </span>
                      </div>
                    </div>
                    <div className="hp-drawer-account-actions">
                      <Link
                        className="hp-btn-secondary"
                        to="/profile"
                        onClick={closeAllMenus}
                      >
                        <User size={15} strokeWidth={1.8} />
                        <span>Profile & Tickets</span>
                      </Link>
                      <button
                        type="button"
                        className="hp-btn-ghost hp-mobile-logout"
                        onClick={handleLogout}
                      >
                        <LogOut size={15} strokeWidth={1.8} />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="hp-auth-actions">
                  <Link
                    className="hp-btn-ghost"
                    to="/login"
                    onClick={closeAllMenus}
                  >
                    Log in
                  </Link>
                  <Link
                    className="hp-btn-primary"
                    to="/register"
                    onClick={closeAllMenus}
                  >
                    Join Pass
                  </Link>
                </div>
              )}
            </div>
          </div>
        </nav>
      </header>
    </>
  );
}

export default Navbar;
