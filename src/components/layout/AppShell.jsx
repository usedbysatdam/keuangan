"use client";

import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import MobileNav from "./MobileNav";
import PageTransition from "./PageTransition";
import ScrollRevealInit from "./ScrollRevealInit";
import { getPageMeta } from "./nav-config";

export default function AppShell({ children }) {
  const pathname = usePathname();
  const meta = getPageMeta(pathname);
  const hideMobileNav = pathname === "/finance";

  return (
    <MotionConfig reducedMotion="user">
      <a href="#konten-utama" className="skip-link">
        Lewati ke konten
      </a>
      <div className={`app-shell${hideMobileNav ? " app-shell--no-mobile-nav" : ""}`}>
        <Sidebar />
        <div className="app-main">
          <Topbar meta={meta} />
          <main className="app-content" id="konten-utama">
            <PageTransition>{children}</PageTransition>
          </main>
        </div>
        {hideMobileNav ? null : <MobileNav />}
        <ScrollRevealInit />
      </div>
    </MotionConfig>
  );
}
