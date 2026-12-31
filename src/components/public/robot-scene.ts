import {
  ACESFilmicToneMapping,
  Box3,
  Color,
  DirectionalLight,
  HemisphereLight,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
  type Object3D,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRIVE_SHRINK, FLOOR, type RobotPlace } from "./robot-floor";

const MODEL = "/models/robot-a21.glb";
const DRIVE_SECONDS = 2.4;
const FIELD_OF_VIEW = 20;
/** Looks slightly down on the robot, as in the CAD views. */
const CAMERA_PITCH = MathUtils.degToRad(13);
const REST_YAW = MathUtils.degToRad(-32);
const REACH = MathUtils.degToRad(48);

export type RobotRemote = {
  /** Drives it over the page, by a direction on the screen: x to the right and
      y down, each from -1 to 1. Null ends the drive. */
  drive: (direction: { x: number; y: number } | null) => void;
  /** Turns once around itself. */
  spin: () => void;
  /** Where it is, and the floor it can drive on. */
  place: () => RobotPlace;
};

export type RobotScene = RobotRemote & {
  /** Starts or freezes the motion; the picture stays as it is. */
  setRunning: (running: boolean) => void;
  /** Pointer position in the window, or null when it leaves. */
  lookAt: (pointer: { x: number; y: number } | null) => void;
  /** How far it should be driven off to the right: 0 parked, 1 out of view. It
      drives there, or with `now` is simply put there. */
  leave: (amount: number, now?: boolean) => void;
  /** A free robot stays where it was driven to and no longer leaves. One that
      is not free goes back to its slot. */
  setFree: (free: boolean) => void;
  resize: () => void;
  dispose: () => void;
};

/** Share of the drive after which it has all but stopped. */
const ARRIVED = 0.72;

/** Share of the way in it covers per second at most, so it never darts in. */
const RETURN_SPEED = 0.85;

/** In its own heights per second. */
const DRIVE_SPEED = 2.1;
/** How far back it can go when driven, in its own heights. */
const DRIVE_DEPTH = 0.42;
/** Of a table tennis ball, in metres. */
const BALL = 0.04;
const SPIN_SECONDS = 1.3;

/** The way from one angle to another, the short way round. */
const turnTo = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * Draws the A-21 robot. It drives in from the right, stops on `slot`, then
 * turns toward the pointer. `still` shows it parked, for reduced motion.
 * `away` starts it out of view, to be called in with `leave(0)`. `onArrive` is
 * called once, when it has driven in. Its wheels turn by the distance they
 * really cover.
 */
