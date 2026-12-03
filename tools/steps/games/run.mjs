// usage: node tools/shot.mjs --wait=3000 --script=tools/steps/games/run.mjs "name=games"
// Enters games mode in the real app, shots the board, taps a game tile, starts it, plays a bit.
export default async (page, shot) => {
  await page.waitForFunction(() => !!window.__alrashed);
  await page.evaluate(() => window.__alrashed.skipIntro());
  await page.waitForFunction(() => window.__alrashed.app.getState().phase === 'menu');
  await page.waitForTimeout(1500);
  await shot('menu');
  await page.click('[data-mode="games"]');
  await page.waitForTimeout(9000);
  await shot('games_grid');
  // the board fills most of the view: tile 1 is the top-right one
  const vp = page.viewportSize();
  const box = await page.evaluate(() => {
    const g = window.__games;
    return { screen: g.screen };
  });
  console.log('screen', JSON.stringify(box));
  // find the board on screen by projecting: sample clicks along the top-right tile area
  await page.mouse.click(vp.width * 0.72, vp.height * 0.33);
  await page.waitForTimeout(1200);
  await shot('after_tile');
  console.log('screen now', await page.evaluate(() => window.__games.screen + ' ' + (window.__games.def && window.__games.def.id)));
  await page.keyboard.press('Enter');
  await page.waitForTimeout(3000);
  await shot('playing');
  console.log('screen now', await page.evaluate(() => window.__games.screen));
};
