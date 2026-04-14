// 대장간 업그레이드 정의
export const UPGRADES = {
  furnace: {
    id: 'furnace',
    name: '용광로',
    emoji: '🔥',
    description: '재료 자동 생산 속도 +1/틱',
    baseCost: 50,
    costMultiplier: 1.8,
    maxLevel: 20,
  },
  anvil: {
    id: 'anvil',
    name: '모루',
    emoji: '🔨',
    description: '단조 시간 10% 감소',
    baseCost: 80,
    costMultiplier: 2.0,
    maxLevel: 15,
  },
  eye: {
    id: 'eye',
    name: '키클롭스의 눈',
    emoji: '👁️',
    description: '기본 품질 +0.3★',
    baseCost: 120,
    costMultiplier: 2.2,
    maxLevel: 10,
  },
  library: {
    id: 'library',
    name: '도서관',
    emoji: '📚',
    description: '다음 시대 해금 (5레벨마다)',
    baseCost: 200,
    costMultiplier: 2.5,
    maxLevel: 5,
  },
};
