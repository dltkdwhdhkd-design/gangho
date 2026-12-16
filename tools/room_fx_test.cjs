// GAME_URL에 띄운 게임에서 효과 시트와 방 종류별 무늬를 확인한다.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

async function checkSheets() {
  const fx = await import('./js/battlefx.js');
  const { WALLS } = await import('./js/hd2d/palette.js');
  const cfg = { sw_arc: [64, 8], sw_arc_big: [128, 8], sw_hit: [32, 6] };
  const names = Object.keys(cfg);
  const limit = performance.now() + 15000;
  while (!names.every(n => fx.SHEET[n]) && performance.now() < limit)
    await new Promise(done => setTimeout(done, 50));
  for (const [name, [size, frames]] of Object.entries(cfg)) {
    const s = fx.SHEET[name];
    if (!s || s.n !== frames || s.w !== size || s.h !== size ||
        s.im.width !== size * frames || s.im.height !== size) throw Error(name);
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280; canvas.height = 720;
  const ctx = canvas.getContext('2d');
  const B = { parts: [] }, actor = { x: 110, y: 95, ax: 1, ay: 0 };
  for (const ult of [false, true]) fx.swing(B, 'steel', actor, { r: 50 }, { ult });
  fx.impact(B, 'steel', actor, 1, 0, false);
  B.parts = B.parts.filter(p => ['slash', 'hitstar'].includes(p.k));
  for (const p of B.parts) p.t = p.life * .35;
  const proto = CanvasRenderingContext2D.prototype, original = proto.drawImage;
  const draws = [];
  try {
    proto.drawImage = function (source, ...args) {
      const id = names.find(n => source === fx.SHEET[n].im);
      if (id) draws.push([id, Math.sign(this.getTransform().a)]);
      return original.call(this, source, ...args);
    };
    fx.draw(ctx, B, false, 0, 0);
    if (draws.length) throw Error('평면 화면의 기존 효과가 바뀜');
    fx.draw(ctx, B, false, 0, 0, [], null, () => [4, 0, 0, 4, 0, 0]);
  } finally { proto.drawImage = original; }

  const textures = new Set(Object.values(WALLS).flatMap(w => [w.wl_base, w.wl_beam, w.wl_field, w.wl_post]));
  for (const name of textures) {
    const img = new Image();
    img.src = 'assets/hd2d/preview/' + name + '.webp';
    await img.decode();
    if (!((img.width === 64 && img.height === 64) || (img.width === 128 && img.height === 16)))
      throw Error(name);
  }
  return { draws, count: textures.size };
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(process.env.GAME_URL);
    const result = await page.evaluate(checkSheets);
    assert.deepEqual(result.draws, [['sw_arc', 1], ['sw_arc_big', 1], ['sw_hit', 1]]);
    assert.equal(result.count, 16);
    console.log('효과 3종, 평면 화면 분리, 방 무늬 16종 확인');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
