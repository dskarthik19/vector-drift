/* ==========================================================================
   VECTOR DRIFT — 14 Roguelike Upgrades (Common / Rare / Epic)
   ========================================================================== */

const UPGRADE_POOL = [
    {
        id: "fire_rate",
        name: "Rapid Capacitor",
        rarity: "common",
        maxLevel: 6,
        desc: "+20% weapon fire rate for denser neon barrages.",
        apply(p) { p.fireRate *= 1.20; },
    },
    {
        id: "damage",
        name: "Heavy Rounds",
        rarity: "common",
        maxLevel: 6,
        desc: "+24% projectile damage and slightly larger bolts.",
        apply(p) { p.damage *= 1.24; p.bulletRadius = Math.min(9, p.bulletRadius + 0.5); },
    },
    {
        id: "move_speed",
        name: "Swift Thrusters",
        rarity: "common",
        maxLevel: 5,
        desc: "+14% ship thrust speed for sharper dodging.",
        apply(p) { p.speed *= 1.14; },
    },
    {
        id: "magnet",
        name: "Magnet Field",
        rarity: "common",
        maxLevel: 5,
        desc: "+55% XP gem and pickup attraction radius.",
        apply(p) { p.magnetRange *= 1.55; },
    },
    {
        id: "hull",
        name: "Hull Plating",
        rarity: "common",
        maxLevel: 5,
        desc: "+30 Max HP and restores 35 HP immediately.",
        apply(p) { p.maxHp += 30; p.hp = Math.min(p.maxHp, p.hp + 35); },
    },
    {
        id: "pierce",
        name: "Piercing Tip",
        rarity: "common",
        maxLevel: 4,
        desc: "Projectiles pierce +1 additional enemy.",
        apply(p) { p.pierce += 1; },
    },
    {
        id: "multishot",
        name: "Prism Splitter",
        rarity: "rare",
        maxLevel: 4,
        desc: "Fire +1 simultaneous projectile in a tight fan.",
        apply(p) { p.projectiles += 1; },
    },
    {
        id: "crit",
        name: "Critical Optics",
        rarity: "rare",
        maxLevel: 4,
        desc: "+14% crit chance and +0.35× critical damage.",
        apply(p) { p.critChance = Math.min(0.85, p.critChance + 0.14); p.critMult += 0.35; },
    },
    {
        id: "orbitals",
        name: "Plasma Orbitals",
        rarity: "rare",
        maxLevel: 4,
        desc: "Summon +1 spinning plasma blade slicing nearby foes.",
        apply(p) { p.orbitals += 1; },
    },
    {
        id: "cryo",
        name: "Cryo Rounds",
        rarity: "rare",
        maxLevel: 3,
        desc: "Hits chill enemies, slowing them by +22% for 2s.",
        apply(p) { p.cryoLevel += 1; },
    },
    {
        id: "phase",
        name: "Phase Overdrive",
        rarity: "rare",
        maxLevel: 3,
        desc: "-24% dash cooldown and longer invulnerability frames.",
        apply(p) { p.dashCooldown = Math.max(0.42, p.dashCooldown * 0.76); p.dashIFrames += 0.08; },
    },
    {
        id: "vampiric",
        name: "Siphon Core",
        rarity: "rare",
        maxLevel: 3,
        desc: "Restore +2 HP for every 10 enemies eliminated.",
        apply(p) { p.siphonLevel += 1; },
    },
    {
        id: "chain_lightning",
        name: "Arc Conduit",
        rarity: "epic",
        maxLevel: 3,
        desc: "Hits unleash chain lightning arcing to +2 nearby foes.",
        apply(p) { p.chainLevel += 1; },
    },
    {
        id: "missiles",
        name: "Homing Swarm",
        rarity: "epic",
        maxLevel: 3,
        desc: "Auto-launch +1 seeking micro-missile every 1.4s.",
        apply(p) { p.missileLevel += 1; },
    },
    {
        id: "dash_nova",
        name: "Nova Thruster",
        rarity: "epic",
        maxLevel: 2,
        desc: "Phase Dash triggers an explosive EMP shockwave.",
        apply(p) { p.dashNovaLevel += 1; },
    },
];

function rollUpgradeChoices(player, count = 3) {
    const eligible = UPGRADE_POOL.filter((u) => (player.upgrades[u.id] || 0) < u.maxLevel);
    const pool = [...eligible];
    const chosen = [];
    const weight = (r) => (r === "common" ? 60 : r === "rare" ? 30 : 12);

    while (chosen.length < count && pool.length > 0) {
        const total = pool.reduce((sum, u) => sum + weight(u.rarity), 0);
        let roll = Math.random() * total;
        let pickIdx = 0;
        for (let i = 0; i < pool.length; i++) {
            roll -= weight(pool[i].rarity);
            if (roll <= 0) {
                pickIdx = i;
                break;
            }
        }
        chosen.push(pool.splice(pickIdx, 1)[0]);
    }
    return chosen;
}

window.UPGRADE_POOL = UPGRADE_POOL;
window.rollUpgradeChoices = rollUpgradeChoices;
