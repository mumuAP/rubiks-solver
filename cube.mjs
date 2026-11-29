// Cubie-model 3x3x3 and Kociemba facelet strings for the make.fun solver entry.
// Facelet order is the public Kociemba convention (faces U,R,F,D,L,B; 9 stickers per face, row by row).
// Move numbers are face * 3 + power, power 0 = clockwise quarter, 1 = half, 2 = counter-clockwise quarter.

export const FACES = 'URFDLB';

const CORNER_FACELET = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_FACELET = [
  [5, 10], [7, 19], [3, 37], [1, 46],
  [32, 16], [28, 25], [30, 43], [34, 52],
  [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

// Basic face turns U,R,F,D,L,B as cubie permutations + orientation deltas.
export const BASIC = Object.freeze([
  { cp: [3, 0, 1, 2, 4, 5, 6, 7], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [4, 1, 2, 0, 7, 5, 6, 3], co: [2, 0, 0, 1, 1, 0, 0, 2], ep: [8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [1, 5, 2, 3, 0, 4, 6, 7], co: [1, 2, 0, 0, 2, 1, 0, 0], ep: [0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11], eo: [0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0] },
  { cp: [0, 1, 2, 3, 5, 6, 7, 4], co: [0, 0, 0, 0, 0, 0, 0, 0], ep: [0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 2, 6, 3, 4, 1, 5, 7], co: [0, 1, 2, 0, 0, 2, 1, 0], ep: [0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11], eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { cp: [0, 1, 3, 7, 4, 5, 2, 6], co: [0, 0, 1, 2, 0, 0, 2, 1], ep: [0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7], eo: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1] },
]);

export class Cube {
  constructor(o) {
    this.cp = o ? o.cp.slice() : [0, 1, 2, 3, 4, 5, 6, 7];
    this.co = o ? o.co.slice() : [0, 0, 0, 0, 0, 0, 0, 0];
    this.ep = o ? o.ep.slice() : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    this.eo = o ? o.eo.slice() : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  }

  clone() {
    return new Cube(this);
  }

  cornerMultiply(m) {
    const cp = new Array(8);
    const co = new Array(8);
    for (let to = 0; to < 8; to++) {
      const from = m.cp[to];
      cp[to] = this.cp[from];
      co[to] = (this.co[from] + m.co[to]) % 3;
    }
    this.cp = cp;
    this.co = co;
    return this;
  }

  edgeMultiply(m) {
    const ep = new Array(12);
    const eo = new Array(12);
    for (let to = 0; to < 12; to++) {
      const from = m.ep[to];
      ep[to] = this.ep[from];
      eo[to] = (this.eo[from] + m.eo[to]) % 2;
    }
    this.ep = ep;
    this.eo = eo;
    return this;
  }

  turn(m) {
    const face = BASIC[(m / 3) | 0];
    for (let k = 0; k <= m % 3; k++) this.cornerMultiply(face).edgeMultiply(face);
    return this;
  }

  apply(moves) {
    for (const m of moves) this.turn(m);
    return this;
  }

  isSolved() {
    for (let i = 0; i < 8; i++) if (this.cp[i] !== i || this.co[i] !== 0) return false;
    for (let i = 0; i < 12; i++) if (this.ep[i] !== i || this.eo[i] !== 0) return false;
    return true;
  }

  invert() {
    const inv = new Cube();
    for (let i = 0; i < 8; i++) {
      inv.cp[this.cp[i]] = i;
      inv.co[this.cp[i]] = (3 - this.co[i]) % 3;
    }
    for (let i = 0; i < 12; i++) {
      inv.ep[this.ep[i]] = i;
      inv.eo[this.ep[i]] = this.eo[i];
    }
    return inv;
  }

  toFacelets() {
    const out = new Array(54);
    for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
    for (let i = 0; i < 8; i++) for (let n = 0; n < 3; n++) out[CORNER_FACELET[i][(n + this.co[i]) % 3]] = CORNER_COLOR[this.cp[i]][n];
    for (let i = 0; i < 12; i++) for (let n = 0; n < 2; n++) out[EDGE_FACELET[i][(n + this.eo[i]) % 2]] = EDGE_COLOR[this.ep[i]][n];
    return out.join('');
  }

  static fromFacelets(s) {
    if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
    for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
    const c = new Cube();
    const seenC = new Set();
    for (let i = 0; i < 8; i++) {
      let ori = 0;
      while (ori < 3 && s[CORNER_FACELET[i][ori]] !== 'U' && s[CORNER_FACELET[i][ori]] !== 'D') ori++;
      if (ori === 3) return null;
      const col1 = s[CORNER_FACELET[i][(ori + 1) % 3]];
      const col2 = s[CORNER_FACELET[i][(ori + 2) % 3]];
      const j = CORNER_COLOR.findIndex((cc) => cc[0] === s[CORNER_FACELET[i][ori]] && cc[1] === col1 && cc[2] === col2);
      if (j < 0 || seenC.has(j)) return null;
      seenC.add(j);
      c.cp[i] = j;
      c.co[i] = ori;
    }
    const seenE = new Set();
    for (let i = 0; i < 12; i++) {
      const a = s[EDGE_FACELET[i][0]];
      const b = s[EDGE_FACELET[i][1]];
      let j = EDGE_COLOR.findIndex((ec) => ec[0] === a && ec[1] === b);
      let o = 0;
      if (j < 0) {
        j = EDGE_COLOR.findIndex((ec) => ec[0] === b && ec[1] === a);
        o = 1;
      }
      if (j < 0 || seenE.has(j)) return null;
      seenE.add(j);
      c.ep[i] = j;
      c.eo[i] = o;
    }
    if (c.toFacelets() !== s) return null;
    return c;
  }
}

export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

export function invertMoves(moves) {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    out[i] = ((m / 3) | 0) * 3 + (2 - (m % 3));
  }
  return out;
}

export function parseMoves(text) {
  const out = [];
  for (const tok of text.split(/\s+/)) {
    if (tok === '') continue;
    const m = /^([URFDLB])([2']?)$/.exec(tok);
    if (m === null) return null;
    out.push(FACES.indexOf(m[1]) * 3 + (m[2] === '' ? 0 : m[2] === '2' ? 1 : 2));
  }
  return out;
}

// Whole-cube reorientations used to search three G1 axes (UD, RL, FB).
// Built from a 3-D sticker model of the public Kociemba net; not copied from any solver source.
// Rotation 0 = identity; 1 = cubing z (U→R→D→L), putting the RL axis where UD was;
// 2 = cubing x (F→U→B→D), putting the FB axis where UD was.
// After a re-grip, centre colours are relabelled so the string is again a legal URFDLB net.

function faceStickerCoords() {
  // Coordinates: R +x, U +y, F +z. Stickers sit at ±1.5 on their face axis.
  const coords = new Array(54);
  const set = (face, idx, x, y, z) => { coords[9 * face + idx] = [x, y, z]; };
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const a = c - 1;
    const b = r - 1;
    set(0, r * 3 + c, a, 1.5, b);       // U: row toward F (+z), col toward R (+x)
    set(1, r * 3 + c, 1.5, -b, -a);     // R: row toward D, col toward B
    set(2, r * 3 + c, a, -b, 1.5);      // F: row toward D, col toward R
    set(3, r * 3 + c, a, -1.5, -b);     // D: row toward B, col toward R (top row touches F)
    set(4, r * 3 + c, -1.5, -b, a);     // L: row toward D, col toward F
    set(5, r * 3 + c, -a, -b, -1.5);    // B: row toward D, col toward L
  }
  return coords;
}

const STICKER_XYZ = faceStickerCoords();

function nearestSticker(x, y, z) {
  let best = 0;
  let bestD = 1e9;
  for (let i = 0; i < 54; i++) {
    const p = STICKER_XYZ[i];
    const d = (p[0] - x) ** 2 + (p[1] - y) ** 2 + (p[2] - z) ** 2;
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best;
}

// (x,y,z) -> (y, -x, z): cubing z, U→R, R→D, D→L, L→U, F and B stay.
const rotZ = (x, y, z) => [y, -x, z];
// (x,y,z) -> (x, z, -y): cubing x, F→U, U→B, B→D, D→F, R and L stay.
const rotX = (x, y, z) => [x, z, -y];

function buildReorient(rotate) {
  const destOf = new Int16Array(54);
  const colorMap = new Array(6);
  for (let src = 0; src < 54; src++) {
    const [x, y, z] = STICKER_XYZ[src];
    const [X, Y, Z] = rotate(x, y, z);
    destOf[src] = nearestSticker(X, Y, Z);
  }
  for (let f = 0; f < 6; f++) {
    const destCenter = destOf[9 * f + 4];
    colorMap[f] = (destCenter / 9) | 0;
  }
  // newFacelets[dest] = colorMap[oldFacelets[src]]
  const srcOf = new Int16Array(54);
  for (let src = 0; src < 54; src++) srcOf[destOf[src]] = src;
  // Move remapping: a turn of the new U face is a turn of whichever old face now sits at U.
  const moveFace = new Int8Array(6);
  for (let oldF = 0; oldF < 6; oldF++) moveFace[colorMap[oldF]] = oldF;
  return { srcOf, colorMap: Uint8Array.from(colorMap), moveFace };
}

const IDENTITY_REORIENT = {
  srcOf: Int16Array.from({ length: 54 }, (_, i) => i),
  colorMap: Uint8Array.from([0, 1, 2, 3, 4, 5]),
  moveFace: Int8Array.from([0, 1, 2, 3, 4, 5]),
};

export const REORIENTS = [IDENTITY_REORIENT, buildReorient(rotZ), buildReorient(rotX)];

export function reorientFacelets(facelets, rot) {
  const { srcOf, colorMap } = REORIENTS[rot];
  let out = '';
  for (let i = 0; i < 54; i++) out += FACES[colorMap[FACES.indexOf(facelets[srcOf[i]])]];
  return out;
}

// Map a solution found on a reoriented cube back to moves of the original cube.
export function remapMoves(moves, rot) {
  if (rot === 0) return moves;
  const { moveFace } = REORIENTS[rot];
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    out[i] = moveFace[(m / 3) | 0] * 3 + (m % 3);
  }
  return out;
}

// Half-turn-metric reduction: merge same-face turns and commute opposite faces (U/D, R/L, F/B).
// Used only to shorten an already-correct sequence; it does not change the cube it produces.
export function simplifyMoves(moves) {
  const out = [];
  for (let m of moves) {
    for (;;) {
      if (out.length === 0) {
        out.push(m);
        break;
      }
      const last = out[out.length - 1];
      const f = (m / 3) | 0;
      const lf = (last / 3) | 0;
      if (f === lf) {
        const q = ((last % 3) + (m % 3) + 2) % 4;
        out.pop();
        if (q === 0) break;
        m = f * 3 + (q - 1);
        continue;
      }
      if (out.length >= 2 && lf % 3 === f % 3 && lf !== f) {
        const prev = out[out.length - 2];
        const pf = (prev / 3) | 0;
        if (pf === f) {
          const q = ((prev % 3) + (m % 3) + 2) % 4;
          out.splice(out.length - 2, 1);
          if (q === 0) break;
          m = f * 3 + (q - 1);
          continue;
        }
      }
      out.push(m);
      break;
    }
  }
  return out;
}
