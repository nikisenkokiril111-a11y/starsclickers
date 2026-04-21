/**
 * CRYPTO CLICKER — Game Logic
 * Pure JS, no dependencies
 */

// ─── Telegram WebApp init ─────────────────────────────────────────────────────
const tg = window.Telegram?.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
  tg.setHeaderColor('#020408');
  tg.setBackgroundColor('#020408');
}

// ─── Game State ───────────────────────────────────────────────────────────────
const DEFAULT_STATE = {
  coins:        0,
  totalCoins:   0,   // all-time earned
  totalClicks:  0,
  coinsPerClick: 1,
  coinsPerSec:  0,
  level:        1,
  xp:           0,
  xpNeeded:     100,
  prestigeCount: 0,
  upgrades: {
    click1:    { level: 0, maxLevel: 10 },  // +1/click
    click5:    { level: 0, maxLevel: 5  },  // +5/click
    click10:   { level: 0, maxLevel: 3  },  // +10/click
    autoFarm1: { level: 0, maxLevel: 5  },  // +1/sec
    autoFarm5: { level: 0, maxLevel: 5  },  // +5/sec
    multi2:    { level: 0, maxLevel: 1  },  // x2 passive
    multi5:    { level: 0, maxLevel: 1  },  // x5 passive
  },
  boosts: {
    x2:       { active: false, expiresAt: 0, multiplier: 2  },
    x5:       { active: false, expiresAt: 0, multiplier: 5  },
    autoFarm: { active: false, expiresAt: 0, coinsPerSec: 50 },
  },
};

let state = loadState();

// ─── Upgrade Definitions ──────────────────────────────────────────────────────
const UPGRADES = [
  {
    id: 'click1',
    icon: '👆',
    name: 'Click Power I',
    desc: '+1 coin per click',
    baseCost: 50,
    costMult: 1.5,
    apply(lvl) { return lvl * 1; },
    stat: 'coinsPerClick',
  },
  {
    id: 'click5',
    icon: '⚡',
    name: 'Click Power II',
    desc: '+5 coins per click',
    baseCost: 500,
    costMult: 2,
    apply(lvl) { return lvl * 5; },
    stat: 'coinsPerClick',
  },
  {
    id: 'click10',
    icon: '💥',
    name: 'Click Power III',
    desc: '+10 coins per click',
    baseCost: 5000,
    costMult: 2.5,
    apply(lvl) { return lvl * 10; },
    stat: 'coinsPerClick',
  },
  {
    id: 'autoFarm1',
    icon: '🤖',
    name: 'Auto Miner I',
    desc: '+1 coin per second',
    baseCost: 200,
    costMult: 1.8,
    apply(lvl) { return lvl * 1; },
    stat: 'coinsPerSec',
  },
  {
    id: 'autoFarm5',
    icon: '🏭',
    name: 'Auto Miner II',
    desc: '+5 coins per second',
    baseCost: 2000,
    costMult: 2,
    apply(lvl) { return lvl * 5; },
    stat: 'coinsPerSec',
  },
  {
    id: 'multi2',
    icon: '✨',
    name: 'x2 Multiplier',
    desc: 'Double all passive income',
    baseCost: 10000,
    costMult: 1,
    apply(lvl) { return lvl; },
    stat: 'multi',
  },
  {
    id: 'multi5',
    icon: '🌟',
    name: 'x5 Multiplier',
    desc: '5× all passive income',
    baseCost: 100000,
    costMult: 1,
    apply(lvl) { return lvl; },
    stat: 'multi',
  },
];

