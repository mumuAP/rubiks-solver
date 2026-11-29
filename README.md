# Fast two-phase Rubik's Cube solver

A dependency-free Node 22 program that solves a 3×3×3 cube from a 54-letter Kociemba facelet string. It is a working entry for the make.fun bounty [Build the best Rubik's Cube solver, 29 November 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129).

The search is a Kociemba two-phase solver. Besides the usual UD-axis G1, it tries the RL and FB axes (by reorienting the cube) and the inverse of each of those six views, then spends remaining node budget on one- and two-move pre-moves. All cuts are fixed node counts, never the clock, so two runs write the same bytes.

## Run

```
node /bot/main.ts
```

Input: `/input/<id>/cube.txt` (or `$MAKEFUN_INPUT_DIR`). Output: `/output/<id>/solution.txt`.

## Files

- `main.ts` — entrypoint (also accepted as `/bot/main.ts`)
- `cube.mjs` — cubie model, facelet I/O, and whole-cube reorientation
- `solver.mjs` — two-phase search
- `LICENSE` — MIT
- `NOTICE` — upstream acknowledgements

The repository you submit must stay under 1 MiB and must not include the kit or any secrets. This bounty's `readme_template` is null (a README counts toward the size tie-break and is not required).
