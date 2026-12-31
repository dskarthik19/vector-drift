/* ==========================================================================
   VECTOR DRIFT — Entity Factories & Crisp Geometric Neon Renderers
   ========================================================================== */

function createPlayer(x, y) {
    return {
        x, y,
        vx: 0, vy: 0,
        radius: 15,
        angle: -Math.PI / 2,
        hp: 100,
        maxHp: 100,
        xp: 0,
        nextXp: 55,
        level: 1,
        speed: 270,
        damage: 22,
        fireRate: 4.2,          // shots / sec
        bulletSpeed: 760,
        bulletRadius: 4.5,
        projectiles: 1,
        pierce: 0,
        critChance: 0.08,
        critMult: 1.9,
        magnetRange: 105,
        orbitals: 0,
        orbitalAngle: 0,
        cryoLevel: 0,
        siphonLevel: 0,
        siphonKills: 0,
        chainLevel: 0,
        missileLevel: 0,
        missileTimer: 1.2,
        dashNovaLevel: 0,
        dashCooldown: 1.55,
        dashTimer: 0,
        dashDuration: 0.16,
        dashActive: 0,
        dashIFrames: 0.24,
        dashDirX: 1,
        dashDirY: 0,
        invulnTimer: 0,
        fireCooldown: 0,
        ghosts: [],
        upgrades: {},
    };
}

function createEnemy(type, x, y, wave) {
    const scaleHp = 1 + (wave - 1) * 0.22;
    const scaleDmg = 1 + (wave - 1) * 0.10;
    const defs = {
        drifter:  { radius: 13, hp: 32,  speed: 118, dmg: 12, xp: 10, score: 50,  color: "#22d3ee" },
        swarmlet: { radius: 8,  hp: 16,  speed: 168, dmg: 8,  xp: 6,  score: 30,  color: "#4ade80" },
        spiker:   { radius: 14, hp: 50,  speed: 145, dmg: 16, xp: 16, score: 85,  color: "#e879f9" },
        bulwark:  { radius: 22, hp: 135, speed: 68,  dmg: 24, xp: 30, score: 175, color: "#fbbf24" },
        sniper:   { radius: 14, hp: 46,  speed: 92,  dmg: 18, xp: 20, score: 120, color: "#fb7185" },
        boss:     { radius: 44, hp: 920 + wave * 320, speed: 74, dmg: 28, xp: 180, score: 1800, color: "#e879f9" },
    };
    const d = defs[type] || defs.drifter;
    return {
        id: Math.random().toString(36).slice(2),
        type,
        x, y,
        vx: 0, vy: 0,
        radius: d.radius,
        hp: type === "boss" ? d.hp : Math.round(d.hp * scaleHp),
        maxHp: type === "boss" ? d.hp : Math.round(d.hp * scaleHp),
        speed: d.speed * (type === "boss" ? 1 : Math.min(1.45, 1 + (wave - 1) * 0.03)),
        dmg: Math.round(d.dmg * scaleDmg),
        xp: d.xp,
        score: d.score,
        color: d.color,
        angle: 0,
        flash: 0,
        chillTimer: 0,
        aiTimer: 1.5 + Math.random() * 1.5,
        chargeTelegraph: 0,
        orbitalHitCooldown: 0,
        isBoss: type === "boss",
        bossPhase: 0,
        name: type === "boss" ? (wave % 6 === 0 ? "VOID SOVEREIGN" : "AEGIS TITAN") : type,
    };
}

function drawPolygon(ctx, cx, cy, sides, r, rotation = 0) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
        const a = rotation + (i * Math.PI * 2) / sides;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
    }
    ctx.closePath();
}

