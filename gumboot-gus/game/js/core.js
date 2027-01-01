'use strict';
/* Maths, random numbers, the mesh builder and the curved path that every level is laid along.
   Nothing in this file touches the DOM or WebGL, so the tests can run it in Node. */

const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt);
const wrapAngle = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const turnTo = (a, b, k, dt) => a + wrapAngle(b - a) * (1 - Math.exp(-k * dt));

/** Small seeded random generator, so levels look the same every time. */
function rng(seed) {
  let a = seed >>> 0;
  const f = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.range = (lo, hi) => lo + (hi - lo) * f();
  f.pick = list => list[Math.floor(f() * list.length)];
  return f;
}

/* 4x4 matrices, column-major like WebGL. */
const M4 = {
  ident: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b, out = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      for (let r = 0; r < 4; r++) out[c * 4 + r] = a[r] * b0 + a[4 + r] * b1 + a[8 + r] * b2 + a[12 + r] * b3;
    }
    return out;
  },
  perspective(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
    m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
    return m;
  },
  lookAt(ex, ey, ez, tx, ty, tz) {
    let zx = ex - tx, zy = ey - ty, zz = ez - tz, l = Math.hypot(zx, zy, zz) || 1;
    zx /= l; zy /= l; zz /= l;
    let xx = zz, xz = -zx; l = Math.hypot(xx, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
    return new Float32Array([xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0,
      -(xx * ex + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1]);
  },
  /** Translate, then turn about Y, X and Z in that order, then scale. */
  trs(x, y, z, ry = 0, rx = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    const cy = Math.cos(ry), sY = Math.sin(ry), cx = Math.cos(rx), sX = Math.sin(rx), cz = Math.cos(rz), sZ = Math.sin(rz);
    return new Float32Array([
      (cy * cz + sY * sX * sZ) * sx, cx * sZ * sx, (-sY * cz + cy * sX * sZ) * sx, 0,
      (-cy * sZ + sY * sX * cz) * sy, cx * cz * sy, (sY * sZ + cy * sX * cz) * sy, 0,
      sY * cx * sz, -sX * sz, cy * cx * sz, 0,
      x, y, z, 1]);
  },
};

/** 0xRRGGBB to [r, g, b] in 0..1, optionally brightened or darkened. */
const rgb = (hex, k = 1) => [((hex >> 16) & 255) / 255 * k, ((hex >> 8) & 255) / 255 * k, (hex & 255) / 255 * k];
const mixRgb = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/**
 * Collects coloured, textured triangles. Vertex layout when packed (28 bytes):
 *   position 3 x float, uv 2 x float, normal 3 x int8, glow int8, colour 3 x uint8, tile uint8.
 */
class MB {
  constructor(warp) {
    this.warp = warp || null;   // maps flat level space on to the curved path
    this.lights = null;         // lamps baked into the vertex glow
    this.pos = []; this.uv = []; this.nrm = []; this.col = [];
    this.m = M4.ident(); this.stack = [];
    this.glow = 0; this.lo = 1e9; this.hi = -1e9;
  }
  get count() { return this.pos.length / 3; }
  push(x, y, z, ry, rx, rz, sx, sy, sz) { this.stack.push(this.m); this.m = M4.mul(this.m, M4.trs(x, y, z, ry, rx, rz, sx, sy, sz)); return this; }
  pop() { this.m = this.stack.pop(); return this; }

  vert(x, y, z, nx, ny, nz, u, v, c, tile) {
    const m = this.m;
    let px = m[0] * x + m[4] * y + m[8] * z + m[12], py = m[1] * x + m[5] * y + m[9] * z + m[13], pz = m[2] * x + m[6] * y + m[10] * z + m[14];
    let ax = m[0] * nx + m[4] * ny + m[8] * nz, ay = m[1] * nx + m[5] * ny + m[9] * nz, az = m[2] * nx + m[6] * ny + m[10] * nz;
    let g = this.glow;
    if (this.lights) for (const L of this.lights) {
      const d = Math.hypot(px - L.x, (py - L.y) * 0.8, -pz - L.s);
      if (d < L.r) { const k = 1 - d / L.r; g += k * k * L.k; }
    }
    if (this.warp) {
      if (-pz < this.lo) this.lo = -pz;
      if (-pz > this.hi) this.hi = -pz;
      const w = this.warp(-pz, px, py);
      const c0 = Math.cos(w.h), s0 = Math.sin(w.h), bx = ax * c0 - az * s0, bz = ax * s0 + az * c0;
      px = w.x; py = w.y; pz = w.z; ax = bx; az = bz;
    }
    const l = Math.hypot(ax, ay, az) || 1;
    this.pos.push(px, py, pz); this.uv.push(u, v); this.nrm.push(ax / l, ay / l, az / l, clamp(g, 0, 1)); this.col.push(c[0], c[1], c[2], tile);
  }

  /** Triangle from three [x, y, z] points. */
  tri(a, b, c, col, tile = 0, uvs, cb, cc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const t = uvs || [0, 0, 1, 0, .5, 1];
    this.vert(a[0], a[1], a[2], nx, ny, nz, t[0], t[1], col, tile);
    this.vert(b[0], b[1], b[2], nx, ny, nz, t[2], t[3], cb || col, tile);
    this.vert(c[0], c[1], c[2], nx, ny, nz, t[4], t[5], cc || col, tile);
  }
  /** Quad a-b-c-d anticlockwise. Colours can differ per corner; uv runs 0..us by 0..vs. */
  quad(a, b, c, d, col, tile = 0, us = 1, vs = 1, cols, u0 = 0, v0 = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const k = cols || [col, col, col, col];
    const V = (p, u, v, q) => this.vert(p[0], p[1], p[2], nx, ny, nz, u0 + u, v0 + v, q, tile);
    V(a, 0, 0, k[0]); V(b, us, 0, k[1]); V(c, us, vs, k[2]);
    V(a, 0, 0, k[0]); V(c, us, vs, k[2]); V(d, 0, vs, k[3]);
  }

  /** Box. o: c side colour, top colour, t side tile, tt top tile, u world units per tile, seg longest slice along z, dark foot shading. */
  box(x0, y0, z0, x1, y1, z1, o = {}) {
    const c = o.c || [1, 1, 1], top = o.top || c, t = o.t || 0, tt = o.tt === undefined ? t : o.tt, u = o.u || 1;
    const k = o.dark === undefined ? .6 : o.dark, low = [c[0] * k, c[1] * k, c[2] * k];
    const n = Math.max(1, Math.ceil((z1 - z0) / (o.seg || 2.5))), w = x1 - x0, h = y1 - y0, hu = h / u;
    for (let i = 0; i < n; i++) {
      const za = lerp(z0, z1, i / n), zb = lerp(z0, z1, (i + 1) / n), d = (zb - za) / u, off = (za / u) % 1;
      for (let k = 0, q = Math.max(1, Math.round(w / 2.6)); k < q; k++) { const a = lerp(x0, x1, k / q), b = lerp(x0, x1, (k + 1) / q); this.quad([a, y1, zb], [b, y1, zb], [b, y1, za], [a, y1, za], top, tt, w / u / q, d, null, w / u * k / q, -off); }
      this.quad([x1, y0, zb], [x1, y0, za], [x1, y1, za], [x1, y1, zb], c, t, d, hu, [low, low, c, c], -off);
      this.quad([x0, y0, za], [x0, y0, zb], [x0, y1, zb], [x0, y1, za], c, t, d, hu, [low, low, c, c], off);
      if (o.under) this.quad([x0, y0, za], [x1, y0, za], [x1, y0, zb], [x0, y0, zb], low, t, w / u, d);
    }
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c, t, w / u, hu, [low, low, c, c]);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c, t, w / u, hu, [low, low, c, c]);
    return this;
  }

  /** Ellipsoid. col is a colour or a function of (unit x, y, z). */
  ball(cx, cy, cz, rx, ry, rz, col, o = {}) {
    const S = o.s || 8, R = o.r || 6, t = o.t || 0, us = o.us || 2, vs = o.vs || 1, f = typeof col === 'function' ? col : () => col;
    const v0 = o.from || 0, v1 = o.to || 1;
    const P = (i, j) => {
      const a = i / S * TAU, b = lerp(v0, v1, j / R) * Math.PI, sb = Math.sin(b);
      return [Math.sin(a) * sb, Math.cos(b), Math.cos(a) * sb, i / S * us, (1 - j / R) * vs];
    };
    const V = p => this.vert(cx + p[0] * rx, cy + p[1] * ry, cz + p[2] * rz, p[0] / rx, p[1] / ry, p[2] / rz, p[3], p[4], f(p[0], p[1], p[2]), t);
    for (let i = 0; i < S; i++) for (let j = 0; j < R; j++) {
      const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
      V(a); V(b); V(c); V(a); V(c); V(d);
    }
    return this;
  }

  /** Surface of revolution about Y from a list of [radius, y, colour?]. */
  lathe(prof, col, o = {}) {
    const S = o.s || 8, t = o.t || 0, us = o.us || 2, sx = o.sx || 1, sz = o.sz || 1, H = prof[prof.length - 1][1] - prof[0][1] || 1, vs = o.vs || 1;
    for (let j = 0; j + 1 < prof.length; j++) {
      const p = prof[j], q = prof[j + 1], cp = p[2] || col, cq = q[2] || col;
      const dy = q[1] - p[1], dr = p[0] - q[0], l = Math.hypot(dy, dr) || 1, ny = dr / l, nr = dy / l;
      for (let i = 0; i < S; i++) {
        const a = i / S * TAU, b = (i + 1) / S * TAU, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b);
        const va = (p[1] - prof[0][1]) / H * vs, vb = (q[1] - prof[0][1]) / H * vs, ua = i / S * us, ub = (i + 1) / S * us;
        const V = (r, y, s, c, u, v, k) => this.vert(r * s * sx, y, r * c * sz, s * nr, ny, c * nr, u, v, k, t);
        V(p[0], p[1], sa, ca, ua, va, cp); V(p[0], p[1], sb, cb, ub, va, cp); V(q[0], q[1], sb, cb, ub, vb, cq);
        V(p[0], p[1], sa, ca, ua, va, cp); V(q[0], q[1], sb, cb, ub, vb, cq); V(q[0], q[1], sa, ca, ua, vb, cq);
      }
    }
    return this;
  }
  cyl(x, y0, y1, z, r0, r1, col, o = {}) {
    const top = o.top || col, lo = o.lo || col;
    this.push(x, 0, z);
    this.lathe(o.cap === false ? [[r0, y0, lo], [r1, y1, col]] : [[r0, y0, lo], [r1, y1, col]], col, o);
    if (o.cap !== false) this.lathe([[r1, y1, top], [0, y1 + .0001, top]], top, { s: o.s, t: o.tt || 0, us: 1 });
    return this.pop();
  }
  /** Upright cut-out picture, such as leaves or reeds, facing along local z. */
  card(x, y, z, w, h, col, tile, ry = 0, low) {
    const s = Math.sin(ry) * w / 2, c = Math.cos(ry) * w / 2, k = low || [col[0] * .6, col[1] * .6, col[2] * .6];
    const a = [x - c, y, z + s], b = [x + c, y, z - s], q = [x + c, y + h, z - s], d = [x - c, y + h, z + s];
    for (const [p, u, v, cc] of [[a, 0, 0, k], [b, 1, 0, k], [q, 1, 1, col], [a, 0, 0, k], [q, 1, 1, col], [d, 0, 1, col]])
      this.vert(p[0], p[1], p[2], 0, .8, .6, u, v, cc, tile);
    return this;
  }

  pack() {
    const n = this.count, buf = new ArrayBuffer(n * 28), f = new Float32Array(buf), i8 = new Int8Array(buf), u8 = new Uint8Array(buf);
    for (let i = 0; i < n; i++) {
      const o = i * 7, b = i * 28;
      f[o] = this.pos[i * 3]; f[o + 1] = this.pos[i * 3 + 1]; f[o + 2] = this.pos[i * 3 + 2]; f[o + 3] = this.uv[i * 2]; f[o + 4] = this.uv[i * 2 + 1];
      for (let k = 0; k < 4; k++) i8[b + 20 + k] = Math.round(this.nrm[i * 4 + k] * 127);
      for (let k = 0; k < 3; k++) u8[b + 24 + k] = clamp(Math.round(this.col[i * 4 + k] * 255), 0, 255);
      u8[b + 27] = this.col[i * 4 + 3];
    }
    return { buf, count: n };
  }
}