// ─── Shop Items ────────────────────────────────────────────────────────────────
const SHOP = [
  {
    id: 'boost_x2',
    icon: '⚡',
    name: 'x2 Click Boost',
    desc: 'Double your click power for 1 hour',
    stars: 5,
    duration: 3600,
    boostKey: 'x2',
  },
  {
    id: 'autofarm',
    icon: '🤖',
    name: 'Auto-Farm 24h',
    desc: 'Earn 50 coins/sec automatically for 24 hours',
    stars: 10,
    duration: 86400,
    boostKey: 'autoFarm',
  },
  {
    id: 'boost_x5',
    icon: '🚀',
    name: 'x5 Mega Boost',
    desc: '5× click power for 2 hours',
    stars: 20,
    duration: 7200,
    boostKey: 'x5',
  },
  {
    id: 'lucky_case',
    icon: '🎁',
    name: 'Lucky Case',
    desc: 'Open for a random reward — coins, boosts or a rare multiplier!',
    stars: 15,
    duration: null,
    boostKey: null,
  },
];

// ─── DOM Refs ─────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const el = {
  coins:       $('coins'),
  coinsPerSec: $('cps'),
  perClick:    $('per-click'),
  totalClicks: $('total-clicks'),
  level:       $('level'),
  xpFill:      $('xp-fill'),
  xpLabel:     $('xp-label'),
  clickBtn:    $('click-btn'),
  clickArena:  $('click-arena'),
  boostsActive: $('boosts-active'),
  upgradeList:  $('upgrade-list'),
  shopList:     $('shop-list'),
  statsPanel:   $('stats-panel'),
  toast:        $('toast'),
};

// ─── Save / Load ──────────────────────────────────────────────────────────────
function saveState() {
  try { localStorage.setItem('cryptoClicker_v2', JSON.stringify(state)); } catch {}
}

function loadState() {
  try {
    const raw = localStorage.getItem('cryptoClicker_v2');
    if (raw) return Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), JSON.parse(raw));
  } catch {}
  return JSON.parse(JSON.stringify(DEFAULT_STATE));
}

// ─── Derived Stats ─────────────────────────────────────────────────────────────
function recalcStats() {
  let cpc = 1;
  let cps = 0;
  let multi = 1;

  UPGRADES.forEach(u => {
    const lvl = state.upgrades[u.id]?.level || 0;
    if (!lvl) return;
    if (u.stat === 'coinsPerClick') cpc += u.apply(lvl);
    if (u.stat === 'coinsPerSec')   cps += u.apply(lvl);
    if (u.stat === 'multi') multi *= (u.id === 'multi2' ? 2 : 5);
  });

  // Active boosts
  const now = Date.now();
  const b = state.boosts;

  if (b.x2?.active && now < b.x2.expiresAt) cpc *= 2;
  if (b.x5?.active && now < b.x5.expiresAt) cpc *= 5;
  if (b.autoFarm?.active && now < b.autoFarm.expiresAt) cps += 50;

  state.coinsPerClick = cpc;
  state.coinsPerSec   = cps * multi;
}

// ─── Upgrade cost ─────────────────────────────────────────────────────────────
function getCost(upgId) {
  const u = UPGRADES.find(x => x.id === upgId);
  const lvl = state.upgrades[upgId].level;
  return Math.floor(u.baseCost * Math.pow(u.costMult, lvl));
}

// ─── XP / Level ───────────────────────────────────────────────────────────────
function addXP(amount) {
  state.xp += amount;
  while (state.xp >= state.xpNeeded) {
    state.xp -= state.xpNeeded;
    state.level++;
    state.xpNeeded = Math.floor(state.xpNeeded * 1.5);
    showToast(`🎉 Level Up! You're now level ${state.level}`, 'success');
  }
}

// ─── Click Handler ────────────────────────────────────────────────────────────
el.clickBtn.addEventListener('click', function(e) {
  recalcStats();
  const earned = state.coinsPerClick;
  state.coins      += earned;
  state.totalCoins += earned;
  state.totalClicks++;
  addXP(1);

  spawnFloat(e, `+${fmt(earned)}`);
  spawnRipple(e);

  this.classList.add('clicking');
  setTimeout(() => this.classList.remove('clicking'), 100);

  updateUI();
  saveState();
});

