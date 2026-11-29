// Two-phase Rubik's Cube solver entry for make.fun rubiks-cube-solver-01-run-20261129.
// Node 22 runs `node /bot/main.ts`. Reads /input/<id>/cube.txt and writes /output/<id>/solution.txt.
// Search is node-bounded (never clock-bounded), so two executions write the same bytes.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { moveName } from './cube.mjs';
import { initTables, solveFacelets } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Official wall is 60s for 10 cubes in a 1-CPU gVisor sandbox that is slower than a raw box.
// Tables take about a second here; the rest of the budget is a fixed node count per cube.
const NODES_PER_CUBE = 40_000_000;

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const { moves } = solveFacelets(facelets, { nodeBudget: NODES_PER_CUBE, maxCap: 22 });
  if (!moves) throw new Error(`${id}: no solution within the node budget`);
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
