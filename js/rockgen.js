import { rand, smooth } from './world.js';
// v42 从 zone2.js 挪出来：只算数组、不碰 THREE，主线程和 Web Worker（rockworker.js）都能用。算法与 v37 一字未改。
// v37 嶙峋石（Yang：石头不要近乎规整的形状，要原画那种嶙峋、风化的样子）。照原画 1265、1264 的石青石：
// 一块石头是两三团高矮不一的方块挤在一起——主块在后，一侧常耸起一截石笋似的高头，矮块探在前面、侧面；
// 主块腰上一道坎（上半往里收，下半挑出来），顶上一两道竖裂缝劈下来，脚下随石形一圈不齐的矮石台。
// 用距离场拼：各块是倒圆角的斜顶方块，平滑并起来（交接处留一道折，后处理勾得出线），再整体扭一扭、
// 面上起伏一点，用 surface nets 取面。法线取距离场梯度；aO 取距离场遮蔽（缝里、块与块的夹角里记得深，着色压墨、透赭）。
// 原点在底面中心，高约 1，半径约 1，本地 +z 朝镜头。res：每边的格数（大石 22，碎石 14）
const h3 = (x, y, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) + Math.imul(s, 1442695041)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
function vn3(x, y, z, s) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const L = (a, b, t) => a + (b - a) * t;
  return L(L(L(h3(xi, yi, zi, s), h3(xi + 1, yi, zi, s), u), L(h3(xi, yi + 1, zi, s), h3(xi + 1, yi + 1, zi, s), u), v),
    L(L(h3(xi, yi, zi + 1, s), h3(xi + 1, yi, zi + 1, s), u), L(h3(xi, yi + 1, zi + 1, s), h3(xi + 1, yi + 1, zi + 1, s), u), v), w);
}
export function craggyRockArrays(seed, { res = 22, squat = 0, smoothN = false } = {}) {
  const r = rand(seed * 7 + 13), t0n = r(), tone = t0n < 0.8 ? t0n * 0.7 : t0n < 0.93 ? 0.62 + (t0n - 0.8) * 0.4 : 0.88, ns = seed % 997 + 11; // 色调：八成石青、一成多青灰、少数灰赭
  const L = []; // 各块：中心 c[x,z]、半宽 e[x,z]、顶高 h、转角 ry、圆角 rr、顶面斜 t[x,z]、腰坎 [y, 收进]、往上收 tp
  const ry0 = (r() - 0.5) * 0.5, A = { c: [(r() - 0.5) * 0.12, -0.05 - r() * 0.08], e: [0.72 + r() * 0.16, 0.56 + r() * 0.14], h: (0.7 + r() * 0.2) * (1 - squat * 0.3), ry: ry0, rr: 0.05 + r() * 0.05, t: [(r() - 0.5) * 0.3, 0.05 + r() * 0.14], ledge: r() < 0.85 ? [0.3 + r() * 0.3, (r() < 0.6 ? 1 : -0.7) * (0.1 + r() * 0.08)] : null, tp: r() * 0.08 };
  L.push(A);
  if (r() < 0.7 - squat * 0.4) { const s = r() < 0.5 ? -1 : 1; L.push({ c: [A.c[0] + s * (0.15 + r() * 0.3), A.c[1] - 0.05 - r() * 0.1], e: [0.3 + r() * 0.16, 0.28 + r() * 0.14], h: 1, ry: ry0 + (r() - 0.5) * 0.7, rr: 0.05 + r() * 0.04, t: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.3], ledge: r() < 0.35 ? [0.75 + r() * 0.1, 0.05] : null, tp: 0.04 + r() * 0.1 }); }
  const nl = 1 + (r() < 0.65 ? 1 : 0) + (r() < 0.3 ? 1 : 0);
  for (let k = 0; k < nl; k++) {
    const a = k === 0 ? (r() - 0.5) * 1.6 : (r() < 0.5 ? -1 : 1) * (1.1 + r() * 0.9), dist = 0.38 + r() * 0.22; // 挨着主块，不散 // 第一块在前，其余在两侧
    L.push({ c: [A.c[0] + Math.sin(a) * dist * 1.1, A.c[1] + Math.cos(a) * dist * 0.75], e: [0.3 + r() * 0.2, 0.26 + r() * 0.14], h: 0.32 + r() * 0.32, ry: (r() - 0.5) * 2, rr: 0.05 + r() * 0.05, t: [(r() - 0.5) * 0.5, (r() - 0.5) * 0.4], ledge: r() < 0.25 ? [0.5 + r() * 0.2, 0.05] : null, tp: r() * 0.12 });
  }
  // 主块正面下半鼓出两三团矮石包（原画大石的下半是几团挤在一起的圆包，包与包之间一道道勾线）
  for (let k = 0, n = 2 + (r() < 0.5 ? 1 : 0); k < n; k++) {
    const u = (k + 0.5) / n - 0.5 + (r() - 0.5) * 0.18;
    L.push({ c: [A.c[0] + u * A.e[0] * 1.7, A.c[1] + A.e[1] * (0.85 + r() * 0.25)], e: [A.e[0] / n * (0.7 + r() * 0.3), 0.15 + r() * 0.1], h: A.h * (0.22 + r() * 0.3), ry: (r() - 0.5) * 0.6, rr: 0.06 + r() * 0.05, t: [(r() - 0.5) * 0.6, 0.1 + r() * 0.3], ledge: null, tp: 0.1 + r() * 0.15 });
  }
  for (const b of L) {
    b.cs = Math.cos(b.ry); b.sn = Math.sin(b.ry);
    // 斧劈似的斜切面：在块的上角斜削一刀（本地坐标里的平面），面上出一块斜的平面和一道折
    b.cut = []; for (let k = 0, n = (b === A ? 1 : 0) + (r() < 0.7 ? 1 : 0) + (r() < 0.4 ? 1 : 0); k < n; k++) {
      const a = r() * 6.28, ny = 0.45 + r() * 0.4, nh = Math.sqrt(1 - ny * ny), nx = Math.cos(a) * nh, nz = Math.sin(a) * nh;
      const px = Math.cos(a) * b.e[0] * 0.85, pz = Math.sin(a) * b.e[1] * 0.85, py = b.h * (0.75 + r() * 0.2);
      b.cut.push([nx, ny, nz, -(nx * px + ny * py + nz * pz)]);
    }
  }
  const cracks = []; // 竖裂缝：过顶上一点的竖面，往下劈到 y0，缝口宽 w
  for (let k = 0, n = (r() < 0.85 ? 1 : 0) + (r() < 0.45 ? 1 : 0); k < n; k++) {
    const a = (r() - 0.5) * 1.1 + (r() < 0.2 ? Math.PI / 2 : 0); // 多半是前后走向的缝，正面看是一道竖线
    cracks.push({ p: [A.c[0] + (r() - 0.5) * A.e[0] * 0.7, A.c[1] + (r() - 0.5) * 0.3], n: [Math.cos(a), Math.sin(a)], y0: 0.25 + r() * 0.35, w: 0.035 + r() * 0.03 });
  }
  const footH = 0.07 + r() * 0.08, footX = 0.02 + r() * 0.05;
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const box2 = (b, x, z) => { // 块在 xz 上的圆角矩形距离（本地坐标）
    const dx = x - b.c[0], dz = z - b.c[1], lx = dx * b.cs + dz * b.sn, lz = -dx * b.sn + dz * b.cs;
    return [lx, lz];
  };
  const lobe = (b, x, y, z) => {
    const [lx, lz] = box2(b, x, z);
    const top = b.h + b.t[0] * lx + b.t[1] * lz, yy = Math.min(1, Math.max(0, y / b.h));
    let k = 1 - b.tp * yy; if (b.ledge) k -= b.ledge[1] * smooth(b.ledge[0] - 0.03, b.ledge[0] + 0.03, yy);
    const ex = b.e[0] * k, ez = b.e[1] * k, rr = b.rr;
    const qx = Math.abs(lx) - ex + rr, qz = Math.abs(lz) - ez + rr, qy = Math.max(y - top + rr, -0.3 - y);
    const mx = Math.max(qx, 0), my = Math.max(qy, 0), mz = Math.max(qz, 0);
    let d = Math.hypot(mx, my, mz) + Math.min(Math.max(qx, qy, qz), 0) - rr;
    for (const c of b.cut) d = Math.max(d, c[0] * lx + c[1] * y + c[2] * lz + c[3]);
    return d;
  };
  const sdf = (x0, y0, z0) => {
    let d0 = Infinity; for (const b of L) d0 = Math.min(d0, lobe(b, x0, y0, z0)); // 离石面远的格点不必算扭曲（省时）
    if (d0 > 0.3) return Math.max(d0 - 0.12, -0.12 - y0);
    // 整体扭一扭：轮廓不直、面上微起伏
    const x = x0 + 0.09 * (vn3(x0 * 2.1, y0 * 1.6, z0 * 2.1, ns) - 0.5), z = z0 + 0.09 * (vn3(x0 * 2.1 + 7, y0 * 1.6, z0 * 2.1, ns) - 0.5), y = y0 + 0.05 * (vn3(x0 * 1.8, y0 * 1.8 + 3, z0 * 1.8, ns) - 0.5);
    let d = Infinity, f2 = Infinity;
    for (const b of L) {
      let db = lobe(b, x, y, z);
      if (b === A) for (const c of cracks) { // 裂缝只劈主块（劈到石笋、矮块上会剩一片薄刺）；缝面也扭一点
        const s = Math.abs((x - c.p[0]) * c.n[0] + (z - c.p[1]) * c.n[1] + 0.05 * (vn3(x * 3, y * 3, z * 3, ns + 2) - 0.5)) - c.w * smooth(c.y0, c.y0 + 0.25, y);
        if (y > c.y0) db = Math.max(db, -s);
      }
      d = d === Infinity ? db : smin(d, db, 0.035);
      const [lx, lz] = box2(b, x, z); f2 = Math.min(f2, Math.hypot(Math.max(Math.abs(lx) - b.e[0], 0), Math.max(Math.abs(lz) - b.e[1], 0)));
    }
    // 脚下的矮石台：随石形外扩一圈，宽窄不齐
    if (y < footH * 1.3 + 0.1) { // 高处够不着石台，省掉
      const fx = footX * (2.2 * vn3(x0 * 2.6, 0, z0 * 2.6, ns + 5) - 0.4);
      d = smin(d, Math.max(f2 - fx, y - footH * (0.7 + 0.6 * vn3(x0 * 3, 1, z0 * 3, ns + 9)), -0.3 - y), 0.05);
    }
    d += 0.025 * (vn3(x0 * 4.3, y0 * 4.3, z0 * 4.3, ns + 4) - 0.5); // 风化起伏
    return Math.max(d, -0.12 - y0);
  };
  // —— surface nets ——
  const X0 = -1.45, X1 = 1.45, Y0 = -0.25, Y1 = 1.25, nx = res, nz = res, ny = Math.max(6, Math.round(res * (Y1 - Y0) / (X1 - X0)));
  const dx = (X1 - X0) / nx, dy = (Y1 - Y0) / ny, dz = dx, sx = nx + 1, sy = ny + 1;
  const F = new Float32Array(sx * sy * (nz + 1));
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) F[(k * sy + j) * sx + i] = sdf(X0 + i * dx, Y0 + j * dy, X0 + k * dz);
  const V = [], G = [], cell = new Int32Array(nx * ny * nz).fill(-1);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { cv[c] = F[((k + (c >> 2)) * sy + j + ((c >> 1) & 1)) * sx + i + (c & 1)]; if (cv[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let px = 0, py = 0, pz = 0, m = 0;
    for (const [a, b] of E) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++;
    }
    cell[(k * ny + j) * nx + i] = V.length / 3;
    { // 梯度取本格八角的三线性导数（省掉每个顶点再算四次距离场）
      const u = px / m, w2 = py / m, t = pz / m;
      G.push(((1 - w2) * (1 - t) * (cv[1] - cv[0]) + w2 * (1 - t) * (cv[3] - cv[2]) + (1 - w2) * t * (cv[5] - cv[4]) + w2 * t * (cv[7] - cv[6])) / dx,
        ((1 - u) * (1 - t) * (cv[2] - cv[0]) + u * (1 - t) * (cv[3] - cv[1]) + (1 - u) * t * (cv[6] - cv[4]) + u * t * (cv[7] - cv[5])) / dy,
        ((1 - u) * (1 - w2) * (cv[4] - cv[0]) + u * (1 - w2) * (cv[5] - cv[1]) + (1 - u) * w2 * (cv[6] - cv[2]) + u * w2 * (cv[7] - cv[3])) / dz);
    }
    V.push(X0 + (i + px / m) * dx, Y0 + (j + py / m) * dy, X0 + (k + pz / m) * dz);
  }
  const Q = [];
  const C = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : cell[(k * ny + j) * nx + i]);
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const f0 = F[(k * sy + j) * sx + i];
    if (i < nx) { const f1 = F[(k * sy + j) * sx + i + 1]; if ((f0 < 0) !== (f1 < 0)) { const q = [C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k)]; if (q.every((v) => v >= 0)) Q.push(f0 < 0 ? q : q.slice().reverse()); } }
    if (j < ny) { const f1 = F[(k * sy + j + 1) * sx + i]; if ((f0 < 0) !== (f1 < 0)) { const q = [C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1)]; if (q.every((v) => v >= 0)) Q.push(f0 < 0 ? q : q.slice().reverse()); } }
    if (k < nz) { const f1 = F[((k + 1) * sy + j) * sx + i]; if ((f0 < 0) !== (f1 < 0)) { const q = [C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k)]; if (q.every((v) => v >= 0)) Q.push(f0 < 0 ? q : q.slice().reverse()); } }
  }
  // 每个顶点：梯度法线、距离场遮蔽
  const nv = V.length / 3, N = new Float32Array(nv * 3), O = new Float32Array(nv), e = dx * 0.5;
  for (let v = 0; v < nv; v++) {
    const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2];
    let gx = G[v * 3], gy = G[v * 3 + 1], gz = G[v * 3 + 2]; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    N[v * 3] = gx; N[v * 3 + 1] = gy; N[v * 3 + 2] = gz;
    let occ = 0; for (let s = 1; s <= 3; s++) { const hh = 0.07 * s; occ += (hh - Math.max(sdf(x + gx * hh, y + gy * hh, z + gz * hh), 0)) / (1 << s); }
    O[v] = Math.min(1, Math.max(0, occ * 11 - 0.12));
  }
  // 遮蔽沿网格邻点抹两遍：缝里是一片晕开的深色，不是一块块斑
  { const nb = Array.from({ length: nv }, () => []);
    for (const q of Q) for (let i = 0; i < 4; i++) { nb[q[i]].push(q[(i + 1) % 4], q[(i + 3) % 4]); }
    for (let it = 0; it < 1; it++) { const O2 = O.slice(); for (let v = 0; v < nv; v++) { let a = O[v] * 2, n = 2; for (const u of nb[v]) { a += O[u]; n++; } O2[v] = a / n; } O.set(O2); }
    // 法线也和邻点平均一遍（格内导数是一格一个值，不抹会看出网格）
    const N2 = N.slice(); for (let v = 0; v < nv && smoothN; v++) { let ax = N[v * 3] * 2, ay = N[v * 3 + 1] * 2, az = N[v * 3 + 2] * 2; for (const u of nb[v]) { ax += N[u * 3]; ay += N[u * 3 + 1]; az += N[u * 3 + 2]; } const l = Math.hypot(ax, ay, az) || 1; N2[v * 3] = ax / l; N2[v * 3 + 1] = ay / l; N2[v * 3 + 2] = az / l; } N.set(N2); }
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, maxY = 0;
  for (let v = 0; v < nv; v++) { x0 = Math.min(x0, V[v * 3]); x1 = Math.max(x1, V[v * 3]); z0 = Math.min(z0, V[v * 3 + 2]); z1 = Math.max(z1, V[v * 3 + 2]); maxY = Math.max(maxY, V[v * 3 + 1]); }
  // 外框居中，x、z 各自撑满（宽 ±1.12、深 ±1，和旧圆角方块一样大），高 1.05
  const ox = (x0 + x1) / 2, oz = (z0 + z1) / 2, mxX = (x1 - x0) / 2 / 1.12, mxZ = (z1 - z0) / 2; maxY /= 1.05;
  const out = [], nrm = [], aH = [], aO = [];
  const put = (v) => { const ny2 = N[v * 3 + 1] * maxY, nx2 = N[v * 3] * mxX, nz2 = N[v * 3 + 2] * mxZ, l = Math.hypot(nx2, ny2, nz2) || 1; out.push((V[v * 3] - ox) / mxX, V[v * 3 + 1] / maxY, (V[v * 3 + 2] - oz) / mxZ); nrm.push(nx2 / l, ny2 / l, nz2 / l); aH.push(Math.max(0, V[v * 3 + 1] / maxY)); aO.push(Math.max(O[v], 0.55 * smooth(0.1, -0.06, V[v * 3 + 1]))); };
  for (const [a, b, c, d] of Q) {
    // 沿短对角线切成两个三角
    const d1 = Math.hypot(V[a * 3] - V[c * 3], V[a * 3 + 1] - V[c * 3 + 1], V[a * 3 + 2] - V[c * 3 + 2]), d2 = Math.hypot(V[b * 3] - V[d * 3], V[b * 3 + 1] - V[d * 3 + 1], V[b * 3 + 2] - V[d * 3 + 2]);
    const T2 = d1 <= d2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
    for (const [p0, p1, p2] of T2) { // 绕向按梯度法线定：朝外
      const ux = V[p1 * 3] - V[p0 * 3], uy = V[p1 * 3 + 1] - V[p0 * 3 + 1], uz = V[p1 * 3 + 2] - V[p0 * 3 + 2], wx = V[p2 * 3] - V[p0 * 3], wy = V[p2 * 3 + 1] - V[p0 * 3 + 1], wz = V[p2 * 3 + 2] - V[p0 * 3 + 2];
      const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
      if (fx * (N[p0 * 3] + N[p1 * 3] + N[p2 * 3]) + fy * (N[p0 * 3 + 1] + N[p1 * 3 + 1] + N[p2 * 3 + 1]) + fz * (N[p0 * 3 + 2] + N[p1 * 3 + 2] + N[p2 * 3 + 2]) >= 0) { put(p0); put(p1); put(p2); } else { put(p0); put(p2); put(p1); }
    }
  }
  return { position: new Float32Array(out), normal: new Float32Array(nrm), aH: new Float32Array(aH), aM: new Float32Array(aH.length).fill(tone), aO: new Float32Array(aO) };
}

