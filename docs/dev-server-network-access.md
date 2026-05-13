# Dev Server Network Access — Session Summary

> Date: 2026-05-13  
> Branch: feature/populate-mock-spectrum-facts  
> Session model: Claude Opus 4.7  
> Outcome: Wrapper + npm scripts wired correctly. WSL2 NAT on Windows 10 22H2 still blocks LAN/mobile reach. Action required on the Windows host (portproxy + firewall) to finish the job. One latent wrapper bug logged for future cleanup.

---

## 1. Purpose of the session

Goal: make the Next.js dev server safely toggleable between **localhost-only** (default; secure) and **LAN-reachable** (so a phone on the same Wi-Fi can hit the dev server during mobile testing for Phase 4 Step 16). The toggle had to be controlled from `.env.local` (already present, already gitignored) so it stays out of the repo.

> **Plain English:** by default the dev server should only respond to the developer's own machine. When mobile testing, we want a one-line switch that opens it up to phones/tablets on the same Wi-Fi — and a clear visual signal in the terminal so we never *accidentally* leave it open.

---

## 2. What we built

| File | Change | What it does |
|---|---|---|
| `.env.local` | Added `DEV_HOST=127.0.0.1` with comment block | Source of truth for which interface the dev server binds to |
| `scripts/dev.mjs` | New file | Reads `DEV_HOST` (or an explicit `local` / `shared` arg), prints a banner showing which mode is active, then spawns `next dev -H <host>` |
| `package.json` | Replaced `dev` script; added `dev:local`, `dev:shared` | Three entry points: env-driven (`dev`), forced localhost (`dev:local`), forced network (`dev:shared`) |

`next.config.ts` was intentionally left untouched — the `-H` CLI flag is the right place for the bind host; nothing in the framework config needs to know.

The wrapper uses Node 22+'s `--env-file-if-exists=.env.local` flag in package.json so other env vars (e.g. `ANTHROPIC_API_KEY`) load consistently for all three scripts.

> **Plain English:** there's now one tiny script (`scripts/dev.mjs`) that prints either 🔒 LOCALHOST or 🌐 NETWORK ACCESS in big letters before Next.js starts, so you always know which mode you're in. `npm run dev` reads `.env.local`. `npm run dev:local` and `npm run dev:shared` ignore `.env.local` and force one mode each.

### Variable naming note

The variable was originally proposed as `NEXT_PUBLIC_HOST`, then renamed to **`DEV_HOST`** mid-session. Reason: the `NEXT_PUBLIC_` prefix in Next.js means the value is bundled into the client-side JS, which is unnecessary (and slightly leaky) for a server-only bind address.

---

## 3. Issues surfaced and resolved

### Issue A — "Mobile can't reach the dev server"

User reported `netstat` showing `127.0.0.1:port` on the listening socket and a side-session diagnosis that Next.js was binding to localhost despite `-H 0.0.0.0`.

**Investigation:**
- Confirmed Next.js installed version is **16.2.4** (package.json had `^15.0.0`, resolved up). Default `-H` is `0.0.0.0`. The flag is documented as `-H, --hostname <hostname>`.
- Checked `HOSTNAME` env var → set to `FLINT-II` (the WSL machine name). Verified `getent hosts FLINT-II` → `127.0.1.1`. Worth ruling out as a hijack of the bind address.
- Ran `next dev -H 0.0.0.0` directly with `HOSTNAME=FLINT-II` inherited → **bound to `0.0.0.0:3599` correctly**. So the CLI flag does override the env var; the HOSTNAME theory is ruled out.
- Ran `npm run dev:shared` end-to-end → `ss -tlnp` showed `LISTEN 0.0.0.0:3597`, and Next.js startup printed both a `Local:` *and* a `Network:` line. **Wrapper is correct.**

**Root cause:** WSL2 default NAT networking. This box is on `172.23.70.12/20` (a private virtual network), with the Windows host gateway at `172.23.64.1`. Even when Next.js binds to `0.0.0.0` *inside WSL2*, the LAN can't route to `172.23.70.x`. The phone has to reach the **Windows host's LAN IP**, and Windows has to forward that connection into WSL2. Windows does this automatically for `localhost` (Windows-side), but not for arbitrary LAN clients.

