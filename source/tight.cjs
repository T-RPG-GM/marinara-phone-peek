// 브라우저가 그대로 풀 수 있는 deflate로, zlib보다 시간을 들여 더 작게 누른다. 만들 때만 쓴다.
const MAX = 258, WINDOW = 32768;
const LEN = [[3, 0], [4, 0], [5, 0], [6, 0], [7, 0], [8, 0], [9, 0], [10, 0], [11, 1], [13, 1], [15, 1], [17, 1], [19, 2], [23, 2], [27, 2], [31, 2], [35, 3], [43, 3], [51, 3], [59, 3], [67, 4], [83, 4], [99, 4], [115, 4], [131, 5], [163, 5], [195, 5], [227, 5], [258, 0]];
const DIST = [[1, 0], [2, 0], [3, 0], [4, 0]];
for (let base = 5, bits = 1; bits < 14; bits++) for (let k = 0; k < 2; k++, base += 1 << bits) DIST.push([base, bits]);
const lenOf = new Uint8Array(MAX + 1), distOf = new Uint8Array(WINDOW + 1);
LEN.forEach(([base], i) => { for (let l = base; l <= MAX; l++) lenOf[l] = i; });
DIST.forEach(([base], i) => { for (let d = base; d <= WINDOW; d++) distOf[d] = i; });

/** 글자마다 몇 비트를 쓸지 정한다(허프만). limit를 넘으면 잦기를 반으로 줄여 다시 짠다. */
function lengthsOf(freq, limit) {
  const lens = new Uint8Array(freq.length), used = [...freq.keys()].filter((i) => freq[i]);
  if (used.length < 2) { for (const i of used.length ? used : [0]) lens[i] = 1; return lens; }
  for (let f = used.map((i) => freq[i]); ; f = f.map((x) => (x >> 1) | 1)) {
    const nodes = used.map((sym, k) => ({ sym, f: f[k] })).sort((a, b) => a.f - b.f || a.sym - b.sym), made = [];
    let a = 0, b = 0;
    const next = () => (b >= made.length || (a < nodes.length && nodes[a].f <= made[b].f) ? nodes[a++] : made[b++]);
    for (let k = 1; k < nodes.length; k++) { const l = next(), r = next(); made.push({ f: l.f + r.f, l, r }); }
    let deep = 0;
    const walk = (n, d) => { if (n.l) { walk(n.l, d + 1); walk(n.r, d + 1); } else { lens[n.sym] = d; deep = Math.max(deep, d); } };
    walk(made.at(-1), 0);
    if (deep <= limit) return lens;
  }
}
/** 비트 수 목록을 되풀이 부호로 줄인다. */
function runs(lens, by16, by17, by18) {
  const out = [];
  for (let i = 0; i < lens.length;) {
    const v = lens[i];
    let n = 1;
    while (lens[i + n] === v) n++;
    i += n;
    if (!v) {
      while (by18 && n >= 11) { const k = Math.min(n, 138); out.push([18, k - 11, 7]); n -= k; }
      while (by17 && n >= 3) { const k = Math.min(n, 10); out.push([17, k - 3, 3]); n -= k; }
    } else if (by16 && n >= 4) {
      out.push([v]);
      for (n--; n >= 3;) { const k = Math.min(n, 6); out.push([16, k - 3, 2]); n -= k; }
    }
    while (n-- > 0) out.push([v]);
  }
  return out;
}
const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
/** 덩어리 앞머리: 글자와 거리의 비트 수를 적는 가장 짧은 방법. */
function headOf(lit, dist) {
  let nl = 286, nd = 30, best = null;
  while (nl > 257 && !lit[nl - 1]) nl--;
  while (nd > 1 && !dist[nd - 1]) nd--;
  const all = [...lit.subarray(0, nl), ...dist.subarray(0, nd)];
  for (let way = 0; way < 8; way++) {
    const list = runs(all, way & 1, way & 2, way & 4), freq = new Uint32Array(19);
    for (const [s] of list) freq[s]++;
    const lens = lengthsOf(freq, 7);
    let n = 19;
    while (n > 4 && !lens[ORDER[n - 1]]) n--;
    const bits = 14 + n * 3 + list.reduce((sum, [s, , more = 0]) => sum + lens[s] + more, 0);
    if (!best || bits < best.bits) best = { bits, list, lens, n, nl, nd };
  }
  return best;
}
/** 비트 수가 비슷하게 이어지면 앞머리가 짧아진다. 잦기를 조금 뭉갠 것도 견주어 본다(zopfli와 같은 생각). */
function smooth(freq) {
  const f = [...freq];
  let end = f.length;
  while (end && !f[end - 1]) end--;
  const good = new Uint8Array(end);
  for (let i = 0; i < end;) { let n = 1; while (i + n < end && f[i + n] === f[i]) n++; if (f[i] ? n >= 7 : n >= 5) good.fill(1, i, i + n); i += n; }
  let from = 0, sum = 0, limit = f[0];
  for (let i = 0; i <= end; i++) {
    if (i === end || good[i] || Math.abs(f[i] - limit) >= 4) {
      const n = i - from;
      if (n >= 4 || (n >= 3 && !sum)) f.fill(sum ? Math.max(1, Math.round(sum / n)) : 0, from, i);
      from = i;
      sum = 0;
      limit = i < end - 3 ? (f[i] + f[i + 1] + f[i + 2] + f[i + 3] + 2) >> 2 : f[i] ?? 0;
    }
    if (i < end) { sum += f[i]; if (i - from + 1 >= 4) limit = (sum + ((i - from + 1) >> 1)) / (i - from + 1) | 0; }
  }
  return Uint32Array.from(f);
}
function planOf(lit, dist) {
  let best = null;
  for (const soft of [false, true]) {
    const a = lengthsOf(soft ? smooth(lit) : lit, 15), b = lengthsOf(soft ? smooth(dist) : dist, 15), head = headOf(a, b);
    let bits = 3 + head.bits;
    for (let i = 0; i < 286; i++) if (lit[i]) bits += lit[i] * (a[i] + (i > 256 ? LEN[i - 257][1] : 0));
    for (let i = 0; i < 30; i++) if (dist[i]) bits += dist[i] * (b[i] + DIST[i][1]);
    if (!best || bits < best.bits) best = { bits, lit: a, dist: b, head };
  }
  return best;
}

