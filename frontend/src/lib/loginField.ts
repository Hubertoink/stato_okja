// StatO's Toolcraft Living Field preset. Preserve the original flow clock and camera.
const preset = {
  count: 16000,
  cluster: 166,
  seed: 4294,
  wave: 45,
  attraction: 3,
  reconnect: 31,
  turbulence: 54,
  speed: 2.806,
  rippleStrength: 23,
  rippleRadius: 350,
  grain: 40,
  grainSize: 0.6,
  size: 4.3,
  depth: 55,
  position: [-1.4141877033521078, 3.6922767031294113, -3.0605826058473555],
  colors: ['#BDE5E0', '#034D91', '#B9A3FF', '#C90331', '#F4C579', '#0BB7AC'],
  elapsed: 2385.521999199871,
};

interface Ripple {
  x: number;
  y: number;
  born: number;
  age: number;
  amp: number;
}

// Match the old centered 3556 × 2000 SVG with xMidYMid slice and 2.6× zoom.
// Sample just the visible area. Neither grid nor texture scales with devicePixelRatio.
export function loginLayout(width: number, height: number) {
  const scale = 2.6 * Math.max(width / 3556, height / 2000);
  const w = width / scale,
    h = height / scale;
  const nx = Math.ceil(w / 19) + 1,
    ny = Math.ceil(h / 19) + 1;
  const fit = Math.min(1, 1180 / width, 830 / height);
  return {
    scale,
    left: -w / 2,
    top: -h / 2,
    nx,
    ny,
    dx: w / (nx - 1),
    dy: h / (ny - 1),
    width: Math.ceil(width * fit),
    height: Math.ceil(height * fit),
  };
}
type Layout = ReturnType<typeof loginLayout> & { density: Float32Array; image: ImageData };
const tau = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
function random(n: number) {
  let x = n | 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}
function motion(time: number) {
  const seed = preset.seed,
    count = Math.max(6, Math.min(21, 6 + Math.round((preset.count - 1000) / 1000))),
    period = 38 - preset.reconnect * 0.18;
  const epoch = Math.floor(time / period),
    u = ease(time / period - epoch),
    drift = time * 0.028;
  const position = preset.position;
  const yaw = Math.atan2(position[0], position[2]),
    pitch = Math.atan2(position[1], Math.hypot(position[0], position[2]));
  const target = (i: number, e: number) => {
    const group = (i + Math.floor(random(seed + e * 317 + i * 71) * 4)) % 4;
    const angle = (group * tau) / 4 + random(seed + e * 113) * tau;
    const spread = 200 + (100 - preset.attraction) * 2.4;
    return [
      Math.cos(angle) * spread + (random(seed + i * 23 + e * 811) - 0.5) * 300,
      Math.sin(angle) * spread * 0.66 + (random(seed + i * 83 + e * 419) - 0.5) * 220,
    ];
  };
  const sources = Array.from({ length: count }, (_, i) => {
    const a = target(i, epoch),
      b = target(i, epoch + 1),
      h = random(seed + i * 97);
    let x = mix(a[0], b[0], u) + Math.sin(drift + h * 7) * preset.wave * 0.8;
    let y = mix(a[1], b[1], u) + Math.cos(drift * 0.73 + h * 9) * preset.wave * 0.6;
    x += Math.sin(drift * 1.37 + i) * preset.turbulence * 0.5;
    y += Math.cos(drift * 0.91 + i * 2) * preset.turbulence * 0.4;
    const z = (h - 0.5) * preset.depth * 3,
      rx = x * Math.cos(yaw) - z * Math.sin(yaw),
      rz = x * Math.sin(yaw) + z * Math.cos(yaw);
    y = y * Math.cos(pitch) - rz * Math.sin(pitch);
    const perspective = 1400 / (1400 - rz);
    return {
      x: rx * perspective,
      y: y * perspective,
      inv: 0,
      r:
        (48 + preset.cluster * 0.42 + preset.size * 9) *
        perspective *
        (0.75 + h * 0.5) *
        (1 + Math.sin(drift + i) * 0.1),
    };
  });
  const bounds = {
    x: Math.min(...sources.map((p) => p.x - p.r * 3)),
    y: Math.min(...sources.map((p) => p.y - p.r * 3)),
    width: 0,
    height: 0,
  };
  bounds.width = Math.max(...sources.map((p) => p.x + p.r * 3)) - bounds.x;
  bounds.height = Math.max(...sources.map((p) => p.y + p.r * 3)) - bounds.y;
  return { sources, bounds, drift };
}
// Same 64 translucent gradients, composited once per depth on a small colour grid.
// Only their angle and the aspect ratio change. Work in normalised coordinates.
const cols = 21,
  rows = 15,
  stride = cols * rows * 3;
