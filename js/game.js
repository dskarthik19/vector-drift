/* ==========================================================================
   VECTOR DRIFT — 60 FPS Fixed-Timestep Engine, Wave Director & Renderer
   ========================================================================== */

(function () {
    "use strict";

    const canvas = document.getElementById("gameCanvas");
    const ctx = canvas.getContext("2d");
    const sfx = new SoundFX();

    // DOM References
    const hud = document.getElementById("hud");
    const hpFill = document.getElementById("hpFill");
    const hpText = document.getElementById("hpText");
    const xpFill = document.getElementById("xpFill");
    const xpText = document.getElementById("xpText");
    const dashPill = document.getElementById("dashPill");
    const dashText = document.getElementById("dashText");
    const waveText = document.getElementById("waveText");
    const timerText = document.getElementById("timerText");
    const scoreText = document.getElementById("scoreText");
    const comboPill = document.getElementById("comboPill");
    const bossBarWrap = document.getElementById("bossBarWrap");
    const bossName = document.getElementById("bossName");
    const bossFill = document.getElementById("bossFill");
    const waveBanner = document.getElementById("waveBanner");
    const activeUpgradesStrip = document.getElementById("activeUpgradesStrip");
    const autoFireBtn = document.getElementById("autoFireBtn");
    const muteBtn = document.getElementById("muteBtn");
    const pauseBtn = document.getElementById("pauseBtn");

    const titleOverlay = document.getElementById("titleOverlay");
    const upgradeOverlay = document.getElementById("upgradeOverlay");
    const upgradeCards = document.getElementById("upgradeCards");
    const pauseOverlay = document.getElementById("pauseOverlay");
    const gameOverOverlay = document.getElementById("gameOverOverlay");
    const touchControls = document.getElementById("touchControls");

    const STORAGE_KEY = "vector_drift_records_v1";

    let W = window.innerWidth;
    let H = window.innerHeight;
    let DPR = Math.min(window.devicePixelRatio || 1, 2);

    // Arena dimensions (larger than viewport with smooth camera follow)
    const ARENA_W = 2000;
    const ARENA_H = 1400;

    function resize() {
        W = window.innerWidth;
        H = window.innerHeight;
        DPR = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(W * DPR);
        canvas.height = Math.floor(H * DPR);
        canvas.style.width = `${W}px`;
        canvas.style.height = `${H}px`;
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    window.addEventListener("resize", resize);
    resize();

    // Input State
    const keys = {};
    const mouse = { x: W / 2, y: H / 2, down: false };
    const touchJoy = { active: false, x: 0, y: 0, originX: 0, originY: 0 };

    // Starfield
    const stars = Array.from({ length: 95 }, () => ({
        x: Math.random() * ARENA_W,
        y: Math.random() * ARENA_H,
        size: 1 + Math.random() * 1.8,
        alpha: 0.25 + Math.random() * 0.55,
    }));

    // Game State
    let state = "TITLE"; // TITLE | PLAYING | UPGRADE | PAUSED | GAMEOVER
    let autoFire = true;
    let player = createPlayer(ARENA_W / 2, ARENA_H / 2);
    let cam = { x: ARENA_W / 2, y: ARENA_H / 2 };
    let enemies = [];
    let bullets = [];
    let enemyBullets = [];
    let gems = [];
    let pickups = [];
    let particles = [];
    let shockwaves = [];
    let lightningArcs = [];
    let floatingTexts = [];
    let currentChoices = [];

    let score = 0;
    let kills = 0;
    let wave = 1;
    let waveTimer = 0;
    const WAVE_DURATION = 26;
    let runTime = 0;
    let spawnTimer = 0;
    let combo = 1;
    let comboTimer = 0;
    let shakeMag = 0;
    let hitstopTimer = 0;
    let demoAngle = 0;

    // Records
    function loadRecords() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            return raw ? JSON.parse(raw) : { bestScore: 0, bestWave: 0, runs: [] };
        } catch {
            return { bestScore: 0, bestWave: 0, runs: [] };
        }
    }

    function saveRecord(entry) {
        const rec = loadRecords();
        const isNewBest = entry.score > rec.bestScore;
        rec.bestScore = Math.max(rec.bestScore, entry.score);
        rec.bestWave = Math.max(rec.bestWave, entry.wave);
        rec.runs.push(entry);
        rec.runs.sort((a, b) => b.score - a.score);
        rec.runs = rec.runs.slice(0, 5);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(rec)); } catch {}
        return { rec, isNewBest };
    }

    function refreshTitleRecords() {
        const rec = loadRecords();
        document.getElementById("bestScoreDisplay").textContent = rec.bestScore.toLocaleString();
        document.getElementById("bestWaveDisplay").textContent = rec.bestWave;
    }
    refreshTitleRecords();

    // Utilities
    function formatTime(secs) {
        const s = Math.max(0, Math.floor(secs));
        return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    }

    function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

    function addShake(mag) { shakeMag = Math.min(20, Math.max(shakeMag, mag)); }

    function spawnParticles(x, y, color, count = 12, speed = 180) {
        for (let i = 0; i < count; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = (0.35 + Math.random() * 0.85) * speed;
            particles.push({
                x, y,
                vx: Math.cos(a) * sp,
                vy: Math.sin(a) * sp,
                life: 0.25 + Math.random() * 0.4,
                maxLife: 0.65,
                size: 1.8 + Math.random() * 2.8,
                color,
            });
        }
    }

    function spawnText(x, y, text, color = "#fff", size = 14) {
        floatingTexts.push({ x, y, vy: -52, text, color, size, life: 0.68, maxLife: 0.68 });
    }

    function showWaveBanner(label) {
        waveBanner.textContent = label;
        waveBanner.classList.remove("hidden");
        waveBanner.style.animation = "none";
        void waveBanner.offsetWidth; // trigger reflow
        waveBanner.style.animation = "";
        setTimeout(() => {
            if (waveBanner.textContent === label) waveBanner.classList.add("hidden");
        }, 2150);
    }

    function startRun() {
        sfx.unlock();
        autoFire = document.getElementById("startAutoFire").checked;
        autoFireBtn.classList.toggle("active", autoFire);

        player = createPlayer(ARENA_W / 2, ARENA_H / 2);
        cam = { x: player.x, y: player.y };
        enemies = [];
        bullets = [];
        enemyBullets = [];
        gems = [];
        pickups = [];
        particles = [];
        shockwaves = [];
        lightningArcs = [];
        floatingTexts = [];
        score = 0;
        kills = 0;
        wave = 1;
        waveTimer = 0;
        runTime = 0;
        spawnTimer = 0.25;
        combo = 1;
        comboTimer = 0;
        shakeMag = 0;
        hitstopTimer = 0;

        titleOverlay.classList.add("hidden");
        gameOverOverlay.classList.add("hidden");
        pauseOverlay.classList.add("hidden");
        upgradeOverlay.classList.add("hidden");
        hud.classList.remove("hidden");
        if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
            touchControls.classList.remove("hidden");
        }
        activeUpgradesStrip.innerHTML = "";
        bossBarWrap.classList.add("hidden");

        state = "PLAYING";
        showWaveBanner("WAVE 1");
    }

    // Spawning
    function getSpawnPos() {
        const margin = 90;
        for (let tries = 0; tries < 10; tries++) {
            const side = Math.floor(Math.random() * 4);
            const spread = 320 + Math.random() * 140;
            const a = Math.random() * Math.PI * 2;
            let x = player.x + Math.cos(a) * spread;
            let y = player.y + Math.sin(a) * spread;
            if (side === 0) x = clamp(x, margin, ARENA_W - margin);
            x = clamp(x, margin, ARENA_W - margin);
            y = clamp(y, margin, ARENA_H - margin);
            if (Math.hypot(x - player.x, y - player.y) > 250) return { x, y };
        }
        return { x: margin + 40, y: margin + 40 };
    }

    function spawnWaveEnemies() {
        const maxActive = Math.min(75, 16 + wave * 6);
        if (enemies.length >= maxActive) return;

        const r = Math.random();
        let type = "drifter";
        if (wave >= 2 && r < 0.22) type = "swarmlet";
        else if (wave >= 2 && r < 0.42) type = "spiker";
        else if (wave >= 3 && r < 0.57) type = "sniper";
        else if (wave >= 3 && r < 0.70) type = "bulwark";

        const batch = type === "swarmlet" ? 4 : type === "drifter" ? (wave >= 4 ? 2 : 1) : 1;
        const pos = getSpawnPos();
        for (let i = 0; i < batch; i++) {
            enemies.push(createEnemy(type, pos.x + (Math.random() - 0.5) * 40, pos.y + (Math.random() - 0.5) * 40, wave));
        }
    }

    function spawnBoss() {
        const pos = getSpawnPos();
        const boss = createEnemy("boss", pos.x, pos.y, wave);
        enemies.push(boss);
        sfx.bossAlert();
        addShake(10);
        showWaveBanner(`BOSS: ${boss.name}`);
    }

    // Combat helpers
    function triggerDash() {
        if (state !== "PLAYING" || player.dashTimer > 0) return;
        let dx = 0, dy = 0;
        if (keys["KeyW"] || keys["ArrowUp"]) dy -= 1;
        if (keys["KeyS"] || keys["ArrowDown"]) dy += 1;
        if (keys["KeyA"] || keys["ArrowLeft"]) dx -= 1;
        if (keys["KeyD"] || keys["ArrowRight"]) dx += 1;
        if (touchJoy.active) { dx = touchJoy.x; dy = touchJoy.y; }
        const len = Math.hypot(dx, dy);
        if (len > 0.1) {
            player.dashDirX = dx / len;
            player.dashDirY = dy / len;
        } else {
            player.dashDirX = Math.cos(player.angle);
            player.dashDirY = Math.sin(player.angle);
        }
        player.dashActive = player.dashDuration;
        player.dashTimer = player.dashCooldown;
        player.invulnTimer = Math.max(player.invulnTimer, player.dashIFrames);
        sfx.dash();
        spawnParticles(player.x, player.y, "#22d3ee", 12, 160);

        // Epic Nova Thruster shockwave
        if (player.dashNovaLevel > 0) {
            const r = 135 + player.dashNovaLevel * 45;
            const dmg = player.damage * (1.8 + player.dashNovaLevel * 0.7);
            shockwaves.push({ x: player.x, y: player.y, radius: 14, maxRadius: r, color: "#e879f9", life: 0.35, maxLife: 0.35 });
            sfx.emp();
            addShake(6);
            for (const e of [...enemies]) {
                if (Math.hypot(e.x - player.x, e.y - player.y) <= r) {
                    damageEnemy(e, dmg, false);
                }
            }
        }
    }

    function damagePlayer(amount) {
        if (player.invulnTimer > 0 || state !== "PLAYING") return;
        player.hp -= amount;
        player.invulnTimer = 0.72;
        combo = 1;
        comboTimer = 0;
        addShake(11);
        hitstopTimer = 0.035;
        sfx.playerHurt();
        spawnParticles(player.x, player.y, "#fb7185", 16, 220);
        spawnText(player.x, player.y - 20, `-${amount}`, "#fb7185", 16);
        if (player.hp <= 0) {
            player.hp = 0;
            endRun();
        }
    }

    function damageEnemy(e, baseDmg, canChain = true) {
        if (e.hp <= 0) return;
        const isCrit = Math.random() < player.critChance;
        const dmg = Math.round(baseDmg * (isCrit ? player.critMult : 1));
        e.hp -= dmg;
        e.flash = 0.09;
        if (player.cryoLevel > 0) e.chillTimer = 1.6 + player.cryoLevel * 0.5;
        sfx.hit(isCrit);
        spawnText(e.x + (Math.random() - 0.5) * 14, e.y - e.radius, isCrit ? `${dmg}!` : `${dmg}`, isCrit ? "#fbbf24" : "#e2e8f0", isCrit ? 16 : 12);

        if (canChain && player.chainLevel > 0) {
            const maxJumps = player.chainLevel * 2;
            const visited = new Set([e.id]);
            let src = e;
            for (let j = 0; j < maxJumps; j++) {
                let nearest = null, bestD = 155;
                for (const other of enemies) {
                    if (other.hp <= 0 || visited.has(other.id)) continue;
                    const d = Math.hypot(other.x - src.x, other.y - src.y);
                    if (d < bestD) { bestD = d; nearest = other; }
                }
                if (!nearest) break;
                visited.add(nearest.id);
                lightningArcs.push({ x1: src.x, y1: src.y, x2: nearest.x, y2: nearest.y, life: 0.14 });
                damageEnemy(nearest, baseDmg * 0.58, false);
                sfx.lightning();
                src = nearest;
            }
        }

        if (e.hp <= 0) killEnemy(e);
    }

    function killEnemy(e) {
        kills += 1;
        combo = Math.min(8, combo + 0.18);
        comboTimer = 3.2;
        score += Math.round(e.score * Math.floor(combo));

        sfx.kill(e.isBoss || e.type === "bulwark");
        spawnParticles(e.x, e.y, e.color, e.isBoss ? 48 : 14, e.isBoss ? 340 : 190);
        if (e.isBoss) {
            hitstopTimer = 0.08;
            addShake(16);
            shockwaves.push({ x: e.x, y: e.y, radius: 18, maxRadius: 240, color: "#e879f9", life: 0.55, maxLife: 0.55 });
            pickups.push({ x: e.x + 18, y: e.y, type: "heal", life: 22 });
            pickups.push({ x: e.x - 18, y: e.y, type: "magnet", life: 22 });
            bossBarWrap.classList.add("hidden");
            gainXp(e.xp);
        } else {
            addShake(e.type === "bulwark" ? 5 : 2.2);
            gems.push({ x: e.x, y: e.y, value: e.xp, color: e.xp >= 20 ? "#fbbf24" : "#38bdf8" });
            if (e.type === "bulwark") {
                for (let i = 0; i < 3; i++) {
                    enemies.push(createEnemy("swarmlet", e.x + (Math.random() - 0.5) * 24, e.y + (Math.random() - 0.5) * 24, wave));
                }
            }
            // Pickup drop chance
            const drop = Math.random();
            if (drop < 0.032) pickups.push({ x: e.x, y: e.y, type: "heal", life: 16 });
            else if (drop < 0.048) pickups.push({ x: e.x, y: e.y, type: "emp", life: 16 });
            else if (drop < 0.062) pickups.push({ x: e.x, y: e.y, type: "magnet", life: 16 });
        }

        if (player.siphonLevel > 0) {
            player.siphonKills += 1;
            if (player.siphonKills >= 10) {
                player.siphonKills = 0;
                player.hp = Math.min(player.maxHp, player.hp + player.siphonLevel * 2);
                spawnText(player.x, player.y - 22, `+${player.siphonLevel * 2} HP`, "#4ade80", 13);
            }
        }
    }

    function gainXp(amount) {
        player.xp += amount * (1 + (Math.floor(combo) - 1) * 0.08);
        if (player.xp >= player.nextXp) {
            player.xp -= player.nextXp;
            player.level += 1;
            player.nextXp = Math.round(player.nextXp * 1.32 + 24);
            openUpgradeMenu();
        }
    }

    function openUpgradeMenu() {
        currentChoices = rollUpgradeChoices(player, 3);
        if (currentChoices.length === 0) return;
        sfx.levelUp();
        state = "UPGRADE";
        upgradeCards.innerHTML = "";
        currentChoices.forEach((u, idx) => {
            const cur = player.upgrades[u.id] || 0;
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = `upgrade-card ${u.rarity}`;
            btn.innerHTML = `
                <kbd class="u-key">${idx + 1}</kbd>
                <div class="u-rarity">${u.rarity}</div>
                <div class="u-name">${u.name}</div>
                <div class="u-desc">${u.desc}</div>
                <div class="u-level">LVL ${cur} &rarr; ${cur + 1} / ${u.maxLevel}</div>
            `;
            btn.addEventListener("click", () => selectUpgrade(idx));
            upgradeCards.appendChild(btn);
        });
        upgradeOverlay.classList.remove("hidden");
    }

    function selectUpgrade(idx) {
        const chosen = currentChoices[idx];
        if (!chosen) return;
        chosen.apply(player);
        player.upgrades[chosen.id] = (player.upgrades[chosen.id] || 0) + 1;
        upgradeOverlay.classList.add("hidden");
        state = "PLAYING";
        renderUpgradeChips();
        spawnParticles(player.x, player.y, "#fbbf24", 18, 220);
        spawnText(player.x, player.y - 26, chosen.name.toUpperCase(), "#fbbf24", 14);
    }

    function renderUpgradeChips() {
        activeUpgradesStrip.innerHTML = Object.entries(player.upgrades)
            .map(([id, lvl]) => {
                const spec = UPGRADE_POOL.find((u) => u.id === id);
                return `<span class="u-chip">${spec ? spec.name : id} ×${lvl}</span>`;
            })
            .join("");
    }

    function findNearestEnemy(x, y, maxRange = 900) {
        let best = null, bestD = maxRange;
        for (const e of enemies) {
            if (e.hp <= 0) continue;
            const d = Math.hypot(e.x - x, e.y - y);
            if (d < bestD) { bestD = d; best = e; }
        }
        return best;
    }

    function firePlayerWeapon(targetAngle) {
        const count = player.projectiles;
        const spread = Math.min(0.42, 0.11 * (count - 1));
        for (let i = 0; i < count; i++) {
            const offset = count === 1 ? 0 : -spread / 2 + (spread / (count - 1)) * i;
            const a = targetAngle + offset;
            bullets.push({
                x: player.x + Math.cos(a) * 18,
                y: player.y + Math.sin(a) * 18,
                vx: Math.cos(a) * player.bulletSpeed,
                vy: Math.sin(a) * player.bulletSpeed,
                radius: player.bulletRadius,
                dmg: player.damage,
                pierce: player.pierce,
                hitIds: new Set(),
                life: 1.35,
                homing: false,
                color: "#38bdf8",
            });
        }
        sfx.shoot();
    }

    function endRun() {
        state = "GAMEOVER";
        touchControls.classList.add("hidden");
        const { rec, isNewBest } = saveRecord({
            score,
            wave,
            level: player.level,
            kills,
            time: Math.floor(runTime),
            date: new Date().toLocaleDateString(),
        });
        document.getElementById("newBestTag").textContent = isNewBest ? "★ NEW PERSONAL BEST ★" : "RUN TERMINATED";
        document.getElementById("goScore").textContent = score.toLocaleString();
        document.getElementById("goWave").textContent = wave;
        document.getElementById("goLevel").textContent = player.level;
        document.getElementById("goKills").textContent = kills;
        document.getElementById("goTime").textContent = formatTime(runTime);
        document.getElementById("goBest").textContent = rec.bestScore.toLocaleString();

        const lb = document.getElementById("leaderboardWrap");
        lb.innerHTML = `<div class="eyebrow" style="margin-bottom:6px;">TOP LOCAL RUNS</div>` +
            rec.runs.map((r, i) => `<div class="lb-row mono"><span>#${i + 1} · Wave ${r.wave} · ${formatTime(r.time)}</span><strong>${r.score.toLocaleString()}</strong></div>`).join("");
        gameOverOverlay.classList.remove("hidden");
        refreshTitleRecords();
    }

    // Update Tick
    function update(dt) {
        if (state === "TITLE") {
            demoAngle += dt * 0.6;
            cam.x = ARENA_W / 2 + Math.cos(demoAngle) * 200;
            cam.y = ARENA_H / 2 + Math.sin(demoAngle * 0.7) * 140;
            return;
        }
        if (state !== "PLAYING") return;

        if (hitstopTimer > 0) {
            hitstopTimer -= dt;
            return;
        }

        runTime += dt;
        waveTimer += dt;
        if (waveTimer >= WAVE_DURATION) {
            waveTimer = 0;
            wave += 1;
            showWaveBanner(`WAVE ${wave}`);
            if (wave % 3 === 0) spawnBoss();
        }

        // Enemy spawn cadence
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
            spawnWaveEnemies();
            spawnTimer = Math.max(0.28, 1.18 - wave * 0.09);
        }

        // Combo decay
        if (comboTimer > 0) {
            comboTimer -= dt;
            if (comboTimer <= 0) combo = 1;
        }

        // Player Movement & Dash
        player.dashTimer = Math.max(0, player.dashTimer - dt);
        player.invulnTimer = Math.max(0, player.invulnTimer - dt);
        player.orbitalAngle += dt * (2.6 + player.orbitals * 0.3);

        if (player.dashActive > 0) {
            player.dashActive -= dt;
            player.vx = player.dashDirX * player.speed * 3.1;
            player.vy = player.dashDirY * player.speed * 3.1;
            player.ghosts.push({ x: player.x, y: player.y, angle: player.angle, alpha: 0.9 });
        } else {
            let ix = 0, iy = 0;
            if (keys["KeyW"] || keys["ArrowUp"]) iy -= 1;
            if (keys["KeyS"] || keys["ArrowDown"]) iy += 1;
            if (keys["KeyA"] || keys["ArrowLeft"]) ix -= 1;
            if (keys["KeyD"] || keys["ArrowRight"]) ix += 1;
            if (touchJoy.active) { ix = touchJoy.x; iy = touchJoy.y; }
            const len = Math.hypot(ix, iy);
            if (len > 0) { ix /= Math.max(1, len); iy /= Math.max(1, len); }
            player.vx += (ix * player.speed - player.vx) * Math.min(1, dt * 14);
            player.vy += (iy * player.speed - player.vy) * Math.min(1, dt * 14);
        }
        player.x = clamp(player.x + player.vx * dt, 36, ARENA_W - 36);
        player.y = clamp(player.y + player.vy * dt, 36, ARENA_H - 36);
        player.ghosts = player.ghosts.filter((g) => (g.alpha -= dt * 4.5) > 0);

        // Aim & Weapon Firing
        player.fireCooldown -= dt;
        const nearest = findNearestEnemy(player.x, player.y, 760);
        if (autoFire && nearest) {
            player.angle = Math.atan2(nearest.y - player.y, nearest.x - player.x);
            if (player.fireCooldown <= 0) {
                firePlayerWeapon(player.angle);
                player.fireCooldown = 1 / player.fireRate;
            }
        } else {
            const worldMouseX = cam.x - W / 2 + mouse.x;
            const worldMouseY = cam.y - H / 2 + mouse.y;
            player.angle = Math.atan2(worldMouseY - player.y, worldMouseX - player.x);
            if (mouse.down && player.fireCooldown <= 0) {
                firePlayerWeapon(player.angle);
                player.fireCooldown = 1 / player.fireRate;
            }
        }

        // Homing Missiles
        if (player.missileLevel > 0) {
            player.missileTimer -= dt;
            if (player.missileTimer <= 0 && enemies.length > 0) {
                player.missileTimer = 1.45;
                for (let i = 0; i < player.missileLevel; i++) {
                    const a = player.angle + (i - (player.missileLevel - 1) / 2) * 0.6;
                    bullets.push({
                        x: player.x, y: player.y,
                        vx: Math.cos(a) * 340, vy: Math.sin(a) * 340,
                        radius: 6, dmg: player.damage * 1.9, pierce: 0, hitIds: new Set(),
                        life: 3.0, homing: true, color: "#fbbf24",
                    });
                }
            }
        }

        // Smooth camera follow + shake decay
        cam.x += (player.x - cam.x) * Math.min(1, dt * 8);
        cam.y += (player.y - cam.y) * Math.min(1, dt * 8);
        cam.x = clamp(cam.x, Math.min(ARENA_W / 2, W / 2 - 40), Math.max(ARENA_W / 2, ARENA_W - W / 2 + 40));
        cam.y = clamp(cam.y, Math.min(ARENA_H / 2, H / 2 - 40), Math.max(ARENA_H / 2, ARENA_H - H / 2 + 40));
        shakeMag = Math.max(0, shakeMag - dt * 36);

        // Update Player Bullets
        for (const b of bullets) {
            if (b.homing) {
                const target = findNearestEnemy(b.x, b.y, 700);
                if (target) {
                    const desired = Math.atan2(target.y - b.y, target.x - b.x);
                    const curSpeed = 480;
                    b.vx += (Math.cos(desired) * curSpeed - b.vx) * Math.min(1, dt * 7);
                    b.vy += (Math.sin(desired) * curSpeed - b.vy) * Math.min(1, dt * 7);
                }
                if (Math.random() < 0.65) spawnParticles(b.x, b.y, "#fbbf24", 1, 40);
            }
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            if (b.x < 0 || b.x > ARENA_W || b.y < 0 || b.y > ARENA_H) b.life = 0;

            for (const e of enemies) {
                if (e.hp <= 0 || b.hitIds.has(e.id)) continue;
                if (Math.hypot(b.x - e.x, b.y - e.y) <= b.radius + e.radius) {
                    b.hitIds.add(e.id);
                    damageEnemy(e, b.dmg, true);
                    spawnParticles(b.x, b.y, b.color, 4, 95);
                    if (b.pierce <= 0) { b.life = 0; break; }
                    b.pierce -= 1;
                }
            }
        }
        bullets = bullets.filter((b) => b.life > 0);

        // Orbiting blades vs enemies
        if (player.orbitals > 0) {
            for (let i = 0; i < player.orbitals; i++) {
                const a = player.orbitalAngle + (i * Math.PI * 2) / player.orbitals;
                const ox = player.x + Math.cos(a) * 54;
                const oy = player.y + Math.sin(a) * 54;
                for (const e of enemies) {
                    if (e.hp <= 0 || e.orbitalHitCooldown > 0) continue;
                    if (Math.hypot(ox - e.x, oy - e.y) <= 13 + e.radius) {
                        e.orbitalHitCooldown = 0.25;
                        damageEnemy(e, player.damage * 0.85, false);
                    }
                }
            }
        }

        // Update Enemies
        let activeBoss = null;
        for (const e of enemies) {
            if (e.hp <= 0) continue;
            if (e.isBoss) activeBoss = e;
            e.flash = Math.max(0, e.flash - dt);
            e.chillTimer = Math.max(0, e.chillTimer - dt);
            e.orbitalHitCooldown = Math.max(0, e.orbitalHitCooldown - dt);
            const slow = e.chillTimer > 0 ? Math.max(0.35, 1 - 0.22 * player.cryoLevel) : 1;

            const dx = player.x - e.x;
            const dy = player.y - e.y;
            const dist = Math.hypot(dx, dy) || 1;
            const toPlayer = Math.atan2(dy, dx);

            if (e.type === "sniper") {
                e.angle = toPlayer;
                if (dist > 310) {
                    e.x += (dx / dist) * e.speed * slow * dt;
                    e.y += (dy / dist) * e.speed * slow * dt;
                } else if (dist < 200) {
                    e.x -= (dx / dist) * e.speed * 0.7 * slow * dt;
                    e.y -= (dy / dist) * e.speed * 0.7 * slow * dt;
                }
                e.aiTimer -= dt;
                if (e.aiTimer < 0.85 && e.aiTimer > 0) e.chargeTelegraph = 1 - e.aiTimer / 0.85;
                else e.chargeTelegraph = 0;
                if (e.aiTimer <= 0) {
                    e.aiTimer = 3.2;
                    e.chargeTelegraph = 0;
                    enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(toPlayer) * 430, vy: Math.sin(toPlayer) * 430, radius: 6, dmg: e.dmg, life: 2.2, color: "#fb7185" });
                }
            } else if (e.type === "boss") {
                e.angle += dt * 1.1;
                e.x += (dx / dist) * e.speed * slow * dt;
                e.y += (dy / dist) * e.speed * slow * dt;
                e.aiTimer -= dt;
                if (e.aiTimer <= 0) {
                    e.bossPhase = (e.bossPhase + 1) % 2;
                    e.aiTimer = 2.6;
                    const count = e.bossPhase === 0 ? 14 : 8;
                    const speed = e.bossPhase === 0 ? 235 : 310;
                    for (let i = 0; i < count; i++) {
                        const a = e.angle + (i * Math.PI * 2) / count;
                        enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, radius: 7, dmg: 16, life: 3.4, color: "#e879f9" });
                    }
                    shockwaves.push({ x: e.x, y: e.y, radius: e.radius, maxRadius: 120, color: "#e879f9", life: 0.35, maxLife: 0.35 });
                }
            } else {
                e.angle += dt * (e.type === "bulwark" ? 0.9 : 2.6);
                e.x += (dx / dist) * e.speed * slow * dt;
                e.y += (dy / dist) * e.speed * slow * dt;
            }

            // Soft separation from neighbors
            for (const other of enemies) {
                if (other === e || other.hp <= 0) continue;
                const sx = e.x - other.x, sy = e.y - other.y;
                const sd = Math.hypot(sx, sy);
                const minD = e.radius + other.radius;
                if (sd > 0 && sd < minD) {
                    const push = (minD - sd) * 0.4;
                    e.x += (sx / sd) * push * 0.25;
                    e.y += (sy / sd) * push * 0.25;
                }
            }
            e.x = clamp(e.x, e.radius + 10, ARENA_W - e.radius - 10);
            e.y = clamp(e.y, e.radius + 10, ARENA_H - e.radius - 10);

            // Contact damage
            if (Math.hypot(e.x - player.x, e.y - player.y) < e.radius + player.radius - 3) {
                damagePlayer(e.dmg);
            }
        }
        enemies = enemies.filter((e) => e.hp > 0);

        if (activeBoss) {
            bossBarWrap.classList.remove("hidden");
            bossName.textContent = activeBoss.name;
            bossFill.style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
        } else {
            bossBarWrap.classList.add("hidden");
        }

        // Enemy bullets
        for (const b of enemyBullets) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            if (Math.hypot(b.x - player.x, b.y - player.y) < b.radius + player.radius - 2) {
                b.life = 0;
                damagePlayer(b.dmg);
            }
        }
        enemyBullets = enemyBullets.filter((b) => b.life > 0);

        // XP Gems
        for (const g of gems) {
            const d = Math.hypot(player.x - g.x, player.y - g.y);
            if (d < player.magnetRange) {
                const pull = (1 - d / player.magnetRange) * 440 + 210;
                g.x += ((player.x - g.x) / (d || 1)) * pull * dt;
                g.y += ((player.y - g.y) / (d || 1)) * pull * dt;
            }
            if (d < player.radius + 10) {
                g.collected = true;
                sfx.xp();
                gainXp(g.value);
            }
        }
        gems = gems.filter((g) => !g.collected);

        // Pickups
        for (const pk of pickups) {
            pk.life -= dt;
            if (Math.hypot(pk.x - player.x, pk.y - player.y) < player.radius + 18) {
                pk.life = 0;
                if (pk.type === "heal") {
                    const heal = Math.round(player.maxHp * 0.35);
                    player.hp = Math.min(player.maxHp, player.hp + heal);
                    spawnText(player.x, player.y - 24, `+${heal} HP`, "#4ade80", 15);
                    sfx.levelUp();
                } else if (pk.type === "emp") {
                    enemyBullets = [];
                    shockwaves.push({ x: player.x, y: player.y, radius: 16, maxRadius: 420, color: "#38bdf8", life: 0.5, maxLife: 0.5 });
                    for (const e of [...enemies]) {
                        if (Math.hypot(e.x - player.x, e.y - player.y) <= 420) damageEnemy(e, player.damage * 3.5, false);
                    }
                    sfx.emp();
                    addShake(12);
                    spawnText(player.x, player.y - 24, "EMP BLAST!", "#38bdf8", 16);
                } else if (pk.type === "magnet") {
                    for (const g of gems) { g.x = player.x; g.y = player.y; }
                    spawnText(player.x, player.y - 24, "MAGNET SURGE", "#fbbf24", 15);
                    sfx.levelUp();
                }
            }
        }
        pickups = pickups.filter((pk) => pk.life > 0);

        // FX
        for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; p.life -= dt; }
        particles = particles.filter((p) => p.life > 0);
        for (const s of shockwaves) { s.life -= dt; s.radius = s.maxRadius * (1 - s.life / s.maxLife); }
        shockwaves = shockwaves.filter((s) => s.life > 0);
        for (const a of lightningArcs) a.life -= dt;
        lightningArcs = lightningArcs.filter((a) => a.life > 0);
        for (const ft of floatingTexts) { ft.y += ft.vy * dt; ft.life -= dt; }
        floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

        // Update HUD
        hpFill.style.width = `${(player.hp / player.maxHp) * 100}%`;
        hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp} HP`;
        const xpPct = Math.min(100, Math.round((player.xp / player.nextXp) * 100));
        xpFill.style.width = `${xpPct}%`;
        xpText.textContent = `LVL ${player.level} • ${xpPct}%`;
        dashPill.classList.toggle("cooling", player.dashTimer > 0);
        dashText.textContent = player.dashTimer > 0 ? `DASH ${player.dashTimer.toFixed(1)}s` : "DASH READY";
        waveText.textContent = `WAVE ${wave}`;
        timerText.textContent = formatTime(runTime);
        scoreText.textContent = score.toLocaleString();
        const wholeCombo = Math.floor(combo);
        comboPill.classList.toggle("hidden", wholeCombo < 2);
        comboPill.textContent = `×${wholeCombo}`;
    }

    // Render
    function render(time) {
        ctx.fillStyle = "#050814";
        ctx.fillRect(0, 0, W, H);

        const sx = (Math.random() - 0.5) * shakeMag;
        const sy = (Math.random() - 0.5) * shakeMag;

        ctx.save();
        ctx.translate(Math.round(W / 2 - cam.x + sx), Math.round(H / 2 - cam.y + sy));

        // Neon Grid
        const gridStep = 64;
        ctx.strokeStyle = "rgba(34, 211, 238, 0.08)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = 0; gx <= ARENA_W; gx += gridStep) { ctx.moveTo(gx, 0); ctx.lineTo(gx, ARENA_H); }
        for (let gy = 0; gy <= ARENA_H; gy += gridStep) { ctx.moveTo(0, gy); ctx.lineTo(ARENA_W, gy); }
        ctx.stroke();

        // Stars
        for (const st of stars) {
            ctx.fillStyle = `rgba(226, 232, 240, ${st.alpha})`;
            ctx.fillRect(st.x, st.y, st.size, st.size);
        }

        // Arena Energy Fence
        ctx.strokeStyle = "rgba(232, 121, 249, 0.55)";
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, ARENA_W - 8, ARENA_H - 8);

        // Shockwaves
        for (const s of shockwaves) {
            ctx.save();
            ctx.strokeStyle = s.color;
            ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
            ctx.lineWidth = 4;
            ctx.beginPath(); ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        // Gems
        for (const g of gems) {
            ctx.save();
            ctx.translate(g.x, g.y);
            ctx.rotate(time * 4);
            ctx.fillStyle = g.color;
            ctx.shadowColor = g.color;
            ctx.shadowBlur = 8;
            ctx.fillRect(-4, -4, 8, 8);
            ctx.restore();
        }

        // Pickups
        for (const pk of pickups) {
            const c = pk.type === "heal" ? "#4ade80" : pk.type === "emp" ? "#38bdf8" : "#fbbf24";
            ctx.save();
            ctx.translate(pk.x, pk.y);
            const pulse = 1 + Math.sin(time * 8) * 0.14;
            ctx.scale(pulse, pulse);
            ctx.strokeStyle = c; ctx.fillStyle = "rgba(10,16,36,0.9)"; ctx.lineWidth = 2.5;
            ctx.shadowColor = c; ctx.shadowBlur = 12;
            ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = c; ctx.font = "bold 11px Inter, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.fillText(pk.type === "heal" ? "+" : pk.type === "emp" ? "E" : "M", 0, 1);
            ctx.restore();
        }

        // Enemies & Player
        for (const e of enemies) drawEnemy(ctx, e, player);
        if (state !== "TITLE") drawPlayer(ctx, player, time);

        // Projectiles
        for (const b of bullets) {
            ctx.save();
            ctx.fillStyle = b.color;
            ctx.shadowColor = b.color;
            ctx.shadowBlur = 10;
            ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        for (const b of enemyBullets) {
            ctx.save();
            ctx.fillStyle = b.color;
            ctx.shadowColor = b.color;
            ctx.shadowBlur = 10;
            ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        // Chain lightning arcs
        for (const arc of lightningArcs) {
            ctx.save();
            ctx.strokeStyle = "#fef08a";
            ctx.lineWidth = 2.5;
            ctx.shadowColor = "#38bdf8";
            ctx.shadowBlur = 12;
            ctx.beginPath();
            ctx.moveTo(arc.x1, arc.y1);
            ctx.lineTo((arc.x1 + arc.x2) / 2 + (Math.random() - 0.5) * 18, (arc.y1 + arc.y2) / 2 + (Math.random() - 0.5) * 18);
            ctx.lineTo(arc.x2, arc.y2);
            ctx.stroke();
            ctx.restore();
        }

        // Particles
        for (const p of particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
            ctx.restore();
        }

        // Floating Damage Texts
        for (const ft of floatingTexts) {
            ctx.save();
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.font = `800 ${ft.size}px "JetBrains Mono", monospace`;
            ctx.fillStyle = ft.color;
            ctx.textAlign = "center";
            ctx.fillText(ft.text, ft.x, ft.y);
            ctx.restore();
        }

        ctx.restore();
    }

    // Event Listeners
    window.addEventListener("keydown", (e) => {
        keys[e.code] = true;
        if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
        if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") triggerDash();
        if (e.code === "KeyF" && state === "PLAYING") {
            autoFire = !autoFire;
            autoFireBtn.classList.toggle("active", autoFire);
        }
        if (e.code === "KeyM") {
            const muted = sfx.toggleMute();
            muteBtn.textContent = muted ? "OFF" : "SFX";
        }
        if (e.code === "KeyP" || e.code === "Escape") {
            if (state === "PLAYING") { state = "PAUSED"; pauseOverlay.classList.remove("hidden"); }
            else if (state === "PAUSED") { state = "PLAYING"; pauseOverlay.classList.add("hidden"); }
        }
        if (state === "UPGRADE") {
            if (e.code === "Digit1") selectUpgrade(0);
            if (e.code === "Digit2") selectUpgrade(1);
            if (e.code === "Digit3") selectUpgrade(2);
        }
    });
    window.addEventListener("keyup", (e) => { keys[e.code] = false; });
    canvas.addEventListener("mousemove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
    canvas.addEventListener("mousedown", () => { sfx.unlock(); mouse.down = true; });
    window.addEventListener("mouseup", () => { mouse.down = false; });

    // Mobile Touch Joystick
    const joyZone = document.getElementById("joystickZone");
    const joyKnob = document.getElementById("joystickKnob");
    joyZone.addEventListener("touchstart", (e) => {
        const t = e.touches[0];
        const r = joyZone.getBoundingClientRect();
        touchJoy.active = true;
        touchJoy.originX = r.left + r.width / 2;
        touchJoy.originY = r.top + r.height / 2;
        moveJoy(t.clientX, t.clientY);
    }, { passive: true });
    joyZone.addEventListener("touchmove", (e) => {
        if (!touchJoy.active) return;
        moveJoy(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: true });
    joyZone.addEventListener("touchend", () => {
        touchJoy.active = false; touchJoy.x = 0; touchJoy.y = 0;
        joyKnob.style.transform = "translate(-50%, -50%)";
    });
    function moveJoy(cx, cy) {
        const dx = cx - touchJoy.originX, dy = cy - touchJoy.originY;
        const maxR = 40;
        const d = Math.hypot(dx, dy);
        const clamped = Math.min(d, maxR);
        const a = Math.atan2(dy, dx);
        touchJoy.x = (Math.cos(a) * clamped) / maxR;
        touchJoy.y = (Math.sin(a) * clamped) / maxR;
        joyKnob.style.transform = `translate(calc(-50% + ${touchJoy.x * maxR}px), calc(-50% + ${touchJoy.y * maxR}px))`;
    }
    document.getElementById("touchDashBtn").addEventListener("touchstart", (e) => { e.preventDefault(); triggerDash(); });

    // Buttons
    document.getElementById("playBtn").addEventListener("click", startRun);
    document.getElementById("retryBtn").addEventListener("click", startRun);
    document.getElementById("restartPauseBtn").addEventListener("click", startRun);
    document.getElementById("resumeBtn").addEventListener("click", () => { state = "PLAYING"; pauseOverlay.classList.add("hidden"); });
    document.getElementById("quitBtn").addEventListener("click", () => { state = "TITLE"; pauseOverlay.classList.add("hidden"); hud.classList.add("hidden"); titleOverlay.classList.remove("hidden"); });
    document.getElementById("homeBtn").addEventListener("click", () => { state = "TITLE"; gameOverOverlay.classList.add("hidden"); hud.classList.add("hidden"); titleOverlay.classList.remove("hidden"); });
    autoFireBtn.addEventListener("click", () => { autoFire = !autoFire; autoFireBtn.classList.toggle("active", autoFire); });
    muteBtn.addEventListener("click", () => { muteBtn.textContent = sfx.toggleMute() ? "OFF" : "SFX"; });
    pauseBtn.addEventListener("click", () => {
        if (state === "PLAYING") { state = "PAUSED"; pauseOverlay.classList.remove("hidden"); }
        else if (state === "PAUSED") { state = "PLAYING"; pauseOverlay.classList.add("hidden"); }
    });

    // Main Fixed-Delta Loop
    let last = performance.now();
    function loop(now) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        update(dt);
        render(now / 1000);
        requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
})();