> **Plain English:** WSL2 is its own little virtual machine with its own private IP. Your laptop knows how to reach it. Your phone does not — it can only see your laptop's normal Wi-Fi address, and Windows by default doesn't forward incoming Wi-Fi traffic into WSL2 unless we tell it to.

**Confounding factor for the original diagnosis:** Next.js *always* prints a `Local: http://localhost:port` line, even when it's also bound to all interfaces. Reading that line as evidence of localhost-only binding is a false signal. The reliable signals are:
- A `Network: http://0.0.0.0:port` line in the Next.js startup output, **and**
- `ss -tlnp` (or `netstat -ltn`) showing `0.0.0.0:port` on the listening socket.

If both are present, the WSL-side binding is correct and any remaining problem is on the Windows side.

### Issue B — Latent `ENOENT` bug in `scripts/dev.mjs`

Surfaced incidentally while testing Issue A. See Section 5.

### Issue C — React hydration failure on mobile / Eruda CDN unreachable (2026-05-13)

Actual device testing (iOS Safari) showed all `<button>` click handlers unresponsive while native input behaviour (focus, keyboard) still worked — a signature of React hydration failure. The initial Eruda setup used a client component (`ErudaConsole.tsx`) with a CDN-backed Next.js `Script` and an `onLoad` callback. When the CDN (`cdn.jsdelivr.net`) was unreachable on the local Wi-Fi network the Script component threw internally, destabilising hydration and preventing React's event delegation from initialising.

**Root cause:** CDN dependency for a dev tool loaded inside the React tree.

**Fix:** Replaced client component with two server-rendered `<Script strategy="beforeInteractive">` tags directly in `layout.tsx` — one loads `public/eruda.js` (copied from node_modules, gitignored), one calls `eruda.init()`. Because `beforeInteractive` executes before React's hydration pass, eruda is always available regardless of hydration outcome, and any hydration error is captured in its console. `ErudaConsole.tsx` retained as an empty stub for now (can be deleted).

**Bonus fix:** Defensive iOS touch rule added globally — `touch-action: manipulation; -webkit-tap-highlight-color: transparent` on all `button` elements in `globals.css`. Eliminates the 300 ms double-tap-zoom deferral on iOS and ensures touch synthesis fires reliably on fixed-position buttons.

---

## 4. Resolutions

### Working (in this repo, already merged)

- `npm run dev` → 🔒 localhost only (default; reads `DEV_HOST=127.0.0.1`)
- `npm run dev` with `DEV_HOST=0.0.0.0` in `.env.local` → 🌐 network access
- `npm run dev:local` → 🔒 localhost only (forced; ignores `.env.local`)
- `npm run dev:shared` → 🌐 network access on **port 3000** (locked; never auto-increments)
- Eruda mobile console: `<script strategy="beforeInteractive">` from `public/eruda.js`, gated on `NODE_ENV=development`; ⚙ gear appears bottom-right
- iOS button touch fix: `touch-action: manipulation` globally on all `button` elements

### Tried and ruled out

- **`HOSTNAME` env var override theory** — investigated; `-H` flag wins. Not the cause.
- **`NEXT_PUBLIC_` prefix** — ruled out before any code shipped; renamed to `DEV_HOST`.

### Chosen path

**Option B — portproxy + firewall**, implemented in §6. WSL2 mirrored networking (the cleaner fix) requires Windows 11 22H2+; this machine is Windows 10 22H2, so it isn't available. See §6 for the full explanation and the one-time-vs-repeatable split.

---

## 5. The latent `scripts/dev.mjs` bug (separate from the network issue)

### What happens

Running the wrapper **directly** outside of an `npm run` context fails:

```
$ node scripts/dev.mjs shared
[banner prints fine]
Error: spawn next ENOENT
```

Running it via npm scripts (`npm run dev` / `dev:local` / `dev:shared`) works because npm temporarily prepends `node_modules/.bin` to `PATH` before executing the script.

### Why

The wrapper calls `spawn('next', ['dev', '-H', host])`. The `next` binary is installed at `node_modules/.bin/next` — inside this project's installed packages, not in any standard system location. When npm runs a script defined in `package.json`, it augments `PATH` so project-local binaries are findable. Outside of `npm run`, `PATH` doesn't include `node_modules/.bin`, so the OS can't find `next`, and the spawn errors with `ENOENT` ("no such file").