function paletteGrid() {
  const colors = preset.colors.map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)),
  );
  const grid = new Float32Array(65 * stride);
  const stops = Array.from({ length: 64 }, (_, i) => {
    const shift = (i / 63) * 1.4,
      base = Math.floor(shift);
    return colors.map((_, j) =>
      colors[(base + j) % 6].map((c, k) => mix(c, colors[(base + j + 1) % 6][k], shift - base)),
    );
  });
  let lastAngle = Infinity,
    lastAspect = Infinity;
  return ({ bounds, drift }: ReturnType<typeof motion>) => {
    const angle = 0.15 + drift * 0.15,
      aspect = bounds.width / bounds.height;
    if (Math.abs(angle - lastAngle) < 0.002 && Math.abs(aspect - lastAspect) < 0.004) return grid;
    lastAngle = angle;
    lastAspect = aspect;
    for (let i = 0; i < 64; i++) {
      const dx = Math.cos(angle + (i / 63) * 1.2) * 0.32 * aspect,
        dy = Math.sin(angle + (i / 63) * 1.2) * 0.32;
      const scale = 2.5 / (dx * dx + dy * dy);
      const opacity = 0.09 / (1 - Math.pow(0.91, i + 1));
      const gradient = stops[i];
      let offset = (i + 1) * stride;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const pos = Math.max(
            0,
            Math.min(
              4.99999,
              2.5 + scale * ((x / (cols - 1) - 0.5) * aspect * dx + (y / (rows - 1) - 0.5) * dy),
            ),
          );
          const j = pos | 0,
            from = gradient[j],
            to = gradient[j + 1];
          for (let c = 0; c < 3; c++, offset++)
            grid[offset] = mix(grid[offset - stride], mix(from[c], to[c], pos - j), opacity);
        }
    }
    return grid;
  };
}
// Interpolate the original exponential falloff instead of evaluating it for every source and ripple.
const exp = Float32Array.from({ length: 3073 }, (_, i) => Math.exp(-i / 256));
function falloff(v: number) {
  if (v >= 12) return 0;
  const p = v * 256,
    i = p | 0;
  return mix(exp[i], exp[i + 1], p - i);
}
const sub = 3;
function renderField(
  layout: Layout,
  frame: ReturnType<typeof motion>,
  grid: Float32Array,
  ripples: Ripple[],
  clock: number,
) {
  const { left, top, nx, ny, dx: stepX, dy: stepY, density, image } = layout;
  const { drift, sources, bounds } = frame;
  const warp = 50 + preset.turbulence * 0.8;
  const reach = preset.rippleRadius,
    strength = preset.rippleStrength;
  for (const s of sources) s.inv = 1 / (s.r * s.r);
  for (const ripple of ripples) {
    ripple.age = clock - ripple.born;
    ripple.amp = Math.exp(-ripple.age * 1.1) * strength * 0.65;
  }
  for (let y = 0; y < ny; y++) {
    const wy = top + y * stepY,
      shift = Math.sin(wy * 0.011 + drift) * warp;
    for (let x = 0; x < nx; x++) {
      const wx = left + x * stepX;
      let px = wx + shift + Math.cos(wx * 0.006 - drift * 0.6) * warp * 0.4;
      let py = wy + Math.sin(wx * 0.009 - drift * 0.7) * warp * 0.7;
      for (let i = 0; i < ripples.length; i++) {
        const r = ripples[i],
          dx = wx - r.x,
          dy = wy - r.y,
          d = Math.sqrt(dx * dx + dy * dy);
        const z = (d - r.age * 130) / reach;
        if (z * z > 9) continue;
        const wave = (Math.sin(d * 0.045 - r.age * 8) * falloff(z * z) * r.amp) / Math.max(1, d);
        px += dx * wave;
        py += dy * wave;
      }
      let sum = 0;
      for (let i = 0; i < sources.length; i++) {
        const s = sources[i],
          dx = px - s.x,
          dy = py - s.y;
        sum += falloff((dx * dx * 0.66 + dy * dy * 2.1) * 1.65 * s.inv);
      }
      density[y * nx + x] = sum;
    }
  }
  const pixels = image.data;
  const scaleX = (cols - 1) / bounds.width,
    scaleY = (rows - 1) / bounds.height;
  let idx = 0;
  for (let y = 0; y < image.height; y++) {
    const sy = (y + 0.5) / sub,
      iy = sy | 0,
      fy = sy - iy;
    const gy = Math.max(0, Math.min(rows - 1.001, (top + sy * stepY - bounds.y) * scaleY)),
      row = gy | 0;
    for (let x = 0; x < image.width; x++, idx += 4) {
      const sx = (x + 0.5) / sub,
        ix = sx | 0,
        fx = sx - ix,
        k = iy * nx + ix;
      const value = mix(
        mix(density[k], density[k + 1], fx),
        mix(density[k + nx], density[k + nx + 1], fx),
        fy,
      );
      const depth = Math.min(64, (value - 0.08) * 28 + 0.5);
      if (depth <= 0) {
        pixels[idx + 3] = 0;
        continue;
      }
      const gx = Math.max(0, Math.min(cols - 1.001, (left + sx * stepX - bounds.x) * scaleX)),
        col = gx | 0;
      const p = Math.max(1, Math.round(depth)) * stride + (row * cols + col) * 3;
      for (let c = 0; c < 3; c++) {
        const a = p + c,
          b = a + cols * 3;
        pixels[idx + c] = mix(
          mix(grid[a], grid[a + 3], gx - col),
          mix(grid[b], grid[b + 3], gx - col),
          gy - row,
        );
      }
      pixels[idx + 3] = 255 * (1 - falloff(depth * 0.09431));
    }
  }
}
const interval = 1000 / 30;

