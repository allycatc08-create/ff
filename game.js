/**
 * FF (Fast Fight) – Pokémon Battle Game
 * Core game logic: battle engine, ranked mode, UI management
 */

"use strict";

// ───────────────────────────────────────────────
//  CONSTANTS
// ───────────────────────────────────────────────

const ELO_K_FACTOR       = 32;    // Standard K-factor for ELO rating adjustments
const ELO_VARIANCE       = 400;   // ELO spread used in expected-score formula
const MIN_OPPONENT_ELO   = 100;   // Floor for generated opponent ELO
const OPPONENT_ELO_RANGE = 400;   // Opponent ELO is matched within ±OPPONENT_ELO_RANGE/2

const CRITICAL_HIT_RATE  = 0.0625; // 1/16 chance of landing a critical hit
const CRITICAL_MULTIPLIER = 1.5;   // Damage multiplier on a critical hit

const BASE_LEVEL      = 5;  // Starting level for battle 1
const LEVEL_INCREMENT = 2;  // Level gained per battle
const LEVEL_VARIANCE  = 3;  // Enemy level random spread (±1 around player level)

// ───────────────────────────────────────────────
//  DATA
// ───────────────────────────────────────────────

const POKEMON = [
  {
    id: 1, name: "Fireon",   sprite: "🔥", type: "Fire",
    baseHp: 45, baseAtk: 55, baseDef: 35, baseSpe: 60,
    moves: ["Ember", "Fire Fang", "Flamethrower", "Inferno"]
  },
  {
    id: 2, name: "Aquara",   sprite: "💧", type: "Water",
    baseHp: 50, baseAtk: 48, baseDef: 55, baseSpe: 52,
    moves: ["Water Gun", "Bubble Beam", "Surf", "Hydro Pump"]
  },
  {
    id: 3, name: "Leafox",   sprite: "🌿", type: "Grass",
    baseHp: 55, baseAtk: 45, baseDef: 50, baseSpe: 48,
    moves: ["Vine Whip", "Razor Leaf", "Leaf Blade", "Solar Beam"]
  },
  {
    id: 4, name: "Voltchu",  sprite: "⚡", type: "Electric",
    baseHp: 40, baseAtk: 60, baseDef: 30, baseSpe: 70,
    moves: ["Thunder Shock", "Spark", "Thunderbolt", "Thunder"]
  },
  {
    id: 5, name: "Stonock",  sprite: "🪨", type: "Rock",
    baseHp: 60, baseAtk: 52, baseDef: 65, baseSpe: 30,
    moves: ["Rock Throw", "Rock Slide", "Stone Edge", "Rock Blast"]
  },
  {
    id: 6, name: "Psychara", sprite: "🔮", type: "Psychic",
    baseHp: 42, baseAtk: 65, baseDef: 40, baseSpe: 58,
    moves: ["Confusion", "Psybeam", "Psychic", "Future Sight"]
  },
  {
    id: 7, name: "Icelon",   sprite: "❄️",  type: "Ice",
    baseHp: 48, baseAtk: 50, baseDef: 55, baseSpe: 45,
    moves: ["Ice Shard", "Powder Snow", "Blizzard", "Freeze Blast"]
  },
  {
    id: 8, name: "Darkwing", sprite: "🌑", type: "Dark",
    baseHp: 52, baseAtk: 58, baseDef: 42, baseSpe: 56,
    moves: ["Bite", "Shadow Claw", "Dark Pulse", "Night Daze"]
  }
];

