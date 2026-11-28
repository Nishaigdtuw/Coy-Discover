"use client";

import { Compass, HeartHandshake, House, Sparkle } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { name: "Home", href: "/", icon: House },
  { name: "Discover", href: "/discover", icon: Compass },
  { name: "Matches", href: "/discover/matches", icon: HeartHandshake },
];

export function Navigation() {
  const pathname = usePathname();
  return (
    <header className="site-header">
      <div className="shell nav-shell">
        <Link href="/" className="wordmark" aria-label="Coy Discover home">
          <span className="brand-mark">
            <Sparkle size={17} fill="currentColor" aria-hidden />
          </span>
          Coy<span className="wordmark-secondary"> Discover</span>
        </Link>
        <nav aria-label="Main navigation">
          {navItems.map(({ name, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={pathname === href ? "page" : undefined}
            >
              <Icon size={17} aria-hidden />
              {name}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
