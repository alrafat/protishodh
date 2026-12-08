import Phaser from 'phaser';
import { settings } from '../systems/settings.js';

// HD rendering.
// The game is laid out in a 1280×720 "logical" screen and world units never change.
// With quality 'high' the canvas is R× bigger (1920×1080) and every painted texture has R× more pixels,
// but its frames keep their logical size, so sprites show at the same size, just sharper.
export const R = settings.quality === 'low' ? 1 : 1.5;
export const VW = 1280;
export const VH = 720;

// pointer position in logical screen space (for scenes whose camera is fitted with fitCam)
export const sp = (p) => ({ x: p.x / R, y: p.y / R });

// make a scene's main camera show the logical 1280×720 screen on the R× canvas
export function fitCam(scene, cam = scene.cameras.main) {
  cam.setZoom(R);
  cam.centerOn(VW / 2, VH / 2);
  return cam;
}

// ---- Frame patch: frames of HD textures are stored in logical units; UVs divide the pixel size by R.
let patched = false;
export function patchFrames() {
  if (patched) return;
  patched = true;
  const F = Phaser.Textures.Frame.prototype;
  const withLogicalSource = (fn) => function (...a) {
    const r = this.hdR;
    if (!r || r === 1) return fn.apply(this, a);
    const src = this.source;
    this.source = { width: src.width / r, height: src.height / r };
    try { return fn.apply(this, a); } finally { this.source = src; }
  };
  const upd = F.updateUVs;
  F.updateUVs = withLogicalSource(upd);
  F.updateUVsInverted = withLogicalSource(F.updateUVsInverted);
  F.setCropUVs = withLogicalSource(F.setCropUVs);
  // canvas-renderer fallback: source rectangle in real pixels
  const plain = F.updateUVs;
  F.updateUVs = function () {
    const out = plain.call(this);
    const r = this.hdR;
    if (r && r !== 1) { const cd = this.data.drawImage; cd.x = this.cutX * r; cd.y = this.cutY * r; cd.width = this.cutWidth * r; cd.height = this.cutHeight * r; }
    return out;
  };
  // frames added to an HD texture inherit its ratio (tex.add(name, 0, x, y, w, h) uses logical units)
  const T = Phaser.Textures.Texture.prototype;
  const add = T.add;
  T.add = function (name, sourceIndex, x, y, width, height) {
    if (this.hdR && this.hdR !== 1) {
      // create with a dummy UV pass, then mark and recompute in logical space
      const f = add.call(this, name, sourceIndex, x, y, width, height);
      if (f) { f.hdR = this.hdR; f.updateUVs(); }
      return f;
    }
    return add.call(this, name, sourceIndex, x, y, width, height);
  };
}

// turn a freshly created R× canvas texture into a logical w×h one
export function makeHD(tex, w, h) {
  if (R === 1) return;
  tex.hdR = R;
  const base = tex.get('__BASE');
  base.hdR = R;
  base.setSize(w, h, 0, 0);
}
