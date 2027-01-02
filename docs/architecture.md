# How gemseek works

```
you ── gemseek run / web / desktop / phone
              │
      DeepSeek Harness (@deepseek-ai/dsh, pinned, unmodified)
              │  configured by packages/gemseek/config + plugins
              │
     orchestrator: Gemini ── reads, runs checks, cannot edit files
              │ delegate
     ┌────────┼────────┐
  worker    worker    worker: DeepSeek ── edit files, cannot delegate
```

## Parts

| Path | Purpose |
| --- | --- |
| `packages/gemseek/bin`, `lib` | The `gemseek` command. It turns options into a launch of the `dsh` command |
| `packages/gemseek/config` | Patches over the harness's `headless` and `web` profiles, and the orchestrator's instructions |
| `packages/gemseek/plugins/route-policy.js` | Admits the two API-key routes and refuses every other |
| `packages/gemseek/plugins/spend.js` | Estimates cost and stops at the budget |
| `packages/gemseek/plugins/computer.js` | Connects an optional [remote computer](computer.md) |
| `packages/gemseek/plugins/launch-workspace.js` | Lists the folder you started in as a workspace |
| `packages/gemseek/plugins/brand` | Name, mark and colours in the app |
| `apps/desktop` | Electron window around the same server |
| `apps/android`, `apps/ios` | Phone apps that open the gemseek on your computer |
| `site` | The gemseek.app home page |
| `brand`, `scripts/mark.js` | Original artwork, and the code that draws it |

## Decisions

**Two roles with different tools.** The orchestrator has no tool for editing files, so it has to delegate, and checks work that it did not write. Workers cannot start workers, so the swarm has one level and a known size.

**Configure upstream, do not fork it.** The harness moves quickly. gemseek pins an exact version and changes it through documented extension points. An update is a version change and a test run.

**API keys only.** See [the README](../README.md#your-google-account-is-safe-from-this).

**The phone is a window, not a host.** iOS does not let an app start other programs, and keys and source code are safer in one place.

## Updating the harness

1. Change every `@deepseek-ai/*` version in `packages/gemseek/package.json`, then run `npm install`.
2. Run `npm run notices`, `npm test` and the desktop tests.
3. Check that the Electron version in `apps/desktop/package.json` is one that the new harness supports. It refuses to start on an untested Electron.
4. Read the upstream profile for new rows that send data anywhere, and turn them off.
