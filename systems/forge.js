// 단조(제작) 시스템 — 진행바, 품질 계산
export class ForgeSystem {
  constructor() {
    this.forging = false;
    this.progress = 0;        // 0 ~ totalTime
    this.totalTime = 0;
    this.currentRecipe = null;
    this.extraResources = 0;  // 추가 투입된 재료 수
  }

  // 단조 시작
  startForge(recipe, anvilLevel, extraRes) {
    const timeReduction = 1 - (anvilLevel * 0.08); // 레벨당 8% 감소
    this.totalTime = Math.max(recipe.baseTime * Math.max(timeReduction, 0.2), 2000);
    this.progress = 0;
    this.currentRecipe = recipe;
    this.extraResources = extraRes || 0;
    this.forging = true;
  }

  // 틱마다 진행
  tick(deltaMs) {
    if (!this.forging) return false;
    this.progress += deltaMs;
    if (this.progress >= this.totalTime) {
      this.progress = this.totalTime;
      this.forging = false;
      return true; // 완료
    }
    return false;
  }

  // 품질 계산 (1~5 별)
  calculateQuality(eyeLevel) {
    let quality = 3; // 기본 3별
    // 추가 재료 보너스 (최대 +1.5)
    quality += Math.min(this.extraResources * 0.3, 1.5);
    // 키클롭스의 눈 보너스
    quality += eyeLevel * 0.3;
    // 약간의 랜덤성 (-0.3 ~ +0.3)
    quality += (Math.random() - 0.5) * 0.6;
    return Math.max(1, Math.min(5, Math.round(quality * 10) / 10));
  }

  // 보상 계산
  calculateReward(recipe, quality) {
    const qualityMultiplier = quality / 3; // 3별 기준 = 1.0배
    return {
      gold: Math.floor(recipe.baseGold * qualityMultiplier),
      fame: Math.floor(recipe.baseFame * qualityMultiplier),
    };
  }

  getProgressPercent() {
    if (this.totalTime <= 0) return 0;
    return Math.min(100, (this.progress / this.totalTime) * 100);
  }

  isForging() { return this.forging; }

  cancel() {
    this.forging = false;
    this.progress = 0;
    this.currentRecipe = null;
  }

  // 세이브/로드
  toJSON() {
    return {
      forging: this.forging,
      progress: this.progress,
      totalTime: this.totalTime,
      currentRecipeId: this.currentRecipe?.id || null,
      extraResources: this.extraResources,
    };
  }

  fromJSON(data, recipes) {
    if (!data) return;
    this.forging = data.forging || false;
    this.progress = data.progress || 0;
    this.totalTime = data.totalTime || 0;
    this.extraResources = data.extraResources || 0;
    if (data.currentRecipeId) {
      this.currentRecipe = recipes.find(r => r.id === data.currentRecipeId) || null;
    }
  }
}
