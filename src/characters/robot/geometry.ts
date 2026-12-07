/**
 * Alrashed's meshes, built in the shape of the approved logo: the head, ears included, is one solid piece
 * made from the logo's face outline (src/core/logoPaths.ts) with smoothly rounded edges, and the logo's navy
 * screen on the front; the body is a few simple rounded shapes, white shells with navy joints. Parts are
 * merged per rigid bone into one vertex-coloured geometry with one smooth glossy material. Built lazily, shared.
 */
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LOGO_INK, SHIELD_BOX, SHIELD_PATHS } from '../../core/logoPaths';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { stopTexture } from '../../props/textures';
import { DIM } from './rig';

/** The logo's two colours (white, navy) plus the outline/screen navy. `teal` / `sky` are historical names. */
export const RC = {
  white: '#F7F8FA',
  /** light grey trim (screen frame, collar, hatch) */
  trim: '#D9DEE5',
  /** graphite: joints, seams, soles */
  jointDark: '#2F3541',
  joint: '#2F3541',
  /** the logo's navy: screen glass and the chest light */
  glass: LOGO_INK,
  teal: LOGO_INK,
  sky: LOGO_INK,
} as const;

/* ------------------------------------------------------------------ shape helpers */

type Piece = [THREE.BufferGeometry, string, THREE.Matrix4?];

const M = (p: [number, number, number] = [0, 0, 0], r: [number, number, number] = [0, 0, 0], s: [number, number, number] = [1, 1, 1]) =>
  new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));

function merge(pieces: Piece[]): THREE.BufferGeometry {
  const list = pieces.map(([g0, color, m]) => {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (m) g.applyMatrix4(m);
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    const c = new THREE.Color(color);
    const n = g.attributes.position.count;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    g0.dispose();
    return g;
  });
  const out = mergeGeometries(list, false)!;
  for (const g of list) g.dispose();
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

const sphere = (r: number, ws = 24, hs = 16) => new THREE.SphereGeometry(r, ws, hs);
const capsule = (r: number, len: number, cap = 8, radial = 20) => new THREE.CapsuleGeometry(r, len, cap, radial);
const cyl = (rt: number, rb: number, h: number, seg = 28) => new THREE.CylinderGeometry(rt, rb, h, seg);

/** Box with rounded edges and corners of radius r. */
export function roundedBox(w: number, h: number, d: number, r: number, seg = 4) {
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const inner = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    c.set(Math.max(-inner.x, Math.min(inner.x, v.x)), Math.max(-inner.y, Math.min(inner.y, v.y)), Math.max(-inner.z, Math.min(inner.z, v.z)));
    const n = v.clone().sub(c);
    if (n.lengthSq() > 0) v.copy(c.add(n.normalize().multiplyScalar(r)));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ the logo's face, in metres */

/** Logo units -> head-local metres: x from the face's centre line, y up from the face's bottom edge. */
const LOGO = { CX: 400, BOTTOM: 492.77, S: 0.52 / 170 };
const lx = (x: number) => (x - LOGO.CX) * LOGO.S;
const ly = (y: number) => (LOGO.BOTTOM - y) * LOGO.S;

/** Head block (head-local, bottom at 0, front toward +Z), ears included. D = depth of the flat sides, B = edge rounding. */
export const HEAD = { W: 170 * LOGO.S, TOP: ly(367.51), D: 0.25, B: 0.042 };
/** Front of the head (z) and the screen rectangle (logo screen: x 335.1..464.9, y 392.1..477.1, corner 26.8). */
export const SCREEN = { W: 129.74 * LOGO.S, H: 85 * LOGO.S, CY: ly(434.61), Z: HEAD.D / 2 + HEAD.B, R: 26.84 * LOGO.S };

/** The whole head as one piece: the logo's face outline, ears included (exact logo path). */
function headShape() {
  const s = new THREE.Shape();
  s.moveTo(lx(315), ly(455.19));
  s.lineTo(lx(315), ly(345.69));
  s.bezierCurveTo(lx(315), ly(326.903), lx(322.277), ly(323.453), lx(336.83), ly(335.34));
  s.lineTo(lx(368.3), ly(361.06));
  s.bezierCurveTo(lx(373.567), ly(365.36), lx(379.6), ly(367.51), lx(386.4), ly(367.51));
  s.lineTo(lx(413.6), ly(367.51));
  s.bezierCurveTo(lx(420.4), ly(367.51), lx(426.433), ly(365.36), lx(431.7), ly(361.06));
  s.lineTo(lx(463.17), ly(335.34));
  s.bezierCurveTo(lx(477.723), ly(323.453), lx(485), ly(326.903), lx(485), ly(345.69));
  s.lineTo(lx(485), ly(455.19));
  s.bezierCurveTo(lx(485), ly(480.243), lx(472.473), ly(492.77), lx(447.42), ly(492.77));
  s.lineTo(lx(352.58), ly(492.77));
  s.bezierCurveTo(lx(327.527), ly(492.77), lx(315), ly(480.243), lx(315), ly(455.19));
  return s;
}

function roundRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2);
  s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r);
  s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  return s;
}

