const APP_KEY = "slime-adventure-saves";

const worlds = [
  { id: "meadow", name: "Sprout Fields", level: 1, emoji: "🌱", color: "meadow", wild: ["Moss", "Breeze", "Dew"] },
  { id: "forest", name: "Mossy Woods", level: 3, emoji: "🌳", color: "forest", wild: ["Moss", "Shadow", "Breeze"] },
  { id: "lake", name: "Dewfall Lake", level: 5, emoji: "💧", color: "lake", wild: ["Dew", "Bubble", "Frost"] },
  { id: "hills", name: "Amber Hills", level: 8, emoji: "⛰️", color: "hills", wild: ["Ember", "Moss", "Crystal"] },
  { id: "crystal", name: "Crystal Peak", level: 12, emoji: "🔮", color: "crystal", wild: ["Crystal", "Frost", "Shadow"] }
];

const species = {
  Moss: { emoji: "🌿", skin: "meadow", element: "Leaf", hp: 42, attack: 8 },
  Breeze: { emoji: "☁️", skin: "bubble", element: "Air", hp: 36, attack: 10 },
  Dew: { emoji: "💧", skin: "bubble", element: "Water", hp: 40, attack: 9 },
  Ember: { emoji: "🔥", skin: "sunset", element: "Fire", hp: 35, attack: 12 },
  Shadow: { emoji: "🌙", skin: "berry", element: "Shadow", hp: 38, attack: 11 },
  Bubble: { emoji: "🫧", skin: "bubble", element: "Water", hp: 45, attack: 7 },
  Frost: { emoji: "❄️", skin: "bubble", element: "Frost", hp: 41, attack: 10 },
  Crystal: { emoji: "💎", skin: "gold", element: "Crystal", hp: 39, attack: 13 },
  Sprout: { emoji: "🌱", skin: "meadow", element: "Leaf", hp: 40, attack: 8 },
  Sunflare: { emoji: "🌟", skin: "gold", element: "Light", hp: 45, attack: 14 },
  Storm: { emoji: "🌩️", skin: "berry", element: "Storm", hp: 43, attack: 15 },
  Bloom: { emoji: "🌸", skin: "sunset", element: "Bloom", hp: 52, attack: 13 }
};

const starters = ["Sprout", "Breeze", "Ember"];

function createUsername() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `slime-${suffix}`;
}

