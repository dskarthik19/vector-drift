# VECTOR DRIFT — Neon Roguelike Arena Survivor

A fast, zero-install **HTML5 Canvas + JavaScript + Web Audio API** roguelike arena survivor shooter. Open `index.html` directly in any browser (works offline via `file://` or hosted on GitHub Pages) — zero build step and zero external assets required.

## Controls

| Action | Keys |
|---|---|
| Move | `WASD` or Arrow Keys (virtual joystick on mobile) |
| Aim & Fire | Mouse + Left-Click (or Auto-Aim & Fire toggle) |
| Phase Dash (i-frames) | `Space` or `Shift` |
| Pick Level-Up Upgrade | Click card or press `1`, `2`, `3` |
| Toggle Auto-Fire | `F` |
| Mute / Unmute SFX | `M` |
| Pause | `P` or `Esc` |

## Game Features

- **5 Distinct Enemy Archetypes + Multi-Phase Bosses:** Drifters (pack chasers), Swarmlets (fast packs), Spikers (flankers), Bulwarks (armored tanks that split on death), Snipers (telegraphed laser sightline shots), and **AEGIS TITAN / VOID SOVEREIGN** bosses spawning every 3 waves with radial nova barrages.
- **15 Roguelike Upgrades** across **Common / Rare / Epic** tiers: Rapid Capacitor, Heavy Rounds, Swift Thrusters, Magnet Field, Hull Plating, Piercing Tip, Prism Splitter (Multi-Shot), Critical Optics, Plasma Orbitals, Cryo Rounds, Phase Overdrive, Siphon Core, Arc Conduit (Chain Lightning), Homing Swarm (Micro-Missiles), and Nova Thruster (EMP on Dash).
- **Game Feel & Procedural Web Audio:** Dynamic camera follow, directional screen shake, hitstop micro-freeze, floating damage/crit numbers, dash ghost trails, combo multiplier (`×2`–`×8`), EMP/Heal/Magnet pickups, and synthesized laser/explosion/level-up/boss SFX via the Web Audio API.
- **Persistent Local Leaderboard:** Saves Best Score, Best Wave, and Top 5 runs in `localStorage`.

## Run Locally or Deploy to GitHub Pages

- **Instant Local Play:** Double-click `index.html` in Chrome/Edge/Firefox!
- **GitHub Pages:** Push this folder to a GitHub repo → **Settings → Pages → Deploy from branch (`main`, `/root`)** — playable immediately in any browser.

## Resume Bullet Points

> **VECTOR DRIFT — Neon Roguelike Arena Survivor** | *HTML5 Canvas, Vanilla JavaScript, CSS3, Web Audio API*
> - Engineered a 60 FPS arena shooter featuring clamped delta-time physics, smooth camera tracking, enemy separation steering, hitstop/screen-shake feedback, and a zero-dependency procedural Web Audio SFX synthesizer.
> - Designed a rarity-weighted roguelike progression system with 15 stackable upgrades (chain lightning, homing missiles, orbiting plasma blades, cryo slows, dash EMP shockwaves), 5 enemy AI archetypes, telegraphed sniper shots, and multi-phase bosses.
> - Built responsive glassmorphic UI overlays, touch joystick controls, and persistent `localStorage` high-score tracking compatible with direct `file://` execution and static GitHub Pages hosting.
