
export default function TemperatureBar({ low, high }) {
  const min = Number(low);
  const max = Number(high);

  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    min > max ||
    low == null ||
    high == null
  ) {
    return null;
  }

  return (
    <div
      className="dayair-temperature-bar"
      aria-label={`최저 ${min}도, 최고 ${max}도`}
    >
      <span className="temp-low">{min}°</span>

      <div className="temp-bar-track">
        <div className="temp-bar-gradient" />
      </div>

      <span className="temp-high">{max}°</span>
    </div>
  );
}
