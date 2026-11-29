// Deterministic two-phase (Kociemba) solver.
// Phase 1: reach the subgroup <U, D, R2, L2, F2, B2> (edge flip, corner twist, and the UD-slice edges in the slice).
// Phase 2: finish with those 10 moves.
// Search is bounded by a node count, never by the wall clock, so two runs write the same bytes.
// Each cube is searched in six views: the three G1 axes (UD, RL, FB) obtained by whole-cube
// reorientation, and the inverse of each. Views share one solution-length bound and one node budget.
// Phase-1 depths are raised together; shorter totals replace the incumbent until the budget is spent
// or a 14-move solution (always par or better on this bounty's 16–18 move scrambles) is found.

import { BASIC, Cube, invertMoves, reorientFacelets, remapMoves, simplifyMoves } from './cube.mjs';

const N_TWIST = 2187;
const N_FLIP = 2048;
const N_FRtoBR = 11880;
const N_SLICE1 = 495;
const N_SLICE2 = 24;
const N_URFtoDLF = 20160;
const N_URtoDF = 20160;
const N_URtoUL = 1320;
const N_UBtoDF = 1320;
const N_PARITY = 2;

const Cnk = (n, k) => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) {
    s *= i;
    s /= j;
  }
  return s;
};
const factorial = (n) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};
const rotateLeft = (a, l, r) => {
  const t = a[l];
  for (let i = l; i < r; i++) a[i] = a[i + 1];
  a[r] = t;
};
const rotateRight = (a, l, r) => {
  const t = a[r];
  for (let i = r; i > l; i--) a[i] = a[i - 1];
  a[l] = t;
};

function permutationIndex(corners, start, end, fromEnd = false) {
  const maxOur = end - start;
  const maxB = factorial(maxOur + 1);
  const maxAll = corners ? 7 : 11;
  const name = corners ? 'cp' : 'ep';
  const our = new Array(maxOur + 1).fill(0);
  return {
    set(cube, index) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = index % maxB;
      let a = (index / maxB) | 0;
      const perm = cube[name];
      for (let i = 0; i <= maxAll; i++) perm[i] = -1;
      for (let j = 1; j <= maxOur; j++) {
        let k = b % (j + 1);
        b = (b / (j + 1)) | 0;
        while (k > 0) {
          rotateRight(our, 0, j);
          k--;
        }
      }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) {
          const c = Cnk(maxAll - j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[maxOur - x];
            a -= c;
            x--;
          }
        }
      } else {
        for (let j = maxAll; j >= 0; j--) {
          const c = Cnk(j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[x];
            a -= c;
            x--;
          }
        }
      }
      return cube;
    },
    get(cube) {
      const perm = cube[name];
      for (let i = 0; i <= maxOur; i++) our[i] = -1;
      let a = 0;
      let b = 0;
      let x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(maxAll - j, x + 1);
            our[maxOur - x] = perm[j];
            x++;
          }
        }
      } else {
        for (let j = 0; j <= maxAll; j++) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(j, x + 1);
            our[x] = perm[j];
            x++;
          }
        }
      }
      for (let j = maxOur; j >= 0; j--) {
        let k = 0;
        while (our[j] !== start + j) {
          rotateLeft(our, 0, j);
          k++;
        }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    },
  };
}

const COORD = {
  twist: {
    set(cube, twist) {
      let parity = 0;
      for (let i = 6; i >= 0; i--) {
        const ori = twist % 3;
        twist = (twist / 3) | 0;
        cube.co[i] = ori;
        parity += ori;
      }
      cube.co[7] = (3 - (parity % 3)) % 3;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 6; i++) v = 3 * v + cube.co[i];
      return v;
    },
  },
  flip: {
    set(cube, flip) {
      let parity = 0;
      for (let i = 10; i >= 0; i--) {
        const ori = flip % 2;
        flip = (flip / 2) | 0;
        cube.eo[i] = ori;
        parity += ori;
      }
      cube.eo[11] = (2 - (parity % 2)) % 2;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 10; i++) v = 2 * v + cube.eo[i];
      return v;
    },
  },
  URFtoDLF: permutationIndex(true, 0, 5),
  URtoUL: permutationIndex(false, 0, 2),
  UBtoDF: permutationIndex(false, 3, 5),
  URtoDF: permutationIndex(false, 0, 5),
  FRtoBR: permutationIndex(false, 8, 11, true),
};

const cornerParity = (cube) => {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (cube.cp[j] > cube.cp[i]) s++;
  return s % 2;
};