const MOVES = {
  // Fire
  "Ember":         { power: 30, type: "Fire",     pp: 25, accuracy: 100 },
  "Fire Fang":     { power: 65, type: "Fire",     pp: 15, accuracy: 95  },
  "Flamethrower":  { power: 90, type: "Fire",     pp: 15, accuracy: 100 },
  "Inferno":       { power: 100,type: "Fire",     pp: 5,  accuracy: 50  },
  // Water
  "Water Gun":     { power: 40, type: "Water",    pp: 25, accuracy: 100 },
  "Bubble Beam":   { power: 65, type: "Water",    pp: 20, accuracy: 100 },
  "Surf":          { power: 90, type: "Water",    pp: 15, accuracy: 100 },
  "Hydro Pump":    { power: 110,type: "Water",    pp: 5,  accuracy: 80  },
  // Grass
  "Vine Whip":     { power: 35, type: "Grass",    pp: 25, accuracy: 100 },
  "Razor Leaf":    { power: 55, type: "Grass",    pp: 25, accuracy: 95  },
  "Leaf Blade":    { power: 90, type: "Grass",    pp: 15, accuracy: 100 },
  "Solar Beam":    { power: 120,type: "Grass",    pp: 10, accuracy: 100 },
  // Electric
  "Thunder Shock": { power: 30, type: "Electric", pp: 30, accuracy: 100 },
  "Spark":         { power: 65, type: "Electric", pp: 20, accuracy: 100 },
  "Thunderbolt":   { power: 90, type: "Electric", pp: 15, accuracy: 100 },
  "Thunder":       { power: 110,type: "Electric", pp: 10, accuracy: 70  },
  // Rock
  "Rock Throw":    { power: 50, type: "Rock",     pp: 15, accuracy: 90  },
  "Rock Slide":    { power: 75, type: "Rock",     pp: 10, accuracy: 90  },
  "Stone Edge":    { power: 100,type: "Rock",     pp: 5,  accuracy: 80  },
  "Rock Blast":    { power: 90, type: "Rock",     pp: 10, accuracy: 90  },
  // Psychic
  "Confusion":     { power: 45, type: "Psychic",  pp: 25, accuracy: 100 },
  "Psybeam":       { power: 65, type: "Psychic",  pp: 20, accuracy: 100 },
  "Psychic":       { power: 90, type: "Psychic",  pp: 10, accuracy: 100 },
  "Future Sight":  { power: 120,type: "Psychic",  pp: 10, accuracy: 100 },
  // Ice
  "Ice Shard":     { power: 40, type: "Ice",      pp: 30, accuracy: 100 },
  "Powder Snow":   { power: 60, type: "Ice",      pp: 25, accuracy: 100 },
  "Blizzard":      { power: 110,type: "Ice",      pp: 5,  accuracy: 70  },
  "Freeze Blast":  { power: 90, type: "Ice",      pp: 10, accuracy: 90  },
  // Dark
  "Bite":          { power: 50, type: "Dark",     pp: 25, accuracy: 100 },
  "Shadow Claw":   { power: 70, type: "Dark",     pp: 15, accuracy: 100 },
  "Dark Pulse":    { power: 80, type: "Dark",     pp: 15, accuracy: 100 },
  "Night Daze":    { power: 85, type: "Dark",     pp: 10, accuracy: 95  }
};

// Type effectiveness chart (attacker type → defender type → multiplier)
const TYPE_CHART = {
  Fire:     { Grass: 2,   Ice: 2,    Water: 0.5, Rock: 0.5, Fire: 0.5 },
  Water:    { Fire: 2,    Rock: 2,   Grass: 0.5, Water: 0.5 },
  Grass:    { Water: 2,   Rock: 2,   Fire: 0.5,  Grass: 0.5 },
  Electric: { Water: 2,   Rock: 0.5, Grass: 0.5, Electric: 0.5 },
  Rock:     { Fire: 2,    Ice: 2,    Grass: 0.5, Water: 0.5 },
  Psychic:  { Dark: 0,    Psychic: 0.5 },
  Ice:      { Grass: 2,   Water: 0.5, Ice: 0.5 },
  Dark:     { Psychic: 2, Dark: 0.5 }
};

// Rank tiers for ranked mode
const RANKS = [
  { name: "Bronze",   minElo: 0,    color: "#cd7f32", emoji: "🥉" },
  { name: "Silver",   minElo: 800,  color: "#c0c0c0", emoji: "🥈" },
  { name: "Gold",     minElo: 1200, color: "#ffd700", emoji: "🥇" },
  { name: "Platinum", minElo: 1600, color: "#e5e4e2", emoji: "💎" },
  { name: "Diamond",  minElo: 2000, color: "#b9f2ff", emoji: "💠" },
  { name: "Master",   minElo: 2400, color: "#e94560", emoji: "👑" }
];

// ───────────────────────────────────────────────
//  RANKED / PERSISTENCE
// ───────────────────────────────────────────────

const Storage = {
  KEY: "ff_ranked",
  load() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || this.defaults(); }
    catch { return this.defaults(); }
  },
  save(data) {
    try { localStorage.setItem(this.KEY, JSON.stringify(data)); } catch { /* ignore */ }
  },
  defaults() { return { elo: 1000, wins: 0, losses: 0 }; }
};