// v47 大块山石（水犀洞双头峰、四陽洞洞后的大石台等）：直接给世界坐标里的距离场 sdf(x, y, z)，在盒子 B=[x0,x1,y0,y1,z0,z1] 里
// 以 cell 米一格用 surface nets 取面（同嶙峋石）。aH 取 (y − hy[0]) / (hy[1] − hy[0])；aM 取 tone（数或 (x,y,z)=>数）；aO 取距离场遮蔽（occ 米一步）
// field(n, fill)：取格点距离场的数组（默认现场算；要预存可以换成 bakedArray）。遮蔽按格点场三线性取值，不再调 sdf
export function sdfArrays(sdf, B, cell, { hy = [B[2], B[3]], tone = 0.78, occ = 0.35, smoothN = true, coarse = 0, field = (n, fill) => { const a = new Float32Array(n); fill(a); return a; } } = {}) {
  const [X0, X1, Y0, Y1, Z0, Z1] = B, nx = Math.max(2, Math.round((X1 - X0) / cell)), ny = Math.max(2, Math.round((Y1 - Y0) / cell)), nz = Math.max(2, Math.round((Z1 - Z0) / cell));
  const dx = (X1 - X0) / nx, dy = (Y1 - Y0) / ny, dz = (Z1 - Z0) / nz, sx = nx + 1, sy = ny + 1;
  const F = field(sx * sy * (nz + 1), (F) => {
    if (!coarse) { for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) F[(k * sy + j) * sx + i] = sdf(X0 + i * dx, Y0 + j * dy, Z0 + k * dz); return; }
    // v64 先隔 coarse 格取一遍粗场，离石面远（粗场插值的绝对值 > band）的细格点直接用插值，只在石面附近细算（大盒子省一大半）
    const s = coarse, cx = Math.ceil(nx / s) + 1, cy = Math.ceil(ny / s) + 1, cz = Math.ceil(nz / s) + 1, Cg = new Float32Array(cx * cy * cz);
    for (let k = 0; k < cz; k++) for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) Cg[(k * cy + j) * cx + i] = sdf(X0 + i * s * dx, Y0 + j * s * dy, Z0 + k * s * dz);
    const band = s * Math.max(dx, dy, dz) * 0.75 + 1.1; // 粗场插值的误差（锐角处约半个粗格）+ 取面、法线要用的一圈
    for (let k = 0; k <= nz; k++) { const fk = k / s, k0 = Math.min(cz - 2, Math.floor(fk)), w = fk - k0;
      for (let j = 0; j <= ny; j++) { const fj = j / s, j0 = Math.min(cy - 2, Math.floor(fj)), v = fj - j0;
        for (let i = 0; i <= nx; i++) { const fi = i / s, i0 = Math.min(cx - 2, Math.floor(fi)), u = fi - i0, I = (a, b, c) => Cg[((k0 + c) * cy + j0 + b) * cx + i0 + a];
          const c00 = I(0, 0, 0) + (I(1, 0, 0) - I(0, 0, 0)) * u, c10 = I(0, 1, 0) + (I(1, 1, 0) - I(0, 1, 0)) * u, c01 = I(0, 0, 1) + (I(1, 0, 1) - I(0, 0, 1)) * u, c11 = I(0, 1, 1) + (I(1, 1, 1) - I(0, 1, 1)) * u;
          const e = (c00 + (c10 - c00) * v) * (1 - w) + (c01 + (c11 - c01) * v) * w;
          F[(k * sy + j) * sx + i] = Math.abs(e) > band ? e : sdf(X0 + i * dx, Y0 + j * dy, Z0 + k * dz);
        } } }
  });
  const at = (x, y, z) => { // 格点场三线性取值（盒外取边上的值）
    const fi = Math.min(nx - 1e-4, Math.max(0, (x - X0) / dx)), fj = Math.min(ny - 1e-4, Math.max(0, (y - Y0) / dy)), fk = Math.min(nz - 1e-4, Math.max(0, (z - Z0) / dz));
    const i = Math.floor(fi), j = Math.floor(fj), k = Math.floor(fk), u = fi - i, v = fj - j, w = fk - k, I = (a, b, c) => F[((k + c) * sy + j + b) * sx + i + a];
    const L = (a, b, t) => a + (b - a) * t;
    return L(L(L(I(0, 0, 0), I(1, 0, 0), u), L(I(0, 1, 0), I(1, 1, 0), u), v), L(L(I(0, 0, 1), I(1, 0, 1), u), L(I(0, 1, 1), I(1, 1, 1), u), v), w);
  };
  const V = [], G = [], cell2 = new Int32Array(nx * ny * nz).fill(-1);
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let neg = 0;
    for (let c = 0; c < 8; c++) { cv[c] = F[((k + (c >> 2)) * sy + j + ((c >> 1) & 1)) * sx + i + (c & 1)]; if (cv[c] < 0) neg++; }
    if (neg === 0 || neg === 8) continue;
    let px = 0, py = 0, pz = 0, m = 0;
    for (const [a, b] of E) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      px += (a & 1) + ((b & 1) - (a & 1)) * t; py += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++;
    }
    cell2[(k * ny + j) * nx + i] = V.length / 3;
    const u = px / m, w2 = py / m, t = pz / m;
    G.push(((1 - w2) * (1 - t) * (cv[1] - cv[0]) + w2 * (1 - t) * (cv[3] - cv[2]) + (1 - w2) * t * (cv[5] - cv[4]) + w2 * t * (cv[7] - cv[6])) / dx,
      ((1 - u) * (1 - t) * (cv[2] - cv[0]) + u * (1 - t) * (cv[3] - cv[1]) + (1 - u) * t * (cv[6] - cv[4]) + u * t * (cv[7] - cv[5])) / dy,
      ((1 - u) * (1 - w2) * (cv[4] - cv[0]) + u * (1 - w2) * (cv[5] - cv[1]) + (1 - u) * w2 * (cv[6] - cv[2]) + u * w2 * (cv[7] - cv[3])) / dz);
    V.push(X0 + (i + u) * dx, Y0 + (j + w2) * dy, Z0 + (k + t) * dz);
  }
  const Q = [], C = (i, j, k) => (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz ? -1 : cell2[(k * ny + j) * nx + i]);
  for (let k = 0; k <= nz; k++) for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const f0 = F[(k * sy + j) * sx + i];
    if (i < nx) { const f1 = F[(k * sy + j) * sx + i + 1]; if ((f0 < 0) !== (f1 < 0)) { const q = [C(i, j - 1, k - 1), C(i, j, k - 1), C(i, j, k), C(i, j - 1, k)]; if (q.every((v) => v >= 0)) Q.push(f0 < 0 ? q : q.slice().reverse()); } }
    if (j < ny) { const f1 = F[(k * sy + j + 1) * sx + i]; if ((f0 < 0) !== (f1 < 0)) { const q = [C(i - 1, j, k - 1), C(i - 1, j, k), C(i, j, k), C(i, j, k - 1)]; if (q.every((v) => v >= 0)) Q.push(f0 < 0 ? q : q.slice().reverse()); } }
    if (k < nz) { const f1 = F[((k + 1) * sy + j) * sx + i]; if ((f0 < 0) !== (f1 < 0)) { const q = [C(i - 1, j - 1, k), C(i, j - 1, k), C(i, j, k), C(i - 1, j, k)]; if (q.every((v) => v >= 0)) Q.push(f0 < 0 ? q : q.slice().reverse()); } }
  }
  const nv = V.length / 3, N = new Float32Array(nv * 3), O = new Float32Array(nv);
  for (let v = 0; v < nv; v++) {
    const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2];
    let gx = G[v * 3], gy = G[v * 3 + 1], gz = G[v * 3 + 2]; const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl;
    N[v * 3] = gx; N[v * 3 + 1] = gy; N[v * 3 + 2] = gz;
    let o = 0; for (let s = 1; s <= 3; s++) { const hh = occ * s; o += (hh - Math.max(at(x + gx * hh, y + gy * hh, z + gz * hh), 0)) / hh / (1 << s); }
    O[v] = Math.min(1, Math.max(0, o * 1.6 - 0.1));
  }
  { const nb = Array.from({ length: nv }, () => []);
    for (const q of Q) for (let i = 0; i < 4; i++) nb[q[i]].push(q[(i + 1) % 4], q[(i + 3) % 4]);
    const O2 = O.slice(); for (let v = 0; v < nv; v++) { let a = O[v] * 2, n = 2; for (const u of nb[v]) { a += O[u]; n++; } O2[v] = a / n; } O.set(O2);
    if (smoothN) { const N2 = N.slice(); for (let v = 0; v < nv; v++) { let ax = N[v * 3] * 2, ay = N[v * 3 + 1] * 2, az = N[v * 3 + 2] * 2; for (const u of nb[v]) { ax += N[u * 3]; ay += N[u * 3 + 1]; az += N[u * 3 + 2]; } const l = Math.hypot(ax, ay, az) || 1; N2[v * 3] = ax / l; N2[v * 3 + 1] = ay / l; N2[v * 3 + 2] = az / l; } N.set(N2); } } // v64 smoothN:false 留住石面的棱角（石柱）
  const out = [], nrm = [], aH = [], aM = [], aO = [], tf = typeof tone === 'function' ? tone : () => tone;
  const put = (v) => { const x = V[v * 3], y = V[v * 3 + 1], z = V[v * 3 + 2]; out.push(x, y, z); nrm.push(N[v * 3], N[v * 3 + 1], N[v * 3 + 2]); aH.push(Math.min(1, Math.max(0, (y - hy[0]) / (hy[1] - hy[0])))); aM.push(tf(x, y, z)); aO.push(O[v]); };
  for (const [a, b, c, d] of Q) {
    const d1 = Math.hypot(V[a * 3] - V[c * 3], V[a * 3 + 1] - V[c * 3 + 1], V[a * 3 + 2] - V[c * 3 + 2]), d2 = Math.hypot(V[b * 3] - V[d * 3], V[b * 3 + 1] - V[d * 3 + 1], V[b * 3 + 2] - V[d * 3 + 2]);
    const T2 = d1 <= d2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
    for (const [p0, p1, p2] of T2) {
      const ux = V[p1 * 3] - V[p0 * 3], uy = V[p1 * 3 + 1] - V[p0 * 3 + 1], uz = V[p1 * 3 + 2] - V[p0 * 3 + 2], wx = V[p2 * 3] - V[p0 * 3], wy = V[p2 * 3 + 1] - V[p0 * 3 + 1], wz = V[p2 * 3 + 2] - V[p0 * 3 + 2];
      const fx = uy * wz - uz * wy, fy = uz * wx - ux * wz, fz = ux * wy - uy * wx;
      if (fx * (N[p0 * 3] + N[p1 * 3] + N[p2 * 3]) + fy * (N[p0 * 3 + 1] + N[p1 * 3 + 1] + N[p2 * 3 + 1]) + fz * (N[p0 * 3 + 2] + N[p1 * 3 + 2] + N[p2 * 3 + 2]) >= 0) { put(p0); put(p1); put(p2); } else { put(p0); put(p2); put(p1); }
    }
  }
  return { position: new Float32Array(out), normal: new Float32Array(nrm), aH: new Float32Array(aH), aM: new Float32Array(aM), aO: new Float32Array(aO) };
}
export { vn3 };

