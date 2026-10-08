import { RESOURCE_TYPES, RECIPES } from './data/recipes.js';
import { UPGRADES } from './data/upgrades.js';
import { ResourceSystem } from './systems/resource.js';
import { ClientSystem } from './systems/client.js';
import { ForgeSystem } from './systems/forge.js';
import { ReputationSystem } from './systems/reputation.js';
import { UpgradeSystem } from './systems/upgrade.js';

// --- Systems ---
const resources = new ResourceSystem();
const clients = new ClientSystem();
const forge = new ForgeSystem();
const reputation = new ReputationSystem();
const upgrades = new UpgradeSystem();

// --- Game State ---
let gold = 0;
let log = [];
const MAX_LOG = 50;
const TICK_MS = 1000;
let tickInterval = null;

// --- Logging ---
function addLog(msg) {
  log.unshift(msg);
  if (log.length > MAX_LOG) log.pop();
}

// --- Game Tick ---
function gameTick() {
  // 1. 자동 재료 생산
  const furnaceLv = upgrades.getLevel('furnace');
  const produced = resources.autoGenerate(furnaceLv);

  // 2. 단조 진행
  if (forge.isForging()) {
    const done = forge.tick(TICK_MS);
    if (done) {
      onForgeComplete();
    }
  }

  // 3. 의뢰 게시판 빈 자리 채우기
  clients.refreshBoard(reputation.getCurrentEra());

  renderAll();
}

// --- 단조 완료 ---
function onForgeComplete() {
  const order = clients.getActiveOrder();
  if (!order) return;

  const eyeLv = upgrades.getLevel('eye');
  const quality = forge.calculateQuality(eyeLv);
  const reward = forge.calculateReward(order.recipe, quality);

  gold += reward.gold;
  reputation.addFame(reward.fame);

  const stars = '⭐'.repeat(Math.round(quality));
  addLog(`✅ ${order.recipe.emoji} ${order.recipe.name} 완성! ${stars} (${quality.toFixed(1)}★)`);
  addLog(`   → ${order.client.emoji} ${order.client.name}에게 전달! +${reward.gold}G +${reward.fame} 명성`);

  // 시대 해금 체크
  const newEra = reputation.checkEraUnlock(upgrades.getLevel('library'));
  if (newEra) {
    const eraInfo = reputation.getEraInfo(newEra);
    addLog(`🎉 새로운 시대 해금! ${eraInfo.emoji} ${eraInfo.name}`);
  }

  clients.completeOrder();
  showForgeResult(order, quality, reward);
}

// --- 단조 결과 표시 ---
function showForgeResult(order, quality, reward) {
  const el = document.getElementById('forge-result');
  const stars = '⭐'.repeat(Math.round(quality));
  el.innerHTML = `
    <div class="result-card">
      <div class="result-emoji">${order.recipe.emoji}</div>
      <div class="result-name">${order.recipe.name}</div>
      <div class="result-quality">${stars} (${quality.toFixed(1)}★)</div>
      <div class="result-client">${order.client.emoji} ${order.client.name}: "${order.client.dream}"</div>
      <div class="result-reward">+${reward.gold}G | +${reward.fame} 명성</div>
      <button class="btn btn-primary" onclick="window._dismissResult()">확인</button>
    </div>
  `;
  el.classList.remove('hidden');
  document.getElementById('forge-progress').classList.add('hidden');
}

window._dismissResult = () => {
  document.getElementById('forge-result').classList.add('hidden');
  renderAll();
};

// --- Rendering ---
function renderResources() {
  const grid = document.getElementById('resource-grid');
  grid.innerHTML = RESOURCE_TYPES.map(r => `
    <div class="resource-card" data-resource="${r.id}">
      <div class="resource-emoji">${r.emoji}</div>
      <div class="resource-count">${resources.get(r.id)}</div>
      <div class="resource-name">${r.name}</div>
    </div>
  `).join('');
}

