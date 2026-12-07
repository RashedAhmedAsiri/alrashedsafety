import { cutscene } from '../api';
import type { ActorHandle, CutsceneCtx } from '../api';
import type { Vec3 } from '../../core/types';
import { BL, BUS_POS, BUS_ROT, W, boy, bus, driverPos, fillSeats, fwd, onGround, seat, sitDown, standUp } from './bus.shared';

// Getting off the bus at the stop. The bus is parked the whole time; Alrashed stays in the driver's seat.
// The bus is full: ten boys sit at the windows (they stay), five (S1..S5) sit on the aisle halves of the first
// rows. After: the door opens; S1..S5 get off one at a time in a short queue (aisle, steps holding the rail, a few
// straight steps along the sidewalk away from the curb). S2's pencil rolls toward the front wheel; Alrashed shakes
// his head (leave it) and points them along the sidewalk.
const ID = 'getting_out_of_bus';
const SPECS = {
  s1: boy('#E5484D', 'medium', { backpack: '#2F6FB5', skin: 1 }),
  s2: boy('#F5C518', 'small', { striped: true, backpack: '#3DBE6E', skin: 2 }),
  s3: boy('#7CC4FA', 'tall', { backpack: '#F5C518', skin: 3 }),
  s4: boy('#3DBE6E', 'medium', { backpack: '#E5484D', skin: 0, hair: 'brown' }),
  s5: boy('#9B6BF2', 'small', { backpack: '#FF8A3D', skin: 4 }),
};
type Sid = keyof typeof SPECS;
const QUEUE: Sid[] = ['s1', 's2', 's3', 's4', 's5'];
/** Aisle halves of the first benches (the queue order is front to back). */
const SEATS: Record<Sid, [number, -1 | 1]> = { s1: [0, 1], s2: [0, -1], s3: [1, 1], s4: [1, -1], s5: [2, 1] };
/** Boys who stay seated at the windows. */
const FILL: [number, -1 | 1][] = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1], [3, 1], [3, -1], [4, 1], [4, -1], [5, 1], [6, -1]];
/** Just behind a boy's spot in the line: the later boys walk along behind the ones already standing there
 * (straight along the line they walked through them). */
const behind = (i: number) => (c: CutsceneCtx): Vec3 => W(c, 25.0 - i * 0.7, -6.25);
/** Where each one ends on the sidewalk: behind the yellow line, a short line toward the school (west). */
const LINE = (c: CutsceneCtx, i: number): Vec3 => W(c, 25.0 - i * 0.7, -5.5); // the last one stays clear of the final camera

type Cam = { pos: Vec3; look: Vec3; fov: number };
/** Bus-local camera spots (x forward, y up, z right / door side). */
/** Inside by the windscreen on the door side, looking back down the aisle: Alrashed turned around at the wheel, the boys. */
const FRONT: Cam = { pos: [3.72, 2.2, 0.3], look: [1.0, 1.15, -0.8], fov: 62 };
/** On the sidewalk, looking into the open door: the steps, the rail, Alrashed at the wheel inside. */
const DOOR: Cam = { pos: [1.9, 1.45, 3.7], look: [3.45, 0.95, 1.0], fov: 52 };
const at = (c: CutsceneCtx, p: Vec3) => bus(c, p[0], p[1], p[2]);
const camBus = (c: CutsceneCtx, s: Cam, dur = 0) => c.cam({ pos: at(c, s.pos), look: at(c, s.look), fov: s.fov, dur });

/** The way down the steps, bus-local [x, y, z]: across each tread to its nosing, then a short drop onto the next
 * one (so the body goes down one step at a time instead of sliding down a ramp), then a last step onto the curb. */
function stepsDown(): Vec3[] {
  const x = BL.doorTop[0];
  const pts: Vec3[] = [[x, BL.floor, 0.46]];
  for (const [, z, y] of BL.steps) {
    pts.push([x, y, z - 0.04]); // foot lands on the tread
    pts.push([x, y, z + 0.08]); // shuffle to its front edge
  }
  return pts;
}