// ─── Floating text ────────────────────────────────────────────────────────────
function spawnFloat(e, text) {
  const rect = el.clickBtn.getBoundingClientRect();
  const arena = el.clickArena.getBoundingClientRect();

  const x = (e.clientX || rect.left + rect.width / 2) - arena.left + Math.random() * 30 - 15;
  const y = (e.clientY || rect.top  + rect.height / 2) - arena.top  - 20;

  const div = document.createElement('div');
  div.className = 'float-text';
  div.style.left = x + 'px';
  div.style.top  = y + 'px';
  div.textContent = text;
  el.clickArena.appendChild(div);
  setTimeout(() => div.remove(), 850);
}

function spawnRipple(e) {
  const rect = el.clickBtn.getBoundingClientRect();
  const x = (e.clientX || rect.left + rect.width / 2) - rect.left;
  const y = (e.clientY || rect.top  + rect.height / 2) - rect.top;
  const div = document.createElement('div');
  div.className = 'ripple';
  div.style.left = x + 'px';
  div.style.top  = y + 'px';
  el.clickBtn.querySelector('.click-face').appendChild(div);
  setTimeout(() => div.remove(), 650);
}

// ─── Auto-farm tick ───────────────────────────────────────────────────────────
setInterval(() => {
  recalcStats();
  if (state.coinsPerSec > 0) {
    const tick = state.coinsPerSec / 20;
    state.coins      += tick;
    state.totalCoins += tick;
    addXP(0.05);
    updateUI();
    saveState();
  }
}, 50); // 20 ticks/sec

// ─── Build Upgrades UI ────────────────────────────────────────────────────────
function renderUpgrades() {
  el.upgradeList.innerHTML = '';
  UPGRADES.forEach(u => {
    const lvl   = state.upgrades[u.id]?.level || 0;
    const max   = state.upgrades[u.id]?.maxLevel;
    const cost  = getCost(u.id);
    const isMax = lvl >= max;
    const canBuy = state.coins >= cost && !isMax;

    const card = document.createElement('div');
    card.className = `upgrade-card${isMax ? ' maxed' : ''}`;
    card.innerHTML = `
      <div class="upgrade-icon">${u.icon}</div>
      <div class="upgrade-info">
        <div class="upgrade-name">${u.name}</div>
        <div class="upgrade-desc">${u.desc}</div>
        <div class="upgrade-level">LVL ${lvl}/${max}</div>
      </div>
      <div class="upgrade-action">
        <button class="btn-upgrade${isMax ? ' maxed' : ''}" 
          ${isMax || !canBuy ? 'disabled' : ''}
          data-id="${u.id}">
          ${isMax ? 'MAX' : `Buy`}
        </button>
        <div class="upgrade-cost">${isMax ? '—' : `🪙 ${fmt(cost)}`}</div>
      </div>
    `;
    el.upgradeList.appendChild(card);
  });

  // Bind buy buttons
  el.upgradeList.querySelectorAll('.btn-upgrade:not(.maxed)').forEach(btn => {
    btn.addEventListener('click', () => buyUpgrade(btn.dataset.id));
  });
}

function buyUpgrade(id) {
  const cost = getCost(id);
  if (state.coins < cost) { showToast('Not enough coins!', 'error'); return; }
  state.coins -= cost;
  state.upgrades[id].level++;
  recalcStats();
  updateUI();
  renderUpgrades();
  saveState();
  showToast('✅ Upgrade purchased!', 'success');
}

// ─── Build Shop UI ────────────────────────────────────────────────────────────
function renderShop() {
  el.shopList.innerHTML = '';
  SHOP.forEach(item => {
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.innerHTML = `
      <div class="shop-icon">${item.icon}</div>
      <div class="shop-info">
        <div class="shop-name">${item.name}</div>
        <div class="shop-desc">${item.desc}</div>
      </div>
      <button class="btn-stars" data-id="${item.id}">
        <span class="star-icon">⭐</span> ${item.stars}
      </button>
    `;
    el.shopList.appendChild(card);
  });

  el.shopList.querySelectorAll('.btn-stars').forEach(btn => {
    btn.addEventListener('click', () => buyStarsItem(btn.dataset.id));
  });
}