export function animateLogin(canvas: HTMLCanvasElement, grainUrl: string) {
  if (typeof ResizeObserver === 'undefined' || typeof IntersectionObserver === 'undefined') return;
  const buffer = document.createElement('canvas');
  const output = canvas.getContext('2d');
  const small = buffer.getContext('2d');
  if (!output || !small) return;
  const palette = paletteGrid();
  const grain = new Image();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const ripples: Ripple[] = [];
  let layout: Layout | undefined;
  let texture: HTMLCanvasElement | undefined;
  let visible = false;
  let request = 0;
  let clock = 0;
  let previous = 0;
  let next = 0;

  function resize(ctx: CanvasRenderingContext2D) {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const size = loginLayout(w, h);
    canvas.width = size.width;
    canvas.height = size.height;
    buffer.width = (size.nx - 1) * sub;
    buffer.height = (size.ny - 1) * sub;
    layout = {
      ...size,
      density: new Float32Array(size.nx * size.ny),
      image: ctx.createImageData(buffer.width, buffer.height),
    };
    texture = undefined;
  }
  // Rasterise the grain once per viewport, then mask it to the animated colours.
  function grainLayer(size: Layout) {
    const layer = document.createElement('canvas');
    layer.width = size.width;
    layer.height = size.height;
    const context = layer.getContext('2d');
    const pattern = context?.createPattern(grain, 'repeat');
    if (!context || !pattern) return;
    const scale = (preset.grainSize * size.scale * size.width) / canvas.clientWidth;
    pattern.setTransform(new DOMMatrix().scale(scale));
    context.fillStyle = pattern;
    context.globalAlpha = (preset.grain / 100) * 0.38;
    context.fillRect(0, 0, size.width, size.height);
    return layer;
  }
  const paint = () => {
    if (!layout) resize(small);
    if (!layout) return;
    const frame = motion(preset.elapsed + clock * preset.speed);
    renderField(layout, frame, palette(frame), ripples, clock);
    small.putImageData(layout.image, 0, 0);
    output.globalCompositeOperation = 'copy';
    output.drawImage(buffer, 0, 0, layout.width, layout.height);
    if (grain.naturalWidth && !texture) texture = grainLayer(layout);
    if (texture) {
      output.globalCompositeOperation = 'source-atop';
      output.drawImage(texture, 0, 0);
    }
  };
  function tick(now: number) {
    request = 0;
    if (!visible || document.hidden) return;
    if (now >= next - 0.5) {
      if (previous && !reduced.matches) clock += Math.min(0.1, (now - previous) / 1000);
      while (ripples.length && clock - ripples[0].born >= 3) ripples.shift();
      previous = now;
      // Carry fractional frame time across display refreshes (e.g. 90/120/144 Hz).
      next = (!next || now - next >= interval ? now : next) + interval;
      paint();
    }
    if (!reduced.matches) request = requestAnimationFrame(tick);
  }
  function reset() {
    cancelAnimationFrame(request);
    previous = next = 0;
    if (reduced.matches) ripples.length = 0;
    if (visible && !document.hidden) request = requestAnimationFrame(tick);
  }
  function move(e: PointerEvent) {
    if (!layout || !visible || reduced.matches || e.buttons) return;
    const x = layout.left + e.clientX / layout.scale,
      y = layout.top + e.clientY / layout.scale;
    const last = ripples.at(-1);
    if (last && Math.hypot(x - last.x, y - last.y) < 24) return;
    ripples.push({ x, y, born: clock, age: 0, amp: 0 });
    if (ripples.length > 8) ripples.shift();
  }
  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    reset();
  });
  const resizeObserver = new ResizeObserver(() => {
    layout = undefined;
    reset();
  });
  observer.observe(canvas);
  resizeObserver.observe(canvas);
  grain.onload = reset;
  grain.src = grainUrl;
  reduced.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);
  canvas.addEventListener('pointermove', move, { passive: true });
  return () => {
    visible = false;
    grain.onload = null;
    cancelAnimationFrame(request);
    observer.disconnect();
    resizeObserver.disconnect();
    reduced.removeEventListener('change', reset);
    document.removeEventListener('visibilitychange', reset);
    canvas.removeEventListener('pointermove', move);
  };
}
