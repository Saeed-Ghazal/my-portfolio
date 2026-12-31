// What the 3D robot and the ball game share. Kept apart from the scene, so the
// page does not load the 3D code for it.

/** Things look this much smaller for each robot height that they are back. */
export const DRIVE_SHRINK = 0.55;
/** On the screen the floor is this much shorter from front to back. */
export const FLOOR = 0.45;

/** In pixels from its parking place: x to the right, y down the screen. */
export type RobotPlace = {
  x: number;
  y: number;
  /** The direction it faces: 0 toward the viewer, a quarter turn to the right. */
  yaw: number;
  /** Its height, and that of a table tennis ball beside it. */
  size: number;
  ball: number;
  /** How far it can go: to the left, and back. */
  reach: number;
  depth: number;
};
