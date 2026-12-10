const APP_KEY = "slime-adventure-saves";

const zones = [
  { name: "Sprout Fields", level: 1 },
  { name: "Mossy Woods", level: 3 },
  { name: "Dewfall Lake", level: 5 },
  { name: "Amber Hills", level: 8 },
  { name: "Crystal Peak", level: 12 }
];

const skins = [
  { id: "meadow", name: "Meadow", unlocked: true },
  { id: "sunset", name: "Sunset", unlocked: true, level: 3 },
  { id: "bubble", name: "Bubble", unlocked: true, level: 5 },
  { id: "berry", name: "Berry", unlocked: true, level: 7 },
  { id: "gold", name: "Golden", unlocked: true, level: 10 }
];

function createUsername() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += chars[Math.floor(Math.random() * chars.length)];
  return `slime-${suffix}`;
}

function reads() {
  try { return JSON.parse(localStorage.getItem(APP_KEY) || "{}"); }
  catch { return {}; }
}

function writes(saves) { localStorage.setItem(APP_KEY, JSON.stringify(saves)); }

function newGame(username) {
  return {
    username,
    slime: { name: "Sprig", level: 1, xp: 0, xpNext: 30, hp: 40, maxHp: 40, attack: 8, skin: "meadow" },
    zone: 0,
    wins: 0,
    potions: 3
  };
}

function saveGame(game) {
  const saves = reads();
  saves[game.username] = game;
  writes(saves);
}

function loadGame(username) {
  return reads()[username];
}

function slimeMarkup(skin, enemy = false) {
  return `<div class="slime ${enemy ? "enemy" : ""}" data-skin="${skin}">
    <div class="eyes"><span class="eye"></span><span class="eye"></span></div>
  </div>`;
}

function loginView() {
  document.querySelector("#app").innerHTML = `
    <main class="shell">
      <section class="card login-card">
        <div class="brand">🟢</div>
        <h1>Slime Adventure</h1>
        <p class="subtitle">Tame blobs, level up, and explore a tiny wild world.</p>
        <form id="login-form">
          <div class="field">
            <label for="username">Continue with username</label>
            <input id="username" autocomplete="username" maxlength="40" placeholder="slime-ABC123">
          </div>
          <button class="primary" type="submit">Continue Adventure</button>
        </form>
        <button id="new-game" class="primary" style="margin-top:12px;background:#bfe5d4">Create New Adventurer</button>
        <p id="login-message"></p>
      </section>
    </main>`;

  document.querySelector("#new-game").addEventListener("click", () => {
    const username = createUsername();
    saveGame(newGame(username));
    startGame(username);
  });

  document.querySelector("#login-form").addEventListener("submit", (event) => {
    event.preventEvent;
  });
}

// Fix form handler after the initial render function.
const originalLoginView = loginView;
loginView = function() {
  originalLoginView();
  document.querySelector("#login-form").onsubmit = (event) => {
    event.preventDefault();
    const input = document.querySelector("#username");
    const username = input.value.trim();
    if (!username) {
      document.querySelector("#login-message").textContent = "Enter or create a username.";
      return;
    }
    let game = loadGame(username);
    if (!game) {
      document.querySelector("#login-message").textContent = "No save found for that username.";
      return;
    }
    startGame(username);
  };
};

function startGame(username) {
  let game = loadGame(username);
  if (!game) return loginView();

  document.querySelector("#app").innerHTML = `
    <main class="shell">
      <header class="topbar card">
        <h1>Slime Adventure</h1>
        <div>
          <span class="username">${escapeHtml(game.username)}</span>
          <button id="logout" class="skin-btn" style="margin-left:8px">Leave</button>
        </div>
      </header>
      <div class="layout">
        <aside class="card panel">
          <h2>${escapeHtml(game.slime.name)}</h2>
          <div class="hero-slime-wrap">${slimeMarkup(game.slime.skin)}</div>
          <div class="stats">
            <div class="stat-row"><strong>Lv. ${game.slime.level}</strong><div class="bar"><div class="bar-fill xp-fill" style="width:${100 * game.slime.xp / game.slime.xpNext}%"></div></div></div>
            <div class="stat-row"><strong>HP</strong><div class="bar"><div id="hero-hp" class="bar-fill" style="width:100%"></div></div></div>
          </div>
          <div class="notice">Wins: ${game.wins} · Potions: ${game.potions}</div>
          <h3>Skins</h3>
          <div class="skins">
            ${skins.map(s => {
              const locked = game.slime.level < (s.level || 1);
              return `<button class="skin-btn ${game.slime.skin === s.id ? "selected" : ""} ${locked ? "locked" : ""}" data-skin="${s.id}" ${locked ? "disabled" : ""}>${s.name}${locked ? ` · Lv${s.level}` : ""}</button>`;
            }).join("")}
          </div>
        </aside>

        <section class="card panel">
          <h2>World Map</h2>
          <div class="map">
            ${zones.map((zone, i) => `<div class="zone ${i <= Math.floor((game.slime.level - 1) / 2) ? "unlocked" : ""} ${i === game.zone ? "current" : ""}" data-zone="${i}">${zone.name}<br><small>Lv. ${zone.level}</span></small></div>`).join("")}
          </div>
          <div class="actions">
            <button id="explore" class="action">Explore</button>
            <button id="potion" class="action secondary">Use Potion</button>
            <button id="rest" class="action secondary">Rest</button>
            <button id="rename" class="action danger">Rename Slime</button>
          </div>
          <div id="battle" class="battle"></div>
        </section>
      </div>
    </main>`;

  document.querySelector("#logout").onclick = () => loginView();

  document.querySelectorAll(".skin-btn[data-skin]").forEach(button => button.onclick = () => {
    game.slime.skin = button.dataset.skin;
    saveGame(game);
    startGame(username);
  });

  document.querySelector("#rest").onclick = () => {
    game.slime.hp = game.slime.maxHp;
    saveGame(game);
    updateHeroHp(game);
    showNotice("Your slime is fully rested!");
  };

  document.querySelector("#potion").onclick = () => {
    if (game.potions <= 0) return showNotice("You are out of potions.");
    if (game.slime.hp === game.slime.maxHp) return showNotice("HP is already full.");
    game.potions--;
    game.slime.hp = Math.min(game.slime.maxHp, game.slime.hp + 20);
    saveGame(game);
    updateHeroHp(game);
    startGame(username);
  };

  document.querySelector("#rename").onclick = () => {
    const name = prompt("Name your slime:", game.slime.name);
    if (!name) return;
    game.slime.name = name.trim().slice(0, 16) || game.slime.name;
    saveGame(game);
    startGame(username);
  };

  document.querySelector("#explore").onclick = () => beginBattle(game);

  document.querySelectorAll(".zone[data-zone]").forEach(zone => zone.onclick = () => {
    const index = Number(zone.dataset.zone);
    const required = zones[index].level;
    if (game.slime.level < required) return showNotice(`Reach level ${required} to enter ${zones[index].name}.`);
    game.zone = index;
    saveGame(game);
    startGame(username);
  });

  updateHeroHp(game);
}

