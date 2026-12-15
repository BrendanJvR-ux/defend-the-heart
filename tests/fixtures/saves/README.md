# Saves from earlier versions

Made by the game's own code at each version, so `tests/phase7.test.ts` can check that today's game loads them, keeps
everything and plays on:

- `67a568f.json`: the version on the live site; `27de015.json`: the end of Phase 4; `008c2e5.json`: the end of Phase 5.
  Each holds a career with two organs cleared, gold and upgrades, the third organ saved part-way through its second
  wave, the permanent progress, and (from Phase 4) a One Body, One Life run between organs.
- `replays-008c2e5.json`: two replays recorded by Phase 5's code.

To make them again, check out the version (`git worktree add --detach <dir> <commit>`), link `node_modules`, copy
`makeSave.ts.txt` (or `makeReplay.ts.txt`) into its `tests/balance/` without the `.txt`, and run it there with `npx vite-node`.
