// The 3D magazine. One mesh family shares a page-curl vertex shader: the
// cover bends along a constant-curvature arc around the spine, so the page
// stays the same length while it lifts, curls and lands. Scroll drives the
// turn; dragging the cover's edge drives it too, with a spring in between.
// Text and buttons on the cover are real HTML, placed in the same 3D space
// with CSS3DRenderer, so they stay crisp, selectable and keyboard-reachable.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';

const W = 3; // cover width (world units); the spine sits at x = 0
const H = 4;
const T = 0.07; // thickness of the page block
const INK = 0x0e0c0a;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const x = clamp((v - a) / (b - a));
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;

const loadImage = (src) =>
  new Promise((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = fail;
    img.src = src;
  });

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}

function fitImage(g, img, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  g.drawImage(img, (w - img.width * s) / 2, (h - img.height * s) / 2, img.width * s, img.height * s);
}

// A critically-ish damped spring; `zeta` < 1 lets the page overshoot a touch.
function spring(value, k, zeta) {
  return { value, target: value, v: 0, k, c: 2 * Math.sqrt(k) * zeta };
}
function stepSpring(s, dt) {
  s.v += (s.k * (s.target - s.value) - s.c * s.v) * dt;
  s.value += s.v * dt;
}

const curl = { uP: { value: 0 }, uBend: { value: 1.35 } };