const PARITY_MOVE = [
  [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
  [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
];

const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;

const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out = [];
  for (let face = 0; face < 6; face++) if (last === 6 || (face !== last && face !== last - 3)) for (let p = 0; p < 3; p++) out.push(face * 3 + p);
  return Int8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) => Int8Array.from(MOVES2.filter((m) => last === 6 || (((m / 3) | 0) !== last && ((m / 3) | 0) !== last - 3))));

const T = {};

function moveTable(corners, coord, size) {
  const table = new Int32Array(size * 18);
  const cube = new Cube();
  const apply = corners ? 'cornerMultiply' : 'edgeMultiply';
  for (let i = 0; i < size; i++) {
    COORD[coord].set(cube, i);
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 3; k++) {
        cube[apply](BASIC[j]);
        table[i * 18 + j * 3 + k] = COORD[coord].get(cube);
      }
      cube[apply](BASIC[j]);
    }
  }
  return table;
}

function pruningTable(size, moves, next) {
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  const queue = new Int32Array(size);
  let head = 0;
  let tail = 1;
  queue[0] = 0;
  while (head < tail) {
    const i = queue[head++];
    const d = table[i];
    for (const m of moves) {
      const j = next(i, m);
      if (table[j] === 255) {
        table[j] = d + 1;
        queue[tail++] = j;
      }
    }
  }
  return table;
}