function drawPlayer(ctx, p, time) {
    // Dash ghost afterimages
    for (const g of p.ghosts) {
        ctx.save();
        ctx.globalAlpha = g.alpha * 0.5;
        ctx.translate(g.x, g.y);
        ctx.rotate(g.angle);
        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(18, 0);
        ctx.lineTo(-13, -11);
        ctx.lineTo(-7, 0);
        ctx.lineTo(-13, 11);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
    }

    // Subtle dash cooldown arc under ship
    if (p.dashTimer > 0) {
        const pct = 1 - p.dashTimer / p.dashCooldown;
        ctx.save();
        ctx.strokeStyle = "rgba(34, 211, 238, 0.55)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + 10, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // Orbiting plasma blades
    if (p.orbitals > 0) {
        const orbitR = 54;
        for (let i = 0; i < p.orbitals; i++) {
            const a = p.orbitalAngle + (i * Math.PI * 2) / p.orbitals;
            const ox = p.x + Math.cos(a) * orbitR;
            const oy = p.y + Math.sin(a) * orbitR;
            ctx.save();
            ctx.translate(ox, oy);
            ctx.rotate(a + time * 8);
            ctx.fillStyle = "#e879f9";
            ctx.shadowColor = "#e879f9";
            ctx.shadowBlur = 12;
            drawPolygon(ctx, 0, 0, 4, 9, 0);
            ctx.fill();
            ctx.restore();
        }
    }

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    // Invulnerability blink
    if (p.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0 && p.dashActive <= 0) {
        ctx.globalAlpha = 0.45;
    }

    // Dynamic thruster flame
    const flameLen = 11 + Math.sin(time * 55) * 4 + (p.dashActive > 0 ? 16 : 0);
    ctx.fillStyle = p.dashActive > 0 ? "#e879f9" : "#22d3ee";
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.lineTo(-8 - flameLen, 0);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.fill();

    // Ship vector hull
    ctx.shadowColor = "#22d3ee";
    ctx.shadowBlur = 14;
    ctx.fillStyle = "#0b172d";
    ctx.strokeStyle = p.dashActive > 0 ? "#e879f9" : "#38bdf8";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(-13, -12);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-13, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit core
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-2, -4);
    ctx.lineTo(-2, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
}

function drawEnemy(ctx, e, player) {
    // Sniper laser sight telegraph
    if (e.type === "sniper" && e.chargeTelegraph > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(251, 113, 133, ${0.25 + e.chargeTelegraph * 0.65})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        const a = Math.atan2(player.y - e.y, player.x - e.x);
        ctx.lineTo(e.x + Math.cos(a) * 620, e.y + Math.sin(a) * 620);
        ctx.stroke();
        ctx.restore();
    }

    ctx.save();
    ctx.translate(e.x, e.y);

    const drawColor = e.flash > 0 ? "#ffffff" : e.chillTimer > 0 ? "#7dd3fc" : e.color;
    ctx.fillStyle = e.flash > 0 ? "rgba(255,255,255,0.85)" : "rgba(8, 12, 28, 0.85)";
    ctx.strokeStyle = drawColor;
    ctx.lineWidth = e.isBoss ? 4 : 2.3;
    ctx.shadowColor = drawColor;
    ctx.shadowBlur = e.isBoss ? 22 : 10;

    if (e.type === "drifter") {
        drawPolygon(ctx, 0, 0, 4, e.radius, e.angle);
        ctx.fill(); ctx.stroke();
    } else if (e.type === "swarmlet") {
        drawPolygon(ctx, 0, 0, 3, e.radius, e.angle);
        ctx.fill(); ctx.stroke();
    } else if (e.type === "spiker") {
        drawPolygon(ctx, 0, 0, 3, e.radius + 2, e.angle);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = drawColor;
        ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else if (e.type === "bulwark") {
        drawPolygon(ctx, 0, 0, 6, e.radius, e.angle);
        ctx.fill(); ctx.stroke();
        drawPolygon(ctx, 0, 0, 6, e.radius * 0.52, -e.angle);
        ctx.stroke();
    } else if (e.type === "sniper") {
        drawPolygon(ctx, 0, 0, 4, e.radius, e.angle);
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fillStyle = drawColor; ctx.fill();
    } else if (e.type === "boss") {
        drawPolygon(ctx, 0, 0, 8, e.radius, e.angle);
        ctx.fill(); ctx.stroke();
        ctx.lineWidth = 2.5;
        drawPolygon(ctx, 0, 0, 4, e.radius * 0.62, -e.angle * 1.4);
        ctx.strokeStyle = "#fbbf24";
        ctx.stroke();
        ctx.fillStyle = drawColor;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    }

    // Mini HP bar on damaged non-boss tanks
    if (!e.isBoss && e.hp < e.maxHp && e.maxHp >= 45) {
        const w = e.radius * 1.9;
        const pct = Math.max(0, e.hp / e.maxHp);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.fillRect(-w / 2, -e.radius - 10, w, 4);
        ctx.fillStyle = e.color;
        ctx.fillRect(-w / 2, -e.radius - 10, w * pct, 4);
    }

    ctx.restore();
}

window.createPlayer = createPlayer;
window.createEnemy = createEnemy;
window.drawPlayer = drawPlayer;
window.drawEnemy = drawEnemy;
