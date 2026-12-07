import { cutscene } from '../api';
import type { CutsceneCtx } from '../api';
import type { Vec3 } from '../../core/types';
import { BL, BUS_POS, BUS_ROT, W, boy, bus, driverPos, fillSeats, fwd, ride, rideCam, sitDown, standUp } from './bus.shared';
import type { Rider } from './bus.shared';
import { busSeat } from '../../props/points';

// Inside the school bus. Alrashed is the driver; the bus is full (twelve boys seated at the windows, belted); two
// speaking boys: S1 leans out of the open door-side window, S2 stands in the aisle. Before: the bus is driving along
// the street, Alrashed sees them and pulls over gently at the stop. Speech with the bus stopped. After: S1 pulls in
// and the window closes, S2 sits, both buckle up with the bag on their knees; Alrashed gives a thumbs up and drives
// on calmly toward the school. Every rider is carried with the bus while it moves (ride() in bus.shared.ts).
const ID = 'inside_bus';
const SPECS = {
  s1: boy('#7CC4FA', 'medium', { backpack: '#E5484D', skin: 1 }), // blue shirt: the window boy
  s2: boy('#FF8A3D', 'tall', { striped: true, backpack: '#E5484D', skin: 3, hair: 'brown' }), // the standing boy (red bag: the held bag model is red)
};
const ROW = 1;
const WINDOW = { openWindow: [ROW, 1] };
/** Bus-local spots: S1 at the window half of the door-side bench (the leanOut clip leans to his right), S2's seat
 * across the aisle, S2 standing in the aisle. */
const S1_SEAT: Vec3 = busSeat(ROW, 1, -1);
/** S1 up on his knees: a little nearer the window (still on the cushion), so his face is at the glass. */
const S1_KNEEL: Vec3 = [S1_SEAT[0], S1_SEAT[1], S1_SEAT[2] + 0.07];
const S2_SEAT: Vec3 = busSeat(ROW, -1, 1);
const S2_AISLE: Vec3 = [BL.rowX[ROW] - 0.3, BL.floor, -0.05];
/** The other boys, at the window halves (S2 sits beside the one at row 1 left). */
const FILL: [number, -1 | 1][] = [[0, -1], [1, -1], [2, 1], [2, -1], [3, 1], [3, -1], [4, 1], [4, -1], [5, 1], [5, -1], [6, 1], [6, -1]];

type Cam = { pos: Vec3; look: Vec3; fov: number };
/** Bus-local camera spots (x forward, y up, z right / door side). */
const CAM: Record<string, Cam> = {
  /** by the windscreen on the door side, looking back: Alrashed (turned) at the wheel and the full bus behind him */
  front: { pos: [3.72, 2.2, 0.3], look: [1.0, 1.15, -0.8], fov: 62 },
  /** from the aisle in front of the first row, close on the two boys */
  // (in the aisle and high: over the left front seat it sat right on the head of the boy sitting there)
  boys: { pos: [3.05, 2.55, 0.05], look: [1.45, 1.15, 0.0], fov: 56 },
};
const at = (c: CutsceneCtx, p: Vec3) => bus(c, p[0], p[1], p[2]);
/** Where the bus is driving when the scene starts (same west-bound lane, east of the stop). */
const START: Vec3 = [52, 0, -1.9];
/** Driving on toward the school after the speech (west along the same lane). */
const ONWARD: Vec3[] = [BUS_POS, [12, 0, -1.9], [-30, 0, -1.9]];
/** Everyone on board, at their bus-local spots (the bus carries nobody by itself). */
function riders(c: CutsceneCtx, s1At: Vec3, s2At: Vec3): Rider[] {
  return [
    { a: c.robot, at: [BL.driver[0], BL.floor, BL.driver[1]], clip: 'sitDrive' },
    { a: c.actor('s1'), at: s1At, clip: 'sit' },
    { a: c.actor('s2'), at: s2At, clip: 'idle' },
    ...FILL.map(([row, side], i) => ({ a: c.actor(`p${i}`), at: busSeat(row, side, -1), clip: 'sit' })),
  ];
}
const camBus = (c: CutsceneCtx, s: Cam, dur = 0) => c.cam({ pos: at(c, s.pos), look: at(c, s.look), fov: s.fov, dur });
/** From the sidewalk, at the door side of the bus, looking up at S1's window. */
const camRoad = (c: CutsceneCtx) => c.cam({ pos: W(c, 27.0, -6.6, 1.7), look: at(c, [BL.rowX[ROW] + 0.2, 1.9, 1.25]), fov: 46, dur: 0 });

