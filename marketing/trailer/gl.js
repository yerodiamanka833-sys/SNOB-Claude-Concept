// SNOB trailer v4: the photographic layer. three.js (MIT) renders the phone, the real photos and the
// jury crowd through a camera-like pipeline: physically based materials, depth of field, bloom
// (halation), then grain, chromatic aberration and vignette. Everything is a pure function of the
// state passed in, so frames reproduce exactly.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const W = 1080, H = 1920;
const INK = "#0a1230", FLARE = "#ff5a2c", POWDER = "#c9d8ec";
let renderer, env;

/* ── film look (display space): chromatic aberration, vignette, luma-weighted grain ── */
const FilmShader = {
  uniforms: { tDiffuse: { value: null }, frame: { value: 0 }, grain: { value: 0.06 }, vignette: { value: 0.35 }, ca: { value: 0.0025 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float frame, grain, vignette, ca; varying vec2 vUv;
    float h(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      vec2 d = vUv - 0.5; vec2 da = d * vec2(1.0, 1.7778);
      float r2 = dot(da, da);
      vec2 off = d * ca * (0.4 + r2 * 2.5);
      vec3 c = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
      c *= mix(1.0, smoothstep(1.05, 0.15, r2), vignette);
      vec2 g = floor(vUv * vec2(540.0, 960.0));
      float n = (h(g + frame * 1.618) + h(g * 1.31 + frame * 2.414) - 1.0);
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      c += n * grain * (0.45 + 1.1 * l * (1.0 - l));
      gl_FragColor = vec4(c, 1.0);
    }`,
};

function makeComposer(scene, camera, { bokeh = null, bloom = [0.6, 0.6, 0.85] } = {}) {
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
  const c = new EffectComposer(renderer, rt);
  c.setPixelRatio(1); c.setSize(W, H);
  c.addPass(new RenderPass(scene, camera));
  let bp = null;
  if (bokeh) { bp = new BokehPass(scene, camera, bokeh); c.addPass(bp); }
  const bl = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), bloom[0], bloom[1], bloom[2]);
  c.addPass(bl);
  c.addPass(new OutputPass());
  const film = new ShaderPass(FilmShader);
  c.addPass(film);
  return { c, bp, bl, film };
}

/* ── canvas helpers ──────────────────────────────────────────────────── */
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function wrap(ctx, text, maxW) {
  const words = text.split(" "), lines = []; let cur = "";
  for (const w of words) { const t = cur ? cur + " " + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  return lines;
}
function loadImage(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }

/* ── the phone ───────────────────────────────────────────────────────── */
const PT = 3; // texture pixels per point (393 × 852 pt screen)
const SW = 393, SH = 852;
function drawLock(ctx, s) {
  ctx.save(); ctx.setTransform(PT, 0, 0, PT, 0, 0);
  if (s.on <= 0) { ctx.fillStyle = "#000"; ctx.fillRect(0, 0, SW, SH); ctx.restore(); return; }
  const g = ctx.createRadialGradient(SW * 0.3, SH * 0.12, 10, SW * 0.45, SH * 0.4, SH * 0.9);
  g.addColorStop(0, "#1a2742"); g.addColorStop(0.45, "#0a1020"); g.addColorStop(1, "#020308");
  ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
  for (const [x, y, r, c] of [[SW * 0.85, SH * 0.62, SH * 0.42, "rgba(64,44,110,0.38)"], [SW * 0.1, SH * 0.88, SH * 0.36, "rgba(18,70,96,0.34)"]]) {
    const b = ctx.createRadialGradient(x, y, 0, x, y, r); b.addColorStop(0, c); b.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = b; ctx.fillRect(0, 0, SW, SH);
  }
  ctx.fillStyle = "#000"; rr(ctx, SW / 2 - 63, 11, 126, 37, 18.5); ctx.fill();
  ctx.textAlign = "center"; ctx.fillStyle = "rgba(232,238,248,0.86)";
  ctx.font = '600 19px "Archivo V"'; ctx.fillText("Monday, December 21", SW / 2, 92);
  ctx.fillStyle = "rgba(236,241,250,0.95)"; ctx.font = '700 104px "Archivo V"'; ctx.fillText(s.time, SW / 2, 196);
  let top = 236; // notifications stack under the clock
  for (const c of s.cards) {
    const x = 10, w = SW - 20, y = top + (c.dy || 0);
    ctx.font = '500 18.5px "Archivo V"';
    const lines = wrap(ctx, c.body, w - 28 - 44 - 12);
    const h = 14 + 22 + lines.length * 23 + (c.sub ? 22 : 0) + 14;
    top += h + 10;
    if (c.alpha <= 0) continue;
    ctx.save(); ctx.globalAlpha = c.alpha;
    ctx.translate(SW / 2, y + h / 2); ctx.scale(c.scale, c.scale); ctx.translate(-SW / 2, -(y + h / 2));
    ctx.fillStyle = c.dim ? "rgba(52,60,80,0.62)" : "rgba(72,82,106,0.78)"; rr(ctx, x, y, w, h, 24); ctx.fill();
    ctx.fillStyle = INK; rr(ctx, x + 14, y + 14, 44, 44, 11); ctx.fill();
    ctx.strokeStyle = FLARE; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.arc(x + 36, y + 36, 11.5, 0, Math.PI * 2); ctx.stroke();
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = '700 16px "Archivo V"'; ctx.fillText("SNOB", x + 70, y + 30);
    ctx.textAlign = "right"; ctx.fillStyle = "rgba(255,255,255,0.6)"; ctx.font = '500 14px "Archivo V"'; ctx.fillText(c.when, x + w - 14, y + 30);
    ctx.textAlign = "left"; ctx.fillStyle = c.dim ? "rgba(255,255,255,0.74)" : "#fff"; ctx.font = '500 18.5px "Archivo V"';
    lines.forEach((l, i) => ctx.fillText(l, x + 70, y + 54 + i * 23));
    if (c.sub) { ctx.fillStyle = "rgba(255,255,255,0.62)"; ctx.font = '500 16px "Archivo V"'; ctx.fillText(c.sub, x + 70, y + 54 + lines.length * 23); }
    ctx.restore();
  }
  for (const sx of [70, SW - 70]) { ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath(); ctx.arc(sx, SH - 92, 25, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "rgba(255,255,255,0.75)"; rr(ctx, SW / 2 - 67, SH - 14, 134, 5, 2.5); ctx.fill();
  ctx.fillStyle = `rgba(0,0,0,${1 - s.on})`; ctx.fillRect(0, 0, SW, SH);
  ctx.restore();
}

function woodTexture(seed = 7) {
  const N = 2048, c = document.createElement("canvas"); c.width = c.height = N;
  const x = c.getContext("2d"), img = x.createImageData(N, N), d = img.data;
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const ph = Array.from({ length: 6 }, () => r() * 100), fr = [3.1, 7.3, 17.9, 41.0, 93.0, 210.0];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i / N, v = j / N;
    const warp = Math.sin(v * 9.0 + ph[0]) * 0.012 + Math.sin(v * 23.0 + u * 3 + ph[1]) * 0.004;
    const ring = Math.sin((u + warp) * fr[4] + Math.sin(v * 2.1 + ph[2]) * 3.0) * 0.5 + 0.5;
    const fine = Math.sin((u + warp * 1.7) * fr[5] * 2.3 + ph[3]) * 0.5 + 0.5;
    const blot = Math.sin(u * 13 + ph[4]) * Math.sin(v * 7 + ph[5]) * 0.5 + 0.5;
    const k = 0.55 + 0.25 * Math.pow(ring, 3) + 0.08 * fine + 0.12 * blot;
    const o = (j * N + i) * 4;
    d[o] = 62 * k; d[o + 1] = 41 * k; d[o + 2] = 28 * k; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

function buildPhone() {
  const g = new THREE.Group();
  const pw = 0.0715, ph = 0.1466, pd = 0.0083;
  const body = new THREE.Mesh(new RoundedBoxGeometry(pw, pd, ph, 8, 0.0095),
    new THREE.MeshPhysicalMaterial({ color: 0x24262b, metalness: 1, roughness: 0.32, clearcoat: 0.4 }));
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);
  const front = new THREE.Mesh(new RoundedBoxGeometry(pw - 0.0012, 0.0004, ph - 0.0012, 6, 0.009),
    new THREE.MeshPhysicalMaterial({ color: 0x030304, roughness: 0.08, metalness: 0, clearcoat: 1 }));
  front.position.y = pd / 2 - 0.0001;
  g.add(front);
  const sw = 0.0662, sh = sw * (SH / SW);
  const canvas = document.createElement("canvas"); canvas.width = SW * PT; canvas.height = SH * PT;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const shape = new THREE.Shape(); const R = 0.0082;
  shape.moveTo(-sw / 2 + R, -sh / 2); shape.lineTo(sw / 2 - R, -sh / 2); shape.quadraticCurveTo(sw / 2, -sh / 2, sw / 2, -sh / 2 + R);
  shape.lineTo(sw / 2, sh / 2 - R); shape.quadraticCurveTo(sw / 2, sh / 2, sw / 2 - R, sh / 2); shape.lineTo(-sw / 2 + R, sh / 2);
  shape.quadraticCurveTo(-sw / 2, sh / 2, -sw / 2, sh / 2 - R); shape.lineTo(-sw / 2, -sh / 2 + R); shape.quadraticCurveTo(-sw / 2, -sh / 2, -sw / 2 + R, -sh / 2);
  const sg = new THREE.ShapeGeometry(shape, 12);
  const uv = sg.attributes.uv, pos = sg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / sw + 0.5, pos.getY(i) / sh + 0.5);
  const screenMat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const screen = new THREE.Mesh(sg, screenMat);
  screen.rotation.x = -Math.PI / 2; screen.position.y = pd / 2 + 0.0002;
  g.add(screen);
  const glass = new THREE.Mesh(sg, new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: 3.0 }));
  glass.rotation.x = -Math.PI / 2; glass.position.y = pd / 2 + 0.0004;
  g.add(glass);
  // side buttons
  const btnMat = new THREE.MeshPhysicalMaterial({ color: 0x2a2c31, metalness: 1, roughness: 0.3 });
  for (const [z, l, side] of [[-0.028, 0.017, -1], [-0.006, 0.011, -1], [0.008, 0.011, -1], [-0.02, 0.024, 1]]) {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.0012, 0.0028, l, 2, 0.0005), btnMat);
    b.position.set(side * (pw / 2 + 0.0004), 0, z); g.add(b);
  }
  return { g, ctx, tex, sw, sh, screenMat };
}

let phone = null;
async function buildPhoneScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010102);
  scene.environment = env; scene.environmentIntensity = 0.06;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.01, 10);
  const wood = woodTexture();
  wood.repeat.set(1.6, 1.6);
  const lm = document.createElement("canvas"); lm.width = lm.height = 1024;
  const lx = lm.getContext("2d"); lx.fillStyle = "#000"; lx.fillRect(0, 0, 1024, 1024);
  lx.filter = "blur(26px)"; lx.fillStyle = "#9fb4ff";
  const pxm = 1024 / 1.2; // px per metre
  rr(lx, 512 - 0.04 * pxm, 512 - 0.078 * pxm, 0.08 * pxm, 0.156 * pxm, 0.012 * pxm); lx.fill();
  lx.filter = "blur(70px)"; lx.globalAlpha = 0.55;
  rr(lx, 512 - 0.06 * pxm, 512 - 0.1 * pxm, 0.12 * pxm, 0.2 * pxm, 0.03 * pxm); lx.fill();
  const lmTex = new THREE.CanvasTexture(lm); lmTex.colorSpace = THREE.SRGBColorSpace;
  const table = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshStandardMaterial({ map: wood, roughness: 0.5, metalness: 0, bumpMap: wood, bumpScale: 0.6, lightMap: lmTex, lightMapIntensity: 0 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true;
  scene.add(table);
  const p = buildPhone();
  p.g.position.set(0, 0.0042, 0);
  scene.add(p.g);
  // props: a gold ring and an earbud case catching the screen light
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0018, 24, 96), new THREE.MeshPhysicalMaterial({ color: 0xd9b26a, metalness: 1, roughness: 0.18 }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(0.052, 0.0018, 0.058); ring.castShadow = true;
  scene.add(ring);
  const bud = new THREE.Mesh(new RoundedBoxGeometry(0.046, 0.021, 0.054, 8, 0.0095), new THREE.MeshPhysicalMaterial({ color: 0xf2f2ef, roughness: 0.25, clearcoat: 0.8 }));
  bud.position.set(-0.078, 0.0105, -0.115); bud.rotation.y = 0.5; bud.castShadow = true; bud.receiveShadow = true;
  scene.add(bud);
  // light: the screen's own glow pooling on the wood (light map above), faint moonlight, nothing else
  const screenLight = table.material;
  const moon = new THREE.DirectionalLight(0x8ea7dc, 0.5);
  moon.position.set(-0.6, 0.9, -0.35); moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048); moon.shadow.radius = 6; moon.shadow.bias = -0.0004;
  Object.assign(moon.shadow.camera, { left: -0.2, right: 0.2, top: 0.2, bottom: -0.2, near: 0.1, far: 3 });
  scene.add(moon);
  const comp = makeComposer(scene, cam, { bokeh: { focus: 0.4, aperture: 0.15, maxblur: 0.012 }, bloom: [0.4, 0.5, 0.88] });
  phone = { scene, cam, p, screenLight, comp };
}
/** s: { time, on, cards:[{when, body, sub, dim, y, alpha, scale}], dist, jitter:[x,z,ry], frame } */
export function renderPhone(s) {
  const { scene, cam, p, screenLight, comp } = phone;
  drawLock(p.ctx, s); p.tex.needsUpdate = true;
  p.g.position.x = s.jitter[0]; p.g.position.z = s.jitter[1]; p.g.rotation.y = -0.05 + s.jitter[2];
  screenLight.lightMapIntensity = (s.glow ?? 10) * s.on;
  p.screenMat.color.setScalar(s.screen ?? 1.0);
  const target = new THREE.Vector3(0, 0.004, s.tz ?? -0.028);
  const dir = new THREE.Vector3(...(s.dir || [0.08, 1, 0.7])).normalize();
  cam.position.copy(target).addScaledVector(dir, s.dist);
  cam.up.set(0, 0, -1); cam.lookAt(target);
  comp.bp.uniforms.focus.value = s.dist;
  comp.film.uniforms.frame.value = s.frame; comp.film.uniforms.grain.value = 0.055; comp.film.uniforms.vignette.value = 0.55; comp.film.uniforms.ca.value = 0.0025;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = s.exposure ?? 1.25;
  comp.c.render();
}

/* ── real photos through a grade ─────────────────────────────────────── */
const PhotoShader = {
  uniforms: {
    map: { value: null }, img: { value: new THREE.Vector2(1, 1) }, rect: { value: new THREE.Vector4(0, 0, W, H) },
    zoom: { value: 1 }, center: { value: new THREE.Vector2(0.5, 0.55) }, shake: { value: new THREE.Vector2() }, rot: { value: 0 },
    exposure: { value: 0 }, contrast: { value: 1 }, sat: { value: 1 }, tint: { value: new THREE.Vector3(1, 1, 1) },
    vig: { value: 0 }, blur: { value: 0 }, lift: { value: 0 },
  },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D map; uniform vec2 img, center, shake; uniform vec4 rect;
    uniform float zoom, rot, exposure, contrast, sat, vig, blur, lift; uniform vec3 tint; varying vec2 vUv;
    void main(){
      float ra = rect.z / rect.w, ia = img.x / img.y;
      vec2 s = ra > ia ? vec2(1.0, ia / ra) : vec2(ra / ia, 1.0);
      vec2 p = (vUv - 0.5) * s / zoom;
      float c = cos(rot), si = sin(rot); p = vec2(c * p.x - si * p.y, si * p.x + c * p.y);
      vec2 uv = center + p + shake;
      vec3 col = texture2D(map, uv, blur).rgb;
      col *= exp2(exposure) * tint;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, sat);
      col = max(col, 0.0);
      col = pow(col / 0.18, vec3(contrast)) * 0.18;
      vec2 d = (vUv - 0.5) * vec2(1.0, rect.w / rect.z);
      col *= mix(1.0, smoothstep(0.95, 0.05, length(d) * 1.15), vig);
      col += lift;
      gl_FragColor = vec4(col, 1.0);
    }`,
};
let photo = null;
const photoTex = new Map();
async function buildPhotoScene(srcs) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x000000);
  const cam = new THREE.OrthographicCamera(0, W, H, 0, -1, 1);
  const mat = new THREE.ShaderMaterial(PhotoShader);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  scene.add(quad);
  const loader = new THREE.TextureLoader();
  await Promise.all(Object.entries(srcs).map(async ([id, list]) => {
    let t = null;
    for (const src of list) { try { t = await loader.loadAsync(src); break; } catch { console.warn("photo fallback", src); } }
    if (!t) throw new Error("photo missing " + id);
    t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8;
    photoTex.set(id, t);
  }));
  const comp = makeComposer(scene, cam, { bloom: [0.35, 0.6, 0.82] });
  photo = { scene, cam, mat, quad, comp };
}
/** s: { id, rect:[x,y,w,h] (top-left px), zoom, center:[u,v], shake:[x,y], rot, exposure, contrast, sat, tint:[r,g,b], vig, blur, lift, grain, vignette, frame } */
export function renderPhoto(s) {
  const { mat, quad, comp } = photo;
  const t = photoTex.get(s.id);
  const u = mat.uniforms;
  u.map.value = t; u.img.value.set(t.image.width, t.image.height);
  const [x, y, w, h] = s.rect || [0, 0, W, H];
  u.rect.value.set(x, y, w, h);
  quad.scale.set(w, h, 1); quad.position.set(x + w / 2, H - (y + h / 2), 0);
  // keep the sampled window inside the photo (no edge streaks), whatever the zoom, drift and shake
  const zoom = s.zoom ?? 1, ia = t.image.width / t.image.height, ra = w / h;
  const hw = 0.5 * (ra > ia ? 1 : ra / ia) / zoom + 0.004, hh = 0.5 * (ra > ia ? ia / ra : 1) / zoom + 0.004;
  const sh = s.shake || [0, 0], c = s.center || [0.5, 0.5];
  const cx = Math.min(1 - hw, Math.max(hw, c[0] + sh[0])), cy = Math.min(1 - hh, Math.max(hh, c[1] + sh[1]));
  u.zoom.value = zoom; u.center.value.set(cx, cy); u.shake.value.set(0, 0); u.rot.value = s.rot || 0;
  u.exposure.value = s.exposure ?? 0; u.contrast.value = s.contrast ?? 1; u.sat.value = s.sat ?? 1; u.tint.value.set(...(s.tint || [1, 1, 1]));
  u.vig.value = s.vig ?? 0; u.blur.value = s.blur ?? 0; u.lift.value = s.lift ?? 0;
  comp.film.uniforms.frame.value = s.frame; comp.film.uniforms.grain.value = s.grain ?? 0.07; comp.film.uniforms.vignette.value = s.vignette ?? 0.3;
  comp.film.uniforms.ca.value = s.ca ?? 0.0025;
  comp.bl.strength = s.bloom ?? 0.35;
  renderer.toneMapping = THREE.NoToneMapping;
  comp.c.render();
}