function renderActiveOrder() {
  const el = document.getElementById('active-order');
  const order = clients.getActiveOrder();

  if (!order) {
    el.innerHTML = '<p class="empty-msg">의뢰를 수락하면 여기에 표시됩니다</p>';
    return;
  }

  const recipe = order.recipe;
  const canForge = !forge.isForging() && resources.canAfford(recipe.resources);
  const costHtml = RESOURCE_TYPES
    .filter(r => recipe.resources[r.id] > 0)
    .map(r => {
      const has = resources.get(r.id);
      const need = recipe.resources[r.id];
      const cls = has >= need ? 'cost-ok' : 'cost-lack';
      return `<span class="cost-item ${cls}">${r.emoji}×${need}</span>`;
    }).join(' ');

  el.innerHTML = `
    <div class="order-detail">
      <div class="order-header">
        <span class="order-client">${order.client.emoji} ${order.client.name}</span>
        <span class="order-product">${recipe.emoji} ${recipe.name}</span>
      </div>
      <div class="order-dream">"${order.client.dream}"</div>
      <div class="order-cost">필요 재료: ${costHtml}</div>
      <div class="order-reward">보상: 💰${recipe.baseGold}G+ | ⭐${recipe.baseFame}+</div>
      <div class="order-actions">
        ${forge.isForging() ? '' : `<button class="btn btn-primary btn-forge" ${canForge ? '' : 'disabled'}>🔨 단조 시작</button>`}
        ${forge.isForging() ? '' : '<button class="btn btn-secondary btn-abandon">❌ 포기</button>'}
      </div>
    </div>
  `;
}

function renderForgeProgress() {
  const el = document.getElementById('forge-progress');
  if (!forge.isForging()) {
    el.classList.add('hidden');
    return;
  }
  el.classList.remove('hidden');
  const pct = forge.getProgressPercent();
  document.getElementById('forge-bar').style.width = `${pct}%`;
  document.getElementById('forge-percent').textContent = `${Math.floor(pct)}%`;
}

function renderBoard() {
  const board = document.getElementById('order-board');
  const orders = clients.getBoard();
  const hasActive = !!clients.getActiveOrder();

  if (orders.length === 0) {
    board.innerHTML = '<p class="empty-msg">새 의뢰를 기다리는 중...</p>';
    return;
  }

  board.innerHTML = orders.map(o => `
    <div class="board-card">
      <div class="board-client">${o.client.emoji} ${o.client.name}</div>
      <div class="board-dream">"${o.client.dream}"</div>
      <div class="board-product">${o.recipe.emoji} ${o.recipe.name}</div>
      <div class="board-reward">💰${o.recipe.baseGold}G+ | ⭐${o.recipe.baseFame}+</div>
      <button class="btn btn-primary btn-accept" data-client="${o.client.id}" ${hasActive || forge.isForging() ? 'disabled' : ''}>
        📋 수락
      </button>
    </div>
  `).join('');
}

function renderUpgrades() {
  const list = document.getElementById('upgrade-list');
  list.innerHTML = Object.values(UPGRADES).map(def => {
    const lv = upgrades.getLevel(def.id);
    const cost = upgrades.getCost(def.id);
    const maxed = upgrades.isMaxLevel(def.id);
    const canBuy = !maxed && gold >= cost;
    return `
      <div class="upgrade-card">
        <div class="upgrade-header">
          <span>${def.emoji} ${def.name}</span>
          <span>Lv.${lv}/${def.maxLevel}</span>
        </div>
        <div class="upgrade-desc">${def.description}</div>
        <button class="btn btn-upgrade" data-upgrade="${def.id}" ${canBuy ? '' : 'disabled'}>
          ${maxed ? 'MAX' : `업그레이드 (${cost}G)`}
        </button>
      </div>
    `;
  }).join('');
}

function renderHeader() {
  const eraInfo = reputation.getEraInfo();
  document.getElementById('era-info').textContent = `${eraInfo.emoji} 시대 ${eraInfo.era}: ${eraInfo.name}`;
  document.getElementById('level-info').textContent = `Lv.${reputation.getLevel()}`;
  document.getElementById('gold-info').textContent = `💰 ${gold} G`;
  document.getElementById('fame-info').textContent = `⭐ 명성 ${reputation.getFame()}`;
}

function renderLog() {
  const el = document.getElementById('game-log');
  el.innerHTML = log.map(l => `<div class="log-line">${l}</div>`).join('');
}

function renderAll() {
  renderHeader();
  renderResources();
  renderActiveOrder();
  renderForgeProgress();
  renderBoard();
  renderUpgrades();
  renderLog();
}