export default [
  cutscene(ID, 'setup', async (c) => {
    c.setFlag('traffic', 'off');
    c.prop('bus', 'bus', { pos: BUS_POS, rotY: BUS_ROT, params: { door: 'closed', interior: true, ...WINDOW } });
    c.sfx('busEngine', { loop: true, volume: 0.25 });
    const r = c.robot;
    r.place(driverPos(c), fwd(BUS_ROT));
    r.flag('seated', true);
    r.flag('inBus', true);
    r.flag('seatHeight', 0.42);
    r.play('sitDrive');
    c.expr('smile');
    fillSeats(c, FILL, 'p');
    const s1 = c.spawn('s1', 'boy', { pos: at(c, S1_SEAT), rotY: fwd(BUS_ROT), spec: SPECS.s1, clip: 'sit' });
    sitDown(s1, at(c, S1_SEAT), fwd(BUS_ROT));
    s1.flag('backpack', false);
    const s2 = c.spawn('s2', 'boy', { pos: at(c, S2_AISLE), rotY: fwd(BUS_ROT), spec: SPECS.s2, clip: 'idle' });
    standUp(s2);
    s2.place(at(c, S2_AISLE), fwd(BUS_ROT) + 0.6);
    await camBus(c, CAM.front);
  }),

  cutscene(ID, 'before', async (c) => {
    const r = c.robot;
    const s1 = c.actor('s1');
    const s2 = c.actor('s2');
    const bp = c.prop('bus', 'bus', { pos: START, rotY: BUS_ROT, params: { door: 'closed', interior: true, ...WINDOW } });
    const all = riders(c, S1_KNEEL, S2_AISLE);

    // Before 1 (0-3): inside the moving bus, close on the boys: S1 up on his knees leans his arm out of the open
    // window, waving; S2 stands in the aisle.
    c.expr('smile');
    s1.flag('kneelSeat', true); // up on his knees on the cushion, to reach the open top half of the window
    s1.play('leanOut');
    c.sfx('busEngine', { loop: true, volume: 0.35 });
    c.sfx('wind', { volume: 0.2 });
    const trip = ride(c, bp, all, [START, [40, 0, -1.9], BUS_POS], 4.5, BUS_ROT);
    s2.lookAt(at(c, [S1_SEAT[0], 1.5, S1_SEAT[2]]));
    await rideCam(c, bp, BUS_ROT, 2.6, CAM.boys.pos, CAM.boys.look, CAM.boys.fov);

    // Before 2 (3-4): from the front: Alrashed sees them (alert beep).
    c.expr('warning');
    c.sfx('beep', { volume: 0.5 });
    await rideCam(c, bp, BUS_ROT, 1.3, CAM.front.pos, CAM.front.look, CAM.front.fov);

    // Before 3: outside: he signals and pulls over gently at the stop and stops completely.
    c.sfx('click', { volume: 0.4 });
    await c.cam({ pos: W(c, 22.5, -6.6, 1.6), look: W(c, 34, -2.6, 1.4), fov: 55, dur: 0 });
    await trip;
    c.sfx('busEngine', { loop: true, volume: 0.25 });
    await c.wait(0.5);

    // Speech framing: inside from the front of the aisle, Alrashed turned around in his seat.
    await camBus(c, CAM.front);
    r.flag('turnToCamera', true);
    await c.wait(0.6);
  }),

  cutscene(ID, 'after', async (c) => {
    const r = c.robot;
    const bp = c.prop('bus', 'bus', { pos: BUS_POS, rotY: BUS_ROT, params: { door: 'closed', interior: true, ...WINDOW } });
    const s1 = c.actor('s1');
    const s2 = c.actor('s2');

    // After 1 (0-3): close on the boys: S1 pulls in and slides the window shut; S2 steps to his seat and sits.
    r.flag('turnToCamera', false);
    c.expr('smile');
    await camBus(c, CAM.boys);
    s2.lookAt(null);
    s1.flag('kneelSeat', false);
    s1.place(at(c, S1_SEAT), fwd(BUS_ROT));
    s1.play('sit');
    await c.wait(0.4);
    c.sfx('slide', { volume: 0.5 });
    bp.set({ params: { openWindow: undefined } });
    await s2.walkTo(at(c, [S2_SEAT[0] + 0.15, BL.floor, -0.2]), { speed: 0.8 });
    sitDown(s2, at(c, S2_SEAT), fwd(BUS_ROT));
    s2.flag('backpack', false); // off his back as he sits (worn, it would go through the seat back)
    await c.wait(0.6);

    // After 2 (3-5): same spot, tighter: both buckle up, S2 with his bag on his knees.
    c.expr('proud');
    await camBus(c, { ...CAM.boys, fov: 46 }, 0.6);
    for (const b of [s1, s2]) {
      void b.play('buckle', { dur: 1.4 }).then(() => b.play('sit'));
    }
    c.sfx('seatbelt', { volume: 0.5 });
    await c.wait(1.2);
    for (const b of [s1, s2]) b.flag('seatbelt', true);
    c.sfx('click');
    await c.wait(0.3);
    // belted (the buckle clip is over), S2 lifts his bag from beside him and holds it standing on his knees
    s2.hold('backpack');
    s2.flag('lapBag', true);
    await c.wait(0.6);

    // After 3 (5-7): from the front of the aisle: Alrashed turns around with a thumbs up.
    await camBus(c, CAM.front);
    r.flag('turnToCamera', true);
    c.expr('happy');
    await r.play('thumbsUp', { dur: 1.5 });
    r.flag('turnToCamera', false);

    // After 4: exterior wide: he checks the mirror, signals and drives on calmly toward the school.
    await c.cam({ pos: W(c, 21.0, -7.0, 1.8), look: W(c, 28, -2.2, 1.3), fov: 56, dur: 0 });
    c.sfx('click', { volume: 0.4 });
    await c.wait(0.6);
    c.sfx('busEngine', { volume: 0.4 });
    void ride(c, bp, riders(c, S1_SEAT, S2_SEAT), ONWARD, 5.0, BUS_ROT, false, 2.2).catch(() => undefined);
    await c.cam({ pos: W(c, 21.0, -7.0, 1.8), look: W(c, 14, -2.2, 1.3), fov: 56, dur: 3.6, ease: 'inOut' });
    await c.wait(0.4);
  }),
];
