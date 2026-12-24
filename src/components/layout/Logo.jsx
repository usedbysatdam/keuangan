import { GraduationCap } from "lucide-react";

export default function Logo({ light = false, compact = false, href = "/" }) {
  return (
    <a
      href={href}
      className={`logo${light ? " logo--light" : ""}`}
      aria-label="EDUCRAZY — ke beranda"
    >
      <span className="logo__mark" aria-hidden="true">
        <GraduationCap strokeWidth={2.4} />
      </span>
      {compact ? null : (
        <span className="logo__text">
          EDUCRAZY<em>.</em>
        </span>
      )}
    </a>
  );
}
