import { NavLink } from "react-router-dom";
import { ModeToggle } from "./ModeToggle";

const LINKS = [
  { to: "/", label: "Dashboard" },
  { to: "/organizations", label: "Organizations" },
  { to: "/contacts", label: "Contacts" },
  { to: "/deals", label: "Deals" },
  { to: "/pipeline", label: "Pipeline" },
];

export function Topbar() {
  return (
    <header className="topbar">
      <div className="brand">
        <strong>Accountable</strong>
        <p>Sales CRM</p>
      </div>
      <div className="topbar-end">
        <nav className="nav">
          {LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/"}
              className={({ isActive }) =>
                isActive ? "nav-link is-active" : "nav-link"
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
        <ModeToggle />
      </div>
    </header>
  );
}
