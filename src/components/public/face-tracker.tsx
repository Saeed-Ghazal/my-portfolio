/** The four corners alone, also set on the robot that does the tracking. */
export function TrackerFrame() {
  return (
    <svg
      viewBox="0 0 100 110"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-full"
    >
      <path d="M2 20V2h18M80 2h18v18M98 90v18H80M20 108H2V90" />
    </svg>
  );
}

/**
 * The Face-Tracking Robot's view of the portrait. The frame searches, finds
 * the face and stays on it, passing through the robot's three states. It sits
 * in the portrait's own layer, so it moves with the face. Decorative.
 */
export function FaceTracker() {
  return (
    <div className="tracker" aria-hidden>
      <TrackerFrame />
      <div className="tracker-status">
        <span className="tracker-light" />
        <span className="tracker-labels">
          <span>No face</span>
          <span>Off center</span>
          <span>Face centered</span>
        </span>
      </div>
    </div>
  );
}