/* ── the jury: a crowd of phones in the dark, all showing your photo ─── */
let jury = null;
async function buildJuryScene(cardPhoto) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010204);
  scene.fog = new THREE.FogExp2(0x010204, 0.22);
  scene.environment = env; scene.environmentIntensity = 0.12;
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.05, 30);
  // the jury card: the app's rating screen, drawn once
  const c = document.createElement("canvas"); c.width = SW * 2; c.height = SH * 2;
  const x = c.getContext("2d"); x.setTransform(2, 0, 0, 2, 0, 0);
  x.fillStyle = POWDER; x.fillRect(0, 0, SW, SH);
  x.fillStyle = "#000"; rr(x, SW / 2 - 63, 11, 126, 37, 18.5); x.fill();
  x.fillStyle = INK; x.font = '900 22px "Archivo V"'; x.textAlign = "left"; x.fillText("SNOB", 24, 92);
  x.font = '700 15px "Archivo V"'; x.textAlign = "right"; x.fillText("FIT 07 / 10", SW - 24, 92);
  const im = cardPhoto, cw = SW - 48, chh = 520;
  x.save(); rr(x, 24, 112, cw, chh, 22); x.clip();
  const sc = Math.max(cw / im.width, chh / im.height);
  x.drawImage(im, 24 + (cw - im.width * sc) / 2, 112 + (chh - im.height * sc) / 2, im.width * sc, im.height * sc);
  x.restore();
  x.textAlign = "center"; x.font = 'italic 500 28px "Bodoni V"'; x.fillText("Does it work?", SW / 2, 690);
  x.fillStyle = "rgba(10,18,48,0.2)"; rr(x, 40, 736, SW - 80, 8, 4); x.fill();
  x.fillStyle = "rgba(10,18,48,0.55)"; x.font = '700 13px "Archivo V"'; x.textAlign = "left"; x.fillText("0", 40, 774); x.textAlign = "right"; x.fillText("100", SW - 40, 774);
  const cardTex = new THREE.CanvasTexture(c); cardTex.colorSpace = THREE.SRGBColorSpace; cardTex.anisotropy = 8;
  const base = buildPhone();
  const knobGeo = new THREE.CircleGeometry(0.0034, 32);
  const phones = [];
  let s = 2026; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const spots = [{ x: 0, y: 0.01, z: -1.15, hero: true }];
  for (let i = 0; i < 70; i++) {
    const z = -0.7 - r() * 6.5;
    const spread = Math.tan((15 * Math.PI) / 180) * -z;
    let px = (r() * 2 - 1) * spread * 0.95, py = (r() * 2 - 1) * spread * 1.6;
    if (Math.abs(px) < 0.12 && Math.abs(py) < 0.2 && z > -2.2) px += (px < 0 ? -1 : 1) * 0.16;
    spots.push({ x: px, y: py, z });
  }
  for (const sp of spots) {
    const g = new THREE.Group();
    const body = base.g.children[0].clone(), front = base.g.children[1].clone();
    g.add(body, front);
    const mat = new THREE.MeshBasicMaterial({ map: cardTex, color: 0x000000 });
    const screen = new THREE.Mesh(base.g.children[2].geometry, mat);
    screen.rotation.x = -Math.PI / 2; screen.position.y = 0.0044;
    g.add(screen);
    const glass = base.g.children[3].clone(); g.add(glass);
    const knob = new THREE.Mesh(knobGeo, new THREE.MeshBasicMaterial({ color: INK }));
    knob.rotation.x = -Math.PI / 2; knob.position.y = 0.0046;
    g.add(knob);
    g.rotation.x = Math.PI / 2; // stand it up, screen toward the camera
    const holder = new THREE.Group(); holder.add(g);
    holder.position.set(sp.x, sp.y, sp.z);
    holder.rotation.set((r() * 2 - 1) * 0.18, (r() * 2 - 1) * 0.3, (r() * 2 - 1) * 0.12);
    scene.add(holder);
    phones.push({ holder, mat, knob, sp, on: sp.hero ? -1 : 0.05 + Math.min(1.25, Math.max(0, (-sp.z - 0.6) / 5.5)) + r() * 0.2, f: 0.6 + r() * 0.9, ph: r() * 6, sw: base.sw, sh: base.sh });
  }
  const comp = makeComposer(scene, cam, { bokeh: { focus: 1.1, aperture: 0.012, maxblur: 0.014 }, bloom: [0.4, 0.5, 0.92] });
  jury = { scene, cam, phones, comp };
}
/** s: { t (local), camZ, frame } */
export function renderJury(s) {
  const { cam, phones, comp } = jury;
  cam.position.set(0, 0, -s.camZ); cam.lookAt(0, 0, -s.camZ - 1); // dolly in toward the hero phone
  for (const p of phones) {
    const on = p.on < 0 ? Math.min(1, s.t / 0.12 + 0.4) : Math.min(1, Math.max(0, (s.t - p.on) / 0.12));
    p.mat.color.setScalar((0.03 + 0.97 * on) * (s.screen ?? 0.9));
    const k = 0.5 + 0.42 * Math.sin(s.t * p.f * 2.4 + p.ph);
    const trackW = p.sw * ((SW - 80) / SW);
    p.knob.position.x = -trackW / 2 + trackW * k;
    p.knob.position.z = -p.sh / 2 + p.sh * (740 / SH);
    p.knob.visible = on > 0.5;
  }
  const hero = phones[0].sp.z;
  comp.bp.uniforms.focus.value = -s.camZ - hero;
  comp.film.uniforms.frame.value = s.frame; comp.film.uniforms.grain.value = 0.06; comp.film.uniforms.vignette.value = 0.5; comp.film.uniforms.ca.value = 0.003;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = s.exposure ?? 1.1;
  comp.c.render();
}

export function clear() {
  renderer.setRenderTarget(null);
  renderer.setClearColor(0x000000, 1);
  renderer.clear();
}

export async function initGL(canvas, { photos, cardPhoto }) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  let card = null;
  for (const src of cardPhoto) { try { card = await loadImage(src); break; } catch { console.warn("card photo fallback", src); } }
  await buildPhoneScene();
  await buildPhotoScene(photos);
  await buildJuryScene(card);
}