function getRank(elo) {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (elo >= RANKS[i].minElo) return RANKS[i];
  }
  return RANKS[0];
}

function calcEloChange(won, opponentElo, myElo) {
  const expected = 1 / (1 + Math.pow(10, (opponentElo - myElo) / ELO_VARIANCE));
  const score = won ? 1 : 0;
  return Math.round(ELO_K_FACTOR * (score - expected));
}

// ───────────────────────────────────────────────
//  BATTLE HELPERS
// ───────────────────────────────────────────────

function scaleStat(base, level) {
  return Math.floor((2 * base * level / 100) + level + 10);
}

function scaleHp(base, level) {
  return Math.floor((2 * base * level / 100) + level + 10) + 10;
}

function buildBattler(pokemonData, level) {
  const hp = scaleHp(pokemonData.baseHp, level);
  return {
    ...pokemonData,
    level,
    maxHp: hp,
    currentHp: hp,
    atk: scaleStat(pokemonData.baseAtk, level),
    def: scaleStat(pokemonData.baseDef, level),
    spe: scaleStat(pokemonData.baseSpe, level),
    pp: Object.fromEntries(pokemonData.moves.map(m => [m, MOVES[m].pp]))
  };
}

function calcDamage(attacker, defender, moveName) {
  const move = MOVES[moveName];
  if (Math.random() * 100 > move.accuracy) return { damage: 0, missed: true, effectiveness: 1 };

  const effectiveness = (TYPE_CHART[move.type] || {})[defender.type] ?? 1;
  const stab = attacker.type === move.type ? 1.5 : 1;
  const critical = Math.random() < CRITICAL_HIT_RATE ? CRITICAL_MULTIPLIER : 1;
  const random = 0.85 + Math.random() * 0.15;

  const damage = Math.max(1, Math.floor(
    ((2 * attacker.level / 5 + 2) * move.power * attacker.atk / defender.def / 50 + 2)
    * stab * effectiveness * critical * random
  ));
  return { damage, missed: false, effectiveness, critical: critical === CRITICAL_MULTIPLIER };
}

function aiPickMove(battler) {
  const usable = battler.moves.filter(m => battler.pp[m] > 0);
  if (!usable.length) return battler.moves[0]; // struggle – no pp
  // Simple AI: pick highest power usable move 70% of the time, random otherwise
  if (Math.random() < 0.7) {
    return usable.reduce((best, m) => MOVES[m].power > MOVES[best].power ? m : best, usable[0]);
  }
  return usable[Math.floor(Math.random() * usable.length)];
}

// ───────────────────────────────────────────────
//  GAME STATE
// ───────────────────────────────────────────────

const State = {
  mode: "classic",          // "classic" | "ranked"
  player: null,             // battler object
  enemy: null,              // battler object
  playerStarter: null,      // pokemon data chosen at start
  rankedStats: null,        // loaded from storage
  opponentElo: 1000,        // enemy elo for ranked calc
  battleNumber: 0,
  busy: false
};

// ───────────────────────────────────────────────
//  UI HELPERS
// ───────────────────────────────────────────────

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function setLog(msg) {
  document.getElementById("log-text").textContent = msg;
}

function appendLog(msg) {
  const el = document.getElementById("log-text");
  el.textContent = el.textContent + " " + msg;
}

function updateHpBar(prefix, battler) {
  const pct = Math.max(0, battler.currentHp / battler.maxHp) * 100;
  const bar = document.getElementById(`${prefix}-hp-bar`);
  bar.style.width = pct + "%";
  bar.className = "hp-bar" + (pct < 25 ? " red" : pct < 50 ? " yellow" : "");
  document.getElementById(`${prefix}-hp-text`).textContent =
    `${Math.max(0, battler.currentHp)} / ${battler.maxHp}`;
}

function renderCombatant(prefix, battler) {
  document.getElementById(`${prefix}-name`).textContent   = battler.name;
  document.getElementById(`${prefix}-level`).textContent  = `Lv. ${battler.level}`;
  document.getElementById(`${prefix}-sprite`).textContent = battler.sprite;
  updateHpBar(prefix, battler);
}

