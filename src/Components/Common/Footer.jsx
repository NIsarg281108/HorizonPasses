import { Link } from "react-router";
import { Ticket } from "lucide-react";
import { useAuth } from "../../Context/AuthContext";

const YEAR = new Date().getFullYear();

function Footer() {
  const { user } = useAuth();

  const explore = [
    { label: "Movies", to: "/movies" },
    { label: "Plays", to: "/plays" },
    { label: "Shows", to: "/shows" },
    { label: "Activities", to: "/activities" },
    { label: "Resorts & Hotels", to: "/resorts" },
  ];

  const account = user
    ? [
        { label: "My profile", to: "/profile" },
        { label: "My wishlist", to: "/wishlist" },
        { label: "My bookings", to: "/profile" },
      ]
    : [
        { label: "Log in", to: "/login" },
        { label: "Create account", to: "/register" },
      ];

  const help = [
    { label: "Search events", to: "/search" },
    { label: "Booking help", to: "/profile" },
    { label: "Contact concierge", href: "mailto:support@horizonpass.example" },
  ];

  return (
    <footer className="site-footer hp-footer">
      <div className="container">
        <div className="hp-footer-top">
          <div className="hp-footer-brand">
            <div className="hp-footer-logo">
              <span className="hp-brand-mark" aria-hidden="true">
                <Ticket size={17} strokeWidth={2} />
              </span>
              <span className="hp-footer-wordmark">Horizon Pass</span>
            </div>
            <p className="hp-footer-tagline">
              <span className="hp-footer-tagline-main">Book the show.</span>
              <span className="hp-footer-tagline-sub">
                Stay the night. <em>Chase the Horizon.</em>
              </span>
            </p>
          </div>

          <FooterColumn title="Explore" links={explore} />
          <FooterColumn title="Account" links={account} />
          <FooterColumn title="Concierge" links={help} />
        </div>

        <div className="hp-footer-bottom">
          <span>© {YEAR} Horizon Pass. All rights reserved.</span>
          <span className="hp-footer-legal">
            <Link to="/">Privacy</Link>
            <Link to="/">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({ title, links }) {
  return (
    <div className="hp-footer-col">
      <h6>{title}</h6>
      <ul>
        {links.map((link) => (
          <li key={link.label}>
            {link.href ? (
              <a href={link.href}>{link.label}</a>
            ) : (
              <Link to={link.to}>{link.label}</Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default Footer;