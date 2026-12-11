export default function Card({ children, className = "", hover = false }) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${
        hover ? "transition hover:border-teal-200 hover:shadow-md" : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}
