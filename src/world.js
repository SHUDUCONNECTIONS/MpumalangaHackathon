// A procedural 3D Mpumalanga for the website, with no downloaded models or textures:
// a savanna plain below the escarpment, a waterfall feeding a river, the Panorama Route with a
// sports car, acacias, jacarandas, proteas and aloes, and the Big Five (plus giraffe,
// zebra and impala) walking through it. `night` renders the same place by moonlight.
// three.js is only downloaded when this runs. Returns a cleanup function.
import { buildEagle } from './eagle.js';

const WATER = -0.2;
// Value noise shared by the land (here) and the shaders (GLSL_NOISE).
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, z) => {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const at = (a, b) => hash((ix + a) * 57.13 + (iz + b) * 131.71);
  return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v;
};
const fbm = (x, z, octaves = 4) => {
  let a = 0.5, s = 0;
  for (let i = 0; i < octaves; i++) { s += a * noise(x, z); [x, z] = [1.6 * x - 1.2 * z, 1.2 * x + 1.6 * z]; a *= 0.5; }
  return s;
};
const GLSL_NOISE = /* glsl */`
  float h21(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
`;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// The river comes over the escarpment at z = -68 and meanders out to the front right.
const riverX = (z) => { const q = Math.max(z, -68); return 9 + 5 * Math.sin(q * 0.07 + 0.4) - 0.03 * q; };
function height(x, z) {
  let y = 1.2 + 0.55 * Math.sin(x * 0.13 + 1.3) * Math.cos(z * 0.11) + 0.35 * Math.sin(x * 0.31 + z * 0.23) + 0.18 * Math.sin(x * 0.9 - z * 0.6);
  const d = Math.abs(x - riverX(z));
  // The cliff line wanders into buttresses and bays, except at the notch the river falls through.
  const cliff = smooth(-69, -76, z + (noise(x * 0.06, 4.7) - 0.5) * 11 * smooth(4, 16, d));
  y += cliff * (12 + 2.5 * Math.sin(x * 0.19) + 1.6 * Math.sin(x * 0.47 + 1)) * (1 - 0.3 * Math.max(0, 1 - d / 3));
  y += smooth(-85, -140, z) * (3 * Math.sin(x * 0.045 + 0.5) + 2.5 * Math.sin(x * 0.09 + z * 0.05) + 3);
  y -= (2.3 * Math.max(0, 1 - (d / 3.4) ** 2) + 1.4 * smooth(-60, -68, z) * Math.max(0, 1 - (d / 6.5) ** 2)) * (1 - cliff);
  return y;
}
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DUSK = {
  skyTop: 0x1d3468, skyMid: 0xa8798a, horizon: 0xf2ad78, fog: 0xd9a27f, sun: 0xfff0d2, sunDir: [0.42, 0.13, -1], exposure: 0.92, clouds: 0.5, cloudLit: 0xffd2a6, cloudDark: 0x75647a,
  hemiSky: 0xd9c8c4, hemiGround: 0x4a3c28, hemi: 1.5, key: 0xffbf85, keyI: 4.6, keyDir: [0.5, 0.3, -1], fill: 0x9db0d4, fillI: 0.5,
  water: 0x6f8f98, waterDeep: 0x1e3234, waterShallow: 0x4d5a3e, fall: 0xf6efe6, far: [0x6a6480, 0x9a8794], camera: [0, 6.2, 22], target: [2, 6.6, -30],
};
const NIGHT = {
  skyTop: 0x050a18, skyMid: 0x101a30, horizon: 0x26344e, fog: 0x1c2740, sun: 0xf3ecd9, sunDir: [-0.38, 0.3, -1], exposure: 1.05, clouds: 0.62, cloudLit: 0x7f8ba3, cloudDark: 0x121a2b,
  hemiSky: 0x7d93c4, hemiGround: 0x0a0c12, hemi: 0.7, key: 0xb3c6ee, keyI: 1.5, keyDir: [-0.45, 0.6, -1], fill: 0x2c3a5c, fillI: 0.25,
  water: 0x2a3b52, waterDeep: 0x070d18, waterShallow: 0x141e2a, fall: 0xb9c6d8, far: [0x101828, 0x18223a], camera: [-3, 5.5, 19], target: [7, 7, -40],
};
// How far the animals' lanes sit back from the camera: far enough for their shapes to read as animals.
const PUSH = 15;
const glsl = (THREE, hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

export async function startWorld(canvas, { night = false, reduced = false } = {}) {
  const [THREE, { mergeGeometries }] = await Promise.all([import('three'), import('three/examples/jsm/utils/BufferGeometryUtils.js')]);
  const P = night ? NIGHT : DUSK;
  const small = canvas.clientWidth < 700;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = P.exposure;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(P.fog, 0.0078);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 1500);
  const rand = rng(11);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  const disposables = [];
  const uTime = { value: 0 };
  const sun = new THREE.Vector3(...P.keyDir).normalize();
  const LEAF = small ? 0.55 : 1;

  // ---------- helpers ----------
  const mats = new Map();
  // Mottles a surface so hide, bark and rock are not one flat colour. Uses object space, so it moves with the animal.
  const mottle = (mat, amount) => {
    mat.onBeforeCompile = (s) => {
      s.vertexShader = `varying vec3 vP;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;')}`;
      s.fragmentShader = `varying vec3 vP;\n${GLSL_NOISE}${s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= ${(1 - amount).toFixed(3)} + ${(amount * 2).toFixed(3)} * (.65 * vnoise(vP.xz * 6. + vP.y * 4.) + .35 * vnoise(vP.xz * 17. - vP.y * 11.));`)}`;
    };
    mat.customProgramCacheKey = () => `mottle${amount}`;
    return mat;
  };
  const M = (hex, { grain = 0.3, ...o } = {}) => {
    const k = `${hex}${grain}${JSON.stringify(o)}`;
    if (!mats.has(k)) mats.set(k, mottle(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92, ...o }), grain));
    return mats.get(k);
  };
  const painted = mottle(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), 0.18);
  const add = (parent, geo, mat, p = [0, 0, 0], r = [0, 0, 0]) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  };
  const ell = (sx, sy, sz) => new THREE.IcosahedronGeometry(1, 3).scale(sx, sy, sz);
  const ball = (sx, sy, sz, w = 14, h = 10) => new THREE.SphereGeometry(1, w, h).scale(sx, sy, sz);
  // Colours each triangle with fn(centroid x, y, z, face index): stripes, patches and spots.
  const paint = (geo, fn) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const pos = g.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (let i = 0; i < pos.count; i += 3) {
      c.set(fn((pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3, (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3, (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3, i / 3));
      for (let k = 0; k < 9; k += 3) { col[i * 3 + k] = c.r; col[i * 3 + k + 1] = c.g; col[i * 3 + k + 2] = c.b; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  const skin = (mat, fn) => (geo) => (fn ? [paint(geo, fn), painted] : [geo, mat]);
  // A leg hangs from its hip pivot; walking swings the pivot about z.
  const leg = (parent, look, x, y, z, len, r0, r1) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y, z); parent.add(pivot);
    add(pivot, ...look(new THREE.CylinderGeometry(r0, r1, len, 12, 10).translate(0, -len / 2, 0)));
    return pivot;
  };
  const tailOf = (parent, mat, p, len, tuft) => {
    const pivot = new THREE.Group(); pivot.position.set(...p); parent.add(pivot);
    add(pivot, new THREE.CylinderGeometry(0.035, 0.025, len, 4).translate(0, -len / 2, 0), mat);
    if (tuft) add(pivot, ell(0.06, 0.12, 0.06, 0), tuft, [0, -len, 0]);
    pivot.rotation.z = -0.35;
    return pivot;
  };
  // Merges a static group into one mesh per material, so hundreds of shapes cost a few draw calls.
  const bake = (group) => {
    group.updateMatrixWorld(true);
    const byMat = new Map();
    group.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.applyMatrix4(o.matrixWorld);
      if (!byMat.has(o.material)) byMat.set(o.material, []);
      byMat.get(o.material).push(g);
    });
    const out = new THREE.Group();
    for (const [mat, list] of byMat) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.castShadow = true; m.receiveShadow = true; out.add(m); }
    return out;
  };
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); disposables.push(t); return t;
  })();

  // ---------- the route's line and the ground it runs over ----------
  const road = new THREE.CatmullRomCurve3([[-22, 32], [-12, 18], [-4, 8], [3, -2], [10, -12], [16, -20], [19, -30], [24, -42], [30, -54], [40, -64]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const roadY = (x, z) => Math.max(height(x, z) + 0.14, WATER + 0.5);
  const roadPts = road.getSpacedPoints(420);
  const nearRoad = (x, z, r) => roadPts.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < r * r);
  const roadCoarse = roadPts.filter((_, i) => i % 6 === 0);
  // height() plus small lumps and broken rock. Left out under the road and in the river channel, which follow height().
  const ground = (x, z) => {
    let best = Infinity;
    for (const p of roadCoarse) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < best) best = q; }
    const keep = smooth(1.5, 5, Math.abs(x - riverX(z))) * smooth(2.2, 5, Math.sqrt(best));
    const face = smooth(-63, -71, z) * smooth(-88, -77, z);
    return height(x, z) + keep * ((fbm(x * 0.3, z * 0.3) - 0.47) * (0.5 + 2.2 * face) + (fbm(x * 1.7, z * 1.7, 3) - 0.44) * (0.14 + 0.5 * face));
  };

  // ---------- sky ----------
  {
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        uTime, uTop: { value: new THREE.Color(P.skyTop) }, uMid: { value: new THREE.Color(P.skyMid) }, uHor: { value: new THREE.Color(P.horizon) },
        uSun: { value: new THREE.Vector3(...P.sunDir).normalize() }, uSunCol: { value: new THREE.Color(P.sun) },
        uLit: { value: new THREE.Color(P.cloudLit) }, uDark: { value: new THREE.Color(P.cloudDark) }, uCover: { value: P.clouds }, uNight: { value: night ? 1 : 0 },
      },
      vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        varying vec3 vDir; uniform float uTime, uCover, uNight; uniform vec3 uTop, uMid, uHor, uSun, uSunCol, uLit, uDark;
        ${GLSL_NOISE}
        void main() {
          vec3 d = normalize(vDir);
          float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
          vec3 c = mix(mix(uHor, uMid, smoothstep(0., .2, h)), uTop, smoothstep(.1, .62, h));
          if (uNight > .5) {
            // The Milky Way runs across the southern sky.
            float band = exp(-pow((d.y - d.x * .55 - .32) * 3.4, 2.)) * fbm(vec2(d.x + d.z * .7, d.y + d.z * .5) * 5.);
            c += vec3(.16, .17, .24) * band;
            c += uSunCol * (pow(s, 90.) * .22 + pow(s, 900.) * .4);
            float moon = smoothstep(.99955, .9997, s);
            c = mix(c, uSunCol * (1.5 - .75 * fbm(d.xy * 90.)), moon);
          } else {
            c += uSunCol * (pow(s, 12.) * .16 + pow(s, 90.) * .4 + pow(s, 700.) * 1.1);
            c += uSunCol * 7. * smoothstep(.99965, .9998, s);
          }
          if (d.y > .005) {
            vec2 q = d.xz / (d.y + .14) * .95 + vec2(uTime * .007, uTime * .002);
            float wobble = .4 * vnoise(q * 3.1) + .2 * vnoise(q * 7.);
            float n = fbm(q + wobble);
            float cover = smoothstep(uCover, uCover + .2, n) * smoothstep(.01, .1, d.y);
            float thick = fbm(q + uSun.xz * .18 + wobble);
            vec3 cloud = mix(uDark, uLit, clamp((n - thick) * 5. + .45 + pow(s, 6.) * .6, 0., 1.));
            c = mix(c, cloud, cover * .92);
          }
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    disposables.push(skyMat);
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), skyMat));
    // Distant ranges fading into the haze.
    P.far.forEach((hex, i) => {
      const pos = [], cols = [], idx = [], ridge = new THREE.Color(hex), fog = new THREE.Color(P.fog), mid = ridge.clone().lerp(fog, 0.72), step = 6;
      const columns = Math.round(1400 / step);
      for (let k = 0; k <= columns; k++) {
        const x = -700 + k * step, top = 24 + i * 15 + 34 * fbm(x * 0.0045 + i * 9, i * 3.1, 5) + 16 * fbm(x * 0.021 + 3, i + 0.5, 5) + 3 * fbm(x * 0.12, i * 2.2, 3);
        pos.push(x, top, 0, x, top - 26, 0, x, -20, 0);
        cols.push(ridge.r, ridge.g, ridge.b, mid.r, mid.g, mid.b, fog.r, fog.g, fog.b);
        if (k < columns) for (let s = 0; s < 2; s++) { const p = k * 3 + s, q = p + 3; idx.push(p, p + 1, q, q, p + 1, q + 1); }
      }
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      shape.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      shape.setIndex(idx);
      const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide }));
      m.position.z = -240 - i * 60; scene.add(m);
    });
    if (night) {
      const stars = [];
      for (let i = 0; i < 900; i++) {
        const u = rand() * Math.PI * 2, v = 0.06 + rand() * 0.94, r = Math.sqrt(1 - v * v);
        stars.push(Math.cos(u) * r * 480, v * 480, Math.sin(u) * r * 480);
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
      scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, color: 0xf4f1e8, transparent: true, opacity: 0.85, fog: false, depthWrite: false })));
    }
  }
  // ---------- land and water ----------
  {
    // Rows are packed closer together near the camera, where the detail shows.
    const W = small ? 200 : 380, D = small ? 130 : 260;
    const pos = new Float32Array((W + 1) * (D + 1) * 3), idx = new Uint32Array(W * D * 6);
    let p = 0, q = 0;
    for (let j = 0; j <= D; j++) {
      const z = 34 - 204 * (j / D) ** 1.55;
      for (let i = 0; i <= W; i++) {
        const x = -140 + (280 * i) / W;
        pos[p++] = x; pos[p++] = ground(x, z); pos[p++] = z;
        if (i < W && j < D) { const a = j * (W + 1) + i, b = a + W + 1; idx[q++] = a; idx[q++] = a + 1; idx[q++] = b; idx[q++] = a + 1; idx[q++] = b + 1; idx[q++] = b; }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    const patches = new Float32Array(((W + 1) * (D + 1)) * 2);
    for (let i = 0; i < pos.length / 3; i++) { const x = pos[i * 3], z = pos[i * 3 + 2]; patches[i * 2] = fbm(x * 0.07, z * 0.07); patches[i * 2 + 1] = fbm(x * 0.6 + 7, z * 0.6 + 7); }
    geo.setAttribute('patches', new THREE.BufferAttribute(patches, 2));
    const c = (hex) => glsl(THREE, hex);
    const landMat = new THREE.MeshLambertMaterial();
    landMat.onBeforeCompile = (s) => {
      s.vertexShader = `attribute vec2 patches; varying vec3 vW, vN; varying vec2 vPatch;\n${s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position; vN = normal; vPatch = patches;')}`;
      s.fragmentShader = `varying vec3 vW, vN; varying vec2 vPatch;\n${GLSL_NOISE}${s.fragmentShader.replace('#include <color_fragment>', /* glsl */`
        float n1 = vPatch.x, n2 = vPatch.y, n3 = vnoise(vW.xz * 5.);
        float slope = 1. - normalize(vN).y, near = 1. - smoothstep(25., 110., length(vW - cameraPosition));
        vec3 land = mix(${c(0x4f5529)}, ${c(0x7f6f40)}, smoothstep(.34, .62, n1 + (n2 - .5) * .35));
        land = mix(land, ${c(0x6d5238)}, smoothstep(.6, .74, n2 * .7 + n1 * .36));
        land = mix(land, ${c(0x37502a)}, 1. - smoothstep(-82., -72., vW.z + (n2 - .5) * 8.));
        // Sandstone: uneven beds, broken up by noise, with dark water stains running down the face.
        float warp = vnoise(vW.xz * .3) * 4. + vnoise(vW.xz * 1.2) * .9;
        float beds = mix(.5 + .5 * sin(vW.y * 2.3 + warp), vnoise(vec2(vW.y * 6.5 + warp, (vW.x + vW.z) * .22)), .62);
        vec3 rock = mix(${c(0x6d4531)}, ${c(0xb98c64)}, beds) * (.74 + .5 * n2);
        rock = mix(rock, ${c(0x3f3e33)}, .42 * smoothstep(.54, .8, vnoise(vec2(vW.x * 1.3 + warp * .5, vW.y * .09))));
        land = mix(land, rock, smoothstep(.13, .3, slope + (n2 - .5) * .1));
        land = mix(land, ${c(0x51483a)}, 1. - smoothstep(.15, .7, vW.y + (n2 - .5) * .5));
        diffuseColor.rgb = land * (1. + near * .32 * (n3 - .5));`)}`;
    };
    disposables.push(landMat);
    const land = new THREE.Mesh(geo, landMat);
    land.receiveShadow = true; scene.add(land);
  }
  {
    // The river is a ribbon that follows its bed; depth comes from the land below, so the banks fade out softly.
    const across = 28, along = 190, pos = [], depth = [], idx = [];
    for (let j = 0; j <= along; j++) {
      const z = 48 - (116 * j) / along, mid = riverX(z);
      for (let i = 0; i <= across; i++) {
        const x = mid - 8 + (16 * i) / across;
        pos.push(x, WATER, z); depth.push(WATER - ground(x, z));
        if (i < across && j < along) { const a = j * (across + 1) + i, b = a + across + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('depth', new THREE.Float32BufferAttribute(depth, 1));
    geo.setIndex(idx);
    const waterMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: {
        uTime, uDeep: { value: new THREE.Color(P.waterDeep) }, uShallow: { value: new THREE.Color(P.waterShallow) }, uHor: { value: new THREE.Color(P.horizon) }, uZen: { value: new THREE.Color(P.skyMid) },
        uSun: { value: new THREE.Vector3(...P.sunDir).normalize() }, uSunCol: { value: new THREE.Color(P.sun) }, uFog: { value: new THREE.Color(P.fog) }, uFogD: { value: scene.fog.density },
      },
      vertexShader: 'attribute float depth; varying vec3 vW; varying float vD; void main() { vW = position; vD = depth; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */`
        varying vec3 vW; varying float vD; uniform float uTime, uFogD; uniform vec3 uDeep, uShallow, uHor, uZen, uSun, uSunCol, uFog;
        ${GLSL_NOISE}
        float wave(vec2 p) { return fbm(p * 1.1 + vec2(uTime * .1, uTime * .28)) + .5 * fbm(p * 2.9 + vec2(-uTime * .2, uTime * .34)); }
        void main() {
          if (vD <= 0.) discard;
          float e = .07, w = wave(vW.xz);
          vec3 n = normalize(vec3(w - wave(vW.xz + vec2(e, 0.)), e * 3.5, w - wave(vW.xz + vec2(0., e))));
          vec3 toEye = cameraPosition - vW; float dist = length(toEye); toEye /= dist;
          float fres = .03 + .97 * pow(1. - max(dot(n, toEye), 0.), 5.);
          vec3 r = reflect(-toEye, n);
          vec3 c = mix(mix(uShallow, uDeep, smoothstep(.1, 1.5, vD)), mix(uHor, uZen, clamp(r.y * 2., 0., 1.)), fres);
          c += uSunCol * pow(max(dot(r, uSun), 0.), 180.) * 2.2;
          float fog = uFogD * dist;
          gl_FragColor = vec4(mix(c, uFog, 1. - exp(-fog * fog)), smoothstep(0., .3, vD));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    disposables.push(waterMat);
    scene.add(new THREE.Mesh(geo, waterMat));
  }

  // The waterfall pours down the notch in the escarpment, with a river on the plateau above it.
  const fallX = riverX(-68);
  const fallTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256;
    const g = c.getContext('2d');
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.6})`; g.fillRect(Math.random() * 64, Math.random() * 256, 1 + Math.random() * 3, 20 + Math.random() * 90); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1.5); disposables.push(t); return t;
  })();
  {
    const pts = [], uvs = [], idx = [], n = 16;
    for (let i = 0; i <= n; i++) {
      const z = -68.4 - (i / n) * 8.4, y = Math.max(height(fallX, z), WATER) + 0.3;
      pts.push(fallX - 1.4, y, z + 0.5, fallX + 1.4, y, z + 0.5); uvs.push(0, i / n, 1, i / n);
      if (i) idx.push((i - 1) * 2, (i - 1) * 2 + 1, i * 2, (i - 1) * 2 + 1, i * 2 + 1, i * 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
    scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: fallTex, color: P.fall, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })));
    const top = [], topIdx = [];
    for (let i = 0; i <= 30; i++) {
      const z = -76 - i * 1.5, y = height(fallX, z) + 0.12;
      top.push(fallX - 1.5, y, z, fallX + 1.5, y, z);
      if (i) topIdx.push((i - 1) * 2, (i - 1) * 2 + 1, i * 2, (i - 1) * 2 + 1, i * 2 + 1, i * 2);
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); tg.setIndex(topIdx); tg.computeVertexNormals();
    scene.add(new THREE.Mesh(tg, M(P.water, { roughness: 0.2, metalness: 0.3, side: THREE.DoubleSide })));
  }
  const mist = (() => {
    const n = 46, p = new Float32Array(n * 3), seeds = [];
    for (let i = 0; i < n; i++) seeds.push([rand(), rand(), rand()]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 2.6, color: P.fall, transparent: true, opacity: 0.32, depthWrite: false })));
    return (t) => {
      seeds.forEach(([a, b, c], i) => { const k = (t * 0.18 + a) % 1; p[i * 3] = fallX + (b - 0.5) * 6 * (0.4 + k); p[i * 3 + 1] = WATER + k * 4.5; p[i * 3 + 2] = -67.5 + (c - 0.5) * 3 + k * 2; });
      g.attributes.position.needsUpdate = true;
    };
  })();

  // ---------- the Panorama Route ----------
  const scenery = new THREE.Group();
  {
    const ribbon = (width, lift, mat, keep = () => true) => {
      const pos = [], idx = [];
      roadPts.forEach((p, i) => {
        const t = road.getTangentAt(i / (roadPts.length - 1)), sx = -t.z, sz = t.x, l = Math.hypot(sx, sz) || 1;
        // Several points across, so the land cannot bulge up through the middle of the road.
        const parts = width > 1 ? 6 : 1;
        for (let k = 0; k <= parts; k++) { const s = 1 - (2 * k) / parts, x = p.x + (sx / l) * s * width / 2, z = p.z + (sz / l) * s * width / 2; pos.push(x, roadY(x, z) + lift, z); }
        if (i && keep(i)) for (let k = 0; k < parts; k++) { const a = (i - 1) * (parts + 1) + k, b = i * (parts + 1) + k; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);
    };
    ribbon(3.2, -0.04, M(0x75654d, { side: THREE.DoubleSide, grain: 0.5 }));
    ribbon(2.2, 0, M(0x3d3b39, { side: THREE.DoubleSide, grain: 0.4 }));
    ribbon(0.1, 0.02, M(0xc9bda0, { side: THREE.DoubleSide, grain: 0.3 }), (i) => Math.floor(i / 4) % 2 === 0);
    // Where the road crosses the river it becomes a low bridge with posts and rails.
    const post = new THREE.BoxGeometry(0.14, 0.7, 0.14), slab = M(0x6b625a);
    let prev = null;
    roadPts.forEach((p, i) => {
      if (height(p.x, p.z) > WATER + 0.35 || i % 3) return;
      const t = road.getTangentAt(i / (roadPts.length - 1)), s = new THREE.Vector3(-t.z, 0, t.x).normalize();
      const y = roadY(p.x, p.z);
      for (const k of [1, -1]) add(scenery, post, slab, [p.x + s.x * 1.25 * k, y + 0.3, p.z + s.z * 1.25 * k]);
      add(scenery, new THREE.BoxGeometry(0.9, 0.4, 2.8), slab, [p.x, y - 0.25, p.z], [0, Math.atan2(-t.z, t.x), 0]);
      if (prev) for (const k of [1, -1]) {
        const a = new THREE.Vector3(prev.x + prev.s.x * 1.25 * k, prev.y + 0.62, prev.z + prev.s.z * 1.25 * k), b = new THREE.Vector3(p.x + s.x * 1.25 * k, y + 0.62, p.z + s.z * 1.25 * k);
        const rail = add(scenery, new THREE.BoxGeometry(0.08, 0.08, a.distanceTo(b)), slab, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2]);
        rail.lookAt(b);
      }
      prev = { x: p.x, y, z: p.z, s };
    });
  }
  // A rear-engined sports coupe with no badge or lettering. It faces +x, about 4.5 long. Body and cabin are
  // rings of points swept along the car, which is what gives the sloping fastback and the swollen arches.
  const car = (() => {
    const root = new THREE.Group();
    const RED = 0xb3121d, GLASS = 0x12171b;
    const coachwork = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.25, side: THREE.DoubleSide });
    disposables.push(coachwork);
    // Reads a [position, value] table, slightly blurred so the panels have no creases.
    const curve = (table) => {
      const at = (x) => {
        if (x >= table[0][0]) return table[0][1];
        for (let i = 1; i < table.length; i++) if (x >= table[i][0]) { const [x1, v1] = table[i - 1], [x0, v0] = table[i]; return v0 + ((x - x0) / (x1 - x0)) * (v1 - v0); }
        return table[table.length - 1][1];
      };
      return (x) => (at(x - 0.14) + at(x - 0.07) + at(x) + at(x + 0.07) + at(x + 0.14)) / 5;
    };
    const sweep = (from, to, count, ring) => {
      const R = 40, pos = [], idx = [];
      for (let i = 0; i <= count; i++) {
        const x = from + ((to - from) * i) / count;
        for (let k = 0; k < R; k++) { const [y, z] = ring(x, (k / R) * Math.PI * 2); pos.push(x, y, z); }
        if (i) for (let k = 0; k < R; k++) { const n = (k + 1) % R, p = (i - 1) * R, q = i * R; idx.push(p + k, q + k, p + n, p + n, q + k, q + n); }
      }
      for (const end of [0, count]) { // close both ends
        const c = pos.length / 3; let sy = 0, sz = 0;
        for (let k = 0; k < R; k++) { sy += pos[(end * R + k) * 3 + 1]; sz += pos[(end * R + k) * 3 + 2]; }
        pos.push(end ? to : from, sy / R, sz / R);
        for (let k = 0; k < R; k++) idx.push(c, end * R + k, end * R + ((k + 1) % R));
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      return g;
    };
    const squircle = (a, p = 0.55) => [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** p, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** p];
    const FLOOR = 0.26;
    const deck = curve([[2.3, 0.58], [2.12, 0.71], [1.6, 0.77], [0.9, 0.84], [0, 0.88], [-1, 0.9], [-1.8, 0.87], [-2.15, 0.86], [-2.3, 0.68]]);
    const half = curve([[2.3, 0.68], [2, 0.8], [1.25, 0.84], [0.2, 0.82], [-1.2, 0.96], [-1.9, 0.9], [-2.3, 0.64]]);
    const hump = (x, c, w, h) => h * Math.exp(-(((x - c) / w) ** 2));
    const body = sweep(2.3, -2.3, 64, (x, a) => {
      const top = deck(x), [cz, sy] = squircle(a, 0.5), z = cz * half(x), side = Math.abs(cz);
      const swell = sy > 0 ? (hump(x, 1.45, 0.75, 0.2) + hump(x, -1.2, 0.8, 0.08)) * side ** 2 : 0; // the raised front wings
      return [(top + FLOOR) / 2 + (sy * (top - FLOOR)) / 2 + swell, z];
    });
    add(root, paint(body, () => RED), coachwork);

    const roof = curve([[1, 0.84], [0.72, 0.98], [0.15, 1.26], [-0.35, 1.31], [-1, 1.17], [-1.7, 0.94], [-2, 0.87]]);
    const plan = curve([[1, 0.68], [0.1, 0.72], [-1, 0.68], [-1.95, 0.42]]);
    const cabin = sweep(1, -1.98, 56, (x, a) => {
      const top = roof(x), [cz, sy] = squircle(a, 0.42), h = Math.max(0, sy);
      return [0.8 + (top - 0.8) * h, cz * plan(x) * (1 - 0.24 * h)];
    });
    add(root, paint(cabin, (x, y, z) => {
      const sideOn = Math.abs(z) > plan(x) * 0.66, under = y < roof(x) - 0.07;
      const windscreen = x > 0.12 && x < 0.86 && !sideOn && under && y > 0.9;
      const side = sideOn && x > -1 && x < 0.62 && y > 0.97 && y < roof(x) - 0.075 && Math.abs(x + 0.2) > 0.02;
      const rear = x < -1.05 && x > -1.68 && !sideOn && Math.abs(z) < plan(x) * 0.62;
      return windscreen || side || rear ? GLASS : RED;
    }), coachwork);

    const rubber = M(0x17171a, { grain: 0 }), alloy = M(0xc4c8cc, { grain: 0, metalness: 0.6, roughness: 0.35 }), trim = M(0x101114, { grain: 0 });
    const tyre = new THREE.CylinderGeometry(0.34, 0.34, 0.27, 24).rotateX(Math.PI / 2), hub = new THREE.CylinderGeometry(0.2, 0.2, 0.29, 18).rotateX(Math.PI / 2);
    for (const [x, z] of [[1.27, 0.74], [1.27, -0.74], [-1.2, 0.81], [-1.2, -0.81]]) { add(root, tyre, rubber, [x, 0.34, z]); add(root, hub, alloy, [x, 0.34, z]); }
    // Round headlamps set in the wings, and the full-width tail light.
    const lamp = M(0xfff1c8, { grain: 0, emissive: 0xfff1c8, emissiveIntensity: night ? 2.5 : 0.7, roughness: 0.25 });
    for (const k of [1, -1]) {
      add(root, new THREE.CylinderGeometry(0.155, 0.155, 0.1, 24).rotateZ(Math.PI / 2), trim, [2.03, 0.74, 0.55 * k], [0, 0, -0.3]);
      add(root, new THREE.CylinderGeometry(0.128, 0.128, 0.1, 24).rotateZ(Math.PI / 2), lamp, [2.05, 0.74, 0.55 * k], [0, 0, -0.3]);
      add(root, ell(0.07, 0.05, 0.12), M(RED, { grain: 0, roughness: 0.32, metalness: 0.25 }), [0.62, 1.03, 0.76 * k]); // mirrors
    }
    add(root, new THREE.BoxGeometry(0.05, 0.07, 1.28), M(0xd81424, { grain: 0, emissive: 0xc00f1d, emissiveIntensity: night ? 2.2 : 0.8, roughness: 0.3 }), [-2.24, 0.76, 0]);
    add(root, ell(0.34, 0.07, 0.7), M(RED, { grain: 0, roughness: 0.32, metalness: 0.25 }), [-2, 0.91, 0], [0, 0, 0.14]); // ducktail
    add(root, new THREE.BoxGeometry(0.06, 0.1, 1.05), trim, [2.24, 0.38, 0]); // air intake
    root.scale.setScalar(0.82);
    scene.add(root);
    return root;
  })();

  // ---------- plants ----------
  // Foliage is thousands of small textured cards, drawn in one call. Each tree only records where its leaves go.
  const leaves = [];
  const grow = (cx, cy, cz, rx, ry, rz, n, hexes, size) => {
    for (let i = 0, count = Math.ceil(n * LEAF); i < count; i++) {
      const a = rand() * Math.PI * 2, dy = rand() * 2 - 1, q = Math.sqrt(1 - dy * dy), r = 0.55 + rand() * 0.45, dx = q * Math.cos(a), dz = q * Math.sin(a);
      // No real shading on a card, so the side of the crown facing away from the light is simply painted darker.
      const lit = 1.2 * (0.5 + 0.5 * (dy * 0.5 + 0.5)) * (0.82 + 0.42 * Math.max(0, dx * sun.x + dy * sun.y + dz * sun.z));
      leaves.push([cx + dx * rx * r, cy + dy * ry * r, cz + dz * rz * r, size * (0.75 + rand() * 0.6), pick(hexes), lit]);
    }
  };
  const texture = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; disposables.push(t); return t;
  };
  const leafTex = texture(256, 256, (g) => {
    for (let k = 0; k < 11; k++) {
      const a0 = Math.random() * Math.PI * 2, r0 = k ? 30 + Math.random() * 62 : 0, cx = 128 + Math.cos(a0) * r0, cy = 128 + Math.sin(a0) * r0, spread = 20 + Math.random() * 16;
      for (let i = 0; i < 190; i++) {
        const a = Math.random() * Math.PI * 2, r = spread * Math.sqrt(-2 * Math.log(1 - Math.random() * 0.96)), v = Math.round(120 + Math.random() * 135);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.beginPath(); g.ellipse(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 6.5, 2.4, Math.random() * Math.PI, 0, Math.PI * 2); g.fill();
      }
    }
  });
  const grassTex = texture(128, 256, (g) => {
    for (let i = 0; i < 42; i++) {
      const x = 14 + Math.random() * 100, lean = (Math.random() - 0.5) * 60, top = 6 + Math.random() * 120, w = 1.8 + Math.random() * 2.2, v = Math.round(165 + Math.random() * 90);
      const shade = g.createLinearGradient(0, top, 0, 256);
      shade.addColorStop(0, `rgb(${v},${v},${v})`); shade.addColorStop(1, `rgb(${v * 0.42},${v * 0.42},${v * 0.42})`);
      g.fillStyle = shade;
      g.beginPath(); g.moveTo(x - w, 256); g.quadraticCurveTo(x - w * 0.4, 130, x + lean, top); g.quadraticCurveTo(x + w * 0.9, 130, x + w, 256); g.fill();
    }
  });
  // Cards are lit as if they faced the sky, so they do not flicker as their random angles catch the sun.
  const cardMat = (map, alphaTest, wind) => {
    const m = new THREE.MeshLambertMaterial({ map, alphaTest, side: THREE.DoubleSide });
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = uTime;
      s.vertexShader = `uniform float uTime;\n${s.vertexShader
        .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal = normalMatrix * vec3(0., 1., 0.);')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float gust = instanceMatrix[3].x * .4 + instanceMatrix[3].z * .3, bend = uv.y * uv.y * ${wind.toFixed(3)};
          transformed.x += sin(uTime * 1.7 + gust) * bend; transformed.z += cos(uTime * 1.3 + gust) * bend * .6;`)}`;
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    m.customProgramCacheKey = () => `card${wind}`;
    disposables.push(m);
    return m;
  };
  const BARK = 0x3f3026;
  const ACACIA = [0x55682a, 0x657531, 0x4b5c27, 0x707c36];
  const LILAC = [0x8f79b4, 0x7f6ba6, 0xa08bc2, 0x7361a0];
  const WOOD = [0x3e5a29, 0x4b652f, 0x57702f, 0x35502a];
  const limb = (g, a, y, len, r, lean) => {
    const p = new THREE.Group(); p.rotation.y = a; g.add(p);
    add(p, new THREE.CylinderGeometry(r * 0.55, r, len, 6).translate(0, len / 2, 0), M(BARK), [0, y, 0], [0, 0, -lean]);
  };
  const tree = (s, crowns) => {
    const g = new THREE.Group(); g.userData.crowns = crowns; g.scale.setScalar(s); g.rotation.y = rand() * Math.PI * 2;
    return g;
  };
  // Umbrella thorn: a forked trunk under a wide, flat crown.
  const acacia = (s) => {
    const g = tree(s, [[0.1, 3.5, 0, 2.7, 0.3, 2.3, 60, ACACIA, 0.62], [1.3, 3.15, 0.6, 1.5, 0.24, 1.4, 24, ACACIA, 0.55], [-1.1, 3.2, -0.5, 1.4, 0.24, 1.3, 20, ACACIA, 0.55]]);
    add(g, new THREE.CylinderGeometry(0.1, 0.2, 2.3, 8).translate(0, 1.15, 0), M(BARK), [0, 0, 0], [0, 0, 0.07]);
    for (let i = 0; i < 5; i++) limb(g, (i / 5) * Math.PI * 2 + rand(), 1.8, 1.6 + rand() * 0.6, 0.085, 0.7 + rand() * 0.35);
    return g;
  };
  const jacaranda = (s) => {
    const crowns = [[0, 3.9, 0, 1.5, 1.1, 1.5, 32, LILAC, 0.72]];
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; crowns.push([Math.cos(a) * 1.15, 3.1 + rand() * 0.7, Math.sin(a) * 1.15, 1.25, 0.95, 1.25, 14, LILAC, 0.72]); }
    const g = tree(s, crowns);
    add(g, new THREE.CylinderGeometry(0.15, 0.25, 2.5, 8).translate(0, 1.25, 0), M(0x4d3c33));
    for (let i = 0; i < 4; i++) limb(g, (i / 4) * Math.PI * 2, 2.2, 1.4, 0.08, 0.6);
    return g;
  };
  const roundTree = (s, n = 56, size = 0.8) => {
    const g = tree(s, [[0, 3.1, 0, 2, 1.7, 2, n, WOOD, size], [0.8, 2.5, 0.4, 1.2, 1, 1.2, Math.ceil(n / 3), WOOD, size]]);
    add(g, new THREE.CylinderGeometry(0.14, 0.24, 2.2, 8).translate(0, 1.1, 0), M(0x463629));
    return g;
  };
  const plant = (t, x, z) => {
    t.position.set(x, height(x, z) - 0.35, z); t.updateMatrix(); scenery.add(t);
    const s = t.scale.x, at = new THREE.Vector3();
    for (const [cx, cy, cz, rx, ry, rz, n, hexes, size] of t.userData.crowns) {
      at.set(cx, cy, cz).applyMatrix4(t.matrix);
      grow(at.x, at.y, at.z, rx * s, ry * s, rz * s, n, hexes, size * s);
    }
  };
  // Green South African road signs for the places visitors come to see: [name, x, z, width, height off the ground].
  // Spots keep clear of the river, the road and the animals' lanes. Near boards stand low and far ones high,
  // so from the camera each one shows above or beside the others. A line break in a name splits it on the sign.
  const SIGNS = [
    ['Kruger\nNational Park', 0.5, -4, 4.8, 1.5],
    ["God's Window", 10.3, -17.5, 4.6, 2],
    ["Pilgrim's Rest", 19.5, -17, 4.6, 1.6],
    ['Blyde River\nCanyon', 8.8, -30, 5, 3.2],
    ['Lisbon Falls', 0, -31, 5, 5.2],
    ["Bourke's Luck\nPotholes", 23.8, -30, 5, 3.6],
  ];
  const nearSign = (x, z) => SIGNS.some(([, sx, sz, w]) => (x - sx) ** 2 + (z - sz) ** 2 < (w * 0.8) ** 2);
  const LANES = [6, 4.5, 3.2, 2, 1, -6, -7, -10.2, -11, -11.8, -19, -19.6, -26.5, -27, -28, -35, -35.6].map((l) => l - PUSH);
  const clear = (x, z, lanes = true) => Math.abs(x - riverX(z)) > 3.8 && !nearRoad(x, z, 3) && !nearSign(x, z) && (!lanes || LANES.every((l) => Math.abs(z - l) > 1.7));
  for (let n = 0; n < 900 && scenery.children.length < 260; n++) {
    const x = -75 + rand() * 150, z = 10 - rand() * 76;
    if (!clear(x, z) || (z > 0 && Math.abs(x) < 12) || height(x, z) > 3) continue;
    const nearWater = Math.abs(x - riverX(z)) < 9;
    plant(nearWater && rand() < 0.6 ? jacaranda(0.8 + rand() * 0.4) : rand() < 0.65 ? acacia(0.8 + rand() * 0.5) : roundTree(0.7 + rand() * 0.5), x, z);
  }
  for (let n = 0; n < 340; n++) { // the green crown of the escarpment: a forest from this far away
    const x = -105 + rand() * 210, z = -78 - rand() * 62;
    plant(roundTree(1 + rand() * 0.9, 13, 1.6), x, z);
  }
  for (let n = 0, made = 0; n < 2500 && made < 420; n++) { // bushes
    const x = -70 + rand() * 140, z = 12 - rand() * 80, s = 0.4 + rand() * 0.65;
    if (!clear(x, z, false) || height(x, z) <= WATER + 0.3 || height(x, z) >= 3) continue;
    grow(x, height(x, z) + 0.32 * s, z, s, 0.62 * s, s, 12, WOOD.concat(ACACIA), 0.5 * (0.7 + s));
    made++;
  }
  for (const [name, x, z, w, lift] of SIGNS) {
    const h = w * 0.5, y = height(x, z) - 0.2, yaw = Math.atan2(P.camera[0] - x, P.camera[2] - z);
    const frame = new THREE.Group(); frame.position.set(x, y, z); frame.rotation.y = yaw;
    const steel = M(0x8b9196, { grain: 0.12, metalness: 0.4, roughness: 0.55 });
    for (const k of [-1, 1]) add(frame, new THREE.CylinderGeometry(0.08, 0.08, lift + h, 8).translate(0, (lift + h) / 2, 0), steel, [k * w * 0.36, 0, -0.14]);
    add(frame, new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.08), steel, [0, lift + h / 2, 0]);
    scenery.add(frame);
    const W = 768, H = 384;
    const map = texture(W, H, (g) => {
      g.fillStyle = '#00623b'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#fff'; g.lineWidth = 10; g.beginPath(); g.roundRect(14, 14, W - 28, H - 28, 26); g.stroke();
      const lines = name.split('\n');
      let size = lines.length > 1 ? 104 : 124;
      do { g.font = `700 ${size}px Arial, Helvetica, sans-serif`; size -= 2; } while (Math.max(...lines.map((l) => g.measureText(l).width)) > W - 90);
      const gap = size * 1.22;
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach((l, i) => g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * gap + 4));
    });
    const face = new THREE.MeshBasicMaterial({ map, toneMapped: false });
    disposables.push(face);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face);
    const front = new THREE.Vector3(Math.sin(yaw) * 0.1, lift + h / 2, Math.cos(yaw) * 0.1);
    board.position.set(x + front.x, y + front.y, z + front.z); board.rotation.y = yaw; scene.add(board);
  }
  scene.add(bake(scenery));
  {
    const place = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), at = new THREE.Vector3(), size = new THREE.Vector3();
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), cardMat(leafTex, 0.5, 0.03), leaves.length);
    leaves.forEach(([x, y, z, s, hex, lit], i) => {
      q.setFromEuler(e.set((rand() - 0.5) * 1.5, rand() * 6.28, (rand() - 0.5) * 1.1));
      mesh.setMatrixAt(i, place.compose(at.set(x, y, z), q, size.set(s, s, s)));
      mesh.setColorAt(i, c.set(hex).multiplyScalar(lit).offsetHSL(0, 0, (rand() - 0.5) * 0.03));
    });
    mesh.castShadow = true; mesh.frustumCulled = false; scene.add(mesh);
  }
  // Savanna grass: three crossed cards per tuft, dense in front and sparser further out. It moves in the wind.
  {
    const tuft = mergeGeometries([0, 1, 2].map((i) => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0).rotateY((i * Math.PI) / 3)));
    const total = small ? 4200 : 7500, mesh = new THREE.InstancedMesh(tuft, cardMat(grassTex, 0.42, 0.09), total);
    const place = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(), at = new THREE.Vector3(), size = new THREE.Vector3();
    const GRASS = [0xc9ae6a, 0xb59c5c, 0xd6bd7c, 0xa79b5a, 0x98994f];
    let i = 0;
    for (let n = 0; n < total * 3 && i < total; n++) {
      const far = n % 4 === 0, half = far ? 60 : small ? 17 : 30, x = -half + rand() * 2 * half, z = far ? -14 - rand() * 52 : (small ? 25 : 19) - rand() * 36, y = ground(x, z);
      if (y <= WATER + 0.25 || y > 3.2 || nearRoad(x, z, 1.75)) continue;
      const s = (far ? 1.05 : 0.62) * (0.7 + rand() * 0.75);
      q.setFromEuler(e.set((rand() - 0.5) * 0.25, rand() * 6.28, (rand() - 0.5) * 0.25));
      mesh.setMatrixAt(i, place.compose(at.set(x, y - 0.12, z), q, size.set(s * 1.3, s, s * 1.3)));
      mesh.setColorAt(i, c.set(pick(GRASS)).offsetHSL(0, 0, (rand() - 0.5) * 0.06));
      i++;
    }
    mesh.count = i; mesh.receiveShadow = !small; mesh.frustumCulled = false; scene.add(mesh);
  }

  // King proteas and aloes in the foreground, swaying a little.
  const swayers = [];
  const protea = () => {
    const g = new THREE.Group(), stem = M(0x4f5c3a), leaf = M(0x5d6a45);
    add(g, new THREE.CylinderGeometry(0.025, 0.04, 1.1, 4).translate(0, 0.55, 0), stem);
    for (let i = 0; i < 5; i++) add(g, ell(0.07, 0.24, 0.035, 0), leaf, [0, 0.25 + i * 0.15, 0], [0.9, i * 2.2, 0.4]);
    const head = new THREE.Group(); head.position.y = 1.12; g.add(head);
    const ring = (n, len, tilt, hexes, y) => {
      for (let i = 0; i < n; i++) {
        const p = new THREE.Group(); p.rotation.set(0, (i / n) * Math.PI * 2, 0); head.add(p);
        add(p, new THREE.ConeGeometry(0.075, len, 4).translate(0, len / 2, 0), M(hexes[i % hexes.length]), [0.05, y, 0], [0, 0, -tilt]);
      }
    };
    ring(13, 0.48, 0.95, [0xb46a6e, 0xa65f64], 0);
    ring(10, 0.42, 0.55, [0xcf9790, 0xc38780], 0.04);
    add(head, ell(0.17, 0.13, 0.17, 1), M(0xe8d9c6), [0, 0.12, 0]);
    return g;
  };
  const aloe = () => {
    const g = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Group(); p.rotation.y = (i / 12) * Math.PI * 2 + rand() * 0.3; g.add(p);
      add(p, new THREE.ConeGeometry(0.09, 1 + rand() * 0.3, 3).translate(0, 0.5, 0), M(pick([0x667f6d, 0x58705f])), [0.06, 0, 0], [0, 0, -(0.45 + rand() * 0.6)]);
    }
    for (const k of [-1, 1]) {
      const s = new THREE.Group(); s.rotation.z = k * 0.12; g.add(s);
      add(s, new THREE.CylinderGeometry(0.02, 0.03, 1.4, 4).translate(0, 0.7, 0), M(0x6f6a45));
      for (let i = 0; i < 46; i++) {
        const u = i / 45, a = i * 2.4, r = 0.075 * (1.15 - u * 0.75), tube = new THREE.CylinderGeometry(0.016, 0.024, 0.15 - u * 0.05, 5);
        add(s, tube, M(u > 0.72 ? 0xe5ad5a : u > 0.4 ? 0xd97b3c : 0xc2552e, { grain: 0 }), [Math.cos(a) * r, 1.32 + u * 0.72, Math.sin(a) * r], [Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55]);
      }
    }
    return g;
  };
  for (const [kind, x, z, s] of [['p', 3.6, 10.2, 1.2], ['p', 4.7, 9.4, 0.95], ['a', 5.9, 10.6, 1.15], ['p', 2.5, 9.6, 0.8], ['a', -6.8, 9.8, 1.25], ['p', -5.4, 10.6, 1], ['p', -4.2, 9.5, 0.8], ['a', 8.6, 8.6, 1.35], ['p', 7.4, 9.8, 1]]) {
    const g = bake(kind === 'p' ? protea() : aloe());
    g.position.set(x, height(x, z) - 0.05, z); g.scale.setScalar(s); g.rotation.y = rand() * 6;
    scene.add(g); swayers.push({ g, k: rand() * 6 });
  }

  // ---------- animals (all face +x and walk along x) ----------
  const elephant = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const hide = M(0x77716a), shade = M(0x625c56), ivory = M(0xe4d8bf);
    add(body, ell(1.55, 1.15, 0.98), hide, [-0.1, 2.25, 0]);
    add(body, ell(0.95, 1.05, 0.92), hide, [0.75, 2.45, 0]);
    const head = new THREE.Group(); head.position.set(1.55, 2.6, 0); body.add(head);
    add(head, ell(0.7, 0.78, 0.66), hide);
    const ears = [1, -1].map((s) => { const p = new THREE.Group(); p.position.set(-0.15, 0.15, 0.5 * s); head.add(p); add(p, ell(0.1, 0.85, 0.62), shade, [-0.1, -0.25, 0.42 * s]); return [p, s]; });
    const trunk = []; let parent = head;
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group(); g.position.set(i ? 0 : 0.55, i ? -0.44 : -0.35, 0); parent.add(g);
      const r = 0.24 - i * 0.035; add(g, new THREE.CylinderGeometry(r, r - 0.03, 0.46, 6).translate(0, -0.23, 0), hide);
      trunk.push(g); parent = g;
    }
    for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.075, 0.8, 5).rotateZ(-Math.PI / 2), ivory, [0.55, -0.5, 0.3 * s], [0, 0, -0.55]);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(hide), 0.95 * f, 1.7, 0.48 * s, 1.7, 0.33, 0.29));
    const tail = tailOf(body, shade, [-1.62, 2.4, 0], 0.95, shade);
    return { root, body, legs, stride: 3.4, amp: 0.3, bob: 0.06, anim: (t) => {
      trunk.forEach((g, i) => { g.rotation.z = 0.13 + Math.sin(t * 1.4 + i * 0.5) * 0.12; });
      ears.forEach(([p, s]) => { p.rotation.y = s * (0.15 + Math.sin(t * 2.1) * 0.16); });
      tail.rotation.x = Math.sin(t * 2.5) * 0.3;
    } };
  };
  const rhino = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const hide = M(0x7d766c), horn = M(0xb5a78f);
    add(body, ell(1.35, 0.78, 0.72), hide, [0, 1.25, 0]);
    add(body, ell(0.8, 0.82, 0.72), hide, [0.6, 1.35, 0]);
    const head = new THREE.Group(); head.position.set(1.35, 1.15, 0); head.rotation.z = -0.4; body.add(head);
    add(head, ell(0.62, 0.42, 0.38), hide, [0.3, 0, 0]);
    add(head, new THREE.ConeGeometry(0.14, 0.65, 5).translate(0, 0.32, 0), horn, [0.72, 0.25, 0], [0, 0, 0.35]);
    add(head, new THREE.ConeGeometry(0.1, 0.32, 5).translate(0, 0.16, 0), horn, [0.4, 0.33, 0], [0, 0, 0.3]);
    for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.07, 0.22, 4).translate(0, 0.11, 0), hide, [-0.1, 0.36, 0.18 * s], [0.3 * s, 0, 0]);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(hide), 0.85 * f, 0.9, 0.42 * s, 0.92, 0.2, 0.17));
    const tail = tailOf(body, hide, [-1.35, 1.4, 0], 0.5, M(0x3a342e));
    return { root, body, legs, stride: 2.4, amp: 0.32, bob: 0.04, anim: (t) => { tail.rotation.x = Math.sin(t * 3) * 0.4; head.rotation.z = -0.4 + Math.sin(t * 0.9) * 0.05; } };
  };
  const buffalo = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const hide = M(0x2d2824), horn = M(0x6e6559);
    add(body, ell(1.15, 0.72, 0.6), hide, [0, 1.3, 0]);
    add(body, ell(0.72, 0.75, 0.62), hide, [0.6, 1.45, 0]);
    const head = new THREE.Group(); head.position.set(1.25, 1.25, 0); head.rotation.z = -0.55; body.add(head);
    add(head, ell(0.45, 0.36, 0.32), hide, [0.25, 0, 0]);
    add(head, ell(0.22, 0.1, 0.38, 1), horn, [0.05, 0.32, 0]);
    for (const s of [1, -1]) {
      add(head, new THREE.ConeGeometry(0.09, 0.55, 5).translate(0, 0.27, 0), horn, [0.05, 0.26, 0.3 * s], [1.75 * s, 0, 0]);
      add(head, new THREE.ConeGeometry(0.06, 0.38, 5).translate(0, 0.19, 0), horn, [0.05, 0.12, 0.8 * s], [0.25 * s, 0, 0.2]);
    }
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(hide), 0.75 * f, 0.95, 0.33 * s, 0.98, 0.14, 0.11));
    const tail = tailOf(body, hide, [-1.15, 1.5, 0], 0.7, hide);
    return { root, body, legs, stride: 2.2, amp: 0.34, bob: 0.04, anim: (t) => { tail.rotation.x = Math.sin(t * 3.2) * 0.4; } };
  };
  const lion = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const coat = M(0xb08350), mane = M(0x4e3420), light = M(0xd7b98c);
    add(body, ell(1.0, 0.42, 0.38), coat, [0, 1.0, 0]);
    add(body, ell(0.55, 0.5, 0.42), coat, [0.55, 1.05, 0]);
    const head = new THREE.Group(); head.position.set(1.0, 1.25, 0); body.add(head);
    add(head, ell(0.5, 0.58, 0.52), mane, [-0.08, 0, 0]);
    add(head, ell(0.32, 0.3, 0.28), coat, [0.24, -0.02, 0]);
    add(head, ell(0.16, 0.13, 0.15), light, [0.47, -0.13, 0]);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(coat), f > 0 ? 0.6 : -0.7, 0.85, 0.2 * s, 0.86, 0.12, 0.09));
    const tail = tailOf(body, coat, [-1.0, 1.15, 0], 1.0, mane);
    tail.rotation.z = -0.7;
    return { root, body, legs, stride: 2.1, amp: 0.4, bob: 0.03, anim: (t) => { tail.rotation.x = Math.sin(t * 1.6) * 0.35; head.rotation.z = Math.sin(t * 0.7) * 0.06; } };
  };
  const leopard = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const coat = 0xc29852, spot = 0x2e2117;
    const spots = (x, y, z, i) => (hash(i * 3.7) < 0.3 ? spot : y < -0.18 ? 0xe2cfa6 : coat);
    add(body, paint(ball(0.88, 0.32, 0.28), spots), painted, [0, 0.8, 0]);
    const head = new THREE.Group(); head.position.set(0.95, 0.95, 0); body.add(head);
    add(head, paint(ball(0.24, 0.21, 0.21, 10, 8), spots), painted);
    add(head, ell(0.12, 0.09, 0.11), M(0xe2cfa6), [0.2, -0.07, 0]);
    for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.06, 0.12, 4).translate(0, 0.06, 0), M(coat), [-0.05, 0.17, 0.12 * s]);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(null, (x, y, z, i) => (hash(i * 5.3) < 0.25 ? spot : coat)), 0.6 * f, 0.72, 0.15 * s, 0.74, 0.08, 0.06));
    const tail = tailOf(body, M(coat), [-0.86, 0.85, 0], 1.0, M(spot));
    tail.rotation.z = -1.0;
    return { root, body, legs, stride: 1.9, amp: 0.45, bob: 0.03, anim: (t) => { tail.rotation.z = -1.05 + Math.sin(t * 1.8) * 0.15; } };
  };
  const giraffe = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const cream = 0xddc59c, patch = 0x8c5228;
    const patches = (x, y, z) => (Math.abs(Math.sin(x * 7.3 + Math.sin(y * 5.1) * 2) * Math.sin(y * 7.9 + Math.sin(z * 4.3) * 2) * Math.sin(z * 6.1 + x * 2.3)) > 0.12 ? patch : cream);
    add(body, paint(ball(1.05, 0.68, 0.52, 28, 16), patches), painted, [0, 2.6, 0], [0, 0, 0.15]);
    const neck = new THREE.Group(); neck.position.set(0.75, 2.85, 0); neck.rotation.z = -0.48; body.add(neck);
    add(neck, paint(new THREE.CylinderGeometry(0.15, 0.3, 2.6, 10, 16).translate(0, 1.3, 0), patches), painted);
    add(neck, ell(0.05, 1.2, 0.05, 0), M(0x5e3a1c), [-0.17, 1.3, 0]);
    const head = new THREE.Group(); head.position.set(0, 2.6, 0); head.rotation.z = 0.25; neck.add(head);
    add(head, ell(0.4, 0.2, 0.18), M(0xc79a62), [0.2, 0, 0]);
    for (const s of [1, -1]) { add(head, new THREE.CylinderGeometry(0.035, 0.04, 0.28, 4).translate(0, 0.14, 0), M(0x8c5228), [-0.02, 0.15, 0.07 * s]); add(head, ell(0.05, 0.05, 0.05, 0), M(0x2e2117), [-0.02, 0.43, 0.07 * s]); }
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(M(cream)), f > 0 ? 0.65 : -0.7, f > 0 ? 2.15 : 2.05, 0.28 * s, f > 0 ? 2.15 : 2.05, 0.11, 0.07));
    const tail = tailOf(body, M(cream), [-1.0, 2.45, 0], 1.0, M(0x2e2117));
    return { root, body, legs, stride: 3.6, amp: 0.28, bob: 0.05, pace: true, anim: (t, ph) => { neck.rotation.z = -0.48 + Math.sin(ph) * 0.06; tail.rotation.x = Math.sin(t * 2) * 0.3; } };
  };
  const zebra = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const white = 0xe9e3d6, black = 0x1d1c1a;
    const stripes = (x, y) => (Math.sin(x * 11 + y * 3) > 0.1 ? black : white);
    add(body, paint(ball(0.95, 0.47, 0.4, 44, 18), stripes), painted, [0, 1.2, 0]);
    const neck = new THREE.Group(); neck.position.set(0.7, 1.35, 0); neck.rotation.z = -0.75; body.add(neck);
    add(neck, paint(new THREE.CylinderGeometry(0.13, 0.22, 0.9, 10, 12).translate(0, 0.45, 0), (x, y) => (Math.sin(y * 16) > 0 ? black : white)), painted);
    add(neck, ell(0.06, 0.45, 0.05, 0), M(black), [-0.15, 0.45, 0]);
    const head = new THREE.Group(); head.position.set(0, 0.88, 0); head.rotation.z = -0.4; neck.add(head);
    add(head, paint(ball(0.42, 0.16, 0.15, 20, 8), (x) => (x > 0.28 ? black : Math.sin(x * 20) > 0.2 ? black : white)), painted, [0.22, 0, 0]);
    for (const s of [1, -1]) add(head, new THREE.ConeGeometry(0.05, 0.18, 4).translate(0, 0.09, 0), M(white), [-0.05, 0.13, 0.08 * s]);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(null, (x, y) => (Math.sin(y * 24) > 0.2 ? black : white)), 0.6 * f, 1.0, 0.22 * s, 1.02, 0.08, 0.06));
    const tail = tailOf(body, M(white), [-0.95, 1.3, 0], 0.7, M(black));
    return { root, body, legs, stride: 2.3, amp: 0.36, bob: 0.04, anim: (t) => { tail.rotation.x = Math.sin(t * 2.8) * 0.4; } };
  };
  const impala = () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const tan = 0xa86c3e, belly = 0xe6d4b8;
    add(body, paint(ball(0.66, 0.3, 0.25, 12, 8), (x, y) => (y < -0.12 ? belly : tan)), painted, [0, 0.95, 0]);
    const neck = new THREE.Group(); neck.position.set(0.5, 1.05, 0); neck.rotation.z = -0.45; body.add(neck);
    add(neck, new THREE.CylinderGeometry(0.07, 0.12, 0.6, 5).translate(0, 0.3, 0), M(tan));
    const head = new THREE.Group(); head.position.set(0, 0.6, 0); head.rotation.z = 0.1; neck.add(head);
    add(head, ell(0.22, 0.1, 0.09), M(tan), [0.1, 0, 0]);
    for (const s of [1, -1]) add(head, new THREE.CylinderGeometry(0.015, 0.03, 0.5, 4).translate(0, 0.25, 0), M(0x2e2117), [-0.05, 0.08, 0.05 * s], [0.18 * s, 0, 0.45]);
    const legs = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([f, s]) => leg(body, skin(M(tan)), 0.45 * f, 0.85, 0.12 * s, 0.86, 0.05, 0.035));
    return { root, body, legs, stride: 2.6, amp: 0.4, bob: 0.03 };
  };

  // Lanes run across the plain; each animal wraps around once it is well out of view.
  const walkers = [];
  const herd = (make, list) => list.forEach(([x, lane, dir, speed, scale = 1, extra = {}]) => {
    const a = make(); a.root.scale.setScalar(scale); scene.add(a.root);
    const z = lane - PUSH;
    walkers.push({ a, x, z, dir, speed, span: 9 + (22 - z) * 0.75, phase: rand() * 6, ...extra });
  });
  herd(elephant, [[9, 2, -1, 1.1], [11.6, 3.2, -1, 1.1, 0.5], [14.5, 1, -1, 1.1, 0.95]]);
  herd(lion, [[-6, 6, 1, 1.25]]);
  herd(leopard, [[11, 4.5, -1, 1.5]]);
  herd(rhino, [[-5, -6, 1, 0.85], [-8.5, -7, 1, 0.85, 0.9]]);
  herd(zebra, [[3, -11, -1, 1.35], [5.5, -10.2, -1, 1.35, 0.95], [8, -11.8, -1, 1.35]]);
  herd(giraffe, [[-3, -19, 1, 1.15], [2.5, -19.6, 1, 1.15, 0.9]]);
  herd(buffalo, [[10, -27, -1, 0.95], [13, -28, -1, 0.95, 0.95], [15.5, -26.5, -1, 0.95], [18, -27.6, -1, 0.95, 0.9]]);
  herd(impala, [[-9, -35, 1, 3.4, 1, { hop: true }], [-7, -34.4, 1, 3.4, 0.95, { hop: true }], [-5, -35.6, 1, 3.4, 1, { hop: true }], [-12, -35.2, 1, 3.4, 0.9, { hop: true }]]);

  const eagle = buildEagle(THREE);
  eagle.bird.scale.setScalar(0.55);
  scene.add(eagle.bird);

  // Fireflies by night.
  const fireflies = night ? (() => {
    const n = 70, p = new Float32Array(n * 3), seeds = [];
    for (let i = 0; i < n; i++) seeds.push([-25 + rand() * 50, 16 - rand() * 30, rand() * 6]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 0.45, color: 0xffd98a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
    return (t) => {
      seeds.forEach(([x, z, k], i) => { p[i * 3] = x + Math.sin(t * 0.3 + k) * 1.5; p[i * 3 + 1] = height(x, z) + 0.8 + Math.sin(t * 0.5 + k * 2) * 0.6; p[i * 3 + 2] = z + Math.cos(t * 0.25 + k) * 1.5; });
      g.attributes.position.needsUpdate = true;
    };
  })() : null;

  // ---------- light ----------
  scene.add(new THREE.HemisphereLight(P.hemiSky, P.hemiGround, P.hemi));
  const key = new THREE.DirectionalLight(P.key, P.keyI);
  key.target.position.set(2, 0, -8);
  key.position.copy(key.target.position).addScaledVector(sun, 150);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -70, right: 70, top: 60, bottom: -60, near: 40, far: 300 });
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.03;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(P.fill, P.fillI); fill.position.set(-20, 15, 40); scene.add(fill);

  // ---------- camera and loop ----------
  const base = new THREE.Vector3(...P.camera), target = new THREE.Vector3(...P.target);
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 1 ? 58 : 40;
    camera.updateProjectionMatrix();
  };
  resize();
  let mouseX = 0, mouseY = 0;
  const onMouse = (e) => { mouseX = e.clientX / window.innerWidth - 0.5; mouseY = e.clientY / window.innerHeight - 0.5; };
  window.addEventListener('mousemove', onMouse, { passive: true });

  const wrap = (v, span) => ((((v + span) % (2 * span)) + 2 * span) % (2 * span)) - span;
  let flap = 0, frames = 0;
  const frame = (t, dt) => {
    for (const w of walkers) {
      const { a } = w;
      const x = wrap(w.x + w.dir * w.speed * t, w.span);
      const y = Math.max(ground(x, w.z), WATER - 0.75);
      a.root.position.set(x, y, w.z);
      a.root.rotation.y = w.dir > 0 ? 0 : Math.PI;
      a.root.rotation.z = Math.atan((height(x + 0.8, w.z) - height(x - 0.8, w.z)) / 1.6 * w.dir) * 0.8;
      const ph = (w.speed * t) / a.stride * Math.PI * 2 + w.phase, s = Math.sin(ph);
      const [fl, fr, bl, br] = a.legs;
      if (a.pace) { fl.rotation.z = bl.rotation.z = s * a.amp; fr.rotation.z = br.rotation.z = -s * a.amp; }
      else { fl.rotation.z = br.rotation.z = s * a.amp; fr.rotation.z = bl.rotation.z = -s * a.amp; }
      a.body.position.y = Math.abs(Math.cos(ph)) * a.bob;
      if (w.hop) { // impala bound in long arcs with their legs tucked
        const j = Math.max(0, Math.sin(t * 3.1 + w.phase));
        a.body.position.y = j * j * 1.4;
        a.body.rotation.z = Math.cos(t * 3.1 + w.phase) * 0.25 * (j > 0 ? 1 : 0);
        if (j > 0.05) { fl.rotation.z = fr.rotation.z = 0.9 * j + 0.2; bl.rotation.z = br.rotation.z = -0.9 * j - 0.2; }
      }
      a.anim?.(t, ph);
    }
    // The car drives the route towards the escarpment, then starts again behind the camera.
    const u = (t * 6 / road.getLength() + 0.18) % 1, p = road.getPointAt(u), tan = road.getTangentAt(u);
    car.position.set(p.x, roadY(p.x, p.z) - 0.04, p.z);
    car.rotation.y = Math.atan2(-tan.z, tan.x);
    // Eagle: a slow, wobbly thermal circle.
    const e = t * 0.16, ep = (k) => new THREE.Vector3(-1 + 11 * Math.cos(k), 11 + 1.6 * Math.sin(k * 2), -14 + 8 * Math.sin(k));
    const now = ep(e), ahead = ep(e + 0.02);
    eagle.bird.position.copy(now); eagle.bird.lookAt(ahead);
    flap += ((ahead.y - now.y > 0.012 ? 1 : 0.08) - flap) * 0.04;
    eagle.pose(t, flap);
    // The shaders move the water, clouds and grass; the falls, mist and flowers are moved here.
    uTime.value = t;
    if (++frames % 3 === 0) renderer.shadowMap.needsUpdate = true;
    fallTex.offset.y += dt * 0.9;
    mist(t);
    fireflies?.(t);
    for (const s of swayers) s.g.rotation.z = Math.sin(t * 1.1 + s.k) * 0.035;
    camera.position.set(base.x + Math.sin(t * 0.05) * 1.2 + mouseX * 2.2, base.y - mouseY * 0.9, base.z);
    if (camera.aspect < 1) camera.position.z = base.z + 6;
    camera.lookAt(target);
    renderer.render(scene, camera);
  };

  // `still`: draw one picture and stop, for reduced motion or a device too slow to animate the scene.
  let still = reduced, t = 0;
  const ro = new ResizeObserver(() => { resize(); if (still) frame(t || 8, 0); });
  ro.observe(canvas);
  const cleanup = (extra = () => {}) => () => {
    extra(); ro.disconnect(); window.removeEventListener('mousemove', onMouse);
    scene.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); });
    mats.forEach((m) => m.dispose()); painted.dispose(); disposables.forEach((d) => d.dispose());
    renderer.dispose();
  };
  if (reduced) { frame(8, 0); return cleanup(); }

  // Only animate while on screen and the tab is visible.
  let raf = 0, visible = true, last = performance.now(), slow = 0, seen = 0, checks = 0;
  const loop = () => {
    if (still || !visible || document.hidden) { raf = 0; return; }
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    frame(t, dt);
    // Sixty frames in, and three-quarters of them late: give up resolution rather than smoothness.
    // If it is still that slow at the lower resolution, stop on the current picture, so a low-end
    // phone keeps its battery and the page stays responsive to scrolling and tapping.
    if (dt > 0.03) slow++;
    if (++seen === 60 && checks < 2) {
      checks++;
      if (slow > 45) {
        if (checks === 1) { renderer.setPixelRatio(1); resize(); } else { still = true; frame(t, 0); raf = 0; return; }
      }
      seen = 0; slow = 0;
    }
    raf = requestAnimationFrame(loop);
  };
  const resume = () => { if (!raf && !still && visible && !document.hidden) { last = performance.now(); loop(); } };
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; resume(); });
  io.observe(canvas);
  document.addEventListener('visibilitychange', resume);
  loop();
  return cleanup(() => { cancelAnimationFrame(raf); io.disconnect(); document.removeEventListener('visibilitychange', resume); });
}
