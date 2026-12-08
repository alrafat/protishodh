import { T, chips, swatches } from './widgets.js';
import { S } from '../data/text.js';
import { OUTFITS } from '../data/items.js';
import { PALETTE, playerLook } from '../art/player.js';

// Rows of swatches/chips that edit a look object. Used by the character maker and the wardrobe.
// owned: outfit ids the player may pick (shirt + leg styles). onChange(look) after every pick.
export function buildLookEditor(scene, x, y, look, owned, onChange, { rowH = 52, labelW = 150, compact = false } = {}) {
  const c = scene.add.container(x, y);
  const base = playerLook(look);
  const set = (k, v) => { look[k] = v; onChange(look); redraw(); };
  const redraw = () => {
    c.removeAll(true);
    const cur = playerLook(look);
    let row = 0;
    const lbl = (str) => c.add(T(scene, 0, row * rowH, str, compact ? 19 : 21, '#ffe0b2', { fontStyle: 'bold' }).setOrigin(0, 0.5));
    const sw = (key, colors) => { lbl(S[key === 'pants' ? 'legsColor' : key === 'shirt' ? 'shirtColor' : key === 'hair' ? 'hairColor' : key]); c.add(swatches(scene, labelW, row * rowH, colors, cur[key] ?? null, (v) => set(key, v), { r: compact ? 15 : 17, gap: 8 })); row++; };
    const ch = (lab, key, items) => { lbl(lab); c.add(chips(scene, labelW, row * rowH, items, cur[key], (v) => set(key, v), { w: compact ? 96 : 104, h: compact ? 38 : 42, gap: 7, size: compact ? 16 : 18 })); row++; };

    sw('skin', PALETTE.skin);
    ch(S.hair, 'hairStyle', PALETTE.hairStyle.map((v) => ({ value: v, label: S.hairStyles[v] })));
    sw('hair', PALETTE.hair);
    const shirts = owned.filter((id) => OUTFITS[id]?.part === 'shirt');
    ch(S.shirt, 'shirtStyle', shirts.map((v) => ({ value: v, label: OUTFITS[v].name })));
    sw('shirt', PALETTE.shirt);
    const legs = owned.filter((id) => OUTFITS[id]?.part === 'legs');
    ch(S.legs, 'legStyle', legs.map((v) => ({ value: v, label: OUTFITS[v].name })));
    sw('pants', PALETTE.pants);
    sw('shoes', PALETTE.shoes);
    sw('gamcha', PALETTE.gamcha);
  };
  if (!base.legStyle) look.legStyle = look.legStyle || 'pants';
  redraw();
  return c;
}