// --- Event Handlers ---
function setupEvents() {
  // 재료 클릭 수집
  document.getElementById('resource-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.resource-card');
    if (!card) return;
    const id = card.dataset.resource;
    const amount = resources.manualCollect(id);
    if (amount > 0) {
      const info = RESOURCE_TYPES.find(r => r.id === id);
      addLog(`${info.emoji} ${info.name} +${amount} 수집!`);
      // 클릭 이펙트
      card.classList.add('clicked');
      setTimeout(() => card.classList.remove('clicked'), 200);
      renderAll();
    }
  });

  // 의뢰 수락
  document.getElementById('order-board').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-accept');
    if (!btn || btn.disabled) return;
    const clientId = btn.dataset.client;
    const order = clients.acceptOrder(clientId);
    if (order) {
      addLog(`📋 ${order.client.emoji} ${order.client.name}의 의뢰 수락! → ${order.recipe.emoji} ${order.recipe.name}`);
      renderAll();
    }
  });

  // 단조 시작 + 포기
  document.getElementById('active-order').addEventListener('click', (e) => {
    if (e.target.closest('.btn-forge')) {
      startForge();
    } else if (e.target.closest('.btn-abandon')) {
      const order = clients.abandonOrder();
      if (order) {
        addLog(`❌ ${order.client.emoji} ${order.client.name}의 의뢰를 포기했습니다.`);
        renderAll();
      }
    }
  });

  // 게시판 새로고침
  document.getElementById('btn-refresh-board').addEventListener('click', () => {
    clients.refreshBoard(reputation.getCurrentEra());
    addLog('🔄 의뢰 게시판 갱신!');
    renderAll();
  });

  // 업그레이드
  document.getElementById('upgrade-list').addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-upgrade');
    if (!btn || btn.disabled) return;
    const id = btn.dataset.upgrade;
    const cost = upgrades.upgrade(id, gold);
    if (cost > 0) {
      gold -= cost;
      const def = UPGRADES[id];
      addLog(`⬆️ ${def.emoji} ${def.name} 업그레이드! (Lv.${upgrades.getLevel(id)})`);

      // 시대 해금 체크
      if (id === 'library') {
        const newEra = reputation.checkEraUnlock(upgrades.getLevel('library'));
        if (newEra) {
          const eraInfo = reputation.getEraInfo(newEra);
          addLog(`🎉 새로운 시대 해금! ${eraInfo.emoji} ${eraInfo.name}`);
        }
      }
      renderAll();
    }
  });

  // 세이브
  document.getElementById('btn-save').addEventListener('click', saveGame);

  // 초기화
  document.getElementById('btn-reset').addEventListener('click', () => {
    if (confirm('정말 초기화하시겠습니까? 모든 진행이 사라집니다!')) {
      localStorage.removeItem('tool-ccl-save');
      location.reload();
    }
  });
}

// --- 단조 시작 ---
function startForge() {
  const order = clients.getActiveOrder();
  if (!order || forge.isForging()) return;

  const recipe = order.recipe;
  if (!resources.canAfford(recipe.resources)) return;

  resources.spend(recipe.resources);

  const anvilLv = upgrades.getLevel('anvil');
  forge.startForge(recipe, anvilLv, 0);
  addLog(`🔨 ${recipe.emoji} ${recipe.name} 단조 시작!`);
  document.getElementById('forge-result').classList.add('hidden');
  renderAll();
}

// --- Save/Load ---
function saveGame() {
  const data = {
    gold,
    log: log.slice(0, 20),
    resources: resources.toJSON(),
    clients: clients.toJSON(),
    forge: forge.toJSON(),
    reputation: reputation.toJSON(),
    upgrades: upgrades.toJSON(),
  };
  localStorage.setItem('tool-ccl-save', JSON.stringify(data));
  addLog('💾 게임 저장 완료!');
  renderAll();
}

function loadGame() {
  const raw = localStorage.getItem('tool-ccl-save');
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    gold = data.gold || 0;
    log = data.log || [];
    resources.fromJSON(data.resources);
    clients.fromJSON(data.clients);
    forge.fromJSON(data.forge, RECIPES);
    reputation.fromJSON(data.reputation);
    upgrades.fromJSON(data.upgrades);
    return true;
  } catch {
    return false;
  }
}

// --- Auto-save ---
setInterval(() => {
  saveGame();
}, 30000);

// --- Boot ---
function init() {
  const loaded = loadGame();
  if (loaded) {
    addLog('📂 저장된 게임을 불러왔습니다.');
  } else {
    addLog('🔥 키클롭스의 대장간에 오신 것을 환영합니다!');
    addLog('💡 의뢰를 수락하고, 재료를 모아, IT 도구를 만들어주세요!');
  }

  clients.refreshBoard(reputation.getCurrentEra());
  setupEvents();
  renderAll();
  tickInterval = setInterval(gameTick, TICK_MS);
}

init();
