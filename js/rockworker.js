// v42 Web Worker：开页面时把预存里记下的嶙峋石先在后台线程算好（主线程同时在铺地形、盖房子），算完一块送回一块
// v63 同一份脚本另开线程雕石柱（二姑峰、芙蓉城）：收到 { pil: [[序号, 柱形]…] }，一簇取完面送回一簇，最后送 { pil: -1 }
import { craggyRockArrays, pillarArrays } from './rockgen.js';
onmessage = (e) => {
  if (e.data && e.data.pil) {
    for (const [i, S] of e.data.pil) {
      const A = pillarArrays(S);
      postMessage({ pil: i, A }, Object.values(A).map((a) => a.buffer));
    }
    postMessage({ pil: -1 });
    return;
  }
  for (const [seed, res, squat] of e.data) {
    const A = craggyRockArrays(seed, { res, squat });
    postMessage({ seed, res, squat, A }, Object.values(A).map((a) => a.buffer));
  }
  postMessage(null);
};
