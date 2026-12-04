export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <circle cx="16" cy="16" r="15" fill="#0f4852" />
        <circle cx="16" cy="16" r="9" fill="none" stroke="#2dd4bf" strokeWidth="2" />
        <circle cx="19.5" cy="13" r="3" fill="#2dd4bf" />
      </svg>
      <span className="text-lg font-semibold tracking-tight text-petroleo-800">Nevia</span>
    </span>
  );
}
