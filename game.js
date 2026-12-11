const APP_KEY = "slime-adventure-saves";

const worlds = [
  { id: "meadow", name: "Sprout Fields", level: 1, emoji: "🌼", wild: ["Moss", "Breeze", "Dew"], scene: "Sunny flower fields" },
  { id: "forest", name: "Mossy Woods", level: 3, emoji: "🌲", wild: ["Moss", "Shadow", "Breeze"], scene: "Ancient trees and glowing mushrooms" },
  { id: "lake", name: "Dewfall Lake", level: 5, emoji: "🏞️", wild: ["Dew", "Bubble", "Frost"], scene: "A sparkling lake beneath a waterfall" },
  { id: "hills", name: "Amber Hills", level: 8, emoji: "🌋", wild: ["Ember", "Moss", "Crystal"], scene: "Amber cliffs and bubbling lava pools" },
  { id: "crystal", name: "Crystal Peak", level: 12, emoji: "🏔️", wild: ["Crystal", "Frost", "Shadow"], scene: "Snowy peaks filled with giant crystals" }
];

const species = {
  Sprout: { emoji: "🌱", color: "#70c84f", element: "Leaf", hp: 42, attack: 8, power: "Sprout Shield", powerText: "Soaks up the next hit and restores 8 HP." },
  Moss: { emoji: "🌿", color: "#39965d", element: "Leaf", hp: 46, attack: 8, power: "Vine Whip", powerText: "A strong leafy strike that deals extra damage." },
  Breeze: { emoji: "☁️", color: "#85d5ee", element: "Air", hp: 36, attack: 10, power: "Gust Burst", powerText: "A quick gust that deals extra damage." },
  Dew: { emoji: "💧", color: "#50bde7", element: "Water", hp: 40, attack: 9, power: "Healing Splash", powerText: "Restores 14 HP to your buddy." },
  Ember: { emoji: "🔥", color: "#fa8052", element: "Fire", hp: 35, attack: 12, power: "Fireball", powerText: "A fiery blast that deals big damage." },
  Shadow: { emoji: "🌙", color: "#8d70c8", element: "Shadow", hp: 38, attack: 11, power: "Night Sneak", powerText: "A surprise strike with extra damage." },
  Bubble: { emoji: "🫧", color: "#65cde0", element: "Water", hp: 45, attack: 7, power: "Bubble Pop", powerText: "A bubbly blast that weakens wild slimes." },
  Frost: { emoji: "❄️", color: "#b0e8f4", element: "Frost", hp: 41, attack: 10, power: "Snowball", powerText: "A chilly hit that deals extra damage." },
  Crystal: { emoji: "💎", color: "#d2a7ed", element: "Crystal", hp: 39, attack: 13, power: "Crystal Beam", powerText: "A powerful beam of crystal energy." },
  Sunflare: { emoji: "🌟", color: "#ffd44e", element: "Light", hp: 45, attack: 14, power: "Sunbeam", powerText: "A bright beam that deals extra damage." },
  Storm: { emoji: "🌩️", color: "#7184d8", element: "Storm", hp: 43, attack: 15, power: "Thunder Pop", powerText: "A crackling blast of storm energy." },
  Bloom: { emoji: "🌸", color: "#f38eb6", element: "Bloom", hp: 52, attack: 13, power: "Petal Heal", powerText: "Restores 18 HP to your buddy." }
};
const starters = ["Sprout", "Breeze", "Ember"];