function readSaves() {
  try { return JSON.parse(localStorage.getItem(APP_KEY) || "{}"); }
  catch { return {}; }
}
function writeSaves(saves) { localStorage.setItem(APP_KEY, JSON.stringify(saves)); }
function saveGame(game) { const saves = readSaves(); saves[game.username] = game; writeSaves(saves); }
function loadGame(username) { return readSaves()[username]; }
function makeSlime(kind, level = 1) {
  const base = species[kind] || species.Sprout;
  return { id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`, kind, name: kind, level, xp: 0, xpNext: 30, hp: base.hp + (level - 1) * 7, maxHp: base.hp + (level - 1) * 7, attack: base.attack + (level - 1) * 2, skin: base.skin, element: base.element };
}
function newGame(username) { return { username, slimes: [], activeId: null, starterChosen: false, world: "meadow", wins: 0, baits: 5, discoveries: 0 }; }
function normalizeGame(game) {
  if (!game.slimes) {
    const old = game.slime || {};
    const s = makeSlime(old.name === "Sprig" ? "Sprout" : "Moss", old.level || 1);
    Object.assign(s, { name: old.name || s.name, xp: old.xp || 0, xpNext: old.xpNext || 30, hp: old.hp || s.maxHp, maxHp: old.maxHp || s.maxHp, attack: old.attack || s.attack, skin: old.skin || s.skin });
    game.slimes = [s]; game.activeId = s.id; game.starterChosen = true;
  }
  game.slimes ||= []; game.baits ??= 5; game.wins ??= 0; game.discoveries ??= game.slimes.length; game.world ||= "meadow";
  if (!game.slimes.some(s => s.id === game.activeId)) game.activeId = game.slimes[0]?.id || null;
  return game;
}
function activeSlime(game) { return game.slimes.find(s => s.id === game.activeId); }
function h(value) { return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]); }

function slimeArt(slime, extra = "") {
  const info = species[slime.kind] || species.Sprout;
  return `<div class="slime-art ${extra}" data-skin="${h(slime.skin || info.skin)}"><span>${info.emoji}</span><i></i><i></i></div>`;
}

function loginView() {
  document.querySelector("#app").innerHTML = `<main class="shell"><section class="card login-card"><div class="brand">🟢</div><h1>Slime Adventure</h1><p class="subtitle">Choose a slime, explore new worlds, and discover amazing fusions!</p><form id="login-form"><div class="field"><label for="username">Continue with your username</label><input id="username" autocomplete="username" maxlength="40" placeholder="slime-ABC123"></div><button class="primary" type="submit">Continue Adventure</button></form><button id="new-game" class="primary create-button">Start a New Adventure</button><p id="login-message" role="status"></p><p class="tiny">Your save stays in this browser.</p></section></main>`;
  document.querySelector("#new-game").onclick = () => {
    const saves = readSaves(); let username = createUsername();
    while (saves[username]) username = createUsername();
    const game = newGame(username); saveGame(game); startGame(username);
  };
  document.querySelector("#login-form").onsubmit = event => {
    event.preventDefault(); const username = document.querySelector("#username").value.trim();
    const game = loadGame(username);
    if (!game) return document.querySelector("#login-message").textContent = "We couldn't find that save in this browser. Check the username or start a new adventure.";
    startGame(username);
  };
}

function startGame(username) {
  const game = normalizeGame(loadGame(username));
  if (!game) return loginView();
  if (!game.starterChosen) return starterView(game);
  saveGame(game);
  const slime = activeSlime(game); const world = worlds.find(w => w.id === game.world) || worlds[0];
  const unlocked = worlds.filter(w => slime.level >= w.level);
  document.querySelector("#app").innerHTML = `<main class="shell">
    <header class="topbar card"><div><h1>🟢 Slime Adventure</h1><span class="tiny">Trainer <strong>${h(game.username)}</strong></span></div><button id="logout" class="skin-btn">Save &amp; Leave</button></header>
    <section class="world-banner card world-${world.id}"><div><p class="eyebrow">YOU ARE EXPLORING</p><h2>${world.emoji} ${world.name}</h2><p>Wild slimes are waiting in the tall grass!</p></div><div class="world-level">🌍 ${unlocked.length} / ${worlds.length} worlds</div></section>
    <div class="layout">
      <aside class="card panel team-panel"><h2>Your Buddy</h2><div class="hero-slime-wrap">${slimeArt(slime)}</div><h3 class="buddy-name">${h(slime.name)} <span class="element">${h(slime.element)}</span></h3>
        <div class="stats"><div class="stat-row"><strong>Level ${slime.level}</strong><span>${slime.xp} / ${slime.xpNext} XP</span></div><div class="bar"><div class="bar-fill xp-fill" style="width:${Math.min(100,slime.xp/slime.xpNext*100)}%"></div></div><div class="stat-row"><strong>HP</strong><span>${slime.hp} / ${slime.maxHp}</span></div><div class="bar"><div class="bar-fill" style="width:${Math.max(0,slime.hp/slime.maxHp*100)}%"></div></div></div>
        <div class="notice">🏆 ${game.wins} wins &nbsp; · &nbsp; 🫐 ${game.baits} tame berries</div><div class="actions utility-actions"><button id="rest" class="action secondary">🏕️ Rest</button><button id="rename" class="action secondary">✏️ Rename</button></div>
      </aside>
      <section class="card panel adventure-panel"><h2>Explore the World</h2><p class="muted">Pick a place to visit. New worlds unlock as your buddy levels up.</p><div class="world-grid">${worlds.map(w=>`<button class="world-card ${game.world===w.id?"selected":""} ${slime.level<w.level?"locked":""}" data-world="${w.id}" ${slime.level<w.level?"disabled":""}><span>${w.emoji}</span><strong>${w.name}</strong><small>${slime.level<w.level?`Unlock at Lv. ${w.level}`:"Explore here"}</small></button>`).join("")}</div>
        <button id="explore" class="primary explore-button">🌾 Explore ${world.name}</button><div id="encounter" class="encounter" aria-live="polite"></div>
        <div class="section-title"><div><h2>Slime Pals</h2><p class="muted">Your collection · ${game.slimes.length} slime${game.slimes.length===1?"":"s"}</p></div><span>🫐 ${game.baits} berries</span></div>
        <div class="collection">${game.slimes.map(s=>`<button class="slime-card ${s.id===slime.id?"chosen":""}" data-select="${h(s.id)}">${slimeArt(s)}<strong>${h(s.name)}</strong><small>Lv. ${s.level} · ${h(s.element)}</small></button>`).join("")}</div>
        <section class="fusion-box"><div class="section-title"><div><h2>✨ Slime Fusion</h2><p class="muted">Fuse two pals into a powerful new hybrid. The second slime is used up.</p></div></div>${game.slimes.length<2?`<p class="fusion-hint">Tame one more slime to unlock fusion!</p>`:`<div class="fusion-controls"><label>Fuse <select id="fusion-a">${game.slimes.map(s=>`<option value="${h(s.id)}" ${s.id===slime.id?"selected":""}>${h(s.name)} (Lv. ${s.level})</option>`).join("")}</select></label><span>+</span><label>with <select id="fusion-b">${game.slimes.filter(s=>s.id!==slime.id).map(s=>`<option value="${h(s.id)}">${h(s.name)} (Lv. ${s.level})</option>`).join("")}</select></label><button id="fuse" class="action">Fuse!</button></div>`}</section>
      </section>
    </div><footer>Progress saves automatically in this browser. Keep your username to continue later.</footer></main>`;

  document.querySelector("#logout").onclick=()=>{saveGame(game);loginView();};
  document.querySelector("#rest").onclick=()=>{slime.hp=slime.maxHp;saveGame(game);startGame(username);};
  document.querySelector("#rename").onclick=()=>{const name=prompt("Give your slime a name:",slime.name);if(name&&name.trim()){slime.name=name.trim().slice(0,18);saveGame(game);startGame(username);}};
  document.querySelectorAll("[data-world]").forEach(button=>button.onclick=()=>{game.world=button.dataset.world;saveGame(game);startGame(username);});
  document.querySelectorAll("[data-select]").forEach(button=>button.onclick=()=>{game.activeId=button.dataset.select;saveGame(game);startGame(username);});
  document.querySelector("#explore").onclick=()=>discover(game);
  const fuseButton=document.querySelector("#fuse"); if(fuseButton) fuseButton.onclick=()=>fuseSlimes(game);
}

function starterView(game) {
  document.querySelector("#app").innerHTML=`<main class="shell"><header class="topbar card"><h1>🟢 Choose Your First Buddy</h1><span class="username">${h(game.username)}</span></header><section class="card starter-panel"><h2>Every great adventure starts with a friend!</h2><p class="muted">Pick one slime to begin. You can tame the others out in the wild.</p><div class="starter-grid">${starters.map(kind=>{const s=makeSlime(kind);return `<button class="starter-card" data-starter="${kind}">${slimeArt(s)}<h3>${species[kind].emoji} ${kind}</h3><span>${species[kind].element} · ${species[kind].hp} HP · ${species[kind].attack} ATK</span><strong>Choose ${kind}</strong></button>`;}).join("")}</div></section></main>`;
  document.querySelectorAll("[data-starter]").forEach(button=>button.onclick=()=>{const s=makeSlime(button.dataset.starter);game.slimes=[s];game.activeId=s.id;game.starterChosen=true;game.discoveries=1;saveGame(game);startGame(game.username);});
}

function discover(game) {
  const world=worlds.find(w=>w.id===game.world);const kind=world.wild[Math.floor(Math.random()*world.wild.length)];const level=Math.max(1,world.level+Math.floor(Math.random()*3));const wild=makeSlime(kind,level);wild.maxHp+=level*3;wild.hp=wild.maxHp;wild.attack+=level;
  const host=document.querySelector("#encounter");
  host.innerHTML=`<div class="wild-card"><div class="wild-art">${slimeArt(wild,"wild-art-slime")}</div><div class="wild-info"><span class="eyebrow">A WILD SLIME APPEARED!</span><h3>${species[kind].emoji} ${kind} <span class="element">${wild.element}</span></h3><p>Level ${level} · ${wild.maxHp} HP</p><div class="actions"><button id="tame" class="action">🫐 Try to tame</button><button id="battle-wild" class="action secondary">⚔️ Battle for XP</button></div><p id="encounter-result" class="muted"></p></div></div>`;
  document.querySelector("#tame").onclick=()=>{
    const result=document.querySelector("#encounter-result");if(game.baits<=0){result.textContent="You're out of tame berries! Restock by winning battles.";return;}
    game.baits--;if(Math.random()<.78){wild.id=`${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;wild.xp=0;wild.xpNext=30;game.slimes.push(wild);game.discoveries++;game.baits+=1;saveGame(game);result.textContent=`Tamed! ${kind} joined your pals! You found a bonus berry too.`;document.querySelector("#tame").disabled=true;document.querySelector("#battle-wild").disabled=true;setTimeout(()=>startGame(game.username),1300);}else{saveGame(game);result.textContent="It slipped away! Try again, or battle it for XP.";document.querySelector("#tame").disabled=true;}
  };
  document.querySelector("#battle-wild").onclick=()=>battle(game,wild);
}

