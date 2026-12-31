// Radii of the floor rings a LiDAR draws around itself, closer together near
// the sensor.
const RINGS = [70, 112, 164, 228, 306, 400, 490];

/**
 * A soft light and the scan rings from the hero, set behind the plain sections
 * so they share its atmosphere. Decorative.
 */
export function ScanRings({ className }: { className: string }) {
  return (
    <div className={`scan-rings ${className}`}>
      {/* Stretched to the box, so the rings lie flat like a floor. */}
      <svg
        viewBox="-500 -500 1000 1000"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        {RINGS.map((radius) => (
          <circle
            key={radius}
            vectorEffect="non-scaling-stroke"
            r={radius}
            strokeWidth={2.2 + radius / 260}
            strokeLinecap="round"
            strokeDasharray={`0 ${7 + radius / 40}`}
          />
        ))}
      </svg>
    </div>
  );
}