function createUsername() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `slime-${suffix}`;
}
function readSaves() { try { return JSON.parse(localStorage.getItem(APP_KEY) || "{}"); } catch { return {}; } }
function saveGame(game) { const saves = readSaves(); saves[game.username] = game; localStorage.setItem(APP_KEY, JSON.stringify(saves)); }
function loadGame(username) { return readSaves()[username]; }
function makeSlime(kind, level = 1) {
  const base = species[kind] || species.Sprout;
  const maxHp = base.hp + (level - 1) * 7;
  return { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, kind, name: kind, level, xp: 0, xpNext: 30, hp: maxHp, maxHp, attack: base.attack + (level - 1) * 2, element: base.element };
}
function newGame(username) { return { username, slimes: [], activeId: null, starterChosen: false, world: "meadow", wins: 0, berries: 6 }; }
function normalizeGame(game) {
  if (!game.slimes) {
    const old = game.slime || {};
    const s = makeSlime(old.name === "Sprig" ? "Sprout" : "Moss", old.level || 1);
    Object.assign(s, { name: old.name || s.name, xp: old.xp || 0, xpNext: old.xpNext || 30, hp: old.hp || s.maxHp, maxHp: old.maxHp || s.maxHp, attack: old.attack || s.attack });
    game.slimes = [s]; game.activeId = s.id; game.starterChosen = true;
  }
  game.slimes ||= []; game.berries ??= game.baits ?? 5; game.wins ??= 0; game.world ||= "meadow";
  game.slimes.forEach(s => { s.kind ||= "Sprout"; s.element ||= species[s.kind]?.element || "Leaf"; s.hp ??= s.maxHp || 40; s.maxHp ??= s.hp; s.attack ??= 8; s.xp ??= 0; s.xpNext ??= 30; });
  if (!game.slimes.some(s => s.id === game.activeId)) game.activeId = game.slimes[0]?.id || null;
  return game;
}
function activeSlime(game) { return game.slimes.find(s => s.id === game.activeId); }
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function slimeArt(slime, extra = "") {
  const info = species[slime.kind] || species.Sprout;
  return `<div class="slime-art ${extra}" data-kind="${escapeHtml(slime.kind)}" role="img" aria-label="${escapeHtml(slime.kind)} slime"><span class="slime-mark">${info.emoji}</span><span class="slime-eye eye-left"></span><span class="slime-eye eye-right"></span><span class="slime-mouth"></span><span class="slime-cheek cheek-left"></span><span class="slime-cheek cheek-right"></span></div>`;
}
function loginView() {
  document.querySelector("#app").innerHTML = `<main class="shell"><section class="card login-card"><div class="brand">🟢</div><h1>Slime Adventure</h1><p class="subtitle">Choose a buddy, explore colorful biomes, use slime powers, and tame new pals!</p><form id="login-form"><div class="field"><label for="username">Continue with your username</label><input id="username" autocomplete="username" maxlength="40" placeholder="slime-ABC123"></div><button class="primary" type="submit">Continue Adventure</button></form><button id="new-game" class="primary create-button">Start a New Adventure</button><p id="login-message" role="status"></p><p class="tiny">Your save stays in this browser.</p></section></main>`;
  document.querySelector("#new-game").onclick = () => { const saves = readSaves(); let username = createUsername(); while (saves[username]) username = createUsername(); const game = newGame(username); saveGame(game); startGame(username); };
  document.querySelector("#login-form").onsubmit = event => { event.preventDefault(); const username = document.querySelector("#username").value.trim(); if (!loadGame(username)) return document.querySelector("#login-message").textContent = "Save not found in this browser. Check your username or start a new adventure."; startGame(username); };
}
function startGame(username) {
  const game = normalizeGame(loadGame(username));
  if (!game) return loginView();
  if (!game.starterChosen) return starterView(game);
  saveGame(game);
  const slime = activeSlime(game), world = worlds.find(w => w.id === game.world) || worlds[0];
  document.querySelector("#app").innerHTML = `<main class="shell">
    <header class="topbar card"><div><h1>🟢 Slime Adventure</h1><span class="tiny">Trainer <strong>${escapeHtml(game.username)}</strong></span></div><button id="logout" class="skin-btn">Save &amp; Leave</button></header>
    <section class="biome-scene scene-${world.id}"><div class="scene-sun"></div><div class="scene-cloud cloud-one">☁️</div><div class="scene-cloud cloud-two">☁️</div><div class="scene-landscape">${world.id === "lake" ? "🏞️　🌊　🏞️" : world.id === "forest" ? "🌲　🌳　🍄　🌲" : world.id === "hills" ? "⛰️　🌋　⛰️" : world.id === "crystal" ? "🏔️　💎　🏔️" : "🌳　🌼　🌳　🌼"}</div><div class="scene-ground"></div><div class="scene-caption"><span>BIOME ${worlds.indexOf(world) + 1}</span><h2>${world.emoji} ${world.name}</h2><p>${world.scene}</p></div></section>
    <div class="layout"><aside class="card panel team-panel"><h2>Your Buddy</h2><div class="hero-slime-wrap">${slimeArt(slime)}</div><h3 class="buddy-name">${escapeHtml(slime.name)} <span class="element">${escapeHtml(slime.element)}</span></h3><div class="stats"><div class="stat-row"><strong>Level ${slime.level}</strong><span>${slime.xp} / ${slime.xpNext} XP</span></div><div class="bar"><div class="bar-fill xp-fill" style="width:${Math.min(100, slime.xp / slime.xpNext * 100)}%"></div></div><div class="stat-row"><strong>HP</strong><span id="buddy-hp-text">${slime.hp} / ${slime.maxHp}</span></div><div class="bar"><div id="buddy-hp-bar" class="bar-fill" style="width:${Math.max(0, slime.hp / slime.maxHp * 100)}%"></div></div></div><div class="power-card"><span>✨ ${escapeHtml(species[slime.kind].power)}</span><p>${escapeHtml(species[slime.kind].powerText)}</p></div><div class="notice">🏆 ${game.wins} wins · 🫐 ${game.berries} berries</div><div class="actions utility-actions"><button id="rest" class="action secondary">🏕️ Rest</button><button id="rename" class="action secondary">✏️ Rename</button></div></aside>
    <section class="card panel adventure-panel"><h2>Choose a Biome</h2><p class="muted">Tap an unlocked place to travel. Every biome has its own wild slimes!</p><div class="world-grid">${worlds.map(w => `<button class="world-card biome-${w.id} ${game.world === w.id ? "selected" : ""} ${slime.level < w.level ? "locked" : ""}" data-world="${w.id}" ${slime.level < w.level ? "disabled" : ""}><span>${w.emoji}</span><strong>${w.name}</strong><small>${slime.level < w.level ? `Unlock at Lv. ${w.level}` : w.wild.join(" · ")}</small></button>`).join("")}</div><button id="explore" class="primary explore-button">🌾 Search ${world.name} for slimes</button><div id="encounter" class="encounter" aria-live="polite"></div>
    <div class="section-title"><div><h2>Slime Pals</h2><p class="muted">Collection · ${game.slimes.length} slime${game.slimes.length === 1 ? "" : "s"}</p></div><span>🫐 ${game.berries}</span></div><div class="collection">${game.slimes.map(s => `<button class="slime-card ${s.id === slime.id ? "chosen" : ""}" data-select="${escapeHtml(s.id)}">${slimeArt(s)}<strong>${escapeHtml(s.name)}</strong><small>Lv. ${s.level} · ${escapeHtml(s.element)}</small></button>`).join("")}</div>
    <section class="fusion-box"><div class="section-title"><div><h2>✨ Slime Fusion</h2><p class="muted">Fuse two pals into a stronger hybrid. The two slimes are used up.</p></div></div>${game.slimes.length < 2 ? `<p class="fusion-hint">Tame one more slime to unlock fusion!</p>` : `<div class="fusion-controls"><label>Fuse <select id="fusion-a">${game.slimes.map(s => `<option value="${escapeHtml(s.id)}" ${s.id === slime.id ? "selected" : ""}>${escapeHtml(s.name)} (Lv. ${s.level})</option>`).join("")}</select></label><span>+</span><label>with <select id="fusion-b">${game.slimes.filter(s => s.id !== slime.id).map(s => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)} (Lv. ${s.level})</option>`).join("")}</select></label><button id="fuse" class="action">Fuse!</button></div>`}</section></section></div><footer>Progress saves automatically in this browser.</footer></main>`;
  document.querySelector("#logout").onclick = () => { saveGame(game); loginView(); };
  document.querySelector("#rest").onclick = () => { slime.hp = slime.maxHp; saveGame(game); startGame(username); };
  document.querySelector("#rename").onclick = () => { const name = prompt("Give your slime a name:", slime.name); if (name && name.trim()) { slime.name = name.trim().slice(0, 18); saveGame(game); startGame(username); } };
  document.querySelectorAll("[data-world]").forEach(button => button.onclick = () => { game.world = button.dataset.world; saveGame(game); startGame(username); });
  document.querySelectorAll("[data-select]").forEach(button => button.onclick = () => { game.activeId = button.dataset.select; saveGame(game); startGame(username); });
  document.querySelector("#explore").onclick = () => discover(game);
  const fuse = document.querySelector("#fuse"); if (fuse) fuse.onclick = () => fuseSlimes(game);
}
function starterView(game) {
  document.querySelector("#app").innerHTML = `<main class="shell"><header class="topbar card"><h1>🟢 Choose Your First Buddy</h1><span class="username">${escapeHtml(game.username)}</span></header><section class="card starter-panel"><h2>Pick your first slime!</h2><p class="muted">Each buddy has a different color, element, stats, and special power. You can tame the others later.</p><div class="starter-grid">${starters.map(kind => { const s = makeSlime(kind); return `<button class="starter-card" data-starter="${kind}">${slimeArt(s)}<h3>${species[kind].emoji} ${kind}</h3><span>${species[kind].element} · ${species[kind].hp} HP · ${species[kind].attack} ATK</span><strong>✨ ${species[kind].power}</strong><small>${species[kind].powerText}</small></button>`; }).join("")}</div></section></main>`;
  document.querySelectorAll("[data-starter]").forEach(button => button.onclick = () => { const s = makeSlime(button.dataset.starter); game.slimes = [s]; game.activeId = s.id; game.starterChosen = true; saveGame(game); startGame(game.username); });
}
function discover(game) {
  const world = worlds.find(w => w.id === game.world), kind = world.wild[Math.floor(Math.random() * world.wild.length)], level = Math.max(1, world.level + Math.floor(Math.random() * 3)), wild = makeSlime(kind, level);
  wild.maxHp += level * 3; wild.hp = wild.maxHp; wild.attack += level;
  const host = document.querySelector("#encounter");
  host.innerHTML = `<div class="wild-card scene-${world.id}"><div class="wild-art">${slimeArt(wild)}</div><div class="wild-info"><span class="eyebrow">A WILD SLIME APPEARED!</span><h3>${species[kind].emoji} ${kind} <span class="element">${wild.element} · Lv. ${level}</span></h3><div class="wild-hp-row"><strong>Wild HP</strong><span id="wild-hp-text">${wild.hp} / ${wild.maxHp}</span></div><div class="bar"><div id="wild-hp-bar" class="bar-fill wild-hp-fill" style="width:100%"></div></div><p id="encounter-result" class="muted">Use attacks or your special power to weaken it, then tame it!</p><div class="actions"><button id="weaken" class="action">⚔️ Weaken</button><button id="wild-power" class="action power-button">✨ ${escapeHtml(species[activeSlime(game).kind].power)}</button><button id="tame" class="action tame-button" disabled>🫐 Tame (weaken first)</button><button id="escape" class="action secondary">🏃 Leave</button></div></div></div>`;
  const result = document.querySelector("#encounter-result"), tame = document.querySelector("#tame"), buddy = activeSlime(game); let powerUsed = false;
  function updateWild(damage, label) {
    wild.hp = Math.max(1, wild.hp - damage);
    const retaliation = Math.max(1, wild.attack + Math.floor(Math.random() * 5) - 3);
    buddy.hp = Math.max(1, buddy.hp - retaliation);
    document.querySelector("#wild-hp-text").textContent = `${wild.hp} / ${wild.maxHp}`;
    document.querySelector("#wild-hp-bar").style.width = `${wild.hp / wild.maxHp * 100}%`;
    document.querySelector("#buddy-hp-text").textContent = `${buddy.hp} / ${buddy.maxHp}`;
    document.querySelector("#buddy-hp-bar").style.width = `${buddy.hp / buddy.maxHp * 100}%`;
    saveGame(game);
    if (wild.hp <= wild.maxHp * 0.62) { tame.disabled = false; tame.textContent = "🫐 Try to tame!"; }
    result.textContent = `${label} dealt ${damage} damage! The wild slime hit back for ${retaliation}. ${tame.disabled ? "Keep weakening it!" : "It's weak enough to tame."}`;
  }
  document.querySelector("#escape").onclick = () => { host.innerHTML = ""; };
  document.querySelector("#weaken").onclick = () => updateWild(Math.max(4, buddy.attack + Math.floor(Math.random() * 7) - 2), buddy.name);
  document.querySelector("#wild-power").onclick = () => {
    if (powerUsed) return;
    powerUsed = true;
    const info = species[buddy.kind]; let damage = Math.round(buddy.attack * 1.8);
    if (info.element === "Water" || info.element === "Bloom" || buddy.kind === "Sprout") { const heal = Math.min(buddy.maxHp - buddy.hp, buddy.kind === "Sprout" ? 8 : 14); buddy.hp += heal; document.querySelector("#buddy-hp-text").textContent = `${buddy.hp} / ${buddy.maxHp}`; document.querySelector("#buddy-hp-bar").style.width = `${buddy.hp / buddy.maxHp * 100}%`; result.textContent = `${info.power}! ${buddy.name} used its power and recovered ${heal} HP.`; }
    else result.textContent = `${info.power}! ${buddy.name} unleashed its special move!`;
    updateWild(damage, info.power);
    document.querySelector("#wild-power").disabled = true;
    document.querySelector("#wild-power").textContent = "✨ Power used";
  };
  tame.onclick = () => {
    if (tame.disabled) return;
    if (game.berries <= 0) { result.textContent = "No berries left! Win battles to earn more."; return; }
    game.berries--;
    const chance = Math.max(.25, Math.min(.95, .98 - (wild.hp / wild.maxHp) * .95));
    if (Math.random() < chance) {
      wild.id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`; wild.xp = 0; wild.xpNext = 30;
      game.slimes.push(wild); game.berries++; saveGame(game);
      result.textContent = `${kind} is tamed and joined your pals! You found a bonus berry.`;
      tame.disabled = true; document.querySelector("#weaken").disabled = true; document.querySelector("#wild-power").disabled = true;
      setTimeout(() => startGame(game.username), 1600);
    } else { saveGame(game); tame.disabled = true; result.textContent = `${kind} slipped away from the berry! Weaken another wild slime and try again.`; document.querySelector("#weaken").disabled = true; document.querySelector("#wild-power").disabled = true; }
  };
}
function fuseSlimes(game) {
  const a = document.querySelector("#fusion-a").value, b = document.querySelector("#fusion-b").value;
  if (!a || !b || a === b) return;
  const first = game.slimes.find(s => s.id === a), second = game.slimes.find(s => s.id === b); if (!first || !second) return;
  const pair = [first.kind, second.kind].sort().join("+");
  const recipes = { "Breeze+Ember": "Storm", "Dew+Frost": "Crystal", "Ember+Moss": "Sunflare", "Bubble+Moss": "Bloom", "Ember+Shadow": "Sunflare", "Crystal+Shadow": "Storm", "Breeze+Moss": "Bloom" };
  const kind = recipes[pair] || ["Sunflare", "Storm", "Bloom"][Math.floor(Math.random() * 3)], level = Math.max(first.level, second.level) + 1, hybrid = makeSlime(kind, level);
  hybrid.name = `${first.name}×${second.name}`; hybrid.maxHp += 10; hybrid.hp = hybrid.maxHp; hybrid.attack += 3;
  game.slimes = game.slimes.filter(s => s.id !== first.id && s.id !== second.id); game.slimes.push(hybrid); game.activeId = hybrid.id; saveGame(game);
  alert(`Fusion complete! ${hybrid.name} is a level ${level} ${hybrid.element} slime with ${species[kind].power}!`); startGame(game.username);
}
loginView();