function battle(game,wild) {
  const host=document.querySelector("#encounter");let enemyHp=wild.maxHp;let locked=false;
  host.innerHTML=`<div class="battle-card"><div class="battle-top"><strong>⚔️ ${h(wild.name)} · Lv. ${wild.level}</strong><span>Enemy HP ${enemyHp}</span></div><div class="battle-arena">${slimeArt(activeSlime(game))}<span class="versus">VS</span>${slimeArt(wild,"enemy")}</div><p id="battle-log" class="log">${h(activeSlime(game).name)} is ready!</p><button id="attack" class="action">💥 Bounce Attack</button><button id="battle-run" class="action secondary">Run away</button></div>`;
  document.querySelector("#battle-run").onclick=()=>{host.innerHTML="";};
  document.querySelector("#attack").onclick=()=>{if(locked)return;const s=activeSlime(game);const damage=Math.max(3,s.attack+Math.floor(Math.random()*7)-2);enemyHp-=damage;if(enemyHp<=0){locked=true;const xp=12+wild.level*7;s.xp+=xp;game.wins++;game.baits=Math.min(9,game.baits+1);let levelMessage="";while(s.xp>=s.xpNext){s.xp-=s.xpNext;s.level++;s.xpNext=Math.floor(s.xpNext*1.35);s.maxHp+=8;s.hp=s.maxHp;s.attack+=2;levelMessage=` ${s.name} reached level ${s.level}!`;}
      saveGame(game);document.querySelector("#battle-log").textContent=`Victory! ${s.name} earned ${xp} XP and you found a berry.${levelMessage}`;document.querySelector("#attack").disabled=true;setTimeout(()=>startGame(game.username),1800);return;}
    const taken=Math.max(2,wild.attack+Math.floor(Math.random()*5)-2);s.hp=Math.max(1,s.hp-taken);saveGame(game);document.querySelector(".battle-top span").textContent=`Enemy HP ${enemyHp}`;document.querySelector("#battle-log").textContent=`You dealt ${damage} damage! ${s.name} took ${taken}.`;};
}