/** One boy: stands, shoulders his bag, waits for the aisle to be clear, walks to the front, stops at the top of the
 * steps, goes down one step at a time with his right hand on the rail and his eyes on his feet, steps onto the
 * curb, keeps walking straight away from the bus (out of the danger zone) and only then turns to his spot.
 * `ready` resolves when the boy ahead has reached the top of the steps; `onTop` tells the next one.
 * With `stop`, he first steps to that spot by the curb and waits for `gate` before going on. */
async function getOff(
  c: CutsceneCtx,
  b: ActorHandle,
  row: number,
  side: -1 | 1,
  i: number,
  ready: Promise<void>,
  onTop: () => void,
  stop?: { at: Vec3; arrived: () => void; gate: Promise<void> },
) {
  await ready;
  standUp(b);
  b.lookAt(at(c, [BL.doorTop[0], BL.floor + 1.0, BL.doorTop[1]]));
  await c.wait(0.35);
  b.flag('backpack', true); // bag on, from under the seat
  await c.wait(0.25);
  // a short sidestep into the aisle, then forward
  await b.walkTo(at(c, [BL.rowX[row] + 0.08, BL.floor, side * 0.12]), { speed: 0.55 });
  b.lookAt(null);
  await b.walkTo([at(c, [BL.rowX[row] + 0.4, BL.floor, 0.0]), at(c, [2.7, BL.floor, 0.02]), at(c, [BL.doorTop[0], BL.floor, BL.doorTop[1] - 0.05])], { speed: 0.9 });
  onTop();
  // top of the steps: turn to the door, hand on the rail, look down, then step down slowly
  b.face(at(c, [BL.doorTop[0], BL.floor, 1.2]));
  b.play('stepDown');
  await c.wait(0.45);
  await b.walkTo(stepsDown().map((p) => at(c, p)), { speed: 0.42, clip: 'stepDown' });
  // the last step, onto the sidewalk
  const curb = onGround(c, at(c, [BL.doorTop[0], 0, 1.75]));
  await b.walkTo(curb, { speed: 0.6, clip: 'stepDown' });
  b.play('walk');
  // straight away from the bus first: at least three big steps from the door before turning
  const clear = W(c, curb[0], -5.6);
  if (stop) {
    await b.walkTo(stop.at, { speed: 0.9 });
    stop.arrived();
    await stop.gate;
    await b.walkTo(LINE(c, i), { speed: 1.0 }); // straight to his spot from the curb side (round the back he walked into S3)
  } else await b.walkTo([clear, W(c, curb[0] - 0.3, -6.25), behind(i)(c), LINE(c, i)], { speed: 1.0 });
  b.play('idle');
  b.face(-Math.PI / 2);
}