function withCurl(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uP = curl.uP;
    shader.uniforms.uBend = curl.uBend;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uP;\nuniform float uBend;')
      .replace(
        '#include <beginnormal_vertex>',
        `float cS = position.x;
        float cTip = uBend * sin(PI * uP);
        float cA0 = max(0.0, PI * uP - 0.5 * cTip);
        float cK = cTip / ${W.toFixed(4)};
        float cA = cA0 + cK * cS;
        vec3 objectNormal = vec3(-sin(cA), 0.0, cos(cA));`
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = abs(cK) < 1e-4
          ? vec3(cS * cos(cA0), position.y, cS * sin(cA0))
          : vec3((sin(cA) - sin(cA0)) / cK, position.y, (cos(cA0) - cos(cA)) / cK);
        transformed += objectNormal * position.z;`
      );
  };
  material.customProgramCacheKey = () => 'curl';
  return material;
}

export async function initCover({ stage, canvas, layer, cover, hint }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(INK, 1);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const [photo, inside, page1] = await Promise.all([
    loadImage('/img/blond-tafla.jpg'),
    loadImage('/img/rzesy-plakat.jpg'),
    loadImage('/img/cieply-braz.jpg'),
    document.fonts.load('900 200px "Bodoni Moda"', 'O WŁOS'),
    document.fonts.load('600 40px "Archivo"', 'O WŁOS · NR 01 · ZIMA 2026'),
  ]);

  const tex = (c, flip = false) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    if (flip) {
      t.wrapS = THREE.RepeatWrapping;
      t.repeat.x = -1;
      t.offset.x = 1;
    }
    return t;
  };

  // Cover: their photo, darkened where the masthead and coverlines sit.
  const coverTex = tex(
    paint(1536, 2048, (g, w, h) => {
      fitImage(g, photo, w, h);
      const shade = (x0, y0, x1, y1, a0, a1) => {
        const gr = g.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, `rgba(14,12,10,${a0})`);
        gr.addColorStop(1, `rgba(14,12,10,${a1})`);
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      };
      shade(0, 0, 0, h * 0.36, 0.82, 0);
      shade(0, 0, w * 0.66, 0, 0.62, 0);
      shade(0, h * 0.62, 0, h, 0, 0.6);
    })
  );

  // Inside front cover: the Beauty Blender lash ad. Page 1: autumn colour.
  const insideTex = tex(paint(1536, 2048, (g, w, h) => fitImage(g, inside, w, h)), true);
  const pageTex = tex(
    paint(1536, 2048, (g, w, h) => {
      fitImage(g, page1, w, h);
      g.fillStyle = 'rgba(244,243,239,0.92)';
      g.font = '600 34px "Archivo"';
      g.textAlign = 'right';
      g.fillText('O WŁOS · NR 01 · ZIMA 2026        1', w - 64, h - 60);
    })
  );

  // Masthead: white letters become the foil's alpha; a blurred copy is its relief.
  const MAST = 'O WŁOS';
  const probe = paint(8, 8, () => {}).getContext('2d');
  probe.font = '900 400px "Bodoni Moda"';
  const m = probe.measureText(MAST);
  const mastW = 2048;
  const size = (400 * mastW * 0.97) / m.width;
  const asc = (m.actualBoundingBoxAscent / 400) * size;
  const desc = (m.actualBoundingBoxDescent / 400) * size;
  const mastH = Math.ceil(asc + desc + size * 0.06);
  const mastCanvas = paint(mastW, mastH, (g, w) => {
    g.fillStyle = g.strokeStyle = '#fff';
    g.font = `900 ${size}px "Bodoni Moda"`;
    g.textAlign = 'center';
    g.fillText(MAST, w / 2, asc + size * 0.03);
    // Thicken the hairlines so the stroke on Ł survives being drawn small.
    g.lineWidth = size * 0.014;
    g.strokeText(MAST, w / 2, asc + size * 0.03);
  });
  const bumpCanvas = paint(mastW, mastH, (g) => {
    g.filter = 'blur(5px)';
    g.drawImage(mastCanvas, 0, 0);
  });
  // The foil itself: the same diagonal run of golds as the CSS buttons.
  const goldTex = tex(
    paint(512, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h * 0.6);
      [
        [0, '#9a7530'],
        [0.24, '#d8b463'],
        [0.4, '#f2dc9e'],
        [0.58, '#c69c46'],
        [0.76, '#ebd08a'],
        [1, '#a17b33'],
      ].forEach(([o, c]) => gr.addColorStop(o, c));
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    })
  );
  const mastAlpha = new THREE.CanvasTexture(mastCanvas);
  const mastBump = new THREE.CanvasTexture(bumpCanvas);
  mastAlpha.anisotropy = mastBump.anisotropy = maxAniso;

  // ---------- scene
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  scene.add(new THREE.AmbientLight(0xffffff, 1.15));
  const key = new THREE.DirectionalLight(0xfff3e4, 1.35);
  key.position.set(-2, 3, 5);
  scene.add(key);
  const lamp = new THREE.PointLight(0xffe7c2, 5.5, 0, 2);
  scene.add(lamp);

  const tilt = new THREE.Group(); // rotates around the cover's centre
  tilt.position.x = W / 2;
  scene.add(tilt);
  const mag = new THREE.Group();
  mag.position.x = -W / 2;
  tilt.add(mag);

  const pageGeo = new THREE.PlaneGeometry(W, H, 96, 1).translate(W / 2, 0, 0);

  const block = new THREE.Mesh(
    new THREE.BoxGeometry(W, H, T),
    new THREE.MeshStandardMaterial({ color: 0xe9e6df, roughness: 0.92 })
  );
  block.position.set(W / 2, 0, -T / 2);
  mag.add(block);

  const page = new THREE.Mesh(pageGeo, new THREE.MeshStandardMaterial({ map: pageTex, roughness: 0.5 }));
  page.position.z = 0.001;
  mag.add(page);

  const leaf = new THREE.Group(); // the cover sheet, curled by the shader
  leaf.position.z = 0.004;
  mag.add(leaf);
  leaf.add(new THREE.Mesh(pageGeo, withCurl(new THREE.MeshStandardMaterial({ map: coverTex, roughness: 0.38 }))));
  leaf.add(
    new THREE.Mesh(
      pageGeo,
      withCurl(new THREE.MeshStandardMaterial({ map: insideTex, roughness: 0.5, side: THREE.BackSide }))
    )
  );
  const mw = W * 0.9;
  const mh = (mw * mastH) / mastW;
  const mastGeo = new THREE.PlaneGeometry(mw, mh, 96, 1).translate(W / 2, H / 2 - H * 0.058 - mh / 2, 0.003);
  const foil = new THREE.MeshStandardMaterial({
    map: goldTex,
    color: 0xd0d0d0,
    metalness: 0.5,
    roughness: 0.36,
    envMap: env,
    envMapIntensity: 0.22,
    alphaMap: mastAlpha,
    transparent: true,
    bumpMap: mastBump,
    bumpScale: 3,
  });
  leaf.add(new THREE.Mesh(mastGeo, withCurl(foil)));

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(W * 1.25, H * 1.18),
    new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(
        paint(256, 320, (g) => {
          g.filter = 'blur(18px)';
          g.fillStyle = 'rgba(0,0,0,0.85)';
          g.fillRect(34, 34, 188, 252);
        })
      ),
      transparent: true,
      depthWrite: false,
    })
  );
  shadow.position.set(W / 2, -0.06, -T - 0.001);
  mag.add(shadow);

  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: 0x1b1712, roughness: 0.7 })
  );
  table.position.z = -T - 0.003;
  scene.add(table);

  // HTML cover layer in the same space.
  const css = new CSS3DRenderer({ element: layer });
  const sheet = new CSS3DObject(cover);
  sheet.position.set(W / 2, 0, 0.012);
  mag.add(sheet);

  // ---------- framing
  let vw = 1;
  let vh = 1;
  const fovT = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const contain = (w, h, fill) => Math.max(h / fill / 2 / fovT, w / fill / 2 / (fovT * (vw / vh)));
  let frames;

  function resize() {
    vw = stage.clientWidth;
    vh = window.innerHeight;
    renderer.setSize(vw, vh, false);
    css.setSize(vw, vh);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    const narrow = vw / vh < 0.9;
    const rest = narrow ? Math.max(contain(W, H, 0.9), (H / 0.78) / 2 / fovT) : contain(W, H, 0.84);
    frames = { rest, open: contain(W * 2, H, narrow ? 0.96 : 0.86) };
    // One CSS pixel on the cover equals one screen pixel while it rests.
    const ppu = vh / (2 * rest * fovT);
    cover.style.width = `${Math.round(W * ppu)}px`;
    cover.style.height = `${Math.round(H * ppu)}px`;
    sheet.scale.setScalar(1 / ppu);
  }
  resize();
  window.addEventListener('resize', resize);

  // ---------- input
  const p = spring(0, 70, 0.78);
  const rx = spring(0, 40, 0.9);
  const ry = spring(0, 40, 0.9);
  let pointer = null;
  let drag = null;
  let peek = 0;
  let forcedUntil = 0;

  const scrollT = () => {
    const r = stage.getBoundingClientRect();
    return clamp(-r.top / (r.height - window.innerHeight));
  };
  const openY = () => stage.offsetTop + (stage.offsetHeight - window.innerHeight) * 0.66;

  function openIssue() {
    forcedUntil = performance.now() + 900;
    window.scrollTo({ top: openY(), behavior: 'instant' });
  }

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch') return;
      pointer = { x: (e.clientX / vw) * 2 - 1, y: (e.clientY / vh) * 2 - 1 };
      const r = cover.getBoundingClientRect();
      const inside = e.clientY > r.top && e.clientY < r.bottom;
      peek = inside && e.clientX > r.right - r.width * 0.14 && e.clientX < r.right + 12 ? 0.05 : 0;
    },
    { passive: true }
  );
  document.documentElement.addEventListener('pointerleave', () => {
    pointer = null;
    peek = 0;
  });

  cover.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('a, button:not([data-open])')) return;
    drag = { x: e.clientX, p0: p.target, lastX: e.clientX, lastT: performance.now(), v: 0, moved: false };
    cover.setPointerCapture(e.pointerId);
  });
  cover.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const now = performance.now();
    drag.v = (drag.lastX - e.clientX) / Math.max(1, now - drag.lastT);
    drag.lastX = e.clientX;
    drag.lastT = now;
    if (Math.abs(drag.x - e.clientX) > 6) drag.moved = true;
    p.target = clamp(drag.p0 + (drag.x - e.clientX) / (cover.offsetWidth * 1.15));
  });
  const release = () => {
    if (!drag) return;
    const opened = p.target > 0.32 || drag.v > 0.5;
    cover.dataset.dragged = drag.moved ? '1' : '';
    drag = null;
    if (opened) openIssue();
  };
  cover.addEventListener('pointerup', release);
  cover.addEventListener('pointercancel', release);
  cover.querySelector('[data-open]').addEventListener('click', (e) => {
    if (cover.dataset.dragged) {
      cover.dataset.dragged = '';
      e.preventDefault();
      return;
    }
    openIssue();
  });

  // ---------- loop
  let raf = 0;
  let last = performance.now();
  const start = performance.now();

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const since = clamp((now - start) / 2200); // only paces the hint's arrival

    const t = scrollT();
    const scrolled = smooth(0.03, 0.56, t);
    if (!drag) p.target = now < forcedUntil ? 1 : Math.max(scrolled, peek * (1 - scrolled));
    stepSpring(p, dt);
    const pv = clamp(p.value);
    curl.uP.value = pv;

    const still = 1 - pv;
    const idle = pointer ? 0 : Math.sin(now / 2600) * 0.045;
    ry.target = ((pointer ? pointer.x * 0.15 : 0) + idle) * still;
    rx.target = (pointer ? pointer.y * 0.1 : Math.cos(now / 3100) * 0.03) * still;
    stepSpring(rx, dt);
    stepSpring(ry, dt);
    tilt.rotation.set(rx.value, ry.value, 0);

    // Rest on the cover, pull back to show the spread, then lean in a little.
    const hold = smooth(0.6, 1, t);
    const dist = lerp(frames.rest, frames.open, smooth(0, 1, pv)) * (1 - hold * 0.07);
    const cx = lerp(W / 2, 0, smooth(0, 1, pv)) - W / 2;
    camera.position.set(cx + W / 2, -hold * 0.08, dist);
    camera.lookAt(cx + W / 2, -hold * 0.08, 0);

    const lx = pointer ? pointer.x : Math.sin(now / 2900) * 0.5;
    const ly = pointer ? -pointer.y : 0.2;
    lamp.position.set(cx + W / 2 + lx * 2.2, ly * 2.4, 2.3);

    shadow.scale.x = 1 + pv;
    shadow.position.x = W / 2 - pv * W / 2;

    const ui = clamp(1 - smooth(0.012, 0.08, pv));
    cover.style.opacity = ui.toFixed(3);
    cover.style.visibility = ui < 0.02 ? 'hidden' : 'visible';
    hint.style.opacity = (clamp(1 - pv * 5) * smooth(0.5, 1, since)).toFixed(3);

    renderer.render(scene, camera);
    css.render(scene, camera);
  }

  // Draw once now, so the HTML cover is already placed when the page reveals 3D.
  frame(performance.now());
  cancelAnimationFrame(raf);

  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf);
    if (entry.isIntersecting) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }).observe(stage);

  return { openIssue };
}
