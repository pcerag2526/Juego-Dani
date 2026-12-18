export type Universe =
  | 'Jujutsu Kaisen'
  | 'Fullmetal Alchemist'
  | 'Kimetsu no Yaiba'
  | 'Call of the Night'
  | 'Shingeki no Kyojin'
  | 'Genshin Impact'
  | 'Chainsaw Man'
  | 'Sword Art Online'
  | 'Honkai'
  | 'Brawl Stars'
  | 'Evangelion'
  | 'Hollow Knight'
  | "JoJo's Bizarre Adventure";

export type Rarity = 3 | 4 | 5;

export type ElementType =
  | 'Vacío'
  | 'Fuego'
  | 'Agua'
  | 'Hielo'
  | 'Rayo'
  | 'Acero'
  | 'Noche'
  | 'Alquimia'
  | 'Geo'
  | 'Explosivo'
  | 'Alma'
  | 'Stand';

export type SkillBehavior =
  | 'blast_beam'
  | 'dash_slash'
  | 'aoe_ring'
  | 'pillar_slam'
  | 'multi_slash'
  | 'projectile_volley';

export interface SkillInfo {
  name: string;
  description: string;
  cooldown: number; // seconds
  damageMultiplier: number;
  hasImpactFrame: boolean;
  behavior: SkillBehavior;
  kanjiCallout: string;
}

export interface UltimateInfo {
  name: string;
  description: string;
  energyCost: number;
  damageMultiplier: number;
  hasImpactFrame: boolean;
  behavior: SkillBehavior;
  kanjiCallout: string;
}

export interface CharacterPalette {
  skin: string;
  hair: string;
  hairSecondary?: string;
  outfit: string;
  outfitAccent: string;
  eyes: string;
  glow: string;
  accessory:
    | 'blindfold'
    | 'scar'
    | 'checkered_haori'
    | 'flame_cape'
    | 'lightning_haori'
    | 'bamboo_muzzle'
    | 'vampire_buns'
    | 'survey_cape'
    | 'titan_marks'
    | 'automail_antenna'
    | 'alchemist_gloves'
    | 'armor_helm'
    | 'raiden_crest'
    | 'hutao_hat'
    | 'zhongli_coat'
    | 'fischl_eyepatch'
    | 'sukuna_marks'
    | 'shadow_wolf'
    | 'beanie_night'
    | 'scarf_red'
    | 'frost_crown'
    | 'bomb_choker'
    | 'chainsaw_head'
    | 'blood_horns'
    | 'sao_dual'
    | 'rapier_ribbon'
    | 'oni_horns'
    | 'kafka_shades'
    | 'cactus_flower'
    | 'chameleon_hood'
    | 'eva_horn'
    | 'eva_clips'
    | 'knight_horns'
    | 'hornet_mask'
    | 'jotaro_cap'
    | 'dio_headband'
    | 'giorno_curls';
}

export type NormalAttackStyle =
  | 'infinity_orb'
  | 'cursed_cleave'
  | 'divergent_fist'
  | 'shadow_fang'
  | 'water_flow'
  | 'flame_wave'
  | 'thunder_step'
  | 'demon_kick'
  | 'automail_blade'
  | 'flame_snap'
  | 'iron_hammer'
  | 'vampire_claw'
  | 'night_dash'
  | 'odm_spin'
  | 'titan_smash'
  | 'crimson_twin'
  | 'electro_arc'
  | 'butterfly_spear'
  | 'geo_spear'
  | 'raven_bow'
  | 'frost_rapier'
  | 'bomb_pin'
  | 'chainsaw_shred'
  | 'blood_mallet'
  | 'dual_swords'
  | 'flash_rapier'
  | 'crimson_iaido'
  | 'electro_smg'
  | 'cactus_grenade'
  | 'spinner_blade'
  | 'prog_knife'
  | 'lance_thrust'
  | 'hollow_nail'
  | 'needle_thread'
  | 'ora_barrage'
  | 'muda_knives'
  | 'gold_rush';

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  universe: Universe;
  rarity: 4 | 5;
  element: ElementType;
  weaponType: string;
  baseHp: number;
  baseAtk: number;
  moveSpeed: number;
  critRate: number;
  normalComboNames: [string, string, string];
  normalStyle: NormalAttackStyle;
  normalDesc: string;
  elemental: SkillInfo;
  ultimate: UltimateInfo;
  palette: CharacterPalette;
}

export interface WeaponDef {
  id: string;
  name: string;
  universe: Universe | 'Universal';
  rarity: Rarity;
  atkBonus: number;
  critBonus: number;
  hpBonus: number;
  passiveName: string;
  passiveDesc: string;
  color: string;
  accentColor: string;
  shape: 'katana' | 'greatsword' | 'staff' | 'blades' | 'gauntlet' | 'bow';
}

export interface BannerDef {
  id: string;
  name: string;
  subtitle: string;
  tag: string;
  imagePath: string;
  accentColor: string;
  featured5StarIds: string[];
  featured4StarIds: string[];
  featuredWeaponIds?: string[];
  exclusiveUniverse?: Universe;
  weaponFocus?: boolean;
  costPerPull: number;
}

export interface PullOutcome {
  kind: 'character' | 'weapon';
  id: string;
  name: string;
  rarity: Rarity;
  isNew: boolean;
  constellationOrRefinement: number;
  refundCoins: number;
}

export interface StageDef {
  id: string;
  name: string;
  subtitle: string;
  recommendedLevel: number;
  mapWidth: number;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  bossName: string;
  bossTitle: string;
  bossHp: number;
  rewardCoins: number;
}

export interface OwnedCharacterState {
  level: number;
  xp?: number;
  constellation: number; // 0 to 6
  equippedWeaponId: string | null;
}

export interface OwnedWeaponState {
  refinement: number; // 1 to 5
  count: number;
}

export interface PlayerSaveData {
  coins: number;
  pity5: number;
  pity4: number;
  selectedBannerId: string;
  selectedCharacterId: string;
  ownedCharacters: Record<string, OwnedCharacterState>;
  ownedWeapons: Record<string, OwnedWeaponState>;
  clearedStages: string[];
  totalKills: number;
  totalPulls: number;
  muted: boolean;
}