export default [
  // Speaking setup: Alrashed in the driver's seat of the stopped bus, door closed, a full bus: S1..S5 in the
  // first rows (aisle halves), boys at every window around them.
  cutscene(ID, 'setup', async (c) => {
    c.setFlag('traffic', 'off');
    c.prop('bus', 'bus', { pos: BUS_POS, rotY: BUS_ROT, params: { door: 'closed', interior: true } });
    c.sfx('busEngine', { loop: true, volume: 0.25 });
    const r = c.robot;
    r.place(driverPos(c), fwd(BUS_ROT));
    r.flag('seated', true);
    r.flag('inBus', true);
    r.flag('seatHeight', 0.42);
    r.flag('turnToCamera', true);
    r.play('sitDrive');
    c.expr('smile');
    fillSeats(c, FILL, 'p');
    for (const id of QUEUE) {
      const [row, side] = SEATS[id];
      const p = seat(c, row, side, 1);
      const b = c.spawn(id, 'boy', { pos: p, rotY: fwd(BUS_ROT), spec: SPECS[id], clip: 'sit' });
      sitDown(b, p, fwd(BUS_ROT));
      b.flag('backpack', false);
      b.lookAt(at(c, [BL.driver[0], BL.floor + 1.1, BL.driver[1]]));
    }
    await camBus(c, FRONT);
  }),

  cutscene(ID, 'after', async (c) => {
    const r = c.robot;
    const bp = c.prop('bus', 'bus', { pos: BUS_POS, rotY: BUS_ROT, params: { door: 'closed', interior: true } });
    const kids = QUEUE.map((id) => c.actor(id));
    const [s1, s2] = kids;

    // After 1 (0-3.5): inside from the front: the bus is stopped, he presses the button, the door folds open;
    // S1 stands and walks up the aisle, the others wait for their turn.
    await camBus(c, FRONT);
    c.expr('happy');
    for (const b of kids) b.lookAt(null);
    await c.wait(0.5);
    bp.set({ params: { door: 'open' } });
    c.sfx('doorHiss');
    await c.wait(0.9);
    // the queue: one boy after the other, about 2.2 s apart (closer and they bunch up at the foot of the steps);
    // S2 stops by the curb (his pencil)
    let arrived!: () => void;
    const s2There = new Promise<void>((res) => (arrived = res));
    let release!: () => void;
    const gate = new Promise<void>((res) => (release = res));
    const s2Stop = W(c, 25.4, -4.2); // (a step off the others' way: at 25.9 the next boy brushed through him)
    // a gated queue: each boy stands only when the one ahead has reached the top of the steps, so nobody
    // pushes or bunches up in the aisle
    const tops: (() => void)[] = [];
    const topReached = kids.map(() => new Promise<void>((res) => tops.push(res)));
    const runs = kids.map(async (b, i) => {
      const [row, side] = SEATS[QUEUE[i]];
      const ready = i === 0 ? Promise.resolve() : topReached[i - 1].then(() => c.wait(0.6));
      await getOff(c, b, row, side, i, ready, tops[i], i === 1 ? { at: s2Stop, arrived, gate } : undefined);
    });
    // cut before S1 reaches the front: the windscreen camera is at his head height there, he walked through the lens
    await c.wait(2.2);

    // After 2 (3.5-9): on the sidewalk at the door: one at a time, holding the rail, one step at a time.
    c.sfx('footsteps', { volume: 0.45 });
    await camBus(c, DOOR);
    await s2There;
    await c.wait(0.4);

    // After 3 (9-11.5): S2 by the curb: his pencil drops and rolls under the bus toward the front wheel; he
    // looks down at it.
    const sp = s2.pos();
    const pencilEnd = at(c, [4.0, 0.02, 1.0]);
    s2.face(pencilEnd);
    // (back from the line: at z -5.3 the camera stood in the line the boys were walking into)
    await c.cam({ pos: W(c, 23.4, -7.4, 1.4), look: W(c, 26.0, -3.6, 0.5), fov: 44, dur: 0 });
    c.expr('surprised');
    c.sfx('click');
    const pencil = c.prop('pencil', 'pencil', { pos: W(c, sp[0], sp[2] + 0.15, 0.7), rotY: 0.3, scale: 1.6, params: { color: '#F5C518' } });
    await pencil.moveTo(W(c, sp[0], sp[2] + 0.35, 0.02), 0.35, 'in');
    c.sfx('bounce', { volume: 0.4 });
    void pencil.moveTo(pencilEnd, 1.8, 'out');
    s2.lookAt(pencilEnd);
    await c.wait(2.0);

    // After 4 (11.5-15.5): from the sidewalk ahead of the bus: Alrashed behind the windscreen shakes his head
    // (leave it, the driver cannot see you down there) and points along the sidewalk; S2 joins the line.
    // (from above the wheel: level with his face the steering wheel cut right across it)
    await c.cam({ pos: at(c, [6.3, 2.95, 0.55]), look: at(c, [3.1, 2.0, -0.55]), fov: 38, dur: 0 });
    r.flag('turnToCamera', true);
    c.expr('warning');
    c.sfx('beep', { volume: 0.4 });
    await r.play('headShake', { dur: 1.2 });
    c.expr('smile');
    s2.lookAt(null);
    release();
    await r.play('point', { dur: 1.2 });
    // back to the door for the rest of the queue (holding on the windscreen left ~12 s with nothing happening)
    await camBus(c, DOOR);
    await Promise.all(runs);
    c.sfx('birds', { volume: 0.4 });

    // After 5: the five boys in a short line on the sidewalk, away from the curb; the door closes behind them.
    await c.cam({ pos: W(c, 21.0, -7.1, 1.5), look: W(c, 24.0, -5.2, 0.95), fov: 52, dur: 0 });
    c.expr('hearts');
    await r.play('wave', { dur: 1.2 });
    bp.set({ params: { door: 'closed' } });
    c.sfx('doorHiss');
    await c.wait(0.8);
    pencil.remove();
    c.stopSfx('busEngine');
  }),
];
