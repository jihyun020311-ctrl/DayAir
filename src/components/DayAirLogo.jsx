export default function DayAirLogo({ compact = false, className = '' }) {
  return (
    <span className={`dayair-logo ${className}`} aria-label="DayAir">
      <img
        className="dayair-logo-mark"
        src="/dayair-icon.svg"
        alt=""
        aria-hidden="true"
      />
      {!compact && (
        <span className="dayair-logo-word">
          Day<span>Air</span>
        </span>
      )}
    </span>
  );
}