/** Extrude a shape centred on z = 0, its rounded bevel kept inside the outline (so the silhouette is exact). */
function block(shape: THREE.Shape, depth: number, bevel: number, segs = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segs, curveSegments: 18 });
  g.translate(0, 0, -depth / 2);
  // smooth shading across the rounded edges (no visible steps), so the block reads as one moulded piece
  return toCreasedNormals(g, Math.PI / 2.2);
}

/* ------------------------------------------------------------------ parts */

export interface RobotGeo {
  head: THREE.BufferGeometry;
  screen: THREE.BufferGeometry;
  torso: THREE.BufferGeometry;
  /** Waist joint and the chest shield riding on the torso (spine frame). */
  torsoKit: THREE.BufferGeometry;
  pelvis: THREE.BufferGeometry;
  upperArm: Record<'l' | 'r', THREE.BufferGeometry>;
  forearm: Record<'l' | 'r', THREE.BufferGeometry>;
  hand: Record<'l' | 'r', THREE.BufferGeometry>;
  thigh: THREE.BufferGeometry;
  shin: THREE.BufferGeometry;
  foot: THREE.BufferGeometry;
  /** Finger segments: origin at the joint, extending down -Y. */
  fingerA: THREE.BufferGeometry;
  fingerB: THREE.BufferGeometry;
}

export const FINGER = { R: 0.0118, A: 0.023, B: 0.019, Z: [0.031, 0.0105, -0.0105, -0.031], X: 0.002 };
export const THUMB = { R: 0.0128, A: 0.02, B: 0.017 };
/** Torso block (spine-local: waist pivot at 0). */
/** Torso shell profile (radius, spine-local height), lathed and squashed front-to-back by TORSO_SZ. */
const TORSO_PTS: [number, number][] = [
  [0.0, -0.05], [0.07, -0.046], [0.112, -0.022], [0.148, 0.03], [0.178, 0.11], [0.191, 0.2],
  [0.185, 0.28], [0.162, 0.327], [0.122, 0.358], [0.07, 0.374], [0.0, 0.378],
];
const TORSO_SZ = 0.78;
const TORSO_PROFILE = () => new THREE.SplineCurve(TORSO_PTS.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(48);
/** Torso radius at spine-local height y. */
function torsoR(y: number) {
  const pts = TORSO_PROFILE();
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    if ((y >= a.y && y <= b.y) || (y <= a.y && y >= b.y)) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
  }
  return 0.18;
}
const spline = (pts: [number, number][], n: number) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(n);

/** The logo's shield without the name or Sahm's face: the two book-page lines and the shield body (from
 *  logoPaths.ts), extruded. `h` = height in metres, centred on 0, front face at z = 0 (+Z). */
