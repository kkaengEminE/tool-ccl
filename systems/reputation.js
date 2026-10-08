// 명성 + 레벨 + 시대 관리

const ERA_NAMES = [
  { era: 1, name: '동네 가게', emoji: '🏠' },
  { era: 2, name: '소규모 사업', emoji: '🏪' },
  { era: 3, name: '스타트업', emoji: '🏢' },
  { era: 4, name: '기업', emoji: '🏛️' },
  { era: 5, name: '올림포스', emoji: '🌋' },
];

// 시대 해금에 필요한 도서관 레벨
const ERA_UNLOCK_LIBRARY = [0, 0, 1, 2, 3, 4];

export class ReputationSystem {
  constructor() {
    this.fame = 0;
    this.level = 1;
    this.currentEra = 1;
    this.totalCompleted = 0;
  }

  addFame(amount) {
    this.fame += amount;
    this.totalCompleted++;
    this._checkLevelUp();
  }

  _checkLevelUp() {
    const needed = this._fameForNextLevel();
    while (this.fame >= needed && this.level < 99) {
      this.level++;
    }
  }

  _fameForNextLevel() {
    return this.level * 50 + this.level * this.level * 10;
  }

  // 시대 해금 확인 (도서관 레벨 기반)
  checkEraUnlock(libraryLevel) {
    for (let era = 5; era >= 1; era--) {
      if (libraryLevel >= ERA_UNLOCK_LIBRARY[era]) {
        if (era > this.currentEra) {
          this.currentEra = era;
          return era;
        }
        break;
      }
    }
    return null;
  }

  getCurrentEra() { return this.currentEra; }
  getEraInfo(era) { return ERA_NAMES.find(e => e.era === (era || this.currentEra)); }
  getFame() { return this.fame; }
  getLevel() { return this.level; }
  getFameProgress() {
    const needed = this._fameForNextLevel();
    return { current: this.fame, needed };
  }

  // 세이브/로드
  toJSON() {
    return { fame: this.fame, level: this.level, currentEra: this.currentEra, totalCompleted: this.totalCompleted };
  }
  fromJSON(data) {
    if (!data) return;
    this.fame = data.fame || 0;
    this.level = data.level || 1;
    this.currentEra = data.currentEra || 1;
    this.totalCompleted = data.totalCompleted || 0;
  }
}
