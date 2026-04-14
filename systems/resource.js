// 재료 자동 생산 + 수동 수집 시스템
import { RESOURCE_TYPES } from '../data/recipes.js';

export class ResourceSystem {
  constructor() {
    this.resources = {};
    RESOURCE_TYPES.forEach(r => { this.resources[r.id] = 0; });
    this.baseRate = 1;       // 기본 자동 생산량 (틱당)
    this.clickBonus = 3;     // 클릭 시 보너스
  }

  // 자동 생산 (틱마다 호출)
  autoGenerate(furnaceLevel) {
    const rate = this.baseRate + furnaceLevel;
    // 랜덤하게 1~2개 종류의 재료 생산
    const types = RESOURCE_TYPES.map(r => r.id);
    const count = Math.min(1 + Math.floor(furnaceLevel / 3), types.length);
    const produced = {};
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * types.length);
      const type = types[idx];
      this.resources[type] += rate;
      produced[type] = (produced[type] || 0) + rate;
    }
    return produced;
  }

  // 수동 클릭 (특정 재료 수집)
  manualCollect(resourceId) {
    if (this.resources[resourceId] !== undefined) {
      this.resources[resourceId] += this.clickBonus;
      return this.clickBonus;
    }
    return 0;
  }

  // 재료가 충분한지 확인
  canAfford(cost) {
    for (const [key, amount] of Object.entries(cost)) {
      if (amount > 0 && (this.resources[key] || 0) < amount) return false;
    }
    return true;
  }

  // 재료 소비
  spend(cost) {
    if (!this.canAfford(cost)) return false;
    for (const [key, amount] of Object.entries(cost)) {
      if (amount > 0) this.resources[key] -= amount;
    }
    return true;
  }

  get(id) { return this.resources[id] || 0; }

  getAll() { return { ...this.resources }; }

  // 세이브/로드
  toJSON() { return { ...this.resources }; }
  fromJSON(data) {
    if (data) {
      RESOURCE_TYPES.forEach(r => {
        this.resources[r.id] = data[r.id] || 0;
      });
    }
  }
}