> **Plain English:** the wrapper assumes you're running it through npm. If you ever try to run it the "raw" way (e.g. `node scripts/dev.mjs shared`), it crashes because it can't find Next.js. This is not blocking anyone today — `npm run` is the normal way to start it.

### Options

| Option | What it does | Cost | Trade-off |
|---|---|---|---|
| **Leave as-is** | Document that the wrapper must be run via `npm run` | None | Confusing 5-line stack trace if anyone ever invokes it directly |
| **Defensive PATH prepend** | Add ~3 lines to `dev.mjs` that put `node_modules/.bin` on `PATH` before spawning | Tiny | Wrapper works either way; no behavior change for npm users |
| **Use `npx next` instead of `next`** | One-word change in the spawn call | Tiny | Slightly slower startup (`npx` resolves the binary each run) |

Recommended: **defensive PATH prepend**, if anyone might one day run the wrapper outside `npm run` (e.g. from an IDE task, a CI script, a future shell alias). Otherwise leave it.

### What user feedback to give

Pick one of the three options above. If unsure, the question is just: *"Will anything ever invoke this wrapper without going through `npm run`?"* If yes → fix it. If no → leave it and the doc-only mention here is enough.

---

## 6. Unblocking mobile access — Option B (portproxy + firewall)

### Why this approach

Windows 11 22H2+ has a cleaner solution called **WSL2 mirrored networking** that auto-forwards LAN traffic into WSL2 with no portproxy needed. This machine is **Windows 10 22H2** (same version number as Win11 22H2 by coincidence — different OS line entirely), so mirrored networking isn't available. Portproxy + firewall is functionally equivalent.

> **Plain English:** Windows pretends to listen on port 3000 (Next.js app) and port 3001 (artifact server) and silently relays traffic into WSL2. Your phone connects to your laptop's normal Wi-Fi address; Windows acts as the bridge. Once the firewall rules and portproxy rules exist, they survive Windows reboots — the refresh command is only needed when WSL itself restarts (reboot, `wsl --shutdown`, or idle timeout).

### Port map

| Port | Server | Started by |
|---|---|---|
| 3000 | Next.js app (`next dev`) | `npm run dev:shared` |
| 3001 | Artifact server (`serve`) | `npm run dev:artifacts` |

### One-time setup — port 3000 (app)

Firewall rule for port 3000 already exists (added via Windows Firewall GUI). Add the portproxy once in **elevated PowerShell**:

```powershell
$wslIp = (wsl hostname -I).Trim().Split(" ")[0]
netsh interface portproxy delete v4tov4 listenport=3000 listenaddress=0.0.0.0 2>$null
netsh interface portproxy add    v4tov4 listenport=3000 listenaddress=0.0.0.0 connectport=3000 connectaddress=$wslIp
```

### One-time setup — port 3001 (artifact server)

Already fully set up (firewall via command, portproxy via command — see original session above).

### The actual workflow

**Each time you want to mobile-test:**

1. In WSL: `npm run dev:shared`
2. On Windows: `ipconfig` → grab your IPv4 (e.g. `192.168.1.42`)
3. On phone: `http://192.168.1.42:3000` (app) · `http://192.168.1.42:3001` (artifacts)

That's it for the steady-state loop.

**If the phone can't connect**, the WSL2 IP probably changed. Refresh both port forwards in **elevated PowerShell**:

```powershell
$wslIp = (wsl hostname -I).Trim().Split(" ")[0]
netsh interface portproxy delete v4tov4 listenport=3000 listenaddress=0.0.0.0 2>$null
netsh interface portproxy add    v4tov4 listenport=3000 listenaddress=0.0.0.0 connectport=3000 connectaddress=$wslIp
netsh interface portproxy delete v4tov4 listenport=3001 listenaddress=0.0.0.0 2>$null
netsh interface portproxy add    v4tov4 listenport=3001 listenaddress=0.0.0.0 connectport=3001 connectaddress=$wslIp
```

Idempotent — re-running it overwrites old rules with the current WSL IP.

### Heuristic

"Did the phone work last time, and has WSL restarted since?" If no, don't touch the proxy. Just `npm run dev:shared` → `ipconfig` → phone.

---

### More options (only if you want them)

**Save the refresh as a script.** Drop the refresh block into `wsl-port-refresh.ps1` on your Windows desktop. Right-click → **Run with PowerShell** when needed (elevation prompt comes up automatically).

