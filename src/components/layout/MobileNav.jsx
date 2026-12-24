"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { MOBILE_NAV, isNavActive } from "./nav-config";

export default function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="mobile-nav" aria-label="Navigasi bawah">
      {MOBILE_NAV.map((item) => {
        const active = isNavActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`mobile-nav__item${active ? " is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="mobile-nav__icon">
              {active ? (
                <motion.span
                  layoutId="mobile-nav-active"
                  className="mobile-nav__icon-bg"
                  transition={{ type: "spring", stiffness: 430, damping: 34 }}
                />
              ) : null}
              <Icon aria-hidden="true" />
            </span>
            <span>{item.shortLabel}</span>
          </Link>
        );
      })}
    </nav>
  );
}