// v63 石柱（二姑峰、芙蓉城）。原来是 spireGeometry 的细长圆锥、顶上收成针尖，远看像一把竹笋（Yang）。
// 照原画 1263：石柱是宽厚的石青巨柱，截面近乎圆角的方块（有一面宽、一面窄），顶收成歪着的圆头，身上几刀斧劈的斜面、几道竖沟，
// 脚下外撇，腰上一两道坎；大柱旁边挤着几根矮些的小柱，顶面高低错落。
// 一根柱 c：{ x, z, y0 脚, top 顶, r 半径, asp 宽窄比, ry 宽面朝向, lean:[lx, lz] 顶部偏出（按高度平方）, flare 脚撇, taper 往上收,
//   cap 圆头高/r, ledges:[[t, 收进]] 腰坎, cuts 斧劈斜面几刀（cf+cr 削面离轴几成，cmin 最深削到几成）, side 柱身石包几个, lumps 圆头小包几个,
//   bulge 腰身一鼓一收, sub 旁边挤几根小柱, rough 石面起伏（米）}。
// 也可以是一团椭球 { ell:[cx, cy, cz, rx, ry, rz] }（二姑峰的“头”“肩”）。各柱按 kU 平滑并起来，交接处留一道竖缝。
export function pillarSdf(cols, seed = 1, { kU = 1.6 } = {}) {
  const C = [];
  cols.forEach((c0, i) => {
    const r = rand(seed * 31 + i * 7 + 3);
    if (c0.ell) { C.push(c0); return; }
    if (c0.loft) { C.push(mkLoft(c0, seed * 13 + i * 5)); return; }
    const mk = (c, sd) => {
      const o = { flare: 0.3, taper: 0.14, cap: 0.6, asp: 1.3, ry: r() * 6.28, k: 3 + Math.floor(r() * 3), a: 0.04 + r() * 0.04, ph: r() * 6.28,
        bulge: 0.07, bph: r() * 6.28, tw: (r() - 0.5) * 1.4, ledges: [], lean: [0, 0], cuts: 3, s: sd, ...c };
      o.H = o.top - o.y0; o.rough ??= Math.min(1.4, o.r * 0.17);
      o.cs = Math.cos(o.ry); o.sn = Math.sin(o.ry); o.ax = o.r * Math.sqrt(o.asp); o.az = o.r / Math.sqrt(o.asp);
      o.LL = Math.hypot(...o.lean); o.RX = o.ax * (1 + o.flare) * (1.15 + o.a + o.bulge + (o.head || 0)); // 外包半径（早退、下界用）
      // 斧劈：柱身一侧削平一面，削面在某个高度斜斜地往里退一截（一道斜坎），上头那段整面缩进去；削面跟着柱轴和收分走
      o.P = []; for (let k = 0; k < o.cuts; k++) o.P.push([r() * 6.28, (o.cf ?? 0.8) + r() * (o.cr ?? 0.14), 0.25 + r() * 0.6, 0.6 + r() * 0.5, Math.min(2.2, o.r * (0.12 + r() * 0.1))]); // [方向, 削面离轴/半宽, 斜坎高度 t, 斜率, 斜坎半高（米）]：退进去 2×斜率×半高
      { const a = r() * 6.28, sl = (o.tilt ?? 0.3) * (0.8 + r() * 0.5); o.T = [Math.cos(a) * sl, Math.sin(a) * sl]; } // 顶面歪着：圆头上削一刀斜面
      o.SL = []; for (let k = 0; k < (o.side ?? 0); k++) { const a = r() * 6.28, tt = 0.12 + r() * 0.72; o.SL.push([a, tt, o.r * (0.3 + r() * 0.2) * (1 - o.taper * tt), 1.4 + r() * 0.8]); } // 柱身上鼓出的石包（原画石柱的轮廓一鼓一收，不是直筒）
      o.L = []; for (let k = 0; k < (o.lumps ?? 0); k++) { const a = r() * 6.28, f = 0.35 + r() * 0.35; o.L.push([a, f, o.r * (0.3 + r() * 0.2) * (1 - o.taper), r()]); } // 圆头边上鼓起的几个小包（顶上高低不平，像花瓣）
      // v64 竖裂缝：从柱顶往下劈的几道 V 形深缝（原画石峰上一道道竖的石缝，顶上分成几瓣）[方向, 起裂高度 t, 深（截面的几成）, 缝口半宽（米）]
      o.G = []; for (let k = 0; k < (o.grooves ?? 0); k++) o.G.push([r() * 6.28, 0.25 + r() * 0.4, 0.2 + r() * 0.18, 0.25 + r() * 0.3]);
      return o;
    };
    const m = mk(c0, c0.s ?? seed * 13 + i * 5); C.push(m);
    for (let k = 0; k < (c0.sub ?? 0); k++) { // 旁边挤着的小柱：矮一截、细一些、略往外倾
      const a = m.ry + (k + 0.3 + r() * 0.4) * 6.28 / c0.sub, d = m.r * (0.55 + r() * 0.25), h = m.H * (0.55 + r() * 0.3);
      C.push(mk({ x: m.x + Math.cos(a) * d, z: m.z + Math.sin(a) * d, y0: m.y0, top: m.y0 + h, r: m.r * (0.42 + r() * 0.18), lean: [m.lean[0] + Math.cos(a) * 0.03, m.lean[1] + Math.sin(a) * 0.03],
        ledges: r() < 0.5 ? [[0.4 + r() * 0.3, 0.08]] : [], cap: 0.5 + r() * 0.3, kU: 0.7, flare: 0.2, lumps: r() < 0.5 ? 1 : 0, head: r() < 0.4 ? 0.08 : 0, side: 1 + Math.floor(r() * 2) }, m.s * 7 + k + 1));
    }
  });
  const sm = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const hy2 = (a, b) => Math.sqrt(a * a + b * b), hy3 = (a, b, c) => Math.sqrt(a * a + b * b + c * c); // Math.hypot 在热路径上很慢
  const one = (c, x, y, z) => {
    if (c.ell) { const [cx, cy, cz, rx, ry, rz] = c.ell; return (hy3((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * Math.min(rx, ry, rz); }
    if (c.lo) return oneLoft(c, x, y, z);
    { const ex = x - c.x, ez = z - c.z, far = Math.sqrt(ex * ex + ez * ez) - c.RX - c.LL * c.H - 1.5; if (far > 3) return far; } // 离柱远的格点不细算（省时）
    if (y > c.top + 3) return y - c.top;
    const capH = c.r * c.cap, yc = c.top - capH, t = Math.min(1, Math.max(0, (Math.min(y, yc) - c.y0) / c.H));
    const ox = c.x + c.lean[0] * t * t * c.H, oz = c.z + c.lean[1] * t * t * c.H;
    const dx = x - ox, dz = z - oz, lx = dx * c.cs + dz * c.sn, lz = -dx * c.sn + dz * c.cs;
    let k = (1 + c.flare * Math.pow(1 - t, 3)) * (1 - c.taper * t) * (1 + c.bulge * Math.sin(t * 6.5 + c.bph));
    for (const [lt, li] of c.ledges) k *= 1 - li * smooth(lt - 0.015, lt + 0.015, t) + li * 0.6 * smooth(lt - 0.09, lt - 0.02, t) * (1 - smooth(lt - 0.02, lt, t)); // 坎下先鼓出一点再收进去
    if (c.head) k *= 1 + c.head * smooth(0.55, 0.85, t); // 头比腰宽一点
    k *= 1 + c.a * Math.cos(c.k * Math.atan2(lz, lx) + c.ph + t * c.tw);
    const ax = c.ax * k, az = c.az * k, u = Math.abs(lx) / ax, v = Math.abs(lz) / az, q = Math.cbrt(u * u * u + v * v * v); // 截面：圆角方块
    const m = Math.min(ax, az);
    let d = y < yc ? (q - 1) * m : (hy2(q, (y - yc) / capH) - 1) * Math.min(m, capH); // 顶上收成圆头
    for (const [a, f, tt, sl, L] of c.P) { // 斧劈削面
      const sd = Math.cos(a) * dx + Math.sin(a) * dz, h = L;
      d = Math.max(d, (sd - Math.max(m * (c.cmin ?? 0), m * f - sl * Math.min(h, Math.max(-h, y - c.y0 - c.H * tt)))) * 0.8); // cmin：削面最深削到截面的几成（细柱头不被几刀削成笔尖）
    }
    d = Math.max(d, (y - (c.top - capH * (c.tcut ?? 0.3)) + c.T[0] * dx + c.T[1] * dz) * 0.85); // 顶面
    for (const [a, tS, dep, w] of c.G) { // 竖裂缝：越往上越深，缝口外宽里窄
      const al = Math.cos(a) * dx + Math.sin(a) * dz, pr = -Math.sin(a) * dx + Math.cos(a) * dz, inner = m * (1 - dep * smooth(tS, tS + 0.2, t + (y > yc ? (y - yc) / c.H : 0)));
      d = Math.max(d, -Math.max(Math.abs(pr) - w - Math.max(0, al - inner) * 0.4, inner - al) * 0.8);
    }
    for (const [a, tt, lr, st] of c.SL) {
      const ly = (y - c.y0 - c.H * tt) / st; if (Math.abs(ly) > lr * 1.6) continue;
      d = sm(d, hy3(x - ox - Math.cos(a) * m * 0.8, ly, z - oz - Math.sin(a) * m * 0.8) - lr, lr * 0.5);
    }
    if (y > yc - c.r) for (const [a, f, lr, q] of c.L) { // 圆头边上的小包
      const lx2 = x - ox - Math.cos(a) * m * f, lz2 = z - oz - Math.sin(a) * m * f, ly = y - (yc + capH * (0.1 + q * 0.4));
      d = sm(d, (hy3(lx2, ly * 0.8, lz2) - lr) * 0.9, lr * 0.6);
    }
    if (Math.abs(d) < 2.5 && c.rough > 0) d += c.rough * ((vn3(x * 0.2, y * 0.05, z * 0.2, c.s) - 0.5) * 1.3 + (vn3(x * 0.55, y * 0.14, z * 0.55, c.s + 1) - 0.5) * 0.6); // 顺柱身竖拉长的起伏（竖皴的底子）
    if (c.fine && Math.abs(d) < 1.5) d += c.fine * (vn3(x * 1.2, y * 0.3, z * 1.2, c.s + 2) - 0.5); // v64 细的竖棱（网格密了才看得出）
    return d;
  };
  // v65 放样的峰（c.loft）：照原画轮廓逐行放样。原画上一行（同一高度）峰的左右沿 sL、sR 是对照镜头横向的米数，
  // 截面是以左右沿为宽、宽×kd 为厚的超椭圆（n 越大越方），所以从对照镜头看过去，峰的外轮廓和原画那一块重合；从侧面看是浑圆的一座峰。
  // 身上再刻：竖裂缝 G [截面方向, 起裂高度 t, 深（截面几成）, 缝口半宽]、石包 Lp [方向, 高度 t, 半径]、横坎 Ld [高度 t, 半高, 深]、竖拉长的起伏 rough 和细竖棱 fine
  function mkLoft(c, sd) {
    const L = c.loft, o = { lo: 1, s: sd, ...c, ...L };
    o.N = L.L.length; o.ytop = L.y0 + (o.N - 1) * L.dy; o.yv ??= L.y0; o.H = o.ytop - o.yv;
    o.kd ??= 0.8; o.n ??= 2.4; o.bmin ??= 1.5; o.bmax ??= 1e9; o.dc ??= 0; o.dl ??= 0; o.fr ??= 0; o.sk ??= 0; o.rough ??= 0.4; // sk：看得见的最下一行以下，截面每往下 1 米往后退几米（脚埋进后面的坡里，不在坡前露出一截） // fr：截面往后挪几成厚，前脸贴着放样面（绿坡这种又宽又厚的，前脸往镜头鼓出来轮廓就变大了）
    o.G ??= []; o.Lp ??= []; o.Ld ??= [];
    // 外包盒（世界 xz）：下界只用来跳过远处的峰
    let s0 = 1e9, s1 = -1e9, bm = 0;
    for (let i = 0; i < o.N; i++) { s0 = Math.min(s0, L.L[i]); s1 = Math.max(s1, L.R[i]); bm = Math.max(bm, Math.min(o.bmax, Math.max(o.bmin, (L.R[i] - L.L[i]) / 2 * o.kd))); }
    const dcA = o.dc + Math.min(0, o.dl * (o.ytop - L.y0)), dcB = o.dc + Math.max(0, o.dl * (o.ytop - L.y0)) + o.fr * bm + o.sk * Math.max(0, o.yv - L.y0);
    const P = [[s0, dcA - bm], [s1, dcA - bm], [s0, dcB + bm], [s1, dcB + bm]].map(([a, b]) => [L.O[0] + a * L.r[0] + b * L.f[0], L.O[1] + a * L.r[1] + b * L.f[1]]);
    o.bx = [Math.min(...P.map((p) => p[0])), Math.max(...P.map((p) => p[0])), Math.min(...P.map((p) => p[1])), Math.max(...P.map((p) => p[1]))];
    o.e = 1 / o.n;
    // 石包的心（按那一行的左右沿、厚度放到石面上）
    o.lpm = Math.max(0, ...o.Lp.map((l) => l[2])); // 石包最大半径：外包盒、下界都要让出这么多（不然石包被盒子切平）
    o.LP = o.Lp.map(([a, t, lr, ys = 0.85]) => { const y = o.yv + t * o.H, w = rowAt(o, y), b = Math.min(o.bmax, Math.max(o.bmin, w.a * o.kd)), dc = o.dc + o.dl * (y - L.y0);
      const la = w.cx + Math.cos(a) * w.a * 0.82, de = dc + o.fr * b + Math.sin(a) * b * 0.82; return [L.O[0] + la * L.r[0] + de * L.f[0], y, L.O[1] + la * L.r[1] + de * L.f[1], lr, ys]; }); // ys：竖向压扁（>1 扁，原画一层层荷瓣似的圆包）
    return o;
  }
  function rowAt(c, y) {
    let fi = (y - c.loft.y0) / c.loft.dy; fi = fi < 0 ? 0 : fi > c.N - 1 ? c.N - 1 : fi;
    const i = Math.min(c.N - 2, Math.floor(fi)), t = fi - i, Lr = c.loft.L, Rr = c.loft.R;
    const sL = Lr[i] + (Lr[i + 1] - Lr[i]) * t, sR = Rr[i] + (Rr[i + 1] - Rr[i]) * t;
    return { a: Math.max(0.05, (sR - sL) / 2), cx: (sL + sR) / 2 };
  }
  function oneLoft(c, x, y, z) {
    if (y > c.ytop + 4) return y - c.ytop;
    const L = c.loft, ex = x - L.O[0], ez = z - L.O[1], lat = ex * L.r[0] + ez * L.r[1], dep = ex * L.f[0] + ez * L.f[1];
    const w = rowAt(c, y), a = w.a, b = Math.min(c.bmax, Math.max(c.bmin, a * c.kd));
    const lx = lat - w.cx, lz = dep - c.dc - c.dl * (y - L.y0) - c.fr * b - (y < c.yv ? c.sk * (c.yv - y) : 0), u = Math.abs(lx) / a, v = Math.abs(lz) / b, m = Math.min(a, b);
    const q = c.n === 2 ? Math.sqrt(u * u + v * v) : Math.pow(Math.pow(u, c.n) + Math.pow(v, c.n), c.e);
    let d = Math.max((q - 1) * m, y - c.ytop);
    if (d > 6 + c.lpm) return d;
    const t = Math.min(1, Math.max(0, (y - c.yv) / c.H));
    if (c.G.length) { const X = lx / a * m, Z = lz / b * m;
      for (const [ga, tS, dp, gw] of c.G) { // 竖裂缝：越往上越深，缝口外宽里窄
        const al = Math.cos(ga) * X + Math.sin(ga) * Z, pr = -Math.sin(ga) * X + Math.cos(ga) * Z, inner = m * (1 - dp * smooth(tS, tS + 0.18, t));
        d = Math.max(d, -Math.max(Math.abs(pr) - gw - Math.max(0, al - inner) * 0.45, inner - al) * 0.8);
      } }
    for (const [lt, hw, dp] of c.Ld) { // 横坎：外圈一道往里收的槽（原画天成碑上一层层的横纹、峰腰的坎）
      const yl = c.yv + lt * c.H; if (Math.abs(y - yl) > hw * 2) continue;
      const fw = lz > 0 ? Math.max(0, 1 - lz / (b * 0.6)) : 1; if (fw <= 0) continue; // v65 只刻在前脸、两侧（背面一圈横槽和背面的褶交在一起，像一张脸）
      const k = Math.max(0, (q - (1 - dp)) / dp); d += (Math.max(d, -Math.max(Math.abs(y - yl) - hw * k, (1 - dp - q) * m) * 0.7) - d) * fw;
    }
    for (const [px, py, pz, lr, ys] of c.LP) { const dx = x - px, dy = (y - py) * ys, dz = z - pz; if (Math.abs(dy) > lr * 2.2) continue; d = smU(d, Math.sqrt(dx * dx + dy * dy + dz * dz) - lr, lr * 0.55); }
    if (c.fo && Math.abs(d) < c.fo * 2 + 3) { // 绿坡上顺坡的褶和沟（一道道往下拉长的脊、沟，原画坡上的披麻）：大的一层、小的一层
      const g1 = vn3(x * 0.075, y * 0.022, z * 0.075, c.s + 5), g2 = vn3(x * 0.19, y * 0.05, z * 0.19, c.s + 6);
      d += c.fo * ((0.5 - Math.abs(g1 - 0.5) * 2) * 0.9 + (0.5 - Math.abs(g2 - 0.5) * 2) * 0.35 + (vn3(x * 0.03, y * 0.03, z * 0.03, c.s + 7) - 0.5) * 1.6);
    }
    if (c.bf && lz > 0 && Math.abs(d) < c.bf * 2 + 3) { // v65 背面（对照镜头看不见的那半边）：竖向的褶和沟，从背后、侧后看不是一堵平墙；轮廓在截面左右两头，那里不加
      const wb = Math.min(1, lz / b), g1 = vn3(x * 0.08, y * 0.013, z * 0.08, c.s + 8), g2 = vn3(x * 0.2, y * 0.035, z * 0.2, c.s + 9); // 竖着拉得很长：一道道冲沟，不成团
      d += c.bf * wb * ((0.5 - Math.abs(g1 - 0.5) * 2) * 1.0 + (0.5 - Math.abs(g2 - 0.5) * 2) * 0.45 + (vn3(x * 0.035, y * 0.012, z * 0.035, c.s + 10) - 0.5) * 1.0);
    }
    if (Math.abs(d) < 2.5 && c.rough > 0) d += c.rough * ((vn3(x * 0.2, y * 0.05, z * 0.2, c.s) - 0.5) * 1.3 + (vn3(x * 0.55, y * 0.14, z * 0.55, c.s + 1) - 0.5) * 0.6);
    if (c.fine && Math.abs(d) < 1.5) d += c.fine * (vn3(x * 1.2, y * 0.3, z * 1.2, c.s + 2) - 0.5);
    return d;
  }
  function smU(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
  // 并起来：某根柱离这点的下界已经比眼下的 d 还远出一个平滑半径，它就动不了结果，不细算（v64 网格加密后省时）
  const lb = (c, x, y, z) => {
    if (c.ell) return -1e9;
    if (c.lo) { const B = c.bx, ox = Math.max(B[0] - x, x - B[1], 0), oz = Math.max(B[2] - z, z - B[3], 0); return Math.max(Math.sqrt(ox * ox + oz * oz) * 0.5, y - c.ytop) - 2.5 - c.rough - (c.fine || 0) - (c.fo || 0) * 1.6 - (c.bf || 0) * 1.6 - c.lpm; }
    const ex = x - c.x, ez = z - c.z; return Math.max(Math.sqrt(ex * ex + ez * ez) - c.RX - c.LL * c.H - 2.5 - c.rough - (c.fine || 0), y - c.top - 1.5 - c.rough);
  };
  const f = (x, y, z) => { let d = 1e9; for (const c of C) { const k = c.kU ?? kU; if (d !== 1e9 && lb(c, x, y, z) > d + k) continue; const e = one(c, x, y, z); d = d === 1e9 ? e : sm(d, e, k); } return d; };
  // v65 石面上一点属于哪一块（取距离最小的那块的色 tn）
  f.tn = (x, y, z, dflt) => { let best = 1e9, tn = dflt; for (const c of C) { if (c.tn == null) continue; if (lb(c, x, y, z) > best) continue; const e = one(c, x, y, z); if (e < best) { best = e; tn = c.tn; } } return tn; };
  return f;
}

// v64 一簇石柱取面（主线程和 rockworker.js 共用）：cols 里每根柱可带 tn（色），格点取离它最近的那根柱的色（柱与柱一瓣瓣颜色不同）
export function pillarArrays({ cols, seed, cell, o, tone, B, sharp }) {
  const sdf = pillarSdf(cols, seed, o);
  const tf = cols.some((c) => c.tn != null) ? (x, y, z) => sdf.tn(x, y, z, tone) : tone; // v65 每块的色取石面所在的那块（原来按离柱轴最近）
  return sdfArrays(sdf, B, cell, { hy: [B[2] + 2, B[3] - 1], tone: tf, occ: Math.max(0.5, cell * 1.2), smoothN: o?.smoothN ?? !sharp, coarse: sharp ? 3 : 0 }); // v65 绿坡大而缓，法线要抹匀（不然一块块平面）
}