**Automate at logon.** If you mobile-test often enough that the manual refresh becomes annoying, wire the script into Windows Task Scheduler:
- **Trigger:** At log on
- **Action:** `PowerShell.exe -ExecutionPolicy Bypass -File C:\path\to\wsl-port-refresh.ps1`
- **Conditions:** Run with highest privileges

After this, the proxy is always pointing at the current WSL IP — no manual step needed.

**Verify what's bound, if something seems off.**
```bash
# WSL side, after npm run dev:shared:
ss -tlnp | grep 3000
# Should show: LISTEN 0.0.0.0:3000
```
```powershell
# Windows side, to inspect active portproxy rules:
netsh interface portproxy show v4tov4
# Should list entries for both 0.0.0.0:3000 and 0.0.0.0:3001 pointing to the WSL IP
```

If both look right and the phone still can't connect, sanity-check that the phone is on the same Wi-Fi network as the laptop (not on cellular, not on a guest SSID).

**Teardown when fully done with mobile testing.**
```powershell
# Drop the forwarding rules (leaves firewall rules in place for next time)
netsh interface portproxy delete v4tov4 listenport=3000 listenaddress=0.0.0.0
netsh interface portproxy delete v4tov4 listenport=3001 listenaddress=0.0.0.0

# Or drop the port 3001 firewall rule too (port 3000 rule was created via GUI — remove it there)
Remove-NetFirewallRule -DisplayName "WSL dev 3001"
```

No action needed inside this repo — all of the above is purely Windows-side configuration.

---

## 7. Eruda — mobile dev console

Eruda is a floating dev-tools panel for mobile browsers. It provides Console, Network, Elements, and Info tabs — equivalent to browser devtools without needing a Mac and Safari Web Inspector.

### How it loads

`eruda` is installed as a devDependency. `public/eruda.js` is copied from `node_modules/eruda/eruda.js` and gitignored. Two `<Script strategy="beforeInteractive">` tags in `app/layout.tsx` load and initialise it:

```tsx
{process.env.NODE_ENV === 'development' && (
  <>
    <Script src="/eruda.js" strategy="beforeInteractive" />
    <Script id="eruda-init" strategy="beforeInteractive"
      dangerouslySetInnerHTML={{ __html: 'eruda.init()' }} />
  </>
)}
```

`beforeInteractive` is critical: eruda executes before React's hydration pass, so if hydration throws, the error appears in the eruda console. Production builds (`NODE_ENV=production`) never include eruda.

### If `public/eruda.js` is missing (fresh clone or clean)

```bash
# Run once after npm install:
cp node_modules/eruda/eruda.js public/eruda.js
```

### Using eruda

The ⚙ gear icon appears in the bottom-right corner of the page. Tap it to open the panel.

| Tab | What to look for |
|---|---|
| Console | JS errors, hydration mismatches, uncaught exceptions |
| Network | Failed chunk fetches (red entries), slow/blocked API calls |
| Elements | DOM structure, computed styles, event listeners on a node |
| Info | User agent, viewport size, device pixel ratio |

---

## 8. Files touched this session

| File | Status |
|---|---|
| `.env.local` | Added `DEV_HOST` block (gitignored — local only) |
| `package.json` | Replaced `dev` script; added `dev:local`, `dev:shared`; added `eruda` devDependency |
| `scripts/dev.mjs` | New; updated 2026-05-13 to pass `-p 3000` explicitly |
| `app/layout.tsx` | Updated 2026-05-13: `beforeInteractive` eruda scripts (dev only) |
| `app/globals.css` | Updated 2026-05-13: `touch-action: manipulation` on all buttons |
| `app/components/dev/ErudaConsole.tsx` | Deleted — superseded by layout.tsx approach |
| `public/eruda.js` | Gitignored — copy from node_modules after install |
| `docs/dev-server-network-access.md` | This file |
| `next.config.ts` | Unchanged — intentional |

---

## 9. Open decisions for the user

1. **Latent wrapper bug:** pick from Section 5 — leave / PATH prepend / `npx next`.
2. **Spec hub update:** consider adding a single line in `docs/spec.md` Doc Map pointing to this file under "Read when… working on local dev server / mobile testing setup". Skipped from this session pending decision.
