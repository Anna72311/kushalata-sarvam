const LINKS = [
  { href: "/", label: "Home" },
  { href: "/trends", label: "Skills 2026" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/games", label: "Interactive Games" },
  { href: "/chant", label: "Chant" },
  { href: "/tour", label: "Audio tour" },
];

export default function Nav({ active }: { active: string }) {
  return (
    <header className="topbar">
      <div className="brand">कुशलता · Kuśalatā</div>
      <nav className="navlinks">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} className={l.href === active ? "active" : ""}>
            {l.label}
          </a>
        ))}
      </nav>
      <div className="nav-right">
        <div className="avatar">A</div>
      </div>
    </header>
  );
}
