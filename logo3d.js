/* Pictogramme Vitrovex en 3D : les trois bâtiments du logo, en chrome et verre, mesurés sur le vrai logo.
   Ils montent l'un après l'autre à l'arrivée, puis bougent doucement avec la souris. Repli : le logo PNG. */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export function mountLogo3D(canvas, { onFail } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' }); }
  catch (e) { onFail && onFail(); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.4;
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.1, 11.6);

  /* Coordonnées relevées sur le logo (1848 × 472 px), ramenées à l'échelle 1/100, centrées */
  const cx = 199, cy = 240, S = 0.01, T = 0.155;
  const P = (x, y) => new THREE.Vector2((x - cx) * S, -(y - cy) * S);
  const mat = (color, rough = 0.16, metal = 1) => new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough, envMapIntensity: 1.25 });
  const M = { white: mat(0xf1f5fc, 0.14), blue: mat(0x6f9be2, 0.18), silver: mat(0xb8c3d8, 0.2), base: mat(0xe9eef7, 0.22) };

  const bar = (a, b, m, z, depth = T) => {
    const d = b.clone().sub(a), len = d.length() + T;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(len, T, depth), m);
    mesh.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, z);
    mesh.rotation.z = Math.atan2(d.y, d.x);
    return mesh;
  };
  const building = (pts, m, z) => { const g = new THREE.Group(); for (let i = 0; i < pts.length - 1; i++) g.add(bar(pts[i], pts[i + 1], m, z)); return g; };

  const root = new THREE.Group(); root.position.x = -0.6; scene.add(root);
  const A = building([P(46.5, 433), P(46.5, 122), P(216, 30), P(216, 92)], M.white, -0.42);
  const B = building([P(141, 428), P(141, 135), P(295, 61), P(295, 428), P(141, 428)], M.blue, 0);
  const C = building([P(256.5, 433), P(256.5, 232), P(351.5, 180), P(351.5, 433)], M.silver, 0.42);
  const base = bar(P(25, 439.5), P(373, 439.5), M.base, 0, 0.75);
  /* verre du bâtiment bleu */
  const sh = new THREE.Shape([P(149, 150), P(287, 76), P(287, 421), P(149, 421)]);
  const glass = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshPhysicalMaterial({ color: 0xbcd4f6, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.32, envMapIntensity: 1.6, side: THREE.DoubleSide }));
  glass.position.z = -0.02;
  [A, B, C].forEach((g) => root.add(g)); root.add(base, glass);
  /* pivot au pied de chaque bâtiment pour qu'ils « montent » */
  const floorY = P(0, 439.5).y;
  [A, B, C].forEach((g) => { g.children.forEach((m) => { m.position.y -= floorY; }); g.position.y = floorY; });

  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(size).observe(canvas); size();

  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mx = 0, my = 0, sx = 0, sy = 0, t0 = performance.now(), on = true;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
  const loop = (now) => {
    if (!on) return;
    const t = (now - t0) / 1000;
    const rise = (d) => rm ? 1 : ease((t - d) / 1.1);
    A.scale.y = Math.max(0.001, rise(0.15)); B.scale.y = Math.max(0.001, rise(0.35)); C.scale.y = Math.max(0.001, rise(0.55));
    base.scale.x = Math.max(0.001, rm ? 1 : ease(t / 0.9));
    glass.material.opacity = 0.32 * (rm ? 1 : ease((t - 0.9) / 0.8));
    sx += (mx - sx) * 0.05; sy += (my - sy) * 0.05;
    const sway = rm ? 0 : Math.sin(t * 0.45) * 0.22;
    root.rotation.y = -0.38 + sway + sx * 0.6; root.rotation.x = 0.06 + sy * 0.25;
    renderer.render(scene, camera);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return { start() { if (!on) { on = true; requestAnimationFrame(loop); } }, stop() { on = false; } };
}
