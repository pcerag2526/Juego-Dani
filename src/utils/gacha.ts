import { BANNERS, CHARACTERS, WEAPONS } from '../data/roster';
import { PlayerSaveData, PullOutcome, Rarity } from '../types/game';

const STORAGE_KEY = 'kawaii_claw_impact_save_v1';

export const DEFAULT_SAVE: PlayerSaveData = {
  coins: 3200, // 20 pulls iniciales para disfrutar la máquina de garras de inmediato
  pity5: 0,
  pity4: 0,
  selectedBannerId: BANNERS[0].id,
  selectedCharacterId: 'yuji',
  ownedCharacters: {
    yuji: { level: 1, xp: 0, constellation: 0, equippedWeaponId: 'w_traveler_blade' },
    tanjiro: { level: 1, xp: 0, constellation: 0, equippedWeaponId: 'w_nichirin_std' },
  },
  ownedWeapons: {
    w_traveler_blade: { refinement: 1, count: 1 },
    w_nichirin_std: { refinement: 1, count: 1 },
  },
  clearedStages: [],
  totalKills: 0,
  totalPulls: 0,
  muted: false,
};

export function xpRequiredForLevel(level: number): number {
  return level * 120;
}

export function applyCharacterXp(
  currentLevel: number,
  currentXp: number,
  gainedXp: number
): { level: number; xp: number; levelsGained: number } {
  let level = currentLevel;
  let xp = currentXp + gainedXp;
  let levelsGained = 0;

  while (level < 99 && xp >= xpRequiredForLevel(level)) {
    xp -= xpRequiredForLevel(level);
    level += 1;
    levelsGained += 1;
  }

  return { level, xp, levelsGained };
}

export function loadSaveData(): PlayerSaveData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SAVE;
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    return {
      ...DEFAULT_SAVE,
      ...parsed,
      ownedCharacters: {
        ...DEFAULT_SAVE.ownedCharacters,
        ...(parsed.ownedCharacters || {}),
      },
      ownedWeapons: {
        ...DEFAULT_SAVE.ownedWeapons,
        ...(parsed.ownedWeapons || {}),
      },
    };
  } catch {
    return DEFAULT_SAVE;
  }
}

export function persistSaveData(data: PlayerSaveData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function executeGachaPulls(
  save: PlayerSaveData,
  bannerId: string,
  count: 1 | 10
): { updatedSave: PlayerSaveData; outcomes: PullOutcome[] } {
  const banner = BANNERS.find((b) => b.id === bannerId) || BANNERS[0];
  const totalCost = banner.costPerPull * count;
  if (save.coins < totalCost) {
    return { updatedSave: save, outcomes: [] };
  }

  let pity5 = save.pity5;
  let pity4 = save.pity4;
  const ownedChars = { ...save.ownedCharacters };
  const ownedWeapons = { ...save.ownedWeapons };
  let bonusCoins = 0;
  const outcomes: PullOutcome[] = [];

  for (let i = 0; i < count; i++) {
    pity5 += 1;
    pity4 += 1;

    // Genshin-like soft pity starting at 60, hard pity at 75
    const rate5 = pity5 >= 75 ? 1 : pity5 >= 60 ? 0.04 + (pity5 - 60) * 0.06 : 0.018;
    const rate4 = pity4 >= 10 ? 1 : 0.11;

    const roll = Math.random();
    let rarity: Rarity = 3;
    if (roll < rate5) {
      rarity = 5;
      pity5 = 0;
      pity4 = 0;
    } else if (roll < rate5 + rate4) {
      rarity = 4;
      pity4 = 0;
    }

    // Decide character vs weapon
    let isWeapon = false;
    if (rarity === 3) {
      isWeapon = true;
    } else if (banner.weaponFocus) {
      isWeapon = Math.random() < 0.72;
    } else if (rarity === 4) {
      isWeapon = Math.random() < 0.25;
    } else if (rarity === 5) {
      isWeapon = Math.random() < 0.15;
    }

    if (isWeapon) {
      const pool = WEAPONS.filter((w) => w.rarity === rarity);
      const featuredPool = banner.featuredWeaponIds
        ? pool.filter((w) => banner.featuredWeaponIds!.includes(w.id))
        : [];
      const chosen =
        featuredPool.length > 0 && Math.random() < 0.7
          ? pickRandom(featuredPool)
          : pickRandom(pool);

      const prev = ownedWeapons[chosen.id];
      const isNew = !prev;
      const newCount = (prev?.count || 0) + 1;
      const newRefinement = Math.min(5, (prev?.refinement || 0) + (isNew ? 1 : 1));
      const refundCoins = !isNew && prev.refinement >= 5 ? (rarity === 5 ? 240 : rarity === 4 ? 80 : 25) : !isNew ? 15 : 0;
      bonusCoins += refundCoins;

      ownedWeapons[chosen.id] = {
        refinement: isNew ? 1 : newRefinement,
        count: newCount,
      };

      outcomes.push({
        kind: 'weapon',
        id: chosen.id,
        name: chosen.name,
        rarity: chosen.rarity,
        isNew,
        constellationOrRefinement: ownedWeapons[chosen.id].refinement,
        refundCoins,
      });
    } else {
      const pool = CHARACTERS.filter((c) => {
        if (c.rarity !== rarity) return false;
        if (banner.exclusiveUniverse) {
          return c.universe === banner.exclusiveUniverse;
        }
        // Annastasia is exclusive to Genshin Impact banners
        if (c.id === 'annastasia') return false;
        return true;
      });
      const featuredIds = rarity === 5 ? banner.featured5StarIds : banner.featured4StarIds;
      const featuredPool = pool.filter((c) => featuredIds.includes(c.id));
      const safePool = pool.length > 0 ? pool : CHARACTERS.filter((c) => c.rarity === rarity);
      const chosen =
        featuredPool.length > 0 && Math.random() < 0.65
          ? pickRandom(featuredPool)
          : pickRandom(safePool);

      const prev = ownedChars[chosen.id];
      const isNew = !prev;
      const nextConstellation = prev ? Math.min(6, prev.constellation + 1) : 0;
      const refundCoins = prev ? (rarity === 5 ? 160 : 50) : 0;
      bonusCoins += refundCoins;

      ownedChars[chosen.id] = {
        level: prev?.level || 1,
        constellation: nextConstellation,
        equippedWeaponId: prev?.equippedWeaponId || null,
      };

      outcomes.push({
        kind: 'character',
        id: chosen.id,
        name: chosen.name,
        rarity: chosen.rarity,
        isNew,
        constellationOrRefinement: nextConstellation,
        refundCoins,
      });
    }
  }

  const updatedSave: PlayerSaveData = {
    ...save,
    coins: save.coins - totalCost + bonusCoins,
    pity5,
    pity4,
    ownedCharacters: ownedChars,
    ownedWeapons,
    totalPulls: save.totalPulls + count,
  };

  return { updatedSave, outcomes };
}
