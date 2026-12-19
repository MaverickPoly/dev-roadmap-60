import { Link, useLocation } from "react-router-dom";

export const TABS = [
  ["/", "Today"],
  ["/plan", "Plan"],
  ["/resources", "Resources"],
  ["/log", "Log"],
  ["/checkpoints", "Checkpoints"],
  ["/playbook", "Playbook"],
] as const;

export function Header() {
  const { pathname } = useLocation();
  // Day pages belong to the Plan tab.
  const section = pathname.startsWith("/day/") ? "/plan" : pathname;
  return (
    <header className="top">
      <div className="wrap">
        <div className="top-row">
          <div className="brand">60 days<span>.</span>dev</div>
          <div className="spacer" />
          <div className="sync" role="status"><i /><span>Saved on this device</span></div>
        </div>
        <nav className="tabs" aria-label="Sections">
          {TABS.map(([to, label]) => (
            <Link key={to} to={to} aria-current={section === to ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
