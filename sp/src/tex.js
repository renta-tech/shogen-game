// 質感づくりの道具
import * as THREE from '../lib/three.module.js';

export const L = (color, { bump, ...o } = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o }); if (o.map) { m.bumpMap = o.map; m.bumpScale = bump || .6; } return m; };
let sd = 41; export const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
export const R = (a, b) => a + (b - a) * rnd();
export function canvasTex(w, h, draw, o = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.redraw = d => { d(g, w, h); t.needsUpdate = true; };
  if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  return t;
}
export const grime = (g, w, h, n, col, a = 0.12) => { for (let i = 0; i < n; i++) { const x = R(0, w), y = R(0, h), r = R(w / 40, w / 6), k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(${col},${R(0.02, a)})`); k.addColorStop(1, `rgba(${col},0)`); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); } };
export const speck = (g, w, h, amt) => { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; } g.putImageData(im, 0, 0); };