function beginBattle(game) {
  const zone = zones[game.zone];
  const enemyLevel = Math.max(1, zone.level + Math.floor(Math.random() * 3));
  const enemy = {
    name: ["Muddy", "Twig", "Bouncy", "Shadow"][game.zone] + " Slime",
    level: enemyLevel,
    hp: 24 + enemyLevel * 7,
    maxHp: 24 + enemyLevel * 7,
    attack: 5 + enemyLevel * 2
  };

  document.querySelector("#battle").innerHTML = `
    <div class="battle-head"><h3>Wild ${enemy.name}!</h3><strong>Lv. ${enemy.level}</strong></div>
    <div class="battle-arena">
      <div>${slimeMarkup(game.slime.skin)}<small>Your slime</small></div>
      <div>${slimeMarkup(["meadow","sunset","bubble","berry","gold"][game.zone], true)}<small>Enemy</small></div>
    </div>
    <div class="log" id="battle-log">Choose an action!</div>
    <div class="actions">
      <button id="attack" class="action">Bounce Attack</button>
      <button id="heal" class="action secondary">Drink Potion</button>
      <button id="run" class="action danger">Run Away</button>
    </div>`;

  const log = document.querySelector("#battle-log");

  document.querySelector("#run").onclick = () => {
    document.querySelector("#battle").innerHTML = "";
    showNotice("You escaped back to the map.");
  };

  document.querySelector("#heal").onclick = () => {
    if (game.potions <= 0) return log.textContent = "No potions left!";
    game.potions--;
    game.slime.hp = Math.min(game.slime.maxHp, game.slime.hp + 20);
    updateHeroHp(game);
    log.textContent = `${game.slime.name} recovered 20 HP!`;
  };

  document.querySelector("#attack").onclick = () => {
    const playerDamage = Math.max(1, game.slime.attack + Math.floor(Math.random() * 6) - 2);
    enemy.hp -= playerDamage;
    if (enemy.hp <= 0) return winBattle(game, enemy, log);

    const enemyDamage = Math.max(1, enemy.attack + Math.floor(Math.random() * 5) - 2);
    game.slime.hp -= enemyDamage;
    updateHeroHp(game);

    if (game.slime.hp <= 0) {
      game.slime.hp = game.slime.maxHp;
      saveGame(game);
      log.textContent = `${game.slime.name} fainted and returned safely. HP restored!`;
      document.querySelector("#attack").disabled = true;
      document.querySelector("#heal").disabled = true;
      return;
    }

    log.textContent = `${game.slime.name} dealt ${playerDamage}! The enemy dealt ${enemyDamage}!`;
  };
}

function winBattle(game, enemy, log) {
  const xp = 12 + enemy.level * 5;
  game.wins++;
  game.slime.xp += xp;
  let levelUpMessage = "";

  while (game.slime.xp >= game.slime.xpNext) {
    game.slime.xp -= game.slime.xpNext;
    game.slime.level++;
    game.slime.xpNext = Math.floor(game.slime.xpNext * 1.35);
    game.slime.maxHp += 8;
    game.slime.attack += 3;
    game.slime.hp = game.slime.maxHp;
    levelUpMessage = ` Level up! ${game.slime.name} is now level ${game.slime.level}!`;
  }

  saveGame(game);
  log.textContent = `Victory! Gained ${xp} XP.${levelUpMessage}`;
  document.querySelector("#attack").disabled = true;
  document.querySelector("#heal").disabled = true;
  setTimeout(() => startGame(game.username), 1500);
}

function updateHeroHp(game) {
  const bar = document.querySelector("#hero-hp");
  if (bar) bar.style.width = `${100 * Math.max(0, game.slime.hp) / game.slime.maxHp}%`;
}

function showNotice(message) {
  let notice = document.querySelector(".notice");
  if (!notice) {
    notice = document.createElement("div");
    notice.className = "notice";
    document.querySelector(".panel:last-child").prepend(notice);
  }
  notice.textContent = message;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
}

loginView();
