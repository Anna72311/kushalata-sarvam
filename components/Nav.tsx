"use client";

import { useState } from "react";
import { LocaleSwitcher } from "@/components/LocaleProvider";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/trends", label: "Popular skills" },
  { href: "/plan", label: "Learning plan" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/games", label: "Interactive Games" },
  { href: "/tutor", label: "Voice tutor" },
  { href: "/chant", label: "Chant" },
  { href: "/tour", label: "Audio tour" },
];

export default function Nav({ active }: { active: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="topbar">
      <div className="brand">
        <img src="/logo.svg" alt="" width={34} height={34} />
        कुशलता · Kuśalatā
      </div>

      <button
        className="nav-toggle"
        aria-label="Toggle menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "✕" : "☰"}
      </button>

      <nav className={"navlinks" + (open ? " open" : "")}>
        {LINKS.map((l) => (
          <a
            key={l.href}
            href={l.href}
            className={l.href === active ? "active" : ""}
            onClick={() => setOpen(false)}
          >
            {l.label}
          </a>
        ))}
      </nav>

      <div className="nav-right">
        <LocaleSwitcher />
        <div className="avatar">A</div>
      </div>
    </header>
  );
}
