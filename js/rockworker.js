// v42 Web Worker：开页面时把预存里记下的嶙峋石先在后台线程算好（主线程同时在铺地形、盖房子），算完一块送回一块
// v63 同一份脚本另开一个线程雕石柱（二姑峰、芙蓉城）：收到 { pil: [柱形…] }，一簇取完面送回一簇，最后送 { pil: -1 }
import { craggyRockArrays, pillarSdf, sdfArrays } from './rockgen.js';
onmessage = (e) => {
  if (e.data && e.data.pil) {
    e.data.pil.forEach(({ cols, seed, cell, o, tone, B }, i) => {
      const A = sdfArrays(pillarSdf(cols, seed, o), B, cell, { hy: [B[2] + 2, B[3] - 1], tone, occ: Math.max(0.5, cell * 1.2) });
      postMessage({ pil: i, A }, Object.values(A).map((a) => a.buffer));
    });
    postMessage({ pil: -1 });
    return;
  }
  for (const [seed, res, squat] of e.data) {
    const A = craggyRockArrays(seed, { res, squat });
    postMessage({ seed, res, squat, A }, Object.values(A).map((a) => a.buffer));
  }
  postMessage(null);
};