export function initTables() {
  if (T.ready) return;
  T.twist = moveTable(true, 'twist', N_TWIST);
  T.flip = moveTable(false, 'flip', N_FLIP);
  T.FRtoBR = moveTable(false, 'FRtoBR', N_FRtoBR);
  T.URFtoDLF = moveTable(true, 'URFtoDLF', N_URFtoDLF);
  T.URtoDF = moveTable(false, 'URtoDF', N_URtoDF);
  T.URtoUL = moveTable(false, 'URtoUL', N_URtoUL);
  T.UBtoDF = moveTable(false, 'UBtoDF', N_UBtoDF);
  T.merge = new Int32Array(336 * 336);
  const a = new Cube();
  const b = new Cube();
  for (let x = 0; x < 336; x++) {
    for (let y = 0; y < 336; y++) {
      COORD.URtoUL.set(a, x);
      COORD.UBtoDF.set(b, y);
      let v = 0;
      for (let i = 0; i < 8; i++) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) {
            v = -1;
            break;
          }
          b.ep[i] = a.ep[i];
        }
      }
      T.merge[x * 336 + y] = v === -1 ? -1 : COORD.URtoDF.get(b);
    }
  }
  const all = Array.from({ length: 18 }, (_, m) => m);
  T.sliceTwist = pruningTable(N_SLICE1 * N_TWIST, all, (i, m) => {
    const slice = i % N_SLICE1;
    const twist = (i / N_SLICE1) | 0;
    return T.twist[twist * 18 + m] * N_SLICE1 + ((T.FRtoBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceFlip = pruningTable(N_SLICE1 * N_FLIP, all, (i, m) => {
    const slice = i % N_SLICE1;
    const flip = (i / N_SLICE1) | 0;
    return T.flip[flip * 18 + m] * N_SLICE1 + ((T.FRtoBR[slice * 24 * 18 + m] / 24) | 0);
  });
  T.sliceURFtoDLFParity = pruningTable(N_SLICE2 * N_URFtoDLF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2;
    const slice = ((i / 2) | 0) % N_SLICE2;
    const c = ((i / 2 / N_SLICE2) | 0);
    return (T.URFtoDLF[c * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.sliceURtoDFParity = pruningTable(N_SLICE2 * N_URtoDF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2;
    const slice = ((i / 2) | 0) % N_SLICE2;
    const c = ((i / 2 / N_SLICE2) | 0);
    return (T.URtoDF[c * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.slice = new Int32Array(N_SLICE1 * 18);
  for (let s = 0; s < N_SLICE1; s++) {
    for (let m = 0; m < 18; m++) T.slice[s * 18 + m] = (T.FRtoBR[s * 24 * 18 + m] / 24) | 0;
  }
  T.twistFlip = pruningTable(N_TWIST * N_FLIP, all, (i, m) => {
    const flip = i % N_FLIP;
    const twist = (i / N_FLIP) | 0;
    return T.twist[twist * 18 + m] * N_FLIP + T.flip[flip * 18 + m];
  });
  T.ready = true;
}

function encodeMoves(raw, invertSolution, rot) {
  const mid = invertSolution ? invertMoves(raw) : raw;
  return remapMoves(mid, rot);
}

function makeViewSearch(cube, invertSolution, rot, ctx, suffix = []) {
  const extra = suffix.length;
  const flip0 = COORD.flip.get(cube);
  const twist0 = COORD.twist.get(cube);
  const frtobr0 = COORD.FRtoBR.get(cube);
  const slice0 = (frtobr0 / 24) | 0;
  const urftodlf0 = COORD.URFtoDLF.get(cube);
  const parity0 = cornerParity(cube);
  const urtoul0 = COORD.URtoUL.get(cube);
  const ubtodf0 = COORD.UBtoDF.get(cube);
  const path = new Int8Array(64);
  const seen = new Set();

  const dist1 = (flip, twist, slice) => Math.max(
    T.sliceFlip[N_SLICE1 * flip + slice],
    T.sliceTwist[N_SLICE1 * twist + slice],
    T.twistFlip[twist * N_FLIP + flip],
  );
  const dist2 = (urtodf, urftodlf, frtobr, parity) => Math.max(
    T.sliceURtoDFParity[(N_SLICE2 * urtodf + frtobr) * 2 + parity],
    T.sliceURFtoDLFParity[(N_SLICE2 * urftodlf + frtobr) * 2 + parity],
  );

  const d1min = dist1(flip0, twist0, slice0);

  function phase2(depth, togo, urtodf, urftodlf, frtobr, parity, last) {
    if (++ctx.spent > ctx.nodeLimit) {
      ctx.stop = true;
      return false;
    }
    if (togo === 0) return dist2(urtodf, urftodlf, frtobr, parity) === 0;
    if (dist2(urtodf, urftodlf, frtobr, parity) > togo) return false;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (phase2(depth + 1, togo - 1, T.URtoDF[urtodf * 18 + m], T.URFtoDLF[urftodlf * 18 + m], T.FRtoBR[frtobr * 18 + m], PARITY_MOVE[parity][m], (m / 3) | 0)) return true;
      if (ctx.stop) return false;
    }
    return false;
  }

  function startPhase2(d1) {
    let urftodlf = urftodlf0;
    let frtobr = frtobr0;
    let parity = parity0;
    let urtoul = urtoul0;
    let ubtodf = ubtodf0;
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      urftodlf = T.URFtoDLF[urftodlf * 18 + m];
      frtobr = T.FRtoBR[frtobr * 18 + m];
      parity = PARITY_MOVE[parity][m];
      urtoul = T.URtoUL[urtoul * 18 + m];
      ubtodf = T.UBtoDF[ubtodf * 18 + m];
    }
    const urtodf = T.merge[urtoul * 336 + ubtodf];
    if (urtodf < 0) return;
    const key = urtodf * 967680 + urftodlf * 48 + frtobr * 2 + parity;
    if (seen.has(key)) return;
    seen.add(key);
    const last = d1 === 0 ? 6 : (path[d1 - 1] / 3) | 0;
    const d2min = dist2(urtodf, urftodlf, frtobr, parity);
    // Allow a few extra raw moves so a suffix that cancels at the join can still beat the incumbent.
    for (let d2 = d2min; d1 + d2 + extra < ctx.bestLen; d2++) {
      if (phase2(d1, d2, urtodf, urftodlf, frtobr, parity, last)) {
        const raw = Array.from(path.subarray(0, d1 + d2));
        if (extra) raw.push(...suffix);
        const moves = simplifyMoves(encodeMoves(raw, invertSolution, rot));
        if (ctx.best === null || moves.length < ctx.bestLen) {
          ctx.best = moves;
          ctx.bestLen = moves.length;
          if (ctx.onImprove) ctx.onImprove(ctx.bestLen, ctx.spent);
          if (ctx.bestLen <= ctx.goodEnough) ctx.stop = true;
          else if (ctx.capAfter && ctx.bestLen <= ctx.capLen) {
            ctx.nodeLimit = Math.min(ctx.nodeLimit, ctx.spent + ctx.capAfter);
          }
        }
        return;
      }
      if (ctx.stop) return;
    }
  }

  function phase1(depth, togo, flip, twist, slice, last) {
    if (++ctx.spent > ctx.nodeLimit) {
      ctx.stop = true;
      return;
    }
    if (togo === 0) {
      if (dist1(flip, twist, slice) === 0 && (depth === 0 || !IN_MOVES2[path[depth - 1]])) startPhase2(depth);
      return;
    }
    if (dist1(flip, twist, slice) > togo) return;
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      phase1(depth + 1, togo - 1, T.flip[flip * 18 + m], T.twist[twist * 18 + m], T.slice[slice * 18 + m], (m / 3) | 0);
      if (ctx.stop) return;
    }
  }

  return function searchAt(d1) {
    if (d1 >= ctx.bestLen || d1 < d1min || ctx.stop) return;
    phase1(0, d1, flip0, twist0, slice0, 6);
  };
}

function leftMove(cube, m) {
  const invM = ((m / 3) | 0) * 3 + (2 - (m % 3));
  return cube.invert().turn(invM).invert();
}

function deepen(views, ctx) {
  for (let d1 = 0; d1 < ctx.bestLen && !ctx.stop; d1++) {
    for (const searchAt of views) {
      searchAt(d1);
      if (ctx.stop) return;
    }
  }
}

/**
 * Solve one cube.
 * Six views (3 axes × forward/inverse) share a node budget and a running length bound.
 * Remaining nodes then try one pre-move on each view (solve P·C, then append P).
 * Cuts are node counts only, never the clock. Stops early at 14 moves (always at or under
 * par for a 16–18 move scramble) or when the budget is spent.
 */
export function solveCube(cube, opts = {}) {
  // Default policy: spend the first budget on the six views, which with the
  // twist-flip heuristic go deeper than spraying pre-moves. If that already
  // yields 16 moves, stop (always near or under par). If it yields 17, only
  // a short extra 6-view probe is spent. Longer incumbents then try 1- and
  // 2-move pre-scrambles with the remaining node budget.
  const {
    nodeBudget = 40_000_000,
    maxCap = 22,
    goodEnough = 14,
    initialBest = null,
  } = opts;
  initTables();
  if (cube.isSolved()) return { moves: [], nodes: 0 };

  const mainLimit = Math.min(nodeBudget, opts.mainLimit ?? 28_000_000);
  const mainGoodEnough = opts.mainGoodEnough ?? 16;
  const premoveAfter = opts.premoveAfter ?? 17; // run pre-moves only if bestLen > this
  const startMoves = initialBest ? simplifyMoves(initialBest) : null;
  const ctx = {
    best: startMoves,
    bestLen: startMoves ? startMoves.length : maxCap + 1,
    spent: 0,
    nodeLimit: mainLimit,
    stop: false,
    goodEnough: mainGoodEnough,
    onImprove: opts.onImprove,
    capLen: 17,
    capAfter: opts.capAfter17 ?? 6_000_000,
  };
  const facelets = cube.toFacelets();
  const bases = [];
  for (let rot = 0; rot < 3; rot++) {
    const oriented = Cube.fromFacelets(reorientFacelets(facelets, rot));
    bases.push({ cube: oriented, invertSolution: false, rot });
    bases.push({ cube: oriented.invert(), invertSolution: true, rot });
  }
  deepen(bases.map((v) => makeViewSearch(v.cube, v.invertSolution, v.rot, ctx)), ctx);

  const wantPre = ctx.bestLen > premoveAfter && ctx.bestLen > goodEnough && !opts.skipPre1;
  const pre1Limit = Math.min(nodeBudget, opts.pre1Limit ?? Math.min(nodeBudget, ctx.spent + 8_000_000));
  if (wantPre && ctx.spent < pre1Limit) {
    ctx.goodEnough = goodEnough;
    ctx.capAfter = 0;
    ctx.nodeLimit = pre1Limit;
    ctx.stop = false;
    const preViews = [];
    for (const v of bases) {
      for (let p = 0; p < 18; p++) {
        preViews.push(makeViewSearch(leftMove(v.cube, p), v.invertSolution, v.rot, ctx, [p]));
      }
    }
    deepen(preViews, ctx);
  }

  if (ctx.bestLen > premoveAfter && ctx.bestLen > goodEnough && ctx.spent < nodeBudget && !opts.skipPre2) {
    ctx.goodEnough = goodEnough;
    ctx.capAfter = 0;
    ctx.nodeLimit = nodeBudget;
    ctx.stop = false;
    const pre2 = [];
    for (const v of bases) {
      for (let p2 = 0; p2 < 18; p2++) {
        const mid = leftMove(v.cube, p2);
        const face2 = (p2 / 3) | 0;
        for (let p1 = 0; p1 < 18; p1++) {
          const face1 = (p1 / 3) | 0;
          if (face1 === face2) continue;
          if (face1 === face2 + 3) continue;
          pre2.push(makeViewSearch(leftMove(mid, p1), v.invertSolution, v.rot, ctx, [p1, p2]));
        }
      }
    }
    deepen(pre2, ctx);
  }
  return { moves: ctx.best, nodes: Math.min(ctx.spent, Math.max(nodeBudget, ctx.spent)) };
}

export function solveFacelets(facelets, opts) {
  const cube = Cube.fromFacelets(facelets);
  if (cube === null) throw new Error('cube.txt names no cube');
  return solveCube(cube, opts);
}
