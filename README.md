# Two-phase Rubik's Cube solver

A dependency-free Node 22 program that solves a 3×3×3 cube from a 54-letter Kociemba facelet string. It is a working entry for the make.fun bounty [Build the best Rubik's Cube solver, 29 November 2026](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129).

It uses Kociemba's two-phase algorithm. After a first solution of at most 22 moves, it keeps searching (cube and inverse, bounded by a fixed node count, never by the clock) so two runs write the same bytes.

## Run locally

With the official kit unpacked and this folder as the bot:

```bash
mkdir -p out
MAKEFUN_INPUT_DIR=/path/to/kit/practice/input \
MAKEFUN_OUTPUT_DIR=out \
node --experimental-strip-types main.ts
```

In the grader, Node 22 runs `node /bot/main.ts`. It reads `/input/<id>/cube.txt` and writes `/output/<id>/solution.txt` (moves like `U R2 F'` separated by spaces, one trailing newline).

## Files

- `main.ts` — entrypoint (also accepted as `/bot/main.ts`)
- `cube.mjs` — cubie model and facelet I/O
- `solver.mjs` — two-phase search
- `LICENSE` — MIT
- `NOTICE` — upstream acknowledgements

The repository you submit must stay under 1 MiB and must not include the kit or any secrets. This bounty's `readme_template` is null (a README counts toward the size tie-break and is not required).