function buyStarsItem(id) {
  const item = SHOP.find(x => x.id === id);
  if (!item) return;

  // In Telegram environment: initiate payment via bot
  if (tg) {
    // Send message to bot via WebApp event
    tg.sendData(JSON.stringify({ action: 'buy', itemId: id, stars: item.stars }));
    showToast(`Opening payment for ${item.name}...`);
    return;
  }

  // Demo mode (browser): simulate purchase
  showToast(`💳 Demo: ${item.name} purchased!`, 'success');
  activateBoost(item);
}

// Called by bot via WebApp after successful_payment
function activateBoostFromBot(itemId) {
  const item = SHOP.find(x => x.id === itemId);
  if (!item) return;
  activateBoost(item);
}

function activateBoost(item) {
  const now = Date.now();
  if (item.boostKey) {
    const b = state.boosts[item.boostKey];
    b.active    = true;
    b.expiresAt = now + item.duration * 1000;
    showToast(`${item.icon} ${item.name} activated!`, 'success');
  } else if (item.id === 'lucky_case') {
    const prizes = [
      { label: '10,000 coins', fn: () => { state.coins += 10000; state.totalCoins += 10000; } },
      { label: 'x2 Boost 30m', fn: () => { state.boosts.x2.active = true; state.boosts.x2.expiresAt = now + 1800000; } },
      { label: 'x3 Boost 1h',  fn: () => { state.boosts.x5.active = true; state.boosts.x5.expiresAt = now + 3600000; } },
      { label: 'Auto-Farm 12h', fn: () => { state.boosts.autoFarm.active = true; state.boosts.autoFarm.expiresAt = now + 43200000; } },
      { label: '50,000 coins', fn: () => { state.coins += 50000; state.totalCoins += 50000; } },
    ];
    const prize = prizes[Math.floor(Math.random() * prizes.length)];
    prize.fn();
    showToast(`🎁 Lucky Case: ${prize.label}!`, 'success');
  }
  recalcStats();
  updateUI();
  saveState();
  renderBoosts();
}

// ─── Active Boosts display ────────────────────────────────────────────────────
function renderBoosts() {
  const now = Date.now();
  el.boostsActive.innerHTML = '';
  const b = state.boosts;

  if (b.x2?.active && now < b.x2.expiresAt) {
    const mins = Math.ceil((b.x2.expiresAt - now) / 60000);
    el.boostsActive.innerHTML += `<div class="boost-badge">⚡ x2 — ${mins}m</div>`;
  }
  if (b.x5?.active && now < b.x5.expiresAt) {
    const mins = Math.ceil((b.x5.expiresAt - now) / 60000);
    el.boostsActive.innerHTML += `<div class="boost-badge">🚀 x5 — ${mins}m</div>`;
  }
  if (b.autoFarm?.active && now < b.autoFarm.expiresAt) {
    const hrs = Math.ceil((b.autoFarm.expiresAt - now) / 3600000);
    el.boostsActive.innerHTML += `<div class="boost-badge green">🤖 Auto — ${hrs}h</div>`;
  }
}

