import { Inbox } from "lucide-react";

export default function EmptyState({
  icon: Icon = Inbox,
  title = "Belum ada data",
  description = "",
  action = null,
  compact = false,
}) {
  return (
    <div className={`empty-state${compact ? " empty-state--compact" : ""}`}>
      <span className="empty-state__icon" aria-hidden="true">
        <Icon />
      </span>
      <h3 className="empty-state__title">{title}</h3>
      {description ? <p className="empty-state__desc">{description}</p> : null}
      {action ? (
        <button type="button" className="btn btn--primary btn--sm" onClick={action.onClick}>
          {action.icon ? <action.icon aria-hidden="true" /> : null}
          {action.label}
        </button>
      ) : null}
    </div>
  );
}
