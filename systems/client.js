// 의뢰인 등장 + 주문 관리 시스템
import { CLIENTS } from '../data/clients.js';
import { RECIPES } from '../data/recipes.js';

export class ClientSystem {
  constructor() {
    this.availableOrders = [];   // 현재 게시판에 올라온 의뢰 (최대 3개)
    this.activeOrder = null;     // 현재 진행 중인 의뢰
    this.completedIds = [];      // 완료된 의뢰 ID들
    this.maxOrders = 3;
  }

  // 현재 시대에 맞는 의뢰인 풀 가져오기
  getAvailableClients(currentEra) {
    return CLIENTS.filter(c => c.era <= currentEra && !this.completedIds.includes(c.id));
  }

  // 의뢰 게시판 새로고침 (빈 자리가 있으면 채움)
  refreshBoard(currentEra) {
    const pool = this.getAvailableClients(currentEra)
      .filter(c => !this.availableOrders.some(o => o.client.id === c.id))
      .filter(c => !this.activeOrder || this.activeOrder.client.id !== c.id);

    while (this.availableOrders.length < this.maxOrders && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      const client = pool.splice(idx, 1)[0];
      const recipe = RECIPES.find(r => r.id === client.recipeId);
      if (recipe) {
        this.availableOrders.push({ client, recipe });
      }
    }
  }

  // 의뢰 수락
  acceptOrder(clientId) {
    if (this.activeOrder) return null;
    const idx = this.availableOrders.findIndex(o => o.client.id === clientId);
    if (idx === -1) return null;
    this.activeOrder = this.availableOrders.splice(idx, 1)[0];
    return this.activeOrder;
  }

  // 현재 의뢰 완료
  completeOrder() {
    if (!this.activeOrder) return null;
    const order = this.activeOrder;
    this.completedIds.push(order.client.id);
    this.activeOrder = null;
    return order;
  }

  // 현재 의뢰 포기
  abandonOrder() {
    if (!this.activeOrder) return null;
    const order = this.activeOrder;
    this.activeOrder = null;
    return order;
  }

  getActiveOrder() { return this.activeOrder; }
  getBoard() { return [...this.availableOrders]; }

  // 세이브/로드
  toJSON() {
    return {
      availableOrders: this.availableOrders.map(o => ({ clientId: o.client.id, recipeId: o.recipe.id })),
      activeOrder: this.activeOrder ? { clientId: this.activeOrder.client.id, recipeId: this.activeOrder.recipe.id } : null,
      completedIds: [...this.completedIds],
    };
  }

  fromJSON(data) {
    if (!data) return;
    this.completedIds = data.completedIds || [];
    this.availableOrders = (data.availableOrders || []).map(o => {
      const client = CLIENTS.find(c => c.id === o.clientId);
      const recipe = RECIPES.find(r => r.id === o.recipeId);
      return client && recipe ? { client, recipe } : null;
    }).filter(Boolean);
    if (data.activeOrder) {
      const client = CLIENTS.find(c => c.id === data.activeOrder.clientId);
      const recipe = RECIPES.find(r => r.id === data.activeOrder.recipeId);
      this.activeOrder = client && recipe ? { client, recipe } : null;
    }
  }
}
