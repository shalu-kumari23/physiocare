import { AlertCircle, CheckCircle2, Info, AlertTriangle } from "lucide-react";

const ALERT_STYLES = {
  info: {
    container: "border-sky-200 bg-sky-50 text-sky-900",
    Icon: Info
  },
  success: {
    container: "border-emerald-200 bg-emerald-50 text-emerald-900",
    Icon: CheckCircle2
  },
  warning: {
    container: "border-amber-200 bg-amber-50 text-amber-900",
    Icon: AlertTriangle
  },
  error: {
    container: "border-rose-200 bg-rose-50 text-rose-900",
    Icon: AlertCircle
  }
};

export default function Alert({ type = "info", title, children, className = "" }) {
  const { container, Icon } = ALERT_STYLES[type] || ALERT_STYLES.info;
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="space-y-0.5">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
