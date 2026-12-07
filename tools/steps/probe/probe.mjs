// Plays every part of one scenario and samples actor/camera positions every 100 ms:
//  clip  = two visible characters' bodies closer than 0.36 m (standing, not in a bus seat)
//  lens  = a character within 0.75 m of the camera (in front of it)
//  dead  = camera unchanged and nobody moving for > 4.5 s (not during the speech)
export default async (page, shot) => {
  const id = process.env.ID;
  await page.waitForFunction(() => !!window.__alrashed);
  const s = await page.evaluate(async (id) => {
    const c = await import('/src/content/index.ts');
    const all = Object.values(c).filter(Array.isArray).flat();
    const x = all.find((s) => s && s.id === id && s.location);
    return x && { loc: x.location, weather: x.weather, time: x.time };
  }, id);
  await page.evaluate(() => window.__alrashed.skipIntro());
  await page.waitForFunction(() => window.__alrashed.app.getState().phase === 'menu');
  await page.evaluate(({ loc, weather, time }) => window.__alrashed.travelTo(loc, { weather, time }), { loc: s.loc, weather: s.weather ?? 'sunny', time: s.time ?? 'morning' });
  await page.addStyleTag({ content: '.ar-ui{display:none!important}' });
  await page.waitForTimeout(1500);
  const parts = (process.env.PARTS || 'setup,before,during,after').split(',');
  await page.evaluate(({ id, parts }) => { window.__snapQ = []; window.__seen = {}; window.__res = null; window.__probe = (async () => {
    const reg = await import('/src/cutscenes/registry.ts');
    const eng = await import('/src/cutscenes/engine.ts');
    const ev = [];
    const push0 = ev.push.bind(ev);
    ev.push = (e) => { const k = e[0] + e[2] + e[3]; if (!window.__seen[k] && e[2] !== 'dead') { window.__seen[k] = 1; window.__snapQ.push(`${e[0]}_${e[2]}_${String(e[3]).replace(/[^a-z0-9]/gi, '')}_${e[1].toFixed(1)}`); } return push0(e); };
    let part = '', t0 = 0, lastCam = '', camT = 0, lastMoveT = 0; const lastProp = {}; const prevPos = {}; let prevCam = '';
    const timer = setInterval(() => {
      const st = window.__alrashed.stage.getState();
      const t = (performance.now() - t0) / 1000;
      const cp = window.__alrashed.rig.pos, lk = window.__alrashed.rig.look;
      const camSig = [cp.x, cp.y, cp.z, lk.x, lk.z].map((v) => v.toFixed(2)).join();
      if (camSig !== lastCam) { lastCam = camSig; camT = t; }
      const fx = lk.x - cp.x, fz = lk.z - cp.z, fl = Math.hypot(fx, fz) || 1;
      const as = Object.values(st.actors).filter((a) => a.visible && !(a.flags && (a.flags.inBus || a.flags.seated)));
      let moving = false;
      for (const a of Object.values(st.actors)) if (a.move && a.move.path && a.move.path.length) moving = true;
      if (moving) lastMoveT = t;
      for (let i = 0; i < as.length; i++) {
        const a = as[i];
        const dx = a.pos[0] - cp.x, dz = a.pos[2] - cp.z;
        const d = Math.hypot(dx, dz), ahead = (dx * fx + dz * fz) / fl;
        if (d < 0.75 && ahead > -0.1 && cp.y < a.pos[1] + 2.2) ev.push([part, t, 'lens', a.id, d.toFixed(2)]);
        for (let j = i + 1; j < as.length; j++) {
          const b = as[j];
          const dd = Math.hypot(a.pos[0] - b.pos[0], a.pos[2] - b.pos[2]);
          if (dd < 0.36 && Math.abs(a.pos[1] - b.pos[1]) < 0.8) ev.push([part, t, 'clip', a.id + '+' + b.id, dd.toFixed(2)]);
        }
      }
      // cars / buses driving into people (oriented box around the vehicle, people in a seat excluded)
      for (const pr of Object.values(st.props)) {
        if (!pr.visible || (pr.kind !== 'car' && pr.kind !== 'bus')) continue;
        const sig = pr.pos.map((v) => v.toFixed(2)).join();
        if (lastProp[pr.id] !== undefined && lastProp[pr.id] !== sig) lastMoveT = t;
        lastProp[pr.id] = sig;
        const hl = pr.kind === 'bus' ? 5.6 : 2.3, hw = pr.kind === 'bus' ? 1.3 : 0.95;
        const sx = Math.cos(pr.rotY), sz = -Math.sin(pr.rotY); // vehicles: local +X is forward
        for (const a of as) {
          if (a.kind !== 'boy' && a.kind !== 'robot' && a.kind !== 'parent' && a.kind !== 'organizer') continue;
          const dx = a.pos[0] - pr.pos[0], dz = a.pos[2] - pr.pos[2];
          const along = dx * sx + dz * sz, across = -dx * sz + dz * sx;
          if (Math.abs(along) < hl + 0.15 && Math.abs(across) < hw + 0.15 && a.pos[1] < pr.pos[1] + 1.5) ev.push([part, t, 'car', pr.id + '>' + a.id, Math.abs(across).toFixed(2)]);
        }
      }
      // Alrashed talking / gesturing with his back to the camera, or off screen
      const r = st.actors.alrashed;
      const TALK = ['talk', 'explain', 'explain2', 'explain3', 'wave', 'thumbsUp', 'headShake', 'nod', 'stopHand', 'celebrate', 'point', 'coverFace', 'lookLRL', 'lookLeft', 'kneel', 'crouch', 'clap'];
      if (r && r.visible && !r.move && TALK.includes(r.clip) && !(r.flags && (r.flags.turnToCamera || r.flags.inBus || r.flags.seated))) {
        const dx = cp.x - r.pos[0], dz = cp.z - r.pos[2], dl = Math.hypot(dx, dz) || 1;
        const cos = (Math.sin(r.rotY) * dx + Math.cos(r.rotY) * dz) / dl;
        const CHEAT = ['point', 'talk', 'explain1', 'explain2', 'explain3', 'wave', 'thumbsUp', 'headShake', 'nod', 'stopHand', 'celebrate', 'clap'];
        if (cos < (CHEAT.includes(r.clip) ? -0.985 : -0.45)) ev.push([part, t, 'back', r.clip, cos.toFixed(2)]);
        const ang = Math.acos(Math.max(-1, Math.min(1, (-dx * fx - dz * fz) / (dl * fl))));
        const half = Math.atan(Math.tan((window.__alrashed.rig.fov * Math.PI) / 360) * 1.6);
        if (ang > half) ev.push([part, t, 'offscreen', r.clip, (ang * 57.3).toFixed(0)]);
      }
      // pops: someone in view jumps > 0.8 m or turns > 100 deg within 0.1 s while the shot stays the same
      const sameShot = camSig === prevCam;
      for (const a of Object.values(st.actors)) {
        const p0 = prevPos[a.id];
        prevPos[a.id] = [a.pos[0], a.pos[1], a.pos[2], a.rotY, a.visible];
        if (!p0 || !sameShot || !a.visible || !p0[4]) continue;
        const dx = a.pos[0] - cp.x, dz = a.pos[2] - cp.z, dl = Math.hypot(dx, dz) || 1;
        const inView = (dx * fx + dz * fz) / (dl * fl) > Math.cos(Math.atan(Math.tan((window.__alrashed.rig.fov * Math.PI) / 360) * 1.6));
        if (!inView || dl > 25) continue;
        const jump = Math.hypot(a.pos[0] - p0[0], a.pos[2] - p0[2]);
        let dr = Math.abs(a.rotY - p0[3]) % (2 * Math.PI); if (dr > Math.PI) dr = 2 * Math.PI - dr;
        if (jump > 0.8) ev.push([part, t, 'pop', a.id, jump.toFixed(2)]);
        else if (dr > 1.75 && !(a.flags && (a.flags.inBus || a.flags.seated))) ev.push([part, t, 'snap', a.id, (dr * 57.3).toFixed(0)]);
      }
      for (const pr of Object.values(st.props)) {
        const p0 = prevPos['P' + pr.id];
        prevPos['P' + pr.id] = [pr.pos[0], pr.pos[1], pr.pos[2], pr.rotY, pr.visible];
        if (!p0 || !sameShot || !pr.visible || !p0[4] || (pr.kind !== 'car' && pr.kind !== 'bus' && pr.kind !== 'ball')) continue;
        const dx = pr.pos[0] - cp.x, dz = pr.pos[2] - cp.z, dl = Math.hypot(dx, dz) || 1;
        if ((dx * fx + dz * fz) / (dl * fl) < 0.6 || dl > 40) continue;
        const jump = Math.hypot(pr.pos[0] - p0[0], pr.pos[2] - p0[2]);
        if (jump > (pr.kind === 'ball' ? 1.5 : 3.0)) ev.push([part, t, 'pop', pr.id, jump.toFixed(2)]);
      }
      prevCam = camSig;
      if (part !== 'during' && t - camT > 4.5 && t - lastMoveT > 4.5) ev.push([part, t, 'dead', '', (t - Math.max(camT, lastMoveT)).toFixed(1)]);
    }, 100);
    for (const p of parts) {
      const c = reg.getCutscene(id, p);
      if (!c) continue;
      part = p; t0 = performance.now(); camT = 0; lastMoveT = 0;
      const ac = new AbortController();
      if (p === 'during') setTimeout(() => ac.abort(), 8000);
      try { await eng.runCutscene(c, window.__alrashed.app.getState().location, ac.signal); } catch (e) { ev.push([p, 0, 'error', String(e), '']); }
    }
    clearInterval(timer);
    window.__res = ev;
  })(); }, { id, parts });
  for (;;) {
    const st = await page.evaluate(() => { const q = window.__snapQ.splice(0); return { q, done: window.__res !== null }; });
    for (const n of st.q) await shot(`${id}_${n}`);
    if (st.done) break;
    await page.waitForTimeout(120);
  }
  const res = await page.evaluate(() => window.__res);
  // collapse runs of the same event
  const out = [];
  for (const e of res) {
    const l = out[out.length - 1];
    if (l && l.part === e[0] && l.kind === e[2] && l.who === e[3] && e[1] - l.to < 0.35) { l.to = e[1]; l.min = Math.min(l.min, Number(e[4])); }
    else out.push({ part: e[0], from: e[1], to: e[1], kind: e[2], who: e[3], min: Number(e[4]) });
  }
  console.log('PROBE ' + JSON.stringify(out.map((o) => ({ ...o, from: +o.from.toFixed(1), to: +o.to.toFixed(1) }))));
};