function deflateTight(data, rounds = 24) {
  const n = data.length;
  // 자리마다 "이 길이까지는 이 거리가 가장 가깝다"를 모두 찾아 둔다.
  const head = new Int32Array(1 << 24).fill(-1), prev = new Int32Array(n), start = new Uint32Array(n + 1), found = [];
  for (let i = 0; i < n; i++) {
    start[i] = found.length;
    if (i + 2 < n) {
      const k = data[i] | (data[i + 1] << 8) | (data[i + 2] << 16), far = Math.max(0, i - WINDOW), max = Math.min(MAX, n - i);
      let best = 2;
      for (let j = head[k]; j >= far && best < max; j = prev[j]) {
        if (data[j + best] !== data[i + best]) continue;
        let l = 3;
        while (l < max && data[j + l] === data[i + l]) l++;
        if (l > best) found.push((best = l) * 65536 + (i - j));
      }
      prev[i] = head[k];
      head[k] = i;
    }
  }
  start[n] = found.length;

  /** 비트 값이 가장 싼 묶음을 뒤에서부터 고른다. */
  const parse = (from, to, lit, lens, dist) => {
    const size = to - from, cost = new Float64Array(size + 1).fill(Infinity), by = new Uint32Array(size + 1);
    cost[0] = 0;
    for (let i = 0; i < size; i++) {
      const now = cost[i], at = from + i;
      if (now + lit[data[at]] < cost[i + 1]) { cost[i + 1] = now + lit[data[at]]; by[i + 1] = 0; }
      let l = 3;
      for (let k = start[at]; k < start[at + 1]; k++) {
        const d = found[k] & 65535 || 65536, top = Math.min((found[k] - d) / 65536, size - i), base = now + dist[distOf[d]];
        for (; l <= top; l++) if (base + lens[l] < cost[i + l]) { cost[i + l] = base + lens[l]; by[i + l] = l * 65536 + d; }
      }
    }
    const out = [];
    for (let i = size; i > 0;) { out.push(by[i] || data[from + i - 1]); i -= by[i] ? by[i] >>> 16 : 1; }
    return out.reverse();
  };
  const tally = (tokens) => {
    const lit = new Uint32Array(286), dist = new Uint32Array(30);
    lit[256] = 1;
    for (const t of tokens) if (t < 256) lit[t]++; else { lit[257 + lenOf[t >>> 16]]++; dist[distOf[t & 65535 || 65536]]++; }
    return [lit, dist];
  };
  /** 잦기에서 글자마다의 비트 값을 구한다. */
  const prices = ([lit, dist]) => {
    const bits = (f) => { const sum = Math.log2(f.reduce((a, b) => a + b, 0) || 1); return Float64Array.from(f, (x) => (x ? sum - Math.log2(x) : sum + 1)); };
    const a = bits(lit), b = bits(dist), lens = new Float64Array(MAX + 1);
    for (let l = 3; l <= MAX; l++) lens[l] = a[257 + lenOf[l]] + LEN[lenOf[l]][1];
    return [a, lens, b.map((x, i) => x + DIST[i][1])];
  };
  /** 묶음을 성격이 비슷한 덩어리로 나눈다. 나눌 수 있는 자리마다 값을 재어 가장 싼 길을 고른다. */
  const split = (tokens) => {
    const step = Math.max(256, Math.ceil(tokens.length / 90)), cuts = [0];
    while (cuts.at(-1) < tokens.length) cuts.push(Math.min(tokens.length, cuts.at(-1) + step));
    const sums = cuts.slice(1).map((end, i) => tally(tokens.slice(cuts[i], end)));
    const cost = [0], by = [0];
    for (let j = 1; j < cuts.length; j++) {
      const lit = new Uint32Array(286), dist = new Uint32Array(30);
      cost[j] = Infinity;
      for (let i = j - 1; i >= 0; i--) {
        sums[i][0].forEach((x, k) => { lit[k] += x; });
        sums[i][1].forEach((x, k) => { dist[k] += x; });
        lit[256] = 1;
        const all = cost[i] + planOf(lit, dist).bits;
        if (all < cost[j]) { cost[j] = all; by[j] = i; }
      }
    }
    const blocks = [];
    for (let j = cuts.length - 1; j > 0; j = by[j]) blocks.unshift(tokens.slice(cuts[by[j]], cuts[j]));
    return blocks;
  };
  const spans = (tokens) => tokens.reduce((sum, t) => sum + (t < 256 ? 1 : t >>> 16), 0);
  const refine = (tokens, from, to) => {
    let best = { tokens, plan: planOf(...tally(tokens)) }, count = tally(tokens), same = 0;
    for (let r = 0; r < rounds && same < 4; r++) {
      const next = parse(from, to, ...prices(count)), fresh = tally(next), plan = planOf(...fresh);
      if (plan.bits < best.plan.bits) { best = { tokens: next, plan }; same = 0; } else same++;
      count = r > 5 ? count.map((f, k) => f.map((x, i) => (x + fresh[k][i] + 1) >> 1)) : fresh;
    }
    return best;
  };
  let best = null, tokens = parse(0, n, ...prices([new Uint32Array(286).fill(1), new Uint32Array(30).fill(1)]));
  for (let turn = 0; turn < 3; turn++) {
    let at = 0;
    const blocks = split(tokens).map((part) => { const from = at; return refine(part, from, (at += spans(part))); });
    const bits = blocks.reduce((sum, b) => sum + b.plan.bits, 0);
    if (!best || bits < best.bits) best = { bits, blocks };
    tokens = blocks.flatMap((b) => b.tokens);
  }

  // 적는다.
  const out = Buffer.alloc(Math.ceil(best.bits / 8) + 8);
  let pos = 0;
  const put = (value, size) => { for (let i = 0; i < size; i++, pos++) if ((value >>> i) & 1) out[pos >> 3] |= 1 << (pos & 7); };
  const codes = (lens) => {
    const list = new Array(lens.length);
    for (let size = 1, code = 0; size < 16; size++, code <<= 1) lens.forEach((l, i) => { if (l === size) { let back = 0; for (let k = 0; k < size; k++) back |= ((code >> k) & 1) << (size - 1 - k); list[i] = [back, size]; code++; } });
    return list;
  };
  best.blocks.forEach(({ tokens: part, plan: { lit, dist, head: top } }, i) => {
    put(i === best.blocks.length - 1 ? 1 : 0, 1);
    put(2, 2);
    put(top.nl - 257, 5);
    put(top.nd - 1, 5);
    put(top.n - 4, 4);
    for (let k = 0; k < top.n; k++) put(top.lens[ORDER[k]], 3);
    const small = codes(top.lens), a = codes(lit), b = codes(dist);
    for (const [s, more, size] of top.list) { put(...small[s]); if (size) put(more, size); }
    for (const t of part) {
      if (t < 256) { put(...a[t]); continue; }
      const l = t >>> 16, d = t & 65535 || 65536, x = lenOf[l], y = distOf[d];
      put(...a[257 + x]);
      put(l - LEN[x][0], LEN[x][1]);
      put(...b[y]);
      put(d - DIST[y][0], DIST[y][1]);
    }
    put(...a[256]);
  });
  return out.subarray(0, Math.ceil(pos / 8));
}
module.exports = { deflateTight };