function renderMoves(battler) {
  const grid = document.getElementById("move-buttons");
  grid.innerHTML = "";
  battler.moves.forEach(moveName => {
    const move = MOVES[moveName];
    const pp   = battler.pp[moveName];
    const btn  = document.createElement("button");
    btn.className = "btn move";
    btn.disabled  = pp === 0;
    btn.innerHTML = `<strong>${moveName}</strong><br><small>${move.type} · PP ${pp}/${move.pp}</small>`;
    btn.addEventListener("click", () => Game.playerAttack(moveName));
    grid.appendChild(btn);
  });
}

function setActionsEnabled(enabled) {
  document.querySelectorAll("#move-buttons .btn").forEach(b => { b.disabled = !enabled; });
  document.getElementById("waiting-msg").classList.toggle("hidden", enabled);
}

// ───────────────────────────────────────────────
//  MAIN GAME OBJECT
// ───────────────────────────────────────────────

const Game = {
  // ── Menu ──────────────────────────────────────
  startClassic() {
    State.mode = "classic";
    this._loadStarters();
  },

  startRanked() {
    State.mode = "ranked";
    State.rankedStats = Storage.load();
    this._loadStarters();
  },

  backToMenu() {
    this._refreshMenuRankBadge();
    showScreen("screen-menu");
  },

  _refreshMenuRankBadge() {
    const badge = document.getElementById("rank-display");
    const stats = Storage.load();
    const rank  = getRank(stats.elo);
    badge.textContent = `${rank.emoji} ${rank.name} · ${stats.elo} ELO (W:${stats.wins} L:${stats.losses})`;
    badge.style.color = rank.color;
    badge.style.borderColor = rank.color;
    badge.classList.remove("hidden");
  },

  // ── Starter Select ────────────────────────────
  _loadStarters() {
    // Offer 3 random starters
    const shuffled = [...POKEMON].sort(() => Math.random() - 0.5).slice(0, 3);
    const container = document.getElementById("starter-cards");
    container.innerHTML = "";
    shuffled.forEach(p => {
      const card = document.createElement("div");
      card.className = "starter-card";
      card.innerHTML = `
        <div class="card-sprite">${p.sprite}</div>
        <div class="card-name">${p.name}</div>
        <div class="card-type">${p.type}</div>
        <div class="card-stats">HP ${p.baseHp} · ATK ${p.baseAtk}<br>DEF ${p.baseDef} · SPE ${p.baseSpe}</div>
      `;
      card.addEventListener("click", () => this._selectStarter(p));
      container.appendChild(card);
    });
    showScreen("screen-starter");
  },

  _selectStarter(pokemon) {
    State.playerStarter = pokemon;
    State.battleNumber  = 0;
    this._startBattle();
  },

  // ── Battle Setup ──────────────────────────────
  _startBattle() {
    State.battleNumber++;
    const playerLevel = BASE_LEVEL + (State.battleNumber - 1) * LEVEL_INCREMENT;
    const enemyLevel  = BASE_LEVEL + (State.battleNumber - 1) * LEVEL_INCREMENT
                        + Math.floor(Math.random() * LEVEL_VARIANCE) - 1;

    // Pick a random enemy that isn't the player's pokemon
    const others = POKEMON.filter(p => p.id !== State.playerStarter.id);
    const enemyData = others[Math.floor(Math.random() * others.length)];

    State.player = buildBattler(State.playerStarter, Math.max(5, playerLevel));
    State.enemy  = buildBattler(enemyData,            Math.max(5, enemyLevel));

    if (State.mode === "ranked") {
      const stats = Storage.load();
      // Opponent elo is close to player elo ± 200
      State.opponentElo = Math.max(MIN_OPPONENT_ELO, stats.elo + Math.floor((Math.random() - 0.5) * OPPONENT_ELO_RANGE));
      document.getElementById("ranked-status").classList.remove("hidden");
      document.getElementById("ranked-score-display").textContent =
        `ELO: ${stats.elo} · ${getRank(stats.elo).emoji} ${getRank(stats.elo).name}`;
    } else {
      document.getElementById("ranked-status").classList.add("hidden");
    }

    // Render
    renderCombatant("player", State.player);
    renderCombatant("enemy",  State.enemy);
    renderMoves(State.player);
    setLog(`A wild ${State.enemy.name} appeared!`);

    State.busy = false;
    setActionsEnabled(true);
    showScreen("screen-battle");
  },

  // ── Player Turn ───────────────────────────────
  playerAttack(moveName) {
    if (State.busy) return;
    State.busy = true;
    setActionsEnabled(false);

    const { player, enemy } = State;
    player.pp[moveName] = Math.max(0, player.pp[moveName] - 1);

    const { damage, missed, effectiveness, critical } = calcDamage(player, enemy, moveName);
    if (missed) {
      setLog(`${player.name} used ${moveName}... but it missed!`);
    } else {
      enemy.currentHp -= damage;
      let msg = `${player.name} used ${moveName}! (${damage} dmg)`;
      if (effectiveness > 1)  msg += " It's super effective!";
      if (effectiveness < 1)  msg += " It's not very effective...";
      if (effectiveness === 0) msg += " It has no effect!";
      if (critical) msg += " Critical hit!";
      setLog(msg);
    }
    updateHpBar("enemy", enemy);

    setTimeout(() => {
      if (enemy.currentHp <= 0) {
        this._endBattle(true);
      } else {
        this._enemyTurn();
      }
    }, 900);
  },

  // ── Enemy Turn ────────────────────────────────
  _enemyTurn() {
    const { player, enemy } = State;
    const moveName = aiPickMove(enemy);
    enemy.pp[moveName] = Math.max(0, enemy.pp[moveName] - 1);

    const { damage, missed, effectiveness, critical } = calcDamage(enemy, player, moveName);
    if (missed) {
      setLog(`${enemy.name} used ${moveName}... but it missed!`);
    } else {
      player.currentHp -= damage;
      let msg = `${enemy.name} used ${moveName}! (${damage} dmg)`;
      if (effectiveness > 1)  msg += " Super effective!";
      if (effectiveness < 1)  msg += " Not very effective...";
      if (critical) msg += " Critical hit!";
      setLog(msg);
    }
    updateHpBar("player", player);

    setTimeout(() => {
      if (player.currentHp <= 0) {
        this._endBattle(false);
      } else {
        renderMoves(player); // update PP display
        State.busy = false;
        setActionsEnabled(true);
      }
    }, 700);
  },

  // ── End Battle ────────────────────────────────
  _endBattle(playerWon) {
    const resultTitle = document.getElementById("result-title");
    const resultMsg   = document.getElementById("result-msg");
    const rankedBox   = document.getElementById("ranked-result");

    if (playerWon) {
      resultTitle.textContent = "🎉 Victory!";
      resultMsg.textContent   = `You defeated ${State.enemy.name}! Battle #${State.battleNumber} complete.`;
    } else {
      resultTitle.textContent = "💀 Defeated!";
      resultMsg.textContent   = `${State.enemy.name} knocked out ${State.player.name}. Better luck next time!`;
    }

    if (State.mode === "ranked") {
      const stats    = Storage.load();
      const change   = calcEloChange(playerWon, State.opponentElo, stats.elo);
      const oldRank  = getRank(stats.elo);
      stats.elo     += change;
      if (playerWon) stats.wins++; else stats.losses++;
      Storage.save(stats);

      const newRank  = getRank(stats.elo);
      let rankMsg = "";
      if (newRank.name !== oldRank.name) {
        rankMsg = playerWon
          ? `<br>🎊 Rank Up! ${oldRank.emoji} ${oldRank.name} → ${newRank.emoji} ${newRank.name}`
          : `<br>📉 Rank Down: ${oldRank.emoji} ${oldRank.name} → ${newRank.emoji} ${newRank.name}`;
      }
      rankedBox.innerHTML = `
        ${newRank.emoji} <strong>${newRank.name}</strong> · ELO: ${stats.elo}
        (${change >= 0 ? "+" : ""}${change})${rankMsg}
        <br>W: ${stats.wins} · L: ${stats.losses}
      `;
      rankedBox.classList.remove("hidden");
    } else {
      rankedBox.classList.add("hidden");
    }

    showScreen("screen-result");
  },

  // ── Next Battle / Continue ────────────────────
  nextBattle() {
    if (State.player && State.player.currentHp <= 0) {
      // Player lost – restart fresh (but keep ranked stats)
      State.battleNumber = 0;
      this._loadStarters();
    } else {
      // Player won – continue the streak with same starter
      this._startBattle();
    }
  }
};

// Initialise rank badge on page load
window.addEventListener("DOMContentLoaded", () => Game._refreshMenuRankBadge());