export async function createRobotScene(
  canvas: HTMLCanvasElement,
  slot: HTMLElement,
  {
    still,
    sway,
    away,
    onArrive,
  }: { still: boolean; sway: boolean; away: boolean; onArrive?: () => void },
): Promise<RobotScene> {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 20);

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.3;
  room.dispose();
  pmrem.dispose();

  // Lit by the page: lilac from above, a violet edge from behind.
  scene.add(new HemisphereLight("#e9deff", "#4a1fa0", 0.9));
  const key = new DirectionalLight("#fff6ff", 2.8);
  key.position.set(-3, 2.6, 2);
  const rim = new DirectionalLight("#a066ff", 6);
  rim.position.set(2.5, 1.6, -2.5);
  const edge = new DirectionalLight("#c04dff", 3);
  edge.position.set(-3, 0.8, -1.5);
  scene.add(key, rim, edge);

  let model: Object3D;
  try {
    model = (await new GLTFLoader().loadAsync(MODEL)).scene;
  } catch (error) {
    environment.dispose();
    renderer.dispose();
    throw error;
  }

  const recolor: Record<string, string> = {
    body: "#a399ba",
    yellow: "#a77bff",
  };
  model.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const material = node.material;
    if (material instanceof MeshStandardMaterial && recolor[material.name])
      material.color = new Color(recolor[material.name]);
  });

  // Turns about its own middle, with the wheels standing on zero.
  const bounds = new Box3().setFromObject(model);
  model.position.x -= (bounds.min.x + bounds.max.x) / 2;
  model.position.z -= (bounds.min.z + bounds.max.z) / 2;
  model.position.y -= bounds.min.y;
  const robotHeight = bounds.max.y - bounds.min.y;
  const robot = new Group();
  robot.add(model);
  scene.add(robot);

  const wheels = (["L", "R"] as const).flatMap((side) =>
    [1, 2, 3].flatMap((index) => {
      const node = model.getObjectByName(`Wheel_${side}${index}`);
      return node ? [{ node, side: side === "L" ? -1 : 1 }] : [];
    }),
  );
  // Axle height above the ground, and half the distance between the sides.
  const WHEEL_RADIUS = 0.0325;
  const TRACK = 0.124;

  let restX = 0;
  let startX = 0;
  let elapsed = still || away ? DRIVE_SECONDS : 0;
  let arrived = still || away;
  let clock = 0;
  let yaw = REST_YAW;
  let idleYaw = REST_YAW;
  let leaving = away && !still ? 1 : 0;
  let leaveTarget = leaving;
  /** The side it faces while driving: 1 on the way out, -1 on the way in. */
  let heading = -1;
  let x = 0;
  let pointer: { x: number; y: number } | null = null;
  let request = 0;
  let previous = 0;

  // Driven by the visitor, the whole canvas moves over the page. In pixels
  // from the slot; `y` is up the screen, so away from the viewer, below zero.
  let direction: { x: number; y: number } | null = null;
  let free = false;
  const away2d = { x: 0, y: 0 };
  const speed = { x: 0, y: 0 };
  let driveYaw = REST_YAW;
  /** How much its yaw follows the drive: 0 not at all, 1 fully. */
  let driven = 0;
  let spinning = 0;

  const render = () => renderer.render(scene, camera);

  /** Moves the canvas; gives the distance covered, in the model's metres. */
  const driveOver = (seconds: number) => {
    const size = slot.offsetHeight;
    const steered = direction && leaveTarget < 0.02 && leaving < 0.02;
    if (!steered && !away2d.x && !away2d.y) return 0;
    const top = DRIVE_SPEED * size;
    const wanted = steered
      ? { x: direction!.x * top, y: direction!.y * top * FLOOR }
      : free
        ? { x: 0, y: 0 }
        : {
          x: MathUtils.clamp(away2d.x * -5, -top * 1.6, top * 1.6),
          y: away2d.y * -5,
        };
    const ease = 1 - Math.exp(-seconds * 9);
    speed.x += (wanted.x - speed.x) * ease;
    speed.y += (wanted.y - speed.y) * ease;
    const before = { ...away2d };
    away2d.x = MathUtils.clamp(
      away2d.x + speed.x * seconds,
      -slot.offsetLeft,
      0,
    );
    away2d.y = MathUtils.clamp(
      away2d.y + speed.y * seconds,
      -DRIVE_DEPTH * size,
      0,
    );
    if (!steered && !free && Math.hypot(away2d.x, away2d.y) < 1)
      away2d.x = away2d.y = speed.x = speed.y = 0;
    const moved = { x: away2d.x - before.x, y: away2d.y - before.y };

    const scale = 1 + (away2d.y / size) * DRIVE_SHRINK;
    canvas.style.transform =
      away2d.x || away2d.y
        ? `translate(${away2d.x.toFixed(1)}px, ${away2d.y.toFixed(1)}px) scale(${scale.toFixed(3)})`
      : "";
    // Faces where it is told to go, also while a wall holds it.
    if (Math.hypot(wanted.x, wanted.y) > top * 0.08)
      driveYaw +=
        turnTo(driveYaw, Math.atan2(wanted.x, wanted.y / FLOOR)) *
        (1 - Math.exp(-seconds * 8));
    return (Math.hypot(moved.x, moved.y / FLOOR) / size) * robotHeight;
  };

  const pose = (seconds: number) => {
    const lastX = x;
    let lastYaw = yaw;
    clock += seconds;
    elapsed = Math.min(DRIVE_SECONDS, elapsed + seconds);

    const progress = elapsed / DRIVE_SECONDS;
    if (!arrived && progress >= ARRIVED) {
      arrived = true;
      onArrive?.();
    }
    const eased = 1 - Math.pow(1 - progress, 3);
    const metresDriven = driveOver(seconds);
    const isAway = Math.hypot(away2d.x, away2d.y) > 2;
    // It goes back to its place first, then leaves from there.
    const change = isAway
      ? 0
      : Math.max(
          (leaveTarget - leaving) * (1 - Math.exp(-seconds * 9)),
          -RETURN_SPEED * seconds,
        );
    leaving += change;
    if (Math.abs(change) > 1e-4) {
      const turn = leaving > 0.95 ? 1 : 1 - Math.exp(-seconds * 8);
      heading += (Math.sign(change) - heading) * turn;
    }
    x =
      MathUtils.lerp(startX, restX, eased) +
      (startX - restX) * Math.pow(MathUtils.clamp(leaving, 0, 1), 1.6);

    if (progress < 1) {
      // Drives in side on, then swings round to face the visitor.
      const swing = MathUtils.smoothstep(progress, 0.6, 1);
      idleYaw = MathUtils.lerp(-Math.PI / 2, REST_YAW, swing);
    } else {
      let target = REST_YAW + (sway ? Math.sin(clock * 0.5) * 0.22 : 0);
      if (pointer) {
        const box = slot.getBoundingClientRect();
        const middle = box.left + box.width / 2 + away2d.x;
        target =
          Math.atan((pointer.x - middle) / (window.innerWidth * 0.35)) *
          (REACH / (Math.PI / 2));
      }
      idleYaw += (target - idleYaw) * (1 - Math.exp(-seconds * 3.2));
    }

    // Turns to the way out before it gathers speed.
    yaw = MathUtils.lerp(
      idleYaw,
      (heading * Math.PI) / 2,
      MathUtils.smoothstep(leaving, 0, 0.45),
    );

    driven = MathUtils.clamp(
      driven + (direction || (isAway && !free) ? 1 : -1) * seconds * 4,
      0,
      1,
    );
    if (driven === 0) driveYaw = yaw;
    yaw += turnTo(yaw, driveYaw) * MathUtils.smoothstep(driven, 0, 1);

    if (spinning > 0) {
      spinning = Math.max(0, spinning - seconds);
      // A full turn on, it faces the same way again.
      if (spinning === 0) lastYaw -= Math.PI * 2;
      else
        yaw +=
          MathUtils.smootherstep(1 - spinning / SPIN_SECONDS, 0, 1) *
          Math.PI *
          2;
    }

    robot.position.x = x;
    robot.rotation.y = yaw;

    // Distance along the robot's own heading, plus each side's share of a turn.
    const forward = (x - lastX) * Math.sin(yaw) + metresDriven;
    // The left axles are mounted mirrored, so they spin the other way.
    for (const { node, side } of wheels)
      node.rotation.x +=
        (side * (forward - side * (yaw - lastYaw) * TRACK)) / WHEEL_RADIUS;
  };

  const step = (now: number) => {
    pose(previous ? Math.min((now - previous) / 1000, 0.05) : 0.016);
    previous = now;
    render();
    request = requestAnimationFrame(step);
  };

  const resize = () => {
    canvas.style.transform = "";
    const view = canvas.getBoundingClientRect();
    const box = slot.getBoundingClientRect();
    if (!view.width || !view.height) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(view.width, view.height, false);

    // The robot fills the slot's height and stands on its lower edge.
    const metersPerPixel = robotHeight / box.height;
    const viewHeight = view.height * metersPerPixel;
    const distance =
      viewHeight / 2 / Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2));
    const middleY =
      (box.bottom - (view.top + view.height / 2)) * metersPerPixel;
    camera.aspect = view.width / view.height;
    camera.position.set(
      0,
      middleY + Math.sin(CAMERA_PITCH) * distance,
      Math.cos(CAMERA_PITCH) * distance,
    );
    camera.lookAt(0, middleY, 0);
    camera.updateProjectionMatrix();

    restX =
      (box.left + box.width / 2 - (view.left + view.width / 2)) *
      metersPerPixel;
    startX = (view.width / 2) * metersPerPixel + robotHeight;
    pose(0);
    render();
  };

  let driveable = !still;
  const start = () => {
    if (!driveable || request) return;
    previous = 0;
    request = requestAnimationFrame(step);
  };

  resize();

  return {
    resize,
    lookAt: (next) => {
      pointer = next;
    },
    leave: (amount, now = false) => {
      if (still || free) return;
      leaveTarget = amount;
      if (now) {
        leaving = amount;
        away2d.x = away2d.y = speed.x = speed.y = 0;
        canvas.style.transform = "";
      }
    },
    setFree: (next) => {
      free = next;
      if (!free) return;
      leaveTarget = leaving = 0;
      // Its place may have been out of view until now.
      pose(0);
      render();
    },
    drive: (next) => {
      direction = next;
      // Reduced motion shows it parked, until the visitor takes the wheel.
      driveable ||= next !== null;
      if (driveable) start();
    },
    spin: () => {
      if (!still && !spinning) spinning = SPIN_SECONDS;
    },
    place: () => {
      const size = slot.offsetHeight;
      return {
        ...away2d,
        yaw,
        size,
        ball: (BALL / robotHeight) * size,
        reach: slot.offsetLeft,
        depth: DRIVE_DEPTH * size,
      };
    },
    setRunning: (running) => {
      if (running) start();
      else if (!running && request) {
        cancelAnimationFrame(request);
        request = 0;
      }
    },
    dispose: () => {
      cancelAnimationFrame(request);
      scene.traverse((node) => {
        if (!(node instanceof Mesh)) return;
        node.geometry.dispose();
        for (const material of [node.material].flat()) material.dispose();
      });
      environment.dispose();
      renderer.dispose();
    },
  };
}