function shieldGeometry(h: number, depth: number) {
  const loader = new SVGLoader();
  const shapes: THREE.Shape[] = [];
  for (const [d, k] of SHIELD_PATHS) {
    if (k !== 'ink') continue;
    for (const p of loader.parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`).paths) shapes.push(...SVGLoader.createShapes(p));
  }
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.0015, bevelSegments: 2, curveSegments: 12 });
  const s = h / SHIELD_BOX.h;
  // SVG y points down: flip, centre the box, scale to size, front face at z = 0
  // (mirroring y and z together keeps the faces pointing outward)
  g.translate(-(SHIELD_BOX.x + SHIELD_BOX.w / 2), -(SHIELD_BOX.y + SHIELD_BOX.h / 2), 0);
  g.scale(s, -s, -1);
  g.translate(0, 0, depth);
  return toCreasedNormals(g, Math.PI / 3);
}

/** A limb shell lathed from (radius, y) points listed bottom to top, closed at both ends with rounded caps. */
function limb(pts: [number, number][]) {
  const [r0, y0] = pts[0];
  const [r1, y1] = pts[pts.length - 1];
  const all: [number, number][] = [[0, y0 - r0 * 0.45], [r0 * 0.7, y0 - r0 * 0.3], ...pts, [r1 * 0.7, y1 + r1 * 0.3], [0, y1 + r1 * 0.45]];
  const curve = new THREE.SplineCurve(all.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(40);
  curve[0].x = 0;
  curve[curve.length - 1].x = 0;
  return new THREE.LatheGeometry(curve, 40);
}

let cache: RobotGeo | null = null;

export function robotGeometry(): RobotGeo {
  if (cache) return cache;
  const W = RC.white;
  const J = RC.trim; // soft grey joints

  // ---- head: one moulded shell (the logo outline) with the logo's navy glass screen
  const head = merge([
    [block(headShape(), HEAD.D, HEAD.B, 8), W],
    // the logo's navy screen
    [block(roundRectShape(SCREEN.W, SCREEN.H, SCREEN.R), 0.012, 0.004, 3), RC.glass, M([0, SCREEN.CY, SCREEN.Z])],
    // neck
    [cyl(0.05, 0.056, 0.085, 24), RC.jointDark, M([0, -0.025, 0])],
  ]);
  // the face canvas sits on the screen glass
  const screen = new THREE.PlaneGeometry(SCREEN.W, SCREEN.H);
  screen.translate(0, SCREEN.CY, SCREEN.Z + 0.0125);

  // ---- torso: a smooth egg-shaped shell rounding under at the bottom, the logo's shield on the chest
  const torso = merge([[new THREE.LatheGeometry(TORSO_PROFILE(), 64), W, M([0, 0, 0], [0, 0, 0], [1, 1, TORSO_SZ])]]);
  const chestY = 0.235;
  const chestZ = torsoR(chestY) * TORSO_SZ;
  const torsoKit = merge([
    // the logo's book-top shield (no name, no face), in navy relief
    [shieldGeometry(0.11, 0.016), RC.glass, M([0, chestY, chestZ + 0.005], [-0.16, 0, 0])],
  ]);

  // ---- hips: no shell. A small hub hidden under the torso, and the legs hang from slim grey hip joints.
  const pelvis = merge([
    [sphere(1, 36, 20), W, M([0, -0.02, 0], [0, 0, 0], [0.09, 0.055, 0.075])],
    [sphere(0.045), J, M([DIM.HIP_X, DIM.HIP_DY, 0])],
    [sphere(0.045), J, M([-DIM.HIP_X, DIM.HIP_DY, 0])],
  ]);

  // ---- limbs: tapered moulded shells; round white shoulders, soft grey elbow, knee and ankle joints
  const upperArm = () =>
    merge([
      [sphere(0.063, 32, 22), W],
      [limb([[0.03, -0.148], [0.042, -0.135], [0.046, -0.1], [0.047, -0.05], [0.045, -0.03]]), W],
    ]);
  const forearm = () =>
    merge([
      [sphere(0.037), J],
      [limb([[0.036, -0.135], [0.05, -0.122], [0.051, -0.1], [0.045, -0.055], [0.038, -0.025]]), W],
    ]);
  const hand = () =>
    merge([
      [sphere(0.028, 16, 12), W],
      [roundedBox(0.042, 0.074, 0.09, 0.02, 4), W, M([0, -0.044, 0])],
    ]);
  const thigh = merge([[limb([[0.052, -0.2], [0.06, -0.18], [0.064, -0.11], [0.068, -0.055], [0.064, -0.02]]), W]]);
  // the shin shell reaches up over the knee joint and flares a little at the ankle
  const shin = merge([
    [sphere(0.04), J],
    [limb([[0.052, -0.178], [0.06, -0.165], [0.058, -0.1], [0.06, -0.04], [0.056, 0.0]]), W],
  ]);
  // feet: a smooth dome shoe on a navy sole, toe forward
  const soleShape = roundRectShape(0.13, 0.235, 0.062);
  const sole = new THREE.ExtrudeGeometry(soleShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelOffset: -0.006, bevelSegments: 3, curveSegments: 16 });
  sole.rotateX(-Math.PI / 2); // shape y -> -z, extrude z -> +y
  const footZ = 0.04;
  const footY = -DIM.ANKLE_H + 0.006;
  const foot = merge([
    [sphere(0.034), J],
    [toCreasedNormals(sole, Math.PI / 3), RC.glass, M([0, footY - 0.006, footZ])],
    [new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), W, M([0, footY + 0.022, footZ + 0.006], [0, 0, 0], [0.062, 0.085, 0.112])],
  ]);

  const fingerA = merge([[capsule(FINGER.R, FINGER.A, 4, 10), W, M([0, -FINGER.A / 2, 0])]]);
  const fingerB = merge([[capsule(FINGER.R, FINGER.B, 4, 10), W, M([0, -FINGER.B / 2, 0])]]);

  cache = {
    head,
    screen,
    torso,
    torsoKit,
    pelvis,
    upperArm: { l: upperArm(), r: upperArm() },
    forearm: { l: forearm(), r: forearm() },
    hand: { l: hand(), r: hand() },
    thigh,
    shin,
    foot,
    fingerA,
    fingerB,
  };
  return cache;
}

/* ------------------------------------------------------------------ materials */

let mats: { shell: THREE.Material } | null = null;

/** One material for the whole robot (colours come from the vertices). */
export function robotMaterials() {
  if (mats) return mats;
  // hard glossy plastic: a clear coat over a smooth base, so it reads as moulded plastic, not clay
  const shell = new THREE.MeshPhysicalMaterial({ vertexColors: true, color: '#ffffff', roughness: 0.38, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.08 });
  mats = { shell };
  return mats;
}

/* ------------------------------------------------------------------ stop paddle */

let paddleParts: { pole: THREE.BufferGeometry; disc: THREE.BufferGeometry; face: THREE.BufferGeometry; mats: THREE.Material[] } | null = null;

/** Sahm's round «قف» stop paddle, built in a hand socket's frame (grip at 0, sign above the fist, facing +Z). */
export function makeStopPaddle(): THREE.Group {
  if (!paddleParts) {
    const pole = cyl(0.011, 0.011, 0.24, 10);
    pole.translate(0, 0.08, 0);
    const disc = cyl(0.105, 0.105, 0.012, 36);
    disc.rotateX(Math.PI / 2);
    disc.translate(0, 0.27, 0);
    const face = new THREE.CircleGeometry(0.1, 36);
    face.translate(0, 0.27, 0.0065);
    const faceMat = new THREE.MeshBasicMaterial({ map: stopTexture(true), transparent: true, alphaTest: 0.3, toneMapped: false, side: THREE.DoubleSide });
    paddleParts = {
      pole,
      disc,
      face,
      mats: [new THREE.MeshStandardMaterial({ color: '#8A94A6', roughness: 0.4 }), new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4 }), faceMat],
    };
  }
  const g = new THREE.Group();
  const [mp, md, mf] = paddleParts.mats;
  g.add(new THREE.Mesh(paddleParts.pole, mp), new THREE.Mesh(paddleParts.disc, md));
  const front = new THREE.Mesh(paddleParts.face, mf);
  const back = new THREE.Mesh(paddleParts.face, mf);
  back.rotation.y = Math.PI;
  g.add(front, back);
  for (const o of g.children) o.castShadow = true;
  return g;
}