// ─── Stats Panel ──────────────────────────────────────────────────────────────
function renderStats() {
  if (!el.statsPanel) return;
  el.statsPanel.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-card-icon">🪙</div>
        <div class="stat-card-value">${fmt(Math.floor(state.totalCoins))}</div>
        <div class="stat-card-label">Total Coins</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">👆</div>
        <div class="stat-card-value">${fmt(state.totalClicks)}</div>
        <div class="stat-card-label">Total Clicks</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">⚡</div>
        <div class="stat-card-value">${fmt(state.coinsPerClick)}</div>
        <div class="stat-card-label">Per Click</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">🏭</div>
        <div class="stat-card-value">${fmt(Math.floor(state.coinsPerSec))}</div>
        <div class="stat-card-label">Per Second</div>
      </div>
    </div>
    <div class="prestige-card">
      <div class="prestige-title">✨ PRESTIGE</div>
      <div class="prestige-desc">Reset your progress for a permanent ×${(state.prestigeCount + 1) * 1.5}× multiplier bonus. You need 1,000,000 coins to prestige.</div>
      <button class="btn-prestige" id="prestige-btn" ${state.totalCoins < 1000000 ? 'disabled style="opacity:.4;cursor:not-allowed"' : ''}>
        PRESTIGE NOW
      </button>
    </div>
    <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);text-align:center;margin-top:4px">
      Prestige count: ${state.prestigeCount} &nbsp;|&nbsp; Player: ${tg?.initDataUnsafe?.user?.first_name || 'Anonymous'}
    </div>
  `;

  const pb = $('prestige-btn');
  if (pb && !pb.disabled) {
    pb.addEventListener('click', prestige);
  }
}

function prestige() {
  if (state.totalCoins < 1000000) return;
  if (!confirm('Reset all progress for a permanent multiplier? This cannot be undone!')) return;

  state.prestigeCount++;
  const saved = {
    prestigeCount: state.prestigeCount,
    level: state.level,
  };
  state = Object.assign(JSON.parse(JSON.stringify(DEFAULT_STATE)), saved);
  recalcStats();
  updateUI();
  renderUpgrades();
  renderStats();
  saveState();
  showToast(`🌟 Prestige ${state.prestigeCount}! Multiplier unlocked.`, 'success');
}

// ─── Main UI update ───────────────────────────────────────────────────────────
function updateUI() {
  recalcStats();
  el.coins.textContent      = fmt(Math.floor(state.coins));
  el.coinsPerSec.textContent = fmt(state.coinsPerSec.toFixed(1));
  el.perClick.textContent   = fmt(state.coinsPerClick);
  el.totalClicks.textContent = fmt(state.totalClicks);
  el.level.textContent      = `LVL ${state.level}`;

  const pct = Math.min(100, (state.xp / state.xpNeeded) * 100);
  el.xpFill.style.width  = pct + '%';
  el.xpLabel.textContent = `XP ${Math.floor(state.xp)} / ${state.xpNeeded}`;

  renderBoosts();
}

// ─── Number formatter ─────────────────────────────────────────────────────────
function fmt(n) {
  n = Math.floor(n);
  if (n >= 1e12) return (n / 1e12).toFixed(2) + 'T';
  if (n >= 1e9)  return (n / 1e9 ).toFixed(2) + 'B';
  if (n >= 1e6)  return (n / 1e6 ).toFixed(2) + 'M';
  if (n >= 1e3)  return (n / 1e3 ).toFixed(1) + 'K';
  return n.toString();
}

// ─── Toast ────────────────────────────────────────────────────────────────────
let toastTimer = null;
function showToast(msg, type = '') {
  el.toast.textContent = msg;
  el.toast.className   = `toast ${type}`;
  el.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2500);
}

// ─── Navigation ───────────────────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.panel;
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const panel = document.getElementById(`panel-${target}`);
    if (panel) panel.classList.add('active');

    if (target === 'upgrade') renderUpgrades();
    if (target === 'shop')    renderShop();
    if (target === 'stats')   renderStats();
  });
});

// ─── WebApp event from bot (after Stars payment) ──────────────────────────────
if (tg) {
  tg.onEvent('message', (data) => {
    try {
      const msg = JSON.parse(data);
      if (msg.action === 'boost_granted') {
        activateBoostFromBot(msg.itemId);
      }
    } catch {}
  });
}

// ─── Expire boosts check ──────────────────────────────────────────────────────
setInterval(() => {
  const now = Date.now();
  let changed = false;
  Object.values(state.boosts).forEach(b => {
    if (b.active && now >= b.expiresAt) {
      b.active = false;
      changed = true;
    }
  });
  if (changed) {
    recalcStats();
    renderBoosts();
    saveState();
  }
}, 5000);

// ─── Boot ─────────────────────────────────────────────────────────────────────
recalcStats();
updateUI();
renderUpgrades();