/** The line a level runs along. Play happens in flat (s along, x across, y up); this bends it into the world. */
class Path {
  /** turns: [[s, heading in degrees], ...]; hills: [[s, height], ...]. Both are eased between points. */
  constructor(len, turns = [[0, 0]], hills = [[0, 0]]) {
    this.len = len; this.step = .5; this.from = -40;
    const n = Math.ceil((len + 120) / this.step) + 2;
    this.px = new Float32Array(n); this.pz = new Float32Array(n); this.ph = new Float32Array(n); this.py = new Float32Array(n);
    const at = (list, s) => {
      if (s <= list[0][0]) return list[0][1];
      for (let i = 0; i + 1 < list.length; i++) if (s < list[i + 1][0]) return lerp(list[i][1], list[i + 1][1], smooth((s - list[i][0]) / (list[i + 1][0] - list[i][0])));
      return list[list.length - 1][1];
    };
    let x = 0, z = 0;
    for (let i = 0; i < n; i++) {
      const s = this.from + i * this.step, h = at(turns, s) * Math.PI / 180;
      this.px[i] = x; this.pz[i] = z; this.ph[i] = h; this.py[i] = at(hills, s);
      x += Math.sin(h) * this.step; z -= Math.cos(h) * this.step;
    }
    this.n = n;
  }
  /** World position and heading of a flat point. */
  at(s, x, y, out = {}) {
    const f = clamp((s - this.from) / this.step, 0, this.n - 2), i = f | 0, t = f - i, over = (s - this.from) / this.step - f;
    const h = lerp(this.ph[i], this.ph[i + 1], t);
    out.h = h;
    out.x = lerp(this.px[i], this.px[i + 1], t) + Math.cos(h) * x + Math.sin(h) * over * this.step;
    out.z = lerp(this.pz[i], this.pz[i + 1], t) + Math.sin(h) * x - Math.cos(h) * over * this.step;
    out.y = y + lerp(this.py[i], this.py[i + 1], t);
    return out;
  }
}
