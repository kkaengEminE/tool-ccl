// 대장간 업그레이드 시스템
import { UPGRADES } from '../data/upgrades.js';

export class UpgradeSystem {
  constructor() {
    this.levels = {};
    Object.keys(UPGRADES).forEach(id => { this.levels[id] = 0; });
  }

  getLevel(upgradeId) { return this.levels[upgradeId] || 0; }

  getCost(upgradeId) {
    const def = UPGRADES[upgradeId];
    if (!def) return Infinity;
    const lv = this.levels[upgradeId] || 0;
    return Math.floor(def.baseCost * Math.pow(def.costMultiplier, lv));
  }

  canUpgrade(upgradeId, gold) {
    const def = UPGRADES[upgradeId];
    if (!def) return false;
    const lv = this.levels[upgradeId] || 0;
    if (lv >= def.maxLevel) return false;
    return gold >= this.getCost(upgradeId);
  }

  // 업그레이드 실행, 비용 반환 (실패시 0)
  upgrade(upgradeId, gold) {
    if (!this.canUpgrade(upgradeId, gold)) return 0;
    const cost = this.getCost(upgradeId);
    this.levels[upgradeId]++;
    return cost;
  }

  isMaxLevel(upgradeId) {
    const def = UPGRADES[upgradeId];
    return def && (this.levels[upgradeId] || 0) >= def.maxLevel;
  }

  // 세이브/로드
  toJSON() { return { ...this.levels }; }
  fromJSON(data) {
    if (!data) return;
    Object.keys(UPGRADES).forEach(id => {
      this.levels[id] = data[id] || 0;
    });
  }
}