function fuseSlimes(game) {
  const firstId=document.querySelector("#fusion-a").value,secondId=document.querySelector("#fusion-b").value;
  if(!firstId||!secondId||firstId===secondId)return;
  const first=game.slimes.find(s=>s.id===firstId),second=game.slimes.find(s=>s.id===secondId);if(!first||!second)return;
  const pair=[first.kind,second.kind].sort().join("+");
  const fusionKinds={"Breeze+Ember":"Storm","Dew+Frost":"Crystal","Ember+Moss":"Sunflare","Bubble+Moss":"Bloom","Ember+Shadow":"Sunflare","Crystal+Shadow":"Storm","Breeze+Moss":"Bloom"};
  const kind=fusionKinds[pair]||(["Sunflare","Storm","Bloom"][Math.floor(Math.random()*3)]);
  const level=Math.max(first.level,second.level)+1;const hybrid=makeSlime(kind,level);hybrid.name=`${first.name}×${second.name}`;hybrid.xp=0;hybrid.maxHp+=10;hybrid.hp=hybrid.maxHp;hybrid.attack+=3;
  game.slimes=game.slimes.filter(s=>s.id!==first.id&&s.id!==second.id);game.slimes.push(hybrid);game.activeId=hybrid.id;game.discoveries++;saveGame(game);
  alert(`Fusion complete! ${first.name} and ${second.name} became ${hybrid.name}, a level ${level} ${hybrid.element} slime!`);startGame(game.username);
}

loginView();
