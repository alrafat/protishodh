import { OUT, canvasTex, rr, poly, line, ell, vgrad, hgrad } from './util.js';

// Gun 2 and 3 (gun 1, the pistol, is in props2.js). Same layout as the pistol: the grip sits at
// x ≈ 0.23 of the width and the barrel points RIGHT; the hand is painted on.
export function makeGuns(scene) {
  // ---------------- রিভলভার: a heavy six-shooter
  canvasTex(scene, 'revolver', 66, 36, (ctx) => {
    poly(ctx, [[8, 15], [22, 14], [20, 34], [4, 33]], hgrad(ctx, 4, 22, ['#a1662f', '#6d3f1a']), OUT, 2);
    for (let i = 0; i < 4; i++) line(ctx, 9, 20 + i * 3, 19, 19 + i * 3, 'rgba(0,0,0,0.25)', 1);
    ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(22, 17); ctx.quadraticCurveTo(25, 26, 31, 18); ctx.stroke();
    // cylinder
    rr(ctx, 20, 7, 16, 13, 4, vgrad(ctx, 7, 20, ['#b0b6bf', '#6b727c', '#40454c']), OUT, 2);
    for (let x = 24; x < 34; x += 4) line(ctx, x, 9, x, 18, 'rgba(0,0,0,0.35)', 1.2);
    // long barrel with a rib on top
    rr(ctx, 34, 8, 30, 7, 2, vgrad(ctx, 8, 15, ['#a7aeb7', '#5f6670']), OUT, 2);
    rr(ctx, 34, 5, 29, 3, 1, '#40454c', null);
    rr(ctx, 60, 2, 3, 4, 0.5, '#2b2f35', null);
    line(ctx, 36, 10, 62, 10, 'rgba(255,255,255,0.45)', 1.4);
    // hammer
    poly(ctx, [[17, 7], [21, 3], [23, 8]], '#3a3f46', OUT, 1.4);
    ell(ctx, 13, 20, 6.5, 5.5, '#c68642', OUT, 1.6);
  });

  // ---------------- দোনলা বন্দুক: grandfather's old double-barrel (two barrels side by side, wooden stock)
  canvasTex(scene, 'dbarrel', 104, 34, (ctx) => {
    // stock
    poly(ctx, [[2, 14], [26, 11], [30, 20], [6, 30]], hgrad(ctx, 2, 30, ['#8d5a2b', '#5d3a1a']), OUT, 2);
    line(ctx, 8, 24, 26, 15, 'rgba(255,255,255,0.18)', 2);
    // action
    rr(ctx, 26, 9, 18, 12, 3, vgrad(ctx, 9, 21, ['#9aa3ad', '#4a5058']), OUT, 2);
    ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(30, 21); ctx.quadraticCurveTo(33, 28, 39, 21); ctx.stroke();
    // two barrels
    rr(ctx, 42, 7, 60, 6, 2, vgrad(ctx, 7, 13, ['#8f969f', '#4a5058']), OUT, 1.8);
    rr(ctx, 42, 13, 60, 6, 2, vgrad(ctx, 13, 19, ['#7c838c', '#3a3f46']), OUT, 1.8);
    // wooden fore-end
    rr(ctx, 46, 18, 26, 6, 3, '#7b4a22', OUT, 1.6);
    ell(ctx, 101, 10, 1.4, 2.2, '#111', null); ell(ctx, 101, 16, 1.4, 2.2, '#111', null);
    ell(ctx, 24, 20, 6.5, 5.5, '#c68642', OUT, 1.6);
    ell(ctx, 58, 23, 5.5, 4.5, '#c68642', OUT, 1.4);
  });

  // ---------------- a tin-sheet shield (shield goons carry it in front)
  canvasTex(scene, 'tinshield', 56, 74, (ctx) => {
    rr(ctx, 4, 4, 48, 66, 6, vgrad(ctx, 4, 70, ['#b0bec5', '#78909c', '#546e7a']), OUT, 2.5);
    for (let x = 12; x < 50; x += 8) line(ctx, x, 6, x, 68, 'rgba(0,0,0,0.18)', 2);
    line(ctx, 8, 30, 48, 30, '#8d6e63', 4); line(ctx, 8, 46, 48, 46, '#8d6e63', 4);
    ell(ctx, 18, 14, 4, 3, 'rgba(255,255,255,0.4)', null);
  });

  // ---------------- tin can target (moving targets in practice)
  canvasTex(scene, 'tincan', 26, 34, (ctx) => {
    rr(ctx, 3, 4, 20, 28, 3, hgrad(ctx, 3, 23, ['#e53935', '#ef9a9a', '#b71c1c']), OUT, 2);
    rr(ctx, 3, 12, 20, 9, 0, '#fff59d', null);
    line(ctx, 3, 12, 23, 12, OUT, 1.2); line(ctx, 3, 21, 23, 21, OUT, 1.2);
    ell(ctx, 13, 4, 10, 2.5, '#cfd8dc', OUT, 1.4);
  });
}
