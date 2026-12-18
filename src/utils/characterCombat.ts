import { CharacterDef } from '../types/game';

export type VfxKind =
  | 'arc'
  | 'beam'
  | 'ring'
  | 'pillar'
  | 'cross'
  | 'lightning'
  | 'water_wave'
  | 'flame_wave'
  | 'spear'
  | 'moon'
  | 'shrine'
  | 'alchemy_circle'
  | 'meteor'
  | 'ghost'
  | 'fist'
  | 'ice_crystal'
  | 'explosion'
  | 'stand_fists'
  | 'thread';

export interface CombatSlashVfx {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  secondaryColor?: string;
  life: number;
  maxLife: number;
  kind: VfxKind;
  facing: 1 | -1;
}

export interface CombatProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  color: string;
  life: number;
  pierce?: boolean;
  hitIds?: number[];
  shape?:
    | 'orb'
    | 'slash'
    | 'arrow'
    | 'wolf'
    | 'bat'
    | 'butterfly'
    | 'rock'
    | 'flame'
    | 'knife'
    | 'cactus'
    | 'shuriken'
    | 'soul'
    | 'needle';
}

export interface CombatEnemy {
  id: number;
  type: 'rusher' | 'shooter' | 'brute' | 'boss';
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  atk: number;
  facing: 1 | -1;
  attackCd: number;
  telegraphTimer: number;
  hitFlash: number;
  coinValue: number;
  expValue: number;
  color: string;
}

export interface CombatPlayer {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  facing: 1 | -1;
  onGround: boolean;
  jumpsLeft: number;
  hp: number;
  maxHp: number;
  energy: number;
  elementalCd: number;
  attackCd: number;
  comboStep: number;
  comboResetTimer: number;
  dashTimer: number;
  dashCd: number;
  invulnTimer: number;
  animTime: number;
  swingTimer: number;
}

export interface CombatContext {
  GROUND_Y: number;
  mapWidth: number;
  character: CharacterDef;
  baseAtk: number;
  weaponColor: string | null;
  player: CombatPlayer;
  enemies: CombatEnemy[];
  slashes: CombatSlashVfx[];
  projectiles: CombatProjectile[];
  damageEnemy: (enemy: CombatEnemy, rawDmg: number, knockbackX: number) => void;
  breakCratesInRange: (minX: number, maxX: number) => void;
  triggerImpactFrame: (duration: number, callout: string, color: string, shake?: number) => void;
  spawnText: (x: number, y: number, text: string, color: string, isCrit?: boolean) => void;
}

function hitBoxEnemies(
  ctx: CombatContext,
  minX: number,
  maxX: number,
  maxDy: number,
  dmg: number,
  knockback: number,
  liftVy = 0
) {
  ctx.enemies.forEach((e) => {
    if (e.hp <= 0) return;
    if (e.x >= minX - e.w * 0.4 && e.x <= maxX + e.w * 0.4 && Math.abs(e.y - ctx.player.y) <= maxDy) {
      if (liftVy > 0 && e.type !== 'boss') e.vy = Math.max(e.vy, liftVy);
      ctx.damageEnemy(e, dmg, knockback);
    }
  });
  ctx.breakCratesInRange(minX, maxX);
}

function hitInFront(
  ctx: CombatContext,
  reach: number,
  maxDy: number,
  dmg: number,
  knockback: number,
  liftVy = 0
) {
  const { player } = ctx;
  const x1 = player.facing === 1 ? player.x - 24 : player.x - reach;
  const x2 = player.facing === 1 ? player.x + reach : player.x + 24;
  hitBoxEnemies(ctx, x1, x2, maxDy, dmg, player.facing * knockback, liftVy);
}

function hitRadius(ctx: CombatContext, cx: number, cy: number, radius: number, dmg: number, knockback: number) {
  ctx.enemies.forEach((e) => {
    if (e.hp <= 0) return;
    const dist = Math.hypot(e.x - cx, e.y - cy);
    if (dist <= radius + e.w * 0.35) {
      const dir = e.x >= cx ? 1 : -1;
      ctx.damageEnemy(e, dmg, dir * knockback);
    }
  });
  ctx.breakCratesInRange(cx - radius, cx + radius);
}

// =========================================================================
// 1. UNIQUE NORMAL ATTACKS FOR ALL 20 CHARACTERS
// =========================================================================
export function executeUniqueNormalAttack(ctx: CombatContext): number {
  const { player, character, baseAtk, slashes, projectiles, GROUND_Y, mapWidth } = ctx;
  const f = player.facing;
  const step = player.comboStep; // 1, 2, or 3
  const isFinisher = step === 3;
  const py = GROUND_Y - player.y - 30;
  const col = ctx.weaponColor || character.palette.glow;

  switch (character.normalStyle) {
    case 'infinity_orb': {
      // Gojo: Telekinetic palm waves + 3rd hit fires Blue Lapse orb!
      slashes.push({
        x: player.x + f * 48,
        y: py,
        w: isFinisher ? 130 : 95,
        h: 58,
        color: '#38BDF8',
        secondaryColor: '#A855F7',
        life: 0.2,
        maxLife: 0.2,
        kind: 'ring',
        facing: f,
      });
      hitInFront(ctx, 125, 90, baseAtk * (isFinisher ? 1.25 : 0.95), isFinisher ? 180 : 95);
      if (isFinisher) {
        projectiles.push({
          x: player.x + f * 35,
          y: py,
          vx: f * 470,
          vy: 0,
          radius: 15,
          damage: baseAtk * 0.85,
          fromPlayer: true,
          color: '#38BDF8',
          life: 0.75,
          pierce: true,
          shape: 'orb',
        });
      }
      return 0.24;
    }

    case 'cursed_cleave': {
      // Sukuna: Close claw + launches flying crimson Dismantle crescent!
      slashes.push({
        x: player.x + f * 45,
        y: py,
        w: 110,
        h: 64,
        color: '#EF4444',
        life: 0.18,
        maxLife: 0.18,
        kind: isFinisher ? 'cross' : 'arc',
        facing: f,
      });
      hitInFront(ctx, 115, 88, baseAtk * (isFinisher ? 1.2 : 0.9), 110);
      projectiles.push({
        x: player.x + f * 32,
        y: py,
        vx: f * 620,
        vy: 0,
        radius: isFinisher ? 16 : 11,
        damage: baseAtk * (isFinisher ? 0.8 : 0.45),
        fromPlayer: true,
        color: '#EF4444',
        life: 0.55,
        pierce: isFinisher,
        shape: 'slash',
      });
      return 0.22;
    }

    case 'divergent_fist': {
      // Yuji: Fast brawler punches + 3rd hit triggers double cursed shockwave!
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * 18));
      slashes.push({
        x: player.x + f * 38,
        y: py,
        w: isFinisher ? 115 : 82,
        h: isFinisher ? 68 : 44,
        color: '#DC2626',
        secondaryColor: '#0F172A',
        life: 0.18,
        maxLife: 0.18,
        kind: 'fist',
        facing: f,
      });
      hitInFront(ctx, 102, 82, baseAtk * (isFinisher ? 1.45 : 0.95), isFinisher ? 220 : 85);
      return 0.19;
    }

    case 'shadow_fang': {
      // Megumi: Sword cuts + 3rd hit summons a Shadow Wolf projectile!
      slashes.push({
        x: player.x + f * 44,
        y: py,
        w: 108,
        h: 60,
        color: '#6366F1',
        life: 0.18,
        maxLife: 0.18,
        kind: 'arc',
        facing: f,
      });
      hitInFront(ctx, 112, 85, baseAtk * 0.92, 95);
      if (isFinisher) {
        projectiles.push({
          x: player.x + f * 34,
          y: GROUND_Y - player.y - 20,
          vx: f * 580,
          vy: 0,
          radius: 14,
          damage: baseAtk * 1.15,
          fromPlayer: true,
          color: '#6366F1',
          life: 0.85,
          pierce: false,
          shape: 'wolf',
        });
      }
      return 0.23;
    }

    case 'water_flow': {
      // Tanjiro: Flowing cyan water wave arcs (3rd hit wide whirl)!
      slashes.push({
        x: player.x + f * (isFinisher ? 18 : 48),
        y: py,
        w: isFinisher ? 175 : 122,
        h: isFinisher ? 140 : 68,
        color: '#38BDF8',
        secondaryColor: '#BAE6FD',
        life: 0.22,
        maxLife: 0.22,
        kind: isFinisher ? 'ring' : 'water_wave',
        facing: f,
      });
      if (isFinisher) {
        hitRadius(ctx, player.x, player.y, 125, baseAtk * 1.35, 175);
      } else {
        hitInFront(ctx, 125, 88, baseAtk * 0.98, 100);
      }
      return 0.22;
    }

    case 'flame_wave': {
      // Rengoku: Heavy blazing crescents + flame wave projectile on 3rd hit!
      slashes.push({
        x: player.x + f * 52,
        y: py,
        w: 132,
        h: 74,
        color: '#F97316',
        secondaryColor: '#FACC15',
        life: 0.22,
        maxLife: 0.22,
        kind: 'flame_wave',
        facing: f,
      });
      hitInFront(ctx, 134, 92, baseAtk * (isFinisher ? 1.4 : 1.02), isFinisher ? 200 : 110);
      if (isFinisher) {
        projectiles.push({
          x: player.x + f * 40,
          y: py,
          vx: f * 520,
          vy: 0,
          radius: 15,
          damage: baseAtk * 0.75,
          fromPlayer: true,
          color: '#F97316',
          life: 0.55,
          pierce: true,
          shape: 'flame',
        });
      }
      return 0.25;
    }

    case 'thunder_step': {
      // Zenitsu: Ultra-fast forward micro-dash slashes with lightning!
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * (isFinisher ? 44 : 20)));
      slashes.push({
        x: player.x + f * 46,
        y: py,
        w: 135,
        h: 48,
        color: '#FACC15',
        life: 0.16,
        maxLife: 0.16,
        kind: 'lightning',
        facing: f,
      });
      hitInFront(ctx, 132, 84, baseAtk * (isFinisher ? 1.32 : 0.92), 120);
      return 0.17;
    }

    case 'demon_kick': {
      // Nezuko: Agile kicks + 3rd hit erupts pink blood-flame ring!
      slashes.push({
        x: player.x + f * (isFinisher ? 15 : 42),
        y: py,
        w: isFinisher ? 155 : 98,
        h: isFinisher ? 155 : 54,
        color: '#F43F5E',
        secondaryColor: '#FBCFE8',
        life: 0.2,
        maxLife: 0.2,
        kind: isFinisher ? 'ring' : 'arc',
        facing: f,
      });
      if (isFinisher) {
        hitRadius(ctx, player.x, player.y, 118, baseAtk * 1.35, 190);
      } else {
        hitInFront(ctx, 104, 86, baseAtk * 0.95, 105);
      }
      return 0.21;
    }

    case 'automail_blade': {
      // Edward: Fast automail steel slashes + mini transmuted steel spike on 3rd hit!
      slashes.push({
        x: player.x + f * 48,
        y: py,
        w: 118,
        h: 60,
        color: '#38BDF8',
        secondaryColor: '#E2E8F0',
        life: 0.2,
        maxLife: 0.2,
        kind: 'arc',
        facing: f,
      });
      hitInFront(ctx, 118, 86, baseAtk * 0.96, 100);
      if (isFinisher) {
        slashes.push({
          x: player.x + f * 84,
          y: GROUND_Y - player.y,
          w: 70,
          h: 95,
          color: '#F59E0B',
          life: 0.28,
          maxLife: 0.28,
          kind: 'pillar',
          facing: f,
        });
        hitInFront(ctx, 145, 95, baseAtk * 0.8, 150, 220);
      }
      return 0.22;
    }

    case 'flame_snap': {
      // Roy Mustang: Ranged finger-snap flame blasts!
      slashes.push({
        x: player.x + f * 30,
        y: py,
        w: 58,
        h: 58,
        color: '#F97316',
        life: 0.16,
        maxLife: 0.16,
        kind: 'ring',
        facing: f,
      });
      const count = isFinisher ? 2 : 1;
      for (let i = 0; i < count; i++) {
        projectiles.push({
          x: player.x + f * 36,
          y: py + (i === 1 ? -14 : 0),
          vx: f * 660,
          vy: i === 1 ? -45 : 0,
          radius: isFinisher ? 16 : 13,
          damage: baseAtk * (isFinisher ? 0.92 : 1.05),
          fromPlayer: true,
          color: '#F97316',
          life: 0.72,
          pierce: isFinisher,
          shape: 'flame',
        });
      }
      return 0.24;
    }

    case 'iron_hammer': {
      // Alphonse: Heavy wide armor punches + big ground knockback!
      slashes.push({
        x: player.x + f * 52,
        y: py,
        w: isFinisher ? 145 : 108,
        h: isFinisher ? 86 : 64,
        color: '#94A3B8',
        secondaryColor: '#38BDF8',
        life: 0.24,
        maxLife: 0.24,
        kind: 'fist',
        facing: f,
      });
      hitInFront(ctx, isFinisher ? 140 : 114, 94, baseAtk * (isFinisher ? 1.48 : 1.04), isFinisher ? 270 : 150);
      return 0.27;
    }

    case 'vampire_claw': {
      // Nazuna: Rapid double vampire claws + small heal on 3rd hit!
      slashes.push({
        x: player.x + f * 44,
        y: py,
        w: 112,
        h: 66,
        color: '#C084FC',
        secondaryColor: '#F43F5E',
        life: 0.16,
        maxLife: 0.16,
        kind: 'cross',
        facing: f,
      });
      hitInFront(ctx, 114, 88, baseAtk * (isFinisher ? 1.28 : 0.9), 115);
      if (isFinisher) {
        player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.02));
      }
      return 0.18;
    }

    case 'night_dash': {
      // Ko Yamori: Neon dash punches + upward kick on 3rd hit!
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * 22));
      slashes.push({
        x: player.x + f * 44,
        y: py,
        w: 108,
        h: 56,
        color: '#818CF8',
        life: 0.18,
        maxLife: 0.18,
        kind: isFinisher ? 'cross' : 'arc',
        facing: f,
      });
      hitInFront(ctx, 110, 88, baseAtk * (isFinisher ? 1.32 : 0.94), 140, isFinisher ? 200 : 0);
      return 0.2;
    }

    case 'odm_spin': {
      // Levi: Ultra-fast twin-blade cross & spin hits!
      slashes.push({
        x: player.x + f * (isFinisher ? 14 : 44),
        y: py,
        w: isFinisher ? 165 : 118,
        h: isFinisher ? 165 : 68,
        color: '#22C55E',
        secondaryColor: '#F8FAFC',
        life: 0.16,
        maxLife: 0.16,
        kind: isFinisher ? 'ring' : 'cross',
        facing: f,
      });
      if (isFinisher) {
        hitRadius(ctx, player.x, player.y, 122, baseAtk * 1.38, 175);
      } else {
        hitInFront(ctx, 120, 90, baseAtk * 0.96, 100);
      }
      return 0.17;
    }

    case 'titan_smash': {
      // Eren: Hardened fist smashes + amber crystal shards on 3rd hit!
      slashes.push({
        x: player.x + f * 48,
        y: py,
        w: 120,
        h: 72,
        color: '#F59E0B',
        life: 0.22,
        maxLife: 0.22,
        kind: 'fist',
        facing: f,
      });
      hitInFront(ctx, 122, 92, baseAtk * (isFinisher ? 1.42 : 1.02), isFinisher ? 220 : 125);
      if (isFinisher) {
        projectiles.push({
          x: player.x + f * 35,
          y: py,
          vx: f * 520,
          vy: -40,
          radius: 12,
          damage: baseAtk * 0.65,
          fromPlayer: true,
          color: '#F59E0B',
          life: 0.5,
          shape: 'rock',
        });
      }
      return 0.24;
    }

    case 'crimson_twin': {
      // Mikasa: Long crisp crimson dual-blade lunges!
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * 16));
      slashes.push({
        x: player.x + f * 50,
        y: py,
        w: 128,
        h: 62,
        color: '#EF4444',
        secondaryColor: '#FCA5A5',
        life: 0.18,
        maxLife: 0.18,
        kind: 'cross',
        facing: f,
      });
      hitInFront(ctx, 130, 88, baseAtk * (isFinisher ? 1.36 : 0.96), 140);
      return 0.2;
    }

    case 'electro_arc': {
      // Raiden Shogun: Wide dimensional purple Electro crescent!
      slashes.push({
        x: player.x + f * 56,
        y: py,
        w: isFinisher ? 165 : 134,
        h: isFinisher ? 92 : 70,
        color: '#A855F7',
        secondaryColor: '#FBBF24',
        life: 0.2,
        maxLife: 0.2,
        kind: isFinisher ? 'lightning' : 'arc',
        facing: f,
      });
      hitInFront(ctx, isFinisher ? 160 : 134, 96, baseAtk * (isFinisher ? 1.42 : 0.98), 160);
      return 0.21;
    }

    case 'butterfly_spear': {
      // Hu Tao: Fast spear thrusts launching a burning Pyro butterfly!
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * 18));
      slashes.push({
        x: player.x + f * 54,
        y: py,
        w: 132,
        h: 34,
        color: '#F97316',
        secondaryColor: '#EF4444',
        life: 0.17,
        maxLife: 0.17,
        kind: 'spear',
        facing: f,
      });
      hitInFront(ctx, 136, 82, baseAtk * (isFinisher ? 1.3 : 0.94), 120);
      if (isFinisher) {
        projectiles.push({
          x: player.x + f * 40,
          y: py,
          vx: f * 520,
          vy: 0,
          radius: 13,
          damage: baseAtk * 0.8,
          fromPlayer: true,
          color: '#EF4444',
          life: 0.7,
          pierce: true,
          shape: 'butterfly',
        });
      }
      return 0.2;
    }

    case 'geo_spear': {
      // Zhongli: Long-reach golden spear thrusts + falling golden lance on 3rd hit!
      slashes.push({
        x: player.x + f * 60,
        y: py,
        w: 146,
        h: 36,
        color: '#F59E0B',
        secondaryColor: '#FEF08A',
        life: 0.2,
        maxLife: 0.2,
        kind: 'spear',
        facing: f,
      });
      hitInFront(ctx, 148, 86, baseAtk * (isFinisher ? 1.38 : 0.98), 150);
      if (isFinisher) {
        slashes.push({
          x: player.x + f * 96,
          y: GROUND_Y - player.y,
          w: 64,
          h: 115,
          color: '#FBBF24',
          life: 0.25,
          maxLife: 0.25,
          kind: 'pillar',
          facing: f,
        });
      }
      return 0.23;
    }

    case 'raven_bow': {
      // Fischl: Pure ranged Electro arrows (3-arrow fan on 3rd hit)!
      slashes.push({
        x: player.x + f * 26,
        y: py,
        w: 44,
        h: 44,
        color: '#A855F7',
        life: 0.14,
        maxLife: 0.14,
        kind: 'arc',
        facing: f,
      });
      const angles = isFinisher ? [-85, 0, 85] : [0];
      angles.forEach((vy) => {
        projectiles.push({
          x: player.x + f * 28,
          y: py,
          vx: f * 720,
          vy,
          radius: 10,
          damage: baseAtk * (isFinisher ? 0.65 : 1.02),
          fromPlayer: true,
          color: '#C084FC',
          life: 0.85,
          pierce: false,
          shape: 'arrow',
        });
      });
      return 0.22;
    }

    case 'frost_rapier': {
      // Annastasia (Genshin): Graceful Cryo rapier thrusts + frost crystal shards on 3rd hit
      slashes.push({ x: player.x + f * 55, y: py, w: 138, h: 38, color: '#7DD3FC', secondaryColor: '#E0F2FE', life: 0.18, maxLife: 0.18, kind: 'spear', facing: f });
      hitInFront(ctx, 140, 84, baseAtk * (isFinisher ? 1.35 : 0.98), 140);
      if (isFinisher) {
        for (const vy of [-55, 55]) {
          projectiles.push({ x: player.x + f * 38, y: py, vx: f * 610, vy, radius: 11, damage: baseAtk * 0.55, fromPlayer: true, color: '#7DD3FC', life: 0.65, pierce: true, shape: 'orb' });
        }
      }
      return 0.19;
    }

    case 'bomb_pin': {
      // Reze: Throws explosive bomb sparks that detonate!
      slashes.push({ x: player.x + f * 34, y: py, w: 60, h: 60, color: '#F97316', life: 0.15, maxLife: 0.15, kind: 'explosion', facing: f });
      projectiles.push({ x: player.x + f * 28, y: py, vx: f * 610, vy: 0, radius: isFinisher ? 16 : 11, damage: baseAtk * (isFinisher ? 1.35 : 0.95), fromPlayer: true, color: '#F97316', life: 0.7, pierce: false, shape: 'flame' });
      return 0.22;
    }

    case 'chainsaw_shred': {
      // Denji: Rapid chainsaw tear advancing slightly forward
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * 15));
      slashes.push({ x: player.x + f * 48, y: py, w: 122, h: 72, color: '#EF4444', secondaryColor: '#CBD5E1', life: 0.18, maxLife: 0.18, kind: 'cross', facing: f });
      hitInFront(ctx, 126, 90, baseAtk * (isFinisher ? 1.4 : 0.98), 150);
      return 0.19;
    }

    case 'blood_mallet': {
      // Power: Heavy blood mallet swing + flying blood spike on 3rd hit
      slashes.push({ x: player.x + f * 52, y: py, w: 126, h: 76, color: '#DC2626', life: 0.22, maxLife: 0.22, kind: 'fist', facing: f });
      hitInFront(ctx, 126, 92, baseAtk * (isFinisher ? 1.38 : 1.0), 190);
      if (isFinisher) {
        projectiles.push({ x: player.x + f * 35, y: py, vx: f * 580, vy: 0, radius: 12, damage: baseAtk * 0.7, fromPlayer: true, color: '#EF4444', life: 0.65, pierce: true, shape: 'arrow' });
      }
      return 0.23;
    }

    case 'dual_swords': {
      // Kirito: High-speed dual black & cyan sword slashes
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * 16));
      slashes.push({ x: player.x + f * 48, y: py, w: 126, h: 68, color: '#38BDF8', secondaryColor: '#0F172A', life: 0.16, maxLife: 0.16, kind: 'cross', facing: f });
      hitInFront(ctx, 128, 88, baseAtk * (isFinisher ? 1.38 : 0.96), 130);
      return 0.17;
    }

    case 'flash_rapier': {
      // Asuna: Blindingly fast rose-gold rapier thrusts
      slashes.push({ x: player.x + f * 54, y: py, w: 132, h: 32, color: '#FB7185', secondaryColor: '#FFFFFF', life: 0.14, maxLife: 0.14, kind: 'spear', facing: f });
      hitInFront(ctx, 134, 82, baseAtk * (isFinisher ? 1.3 : 0.9), 100);
      return 0.15;
    }

    case 'crimson_iaido': {
      // Acheron: Wide crimson-purple Odachi iaido slashes
      slashes.push({ x: player.x + f * 62, y: py, w: isFinisher ? 175 : 142, h: 86, color: '#DC2626', secondaryColor: '#C084FC', life: 0.21, maxLife: 0.21, kind: isFinisher ? 'lightning' : 'arc', facing: f });
      hitInFront(ctx, isFinisher ? 172 : 142, 98, baseAtk * (isFinisher ? 1.45 : 1.02), 175);
      return 0.22;
    }

    case 'electro_smg': {
      // Kafka: Ranged twin electric bullets + slash finisher
      projectiles.push({ x: player.x + f * 30, y: py - 4, vx: f * 740, vy: 0, radius: 9, damage: baseAtk * (isFinisher ? 1.2 : 0.9), fromPlayer: true, color: '#C084FC', life: 0.75, pierce: false, shape: 'arrow' });
      if (isFinisher) {
        slashes.push({ x: player.x + f * 48, y: py, w: 120, h: 64, color: '#A855F7', life: 0.18, maxLife: 0.18, kind: 'cross', facing: f });
      }
      return 0.2;
    }

    case 'cactus_grenade': {
      // Spike: Ranged cactus grenade splitting into needles!
      projectiles.push({ x: player.x + f * 28, y: py, vx: f * 590, vy: 0, radius: 13, damage: baseAtk * 0.95, fromPlayer: true, color: '#4ADE80', life: 0.75, pierce: false, shape: 'cactus' });
      if (isFinisher) {
        for (const vy of [-100, 100]) {
          projectiles.push({ x: player.x + f * 28, y: py, vx: f * 560, vy, radius: 9, damage: baseAtk * 0.55, fromPlayer: true, color: '#86EFAC', life: 0.65, pierce: false, shape: 'cactus' });
        }
      }
      return 0.24;
    }

    case 'spinner_blade': {
      // Leon: Fast throwing shuriken spinners
      const angles = isFinisher ? [-80, 0, 80] : [0];
      angles.forEach((vy) => {
        projectiles.push({ x: player.x + f * 26, y: py, vx: f * 690, vy, radius: 11, damage: baseAtk * (isFinisher ? 0.62 : 0.96), fromPlayer: true, color: '#34D399', life: 0.78, pierce: false, shape: 'shuriken' });
      });
      return 0.2;
    }

    case 'prog_knife': {
      // Shinji EVA-01: Heavy Prog Knife slashes + green AT ripple on 3rd hit
      slashes.push({ x: player.x + f * 52, y: py, w: 136, h: 78, color: '#A855F7', secondaryColor: '#4ADE80', life: 0.2, maxLife: 0.2, kind: isFinisher ? 'ring' : 'arc', facing: f });
      hitInFront(ctx, 138, 95, baseAtk * (isFinisher ? 1.42 : 1.0), 170);
      return 0.22;
    }

    case 'lance_thrust': {
      // Asuka EVA-02: Long red progressive spear thrusts
      player.x = Math.min(mapWidth - 50, Math.max(40, player.x + f * 15));
      slashes.push({ x: player.x + f * 58, y: py, w: 145, h: 36, color: '#EF4444', secondaryColor: '#FDE047', life: 0.18, maxLife: 0.18, kind: 'spear', facing: f });
      hitInFront(ctx, 148, 86, baseAtk * (isFinisher ? 1.38 : 0.98), 140);
      return 0.2;
    }

    case 'hollow_nail': {
      // El Caballero: Crisp white nail arcs + Vengeful Spirit fireball on 3rd hit
      slashes.push({ x: player.x + f * 48, y: py, w: 124, h: 66, color: '#F8FAFC', secondaryColor: '#38BDF8', life: 0.17, maxLife: 0.17, kind: 'arc', facing: f });
      hitInFront(ctx, 126, 88, baseAtk * (isFinisher ? 1.32 : 0.96), 120);
      if (isFinisher) {
        projectiles.push({ x: player.x + f * 35, y: py, vx: f * 620, vy: 0, radius: 14, damage: baseAtk * 0.85, fromPlayer: true, color: '#F8FAFC', life: 0.72, pierce: true, shape: 'soul' });
      }
      return 0.19;
    }

    case 'needle_thread': {
      // Hornet: Long white thread needle thrusts
      slashes.push({ x: player.x + f * 66, y: py, w: 158, h: 28, color: '#F8FAFC', secondaryColor: '#F43F5E', life: 0.16, maxLife: 0.16, kind: 'thread', facing: f });
      hitInFront(ctx, 160, 82, baseAtk * (isFinisher ? 1.35 : 0.95), 115);
      return 0.18;
    }

    case 'ora_barrage': {
      // Jotaro: Violet Stand punches + long Star Finger finisher!
      slashes.push({ x: player.x + f * (isFinisher ? 68 : 42), y: py, w: isFinisher ? 160 : 108, h: isFinisher ? 44 : 74, color: '#A855F7', secondaryColor: '#FACC15', life: 0.18, maxLife: 0.18, kind: isFinisher ? 'spear' : 'stand_fists', facing: f });
      hitInFront(ctx, isFinisher ? 164 : 112, 92, baseAtk * (isFinisher ? 1.44 : 0.98), isFinisher ? 200 : 105);
      return 0.18;
    }

    case 'muda_knives': {
      // DIO: Golden Stand punches + throwing silver knives on 3rd hit!
      slashes.push({ x: player.x + f * 44, y: py, w: 112, h: 74, color: '#FACC15', secondaryColor: '#FFFFFF', life: 0.18, maxLife: 0.18, kind: 'stand_fists', facing: f });
      hitInFront(ctx, 114, 90, baseAtk * (isFinisher ? 1.35 : 0.96), 110);
      if (isFinisher) {
        for (const vy of [-55, 0, 55]) {
          projectiles.push({ x: player.x + f * 32, y: py, vx: f * 700, vy, radius: 10, damage: baseAtk * 0.45, fromPlayer: true, color: '#E2E8F0', life: 0.72, pierce: false, shape: 'knife' });
        }
      }
      return 0.19;
    }

    case 'gold_rush': {
      // Giorno: Golden rush punches with slight life restore on 3rd hit
      slashes.push({ x: player.x + f * 44, y: py, w: 114, h: 70, color: '#FACC15', secondaryColor: '#EC4899', life: 0.18, maxLife: 0.18, kind: 'stand_fists', facing: f });
      hitInFront(ctx, 116, 88, baseAtk * (isFinisher ? 1.34 : 0.94), 110);
      if (isFinisher) {
        player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.02));
      }
      return 0.19;
    }

    default: {
      slashes.push({
        x: player.x + f * 42,
        y: py,
        w: 115,
        h: 64,
        color: col,
        life: 0.18,
        maxLife: 0.18,
        kind: 'arc',
        facing: f,
      });
      hitInFront(ctx, 115, 88, baseAtk, 100);
      return 0.22;
    }
  }
}

// =========================================================================
// 2. UNIQUE ELEMENTAL SKILLS FOR ALL 20 CHARACTERS
// =========================================================================
export function executeUniqueElemental(ctx: CombatContext) {
  const { player, character, baseAtk, slashes, projectiles, GROUND_Y, mapWidth } = ctx;
  const f = player.facing;
  const mult = character.elemental.damageMultiplier;
  const dmg = baseAtk * mult;
  const py = GROUND_Y - player.y - 34;

  if (character.elemental.hasImpactFrame) {
    ctx.triggerImpactFrame(0.11, character.elemental.kanjiCallout, character.palette.glow, 9);
  }

  switch (character.id) {
    case 'gojo':
      // Rojo Inverso: Massive repulsive crimson blast wave pushing enemies far away
      slashes.push({ x: player.x + f * 35, y: py, w: 380, h: 78, color: '#EF4444', secondaryColor: '#FCA5A5', life: 0.36, maxLife: 0.36, kind: 'beam', facing: f });
      hitInFront(ctx, 410, 120, dmg, 420);
      break;

    case 'sukuna':
      // Desmantelar: Fan of 5 flying crimson cleave blades
      for (let i = -2; i <= 2; i++) {
        projectiles.push({
          x: player.x + f * 30,
          y: py + i * 10,
          vx: f * 690,
          vy: i * 55,
          radius: 17,
          damage: dmg * 0.55,
          fromPlayer: true,
          color: '#EF4444',
          life: 0.85,
          pierce: true,
          shape: 'slash',
        });
      }
      slashes.push({ x: player.x + f * 55, y: py, w: 140, h: 90, color: '#DC2626', life: 0.25, maxLife: 0.25, kind: 'cross', facing: f });
      break;

    case 'yuji':
      // Puño Divergente: Dash punch + delayed cursed blast ring
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 170));
      player.invulnTimer = 0.3;
      slashes.push({ x: player.x + f * 30, y: py, w: 170, h: 170, color: '#DC2626', secondaryColor: '#38BDF8', life: 0.34, maxLife: 0.34, kind: 'fist', facing: f });
      hitRadius(ctx, player.x + f * 30, player.y, 130, dmg, 260);
      break;

    case 'megumi':
      // Perros Divinos: Twin white & black shadow wolves racing forward
      for (let i = 0; i < 2; i++) {
        projectiles.push({
          x: player.x + f * (24 + i * 32),
          y: GROUND_Y - player.y - 24 - i * 16,
          vx: f * (610 + i * 70),
          vy: 0,
          radius: 18,
          damage: dmg * 0.72,
          fromPlayer: true,
          color: i === 0 ? '#E2E8F0' : '#4338CA',
          life: 1.1,
          pierce: true,
          shape: 'wolf',
        });
      }
      break;

    case 'tanjiro':
      // Rueda de Agua: Leaping spinning water wheel
      player.vy = 420;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 180));
      player.invulnTimer = 0.35;
      slashes.push({ x: player.x, y: py - 20, w: 230, h: 230, color: '#38BDF8', secondaryColor: '#E0F2FE', life: 0.36, maxLife: 0.36, kind: 'water_wave', facing: f });
      hitRadius(ctx, player.x, player.y, 160, dmg, 210);
      break;

    case 'rengoku':
      // Tigre de Llamas: Blazing wide fire beam + flame wave
      slashes.push({ x: player.x + f * 25, y: py, w: 350, h: 92, color: '#F97316', secondaryColor: '#FDE047', life: 0.38, maxLife: 0.38, kind: 'flame_wave', facing: f });
      hitInFront(ctx, 370, 115, dmg, 280);
      break;

    case 'zenitsu': {
      // Destello del Relámpago: Instant sonic thunderbolt dash across enemies
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 300));
      player.invulnTimer = 0.4;
      slashes.push({ x: (startX + player.x) / 2, y: py, w: 320, h: 56, color: '#FACC15', secondaryColor: '#FFFFFF', life: 0.32, maxLife: 0.32, kind: 'lightning', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 35, Math.max(startX, player.x) + 35, 100, dmg, f * 240);
      break;
    }

    case 'nezuko':
      // Patada Carmesí: Leap slam creating pink demon-flame shockwave
      player.vy = 320;
      slashes.push({ x: player.x + f * 40, y: GROUND_Y - player.y, w: 220, h: 175, color: '#F43F5E', secondaryColor: '#FBCFE8', life: 0.36, maxLife: 0.36, kind: 'ring', facing: f });
      hitRadius(ctx, player.x + f * 40, player.y, 165, dmg, 250);
      break;

    case 'edward':
      // Lanza de Transmutación: Alchemy circle + 3 golden steel spikes erupting forward
      slashes.push({ x: player.x + f * 95, y: GROUND_Y - player.y, w: 190, h: 42, color: '#38BDF8', life: 0.42, maxLife: 0.42, kind: 'alchemy_circle', facing: f });
      for (let i = 0; i < 3; i++) {
        slashes.push({ x: player.x + f * (65 + i * 75), y: GROUND_Y - player.y, w: 68, h: 165 + i * 25, color: '#F59E0B', secondaryColor: '#E2E8F0', life: 0.38, maxLife: 0.38, kind: 'pillar', facing: f });
      }
      hitInFront(ctx, 270, 140, dmg, 190, 320);
      break;

    case 'mustang':
      // Chasquido Ígneo: Precision concentrated flame pillar eruption ahead
      slashes.push({ x: player.x + f * 170, y: GROUND_Y - player.y, w: 170, h: 260, color: '#F97316', secondaryColor: '#FDE047', life: 0.4, maxLife: 0.4, kind: 'flame_wave', facing: f });
      hitBoxEnemies(ctx, player.x + f * 170 - 115, player.x + f * 170 + 115, 180, dmg, f * 230, 260);
      break;

    case 'alphonse':
      // Muro Alquímico: Raises steel wall + grants brief invulnerability shield
      player.invulnTimer = 1.4;
      ctx.spawnText(player.x, GROUND_Y - player.y - 72, 'Escudo Alquímico', '#38BDF8', true);
      slashes.push({ x: player.x + f * 75, y: GROUND_Y - player.y, w: 130, h: 165, color: '#94A3B8', secondaryColor: '#38BDF8', life: 0.48, maxLife: 0.48, kind: 'pillar', facing: f });
      hitRadius(ctx, player.x + f * 55, player.y, 145, dmg, 260);
      break;

    case 'nazuna': {
      // Garras Nocturnas: Blink dash in purple mist + vampire heal
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 210));
      player.invulnTimer = 0.35;
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.08));
      slashes.push({ x: player.x, y: py, w: 190, h: 110, color: '#A855F7', secondaryColor: '#F43F5E', life: 0.34, maxLife: 0.34, kind: 'cross', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 45, Math.max(startX, player.x) + 55, 100, dmg, f * 200);
      break;
    }

    case 'kou':
      // Impulso Vampírico: Neon aerial kick forward
      player.vy = 260;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 200));
      player.invulnTimer = 0.3;
      slashes.push({ x: player.x, y: py, w: 180, h: 150, color: '#818CF8', life: 0.34, maxLife: 0.34, kind: 'ring', facing: f });
      hitRadius(ctx, player.x, player.y, 140, dmg, 220);
      break;

    case 'levi':
      // Giro de Cuchillas: Spinning steel cyclone tearing forward
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 170));
      player.invulnTimer = 0.4;
      for (let k = 0; k < 3; k++) {
        slashes.push({ x: player.x - f * (k * 45), y: py, w: 170, h: 170, color: '#22C55E', secondaryColor: '#FFFFFF', life: 0.34, maxLife: 0.34, kind: 'cross', facing: f });
      }
      hitRadius(ctx, player.x - f * 40, player.y, 175, dmg, 230);
      break;

    case 'eren':
      // Endurecimiento: Hardened seismic slam shattering crystal pillars
      slashes.push({ x: player.x + f * 85, y: GROUND_Y - player.y, w: 180, h: 205, color: '#F59E0B', secondaryColor: '#FEF3C7', life: 0.42, maxLife: 0.42, kind: 'pillar', facing: f });
      hitRadius(ctx, player.x + f * 85, player.y, 165, dmg, 270);
      break;

    case 'mikasa': {
      // Gancho ODM: Grapple forward + twin scarlet cross slash
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 220));
      player.invulnTimer = 0.32;
      slashes.push({ x: player.x, y: py, w: 165, h: 110, color: '#EF4444', secondaryColor: '#F8FAFC', life: 0.3, maxLife: 0.3, kind: 'cross', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 40, Math.max(startX, player.x) + 60, 100, dmg, f * 210);
      break;
    }

    case 'raiden':
      // Ojo del Castigo: Dimensional Electro ring slash around player
      slashes.push({ x: player.x + f * 40, y: py, w: 280, h: 280, color: '#A855F7', secondaryColor: '#E9D5FF', life: 0.38, maxLife: 0.38, kind: 'ring', facing: f });
      slashes.push({ x: player.x + f * 40, y: py, w: 240, h: 80, color: '#C084FC', life: 0.3, maxLife: 0.3, kind: 'lightning', facing: f });
      hitRadius(ctx, player.x + f * 40, player.y, 195, dmg, 220);
      break;

    case 'hutao': {
      // Mariposa Escarlata: Rapid Pyro dash leaving butterfly trail
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 240));
      player.invulnTimer = 0.35;
      slashes.push({ x: (startX + player.x) / 2, y: py, w: 240, h: 64, color: '#F97316', secondaryColor: '#EF4444', life: 0.34, maxLife: 0.34, kind: 'spear', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 40, Math.max(startX, player.x) + 45, 100, dmg, f * 210);
      break;
    }

    case 'zhongli':
      // Dominus Lapidis: Golden Geo pillar + Jade Shield invulnerability
      player.invulnTimer = 1.6;
      ctx.spawnText(player.x, GROUND_Y - player.y - 72, 'Escudo de Jade', '#FBBF24', true);
      slashes.push({ x: player.x + f * 90, y: GROUND_Y - player.y, w: 130, h: 235, color: '#F59E0B', secondaryColor: '#FEF08A', life: 0.52, maxLife: 0.52, kind: 'pillar', facing: f });
      hitRadius(ctx, player.x + f * 90, player.y, 165, dmg, 240);
      break;

    case 'fischl':
      // Vigía de la Noche (Oz): Fires 5 rapid Electro raven bolts
      for (let i = -2; i <= 2; i++) {
        projectiles.push({
          x: player.x + f * 32,
          y: py - 24 + i * 8,
          vx: f * 690,
          vy: i * 48,
          radius: 13,
          damage: dmg * 0.5,
          fromPlayer: true,
          color: '#A855F7',
          life: 0.95,
          pierce: true,
          shape: 'arrow',
        });
      }
      slashes.push({ x: player.x + f * 26, y: py - 28, w: 95, h: 95, color: '#C084FC', life: 0.3, maxLife: 0.3, kind: 'ring', facing: f });
      break;

    case 'annastasia':
      // Corona de Escarcha: Ring of frost crystals pushing enemies
      slashes.push({ x: player.x, y: py, w: 290, h: 290, color: '#7DD3FC', secondaryColor: '#E0F2FE', life: 0.42, maxLife: 0.42, kind: 'ice_crystal', facing: f });
      hitRadius(ctx, player.x, player.y, 200, dmg, 260);
      break;

    case 'reze': {
      // Tirón de Anilla: Explosive rocket dash + chain blast
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 240));
      player.invulnTimer = 0.35;
      slashes.push({ x: (startX + player.x) / 2, y: py, w: 220, h: 220, color: '#F97316', secondaryColor: '#FDE047', life: 0.38, maxLife: 0.38, kind: 'explosion', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 65, Math.max(startX, player.x) + 65, 130, dmg, f * 260);
      break;
    }

    case 'denji': {
      // Cadenas de Sierra: Spinning chainsaw rush tearing through enemies
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 230));
      player.invulnTimer = 0.36;
      for (let i = 0; i < 3; i++) {
        slashes.push({ x: startX + f * (i * 80), y: py, w: 150, h: 100, color: '#EF4444', secondaryColor: '#FFFFFF', life: 0.34, maxLife: 0.34, kind: 'cross', facing: f });
      }
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 55, Math.max(startX, player.x) + 55, 115, dmg, f * 220);
      break;
    }

    case 'power':
      // Martillo Sangriento: Giant crimson blood hammer slam
      slashes.push({ x: player.x + f * 95, y: GROUND_Y - player.y, w: 155, h: 220, color: '#DC2626', secondaryColor: '#FCA5A5', life: 0.42, maxLife: 0.42, kind: 'pillar', facing: f });
      hitRadius(ctx, player.x + f * 95, player.y, 175, dmg, 260);
      break;

    case 'kirito': {
      // Paso Vorpal: Black & cyan piercing lunge
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 260));
      player.invulnTimer = 0.35;
      slashes.push({ x: (startX + player.x) / 2, y: py, w: 280, h: 68, color: '#38BDF8', secondaryColor: '#0F172A', life: 0.34, maxLife: 0.34, kind: 'beam', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 45, Math.max(startX, player.x) + 55, 110, dmg, f * 230);
      break;
    }

    case 'asuna': {
      // Estrella Fugaz: Blazing rose flash dash
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 250));
      player.invulnTimer = 0.35;
      slashes.push({ x: (startX + player.x) / 2, y: py, w: 270, h: 48, color: '#FB7185', secondaryColor: '#FFFFFF', life: 0.32, maxLife: 0.32, kind: 'spear', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 40, Math.max(startX, player.x) + 50, 100, dmg, f * 200);
      break;
    }

    case 'acheron':
      // Destello Octagonal: Wide crimson-purple slash burst
      for (let i = 0; i < 3; i++) {
        slashes.push({ x: player.x + f * (65 + i * 75), y: py, w: 170, h: 120, color: '#DC2626', secondaryColor: '#C084FC', life: 0.34, maxLife: 0.34, kind: 'cross', facing: f });
      }
      hitInFront(ctx, 320, 130, dmg, 230);
      break;

    case 'kafka':
      // Luna Caustica: Throws 3 glowing Electro grenades
      for (const vy of [-85, 0, 85]) {
        projectiles.push({ x: player.x + f * 30, y: py, vx: f * 600, vy, radius: 15, damage: dmg * 0.52, fromPlayer: true, color: '#C084FC', life: 0.85, pierce: true, shape: 'orb' });
      }
      break;

    case 'spike':
      // Alfiletero: Fires a 6-needle cactus ring in all directions!
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        projectiles.push({ x: player.x, y: py, vx: Math.cos(ang) * 520, vy: Math.sin(ang) * 260, radius: 12, damage: dmg * 0.55, fromPlayer: true, color: '#4ADE80', life: 0.78, pierce: true, shape: 'cactus' });
      }
      slashes.push({ x: player.x, y: py, w: 180, h: 180, color: '#4ADE80', life: 0.3, maxLife: 0.3, kind: 'ring', facing: f });
      break;

    case 'leon': {
      // Bomba de Humo: Invulnerable stealth dash throwing 4 spinner blades
      player.invulnTimer = 1.2;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 210));
      for (let i = -1; i <= 2; i++) {
        projectiles.push({ x: player.x + f * 20, y: py + i * 12, vx: f * 680, vy: i * 50, radius: 12, damage: dmg * 0.45, fromPlayer: true, color: '#34D399', life: 0.85, pierce: true, shape: 'shuriken' });
      }
      break;
    }

    case 'shinji':
      // Ruptura Campo AT: Hexagonal purple-green AT Field blast wave
      slashes.push({ x: player.x + f * 30, y: py, w: 390, h: 100, color: '#A855F7', secondaryColor: '#4ADE80', life: 0.38, maxLife: 0.38, kind: 'beam', facing: f });
      hitInFront(ctx, 410, 125, dmg, 280);
      break;

    case 'asuka': {
      // Asalto Unidad 02: Crimson spear rush
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 240));
      player.invulnTimer = 0.35;
      slashes.push({ x: (startX + player.x) / 2, y: py, w: 260, h: 64, color: '#EF4444', secondaryColor: '#FDE047', life: 0.34, maxLife: 0.34, kind: 'spear', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 50, Math.max(startX, player.x) + 60, 110, dmg, f * 240);
      break;
    }

    case 'knight':
      // Alma Sombría: Piercing Shade Soul blast across screen
      slashes.push({ x: player.x + f * 28, y: py, w: 420, h: 82, color: '#E2E8F0', secondaryColor: '#0F172A', life: 0.36, maxLife: 0.36, kind: 'beam', facing: f });
      hitInFront(ctx, 440, 115, dmg, 250);
      break;

    case 'hornet': {
      // ¡SHAW!: Needle & thread piercing dash
      const startX = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 255));
      player.invulnTimer = 0.35;
      slashes.push({ x: (startX + player.x) / 2, y: py, w: 280, h: 36, color: '#F8FAFC', secondaryColor: '#F43F5E', life: 0.3, maxLife: 0.3, kind: 'thread', facing: f });
      hitBoxEnemies(ctx, Math.min(startX, player.x) - 45, Math.max(startX, player.x) + 60, 100, dmg, f * 210);
      break;
    }

    case 'jotaro':
      // Ráfaga ORA ORA: Intense violet Stand fist barrage in front
      slashes.push({ x: player.x + f * 80, y: py, w: 210, h: 130, color: '#A855F7', secondaryColor: '#FACC15', life: 0.4, maxLife: 0.4, kind: 'stand_fists', facing: f });
      hitInFront(ctx, 210, 115, dmg, 260);
      break;

    case 'dio':
      // Lluvia de Cuchillos: 7 silver knives fanned forward
      for (let i = -3; i <= 3; i++) {
        projectiles.push({ x: player.x + f * 30, y: py + i * 8, vx: f * 720, vy: i * 44, radius: 11, damage: dmg * 0.38, fromPlayer: true, color: '#E2E8F0', life: 0.9, pierce: true, shape: 'knife' });
      }
      break;

    case 'giorno':
      // Impulso Vital: Golden vine eruption + 10% heal
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.1));
      slashes.push({ x: player.x + f * 80, y: GROUND_Y - player.y, w: 145, h: 210, color: '#FACC15', secondaryColor: '#22C55E', life: 0.42, maxLife: 0.42, kind: 'pillar', facing: f });
      hitRadius(ctx, player.x + f * 80, player.y, 165, dmg, 220);
      break;
  }
}

// =========================================================================
// 3. UNIQUE ULTIMATES (SELECTIVE IMPACT FRAMES!)
// =========================================================================
export function executeUniqueUltimate(ctx: CombatContext) {
  const { player, character, baseAtk, slashes, projectiles, GROUND_Y, mapWidth } = ctx;
  const f = player.facing;
  const mult = character.ultimate.damageMultiplier;
  const dmg = baseAtk * mult;
  const py = GROUND_Y - player.y - 36;

  if (character.ultimate.hasImpactFrame) {
    ctx.triggerImpactFrame(0.18, character.ultimate.kanjiCallout, character.palette.glow, 14);
  } else {
    ctx.spawnText(player.x, GROUND_Y - player.y - 86, character.ultimate.kanjiCallout, character.palette.glow, true);
  }

  switch (character.id) {
    case 'gojo':
      // Vacío Púrpura: Colossal screen-wide purple void beam
      slashes.push({ x: player.x + f * 20, y: py, w: 720, h: 124, color: '#A855F7', secondaryColor: '#38BDF8', life: 0.52, maxLife: 0.52, kind: 'beam', facing: f });
      hitInFront(ctx, 740, 160, dmg, 450);
      break;

    case 'sukuna':
      // Santuario Malévolo: Shrine silhouette + 8 crisscrossing slashes covering wide area
      slashes.push({ x: player.x, y: GROUND_Y - player.y, w: 260, h: 240, color: '#7F1D1D', secondaryColor: '#EF4444', life: 0.65, maxLife: 0.65, kind: 'shrine', facing: f });
      for (let i = -3; i <= 3; i++) {
        slashes.push({ x: player.x + i * 70, y: py - (Math.abs(i) % 2) * 35, w: 160, h: 140, color: '#EF4444', life: 0.45, maxLife: 0.45, kind: 'cross', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 340, dmg, 220);
      break;

    case 'yuji':
      // Destello Negro: Explosive black & red lightning punch blast
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 210));
      slashes.push({ x: player.x + f * 35, y: py, w: 300, h: 300, color: '#090D16', secondaryColor: '#EF4444', life: 0.48, maxLife: 0.48, kind: 'fist', facing: f });
      slashes.push({ x: player.x + f * 35, y: py, w: 360, h: 90, color: '#DC2626', life: 0.42, maxLife: 0.42, kind: 'lightning', facing: f });
      hitRadius(ctx, player.x + f * 35, player.y, 230, dmg, 340);
      break;

    case 'megumi':
      // Jardín de las Sombras: Floods the ground with shadow spikes & 4 shadow wolves
      slashes.push({ x: player.x, y: GROUND_Y - player.y, w: 520, h: 70, color: '#312E81', secondaryColor: '#818CF8', life: 0.55, maxLife: 0.55, kind: 'alchemy_circle', facing: f });
      for (let i = -2; i <= 2; i++) {
        slashes.push({ x: player.x + i * 95, y: GROUND_Y - player.y, w: 72, h: 195, color: '#4338CA', life: 0.45, maxLife: 0.45, kind: 'pillar', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 290, dmg, 220);
      break;

    case 'tanjiro':
      // Hinokami Kagura: Sweeping solar fire dragon wave
      for (let i = 0; i < 4; i++) {
        slashes.push({ x: player.x + f * (65 + i * 95), y: py - (i % 2) * 28, w: 185, h: 110, color: '#EF4444', secondaryColor: '#FACC15', life: 0.45, maxLife: 0.45, kind: 'flame_wave', facing: f });
      }
      hitInFront(ctx, 460, 145, dmg, 290);
      break;

    case 'rengoku':
      // Novena Postura Purgatorio: Unstoppable inferno dragon charge
      const rStart = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 340));
      slashes.push({ x: (rStart + player.x) / 2, y: py, w: 420, h: 135, color: '#F97316', secondaryColor: '#FEF08A', life: 0.5, maxLife: 0.5, kind: 'flame_wave', facing: f });
      hitBoxEnemies(ctx, Math.min(rStart, player.x) - 60, Math.max(rStart, player.x) + 80, 140, dmg, f * 340);
      break;

    case 'zenitsu':
      // Velocidad Divina: 6 zigzag lightning strikes across the entire arena
      for (let i = -2; i <= 3; i++) {
        slashes.push({ x: player.x + f * (i * 100), y: py - 25, w: 220, h: 150, color: '#FACC15', secondaryColor: '#FFFFFF', life: 0.44, maxLife: 0.44, kind: 'lightning', facing: f });
      }
      hitRadius(ctx, player.x + f * 120, player.y, 350, dmg, 260);
      break;

    case 'nezuko':
      // Sangre Explosiva: 8 pink lotus fireballs + extra heal
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.14));
      slashes.push({ x: player.x, y: py, w: 380, h: 380, color: '#F43F5E', secondaryColor: '#FBCFE8', life: 0.48, maxLife: 0.48, kind: 'ring', facing: f });
      for (let i = -3; i <= 3; i++) {
        projectiles.push({
          x: player.x,
          y: py,
          vx: i * 160,
          vy: -Math.abs(i) * 40 - 30,
          radius: 16,
          damage: dmg * 0.35,
          fromPlayer: true,
          color: '#FB7185',
          life: 0.75,
          pierce: true,
          shape: 'flame',
        });
      }
      hitRadius(ctx, player.x, player.y, 260, dmg * 0.85, 290);
      break;

    case 'edward':
      // Transmutación Sísmica: Huge alchemy circle + towering steel colossus spikes
      slashes.push({ x: player.x, y: GROUND_Y - player.y, w: 460, h: 64, color: '#38BDF8', life: 0.56, maxLife: 0.56, kind: 'alchemy_circle', facing: f });
      for (let i = -2; i <= 2; i++) {
        slashes.push({ x: player.x + i * 105, y: GROUND_Y - player.y, w: 92, h: 255, color: '#F59E0B', secondaryColor: '#CBD5E1', life: 0.48, maxLife: 0.48, kind: 'pillar', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 290, dmg, 240);
      break;

    case 'mustang':
      // Tormenta Carmesí: 5 sequential fire explosions carpeting the battlefield ahead
      for (let i = 0; i < 5; i++) {
        slashes.push({ x: player.x + f * (90 + i * 95), y: GROUND_Y - player.y, w: 145, h: 270, color: '#EF4444', secondaryColor: '#FDE047', life: 0.5, maxLife: 0.5, kind: 'flame_wave', facing: f });
      }
      hitInFront(ctx, 560, 175, dmg, 280, 300);
      break;

    case 'alphonse':
      // Impacto de Armadura: Massive iron shockwave & flying boulders + shield
      player.invulnTimer = 2.0;
      slashes.push({ x: player.x, y: py, w: 410, h: 410, color: '#94A3B8', secondaryColor: '#38BDF8', life: 0.5, maxLife: 0.5, kind: 'ring', facing: f });
      for (let k = -2; k <= 2; k++) {
        projectiles.push({
          x: player.x,
          y: py,
          vx: (k === 0 ? f : Math.sign(k)) * 500,
          vy: -110,
          radius: 17,
          damage: dmg * 0.3,
          fromPlayer: true,
          color: '#CBD5E1',
          life: 0.85,
          pierce: true,
          shape: 'rock',
        });
      }
      hitRadius(ctx, player.x, player.y, 260, dmg * 0.9, 340);
      break;

    case 'nazuna':
      // Vuelo de Medianoche: Full moon backdrop + swarm of purple bats + vampiric heal
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.16));
      slashes.push({ x: player.x, y: py - 70, w: 220, h: 220, color: '#C084FC', secondaryColor: '#F43F5E', life: 0.65, maxLife: 0.65, kind: 'moon', facing: f });
      for (let i = -2; i <= 2; i++) {
        projectiles.push({
          x: player.x + f * 20,
          y: py + i * 16,
          vx: f * 640,
          vy: i * 45,
          radius: 15,
          damage: dmg * 0.4,
          fromPlayer: true,
          color: '#A855F7',
          life: 0.95,
          pierce: true,
          shape: 'bat',
        });
      }
      hitRadius(ctx, player.x + f * 90, player.y, 250, dmg * 0.8, 220);
      break;

    case 'kou':
      // Despertar de Sangre: Triple expanding neon-indigo night city shockwaves
      for (let r = 0; r < 3; r++) {
        slashes.push({ x: player.x, y: py, w: 220 + r * 95, h: 220 + r * 95, color: '#6366F1', secondaryColor: '#F43F5E', life: 0.46, maxLife: 0.46, kind: 'ring', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 260, dmg, 280);
      break;

    case 'levi':
      // Danza del Capitán: 7 crisscrossing ODM green-steel cuts across the screen
      for (let i = -2; i <= 4; i++) {
        slashes.push({ x: player.x + f * (i * 65), y: py - (i % 2) * 24, w: 170, h: 120, color: '#22C55E', secondaryColor: '#F8FAFC', life: 0.44, maxLife: 0.44, kind: 'cross', facing: f });
      }
      hitRadius(ctx, player.x + f * 120, player.y, 310, dmg, 260);
      break;

    case 'eren':
      // Rugido del Retumbar: Colossal cascading Titan shockwaves across the map
      for (let i = 0; i < 4; i++) {
        slashes.push({ x: player.x + f * (i * 115), y: GROUND_Y - player.y, w: 135, h: 245, color: '#F59E0B', secondaryColor: '#EF4444', life: 0.52, maxLife: 0.52, kind: 'pillar', facing: f });
      }
      hitRadius(ctx, player.x + f * 140, player.y, 330, dmg, 340);
      break;

    case 'mikasa':
      // Corte Relámpago: Rapid scarlet blade blitz ending in huge red crescent
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 220));
      for (let i = 0; i < 4; i++) {
        slashes.push({ x: player.x - f * (i * 55), y: py, w: 165, h: 95, color: '#EF4444', secondaryColor: '#FFFFFF', life: 0.4, maxLife: 0.4, kind: 'cross', facing: f });
      }
      hitRadius(ctx, player.x - f * 50, player.y, 240, dmg, 250);
      break;

    case 'raiden':
      // Filo de Musou No Hitotachi: Space-splitting purple Electro fissure across screen
      slashes.push({ x: player.x + f * 10, y: py, w: 760, h: 118, color: '#7C3AED', secondaryColor: '#E9D5FF', life: 0.52, maxLife: 0.52, kind: 'beam', facing: f });
      slashes.push({ x: player.x + f * 240, y: py, w: 500, h: 170, color: '#C084FC', life: 0.42, maxLife: 0.42, kind: 'lightning', facing: f });
      hitInFront(ctx, 760, 175, dmg, 320);
      break;

    case 'hutao':
      // Alivio Espiritual: Giant smiling Pyro ghost detonation + generous heal
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.22));
      slashes.push({ x: player.x + f * 60, y: py - 25, w: 230, h: 230, color: '#EF4444', secondaryColor: '#FDE047', life: 0.55, maxLife: 0.55, kind: 'ghost', facing: f });
      slashes.push({ x: player.x + f * 60, y: py, w: 420, h: 420, color: '#F97316', life: 0.46, maxLife: 0.46, kind: 'ring', facing: f });
      hitRadius(ctx, player.x + f * 60, player.y, 270, dmg, 280);
      break;

    case 'zhongli':
      // Orden del Cielo: Massive golden Meteorite crashing from the sky!
      player.invulnTimer = 2.0;
      slashes.push({ x: player.x + f * 180, y: GROUND_Y - player.y, w: 240, h: 290, color: '#F59E0B', secondaryColor: '#FEF08A', life: 0.58, maxLife: 0.58, kind: 'meteor', facing: f });
      hitRadius(ctx, player.x + f * 180, player.y, 280, dmg, 300);
      break;

    case 'fischl': {
      // Ilusión Nocturna: Soars forward as a lightning raven striking everything below!
      const fStart = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 320));
      for (let i = 0; i < 4; i++) {
        slashes.push({ x: fStart + f * (i * 85), y: py - 20, w: 150, h: 170, color: '#A855F7', secondaryColor: '#FDE047', life: 0.45, maxLife: 0.45, kind: 'lightning', facing: f });
      }
      hitBoxEnemies(ctx, Math.min(fStart, player.x) - 55, Math.max(fStart, player.x) + 70, 140, dmg, f * 240);
      break;
    }

    case 'annastasia':
      // Cero Absoluto Celestial: Frost pillars + huge crystal Nova
      slashes.push({ x: player.x, y: py, w: 460, h: 460, color: '#7DD3FC', secondaryColor: '#FFFFFF', life: 0.54, maxLife: 0.54, kind: 'ice_crystal', facing: f });
      for (let i = -2; i <= 2; i++) {
        slashes.push({ x: player.x + i * 110, y: GROUND_Y - player.y, w: 80, h: 255, color: '#38BDF8', secondaryColor: '#E0F2FE', life: 0.48, maxLife: 0.48, kind: 'pillar', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 320, dmg, 290);
      break;

    case 'reze':
      // Bombardeo Atómico: Carpet explosions across the arena!
      for (let i = -1; i <= 3; i++) {
        slashes.push({ x: player.x + f * (i * 105), y: py - (i % 2) * 28, w: 220, h: 220, color: '#F97316', secondaryColor: '#FEF08A', life: 0.5, maxLife: 0.5, kind: 'explosion', facing: f });
      }
      hitRadius(ctx, player.x + f * 120, player.y, 330, dmg, 340);
      break;

    case 'denji': {
      // Frenesí de Pochita: Relentless crimson chainsaw whirlwinds
      const dStart = player.x;
      player.x = Math.min(mapWidth - 60, Math.max(40, player.x + f * 300));
      for (let i = 0; i < 5; i++) {
        slashes.push({ x: dStart + f * (i * 75), y: py, w: 180, h: 150, color: '#EF4444', secondaryColor: '#FDE047', life: 0.46, maxLife: 0.46, kind: 'cross', facing: f });
      }
      hitBoxEnemies(ctx, Math.min(dStart, player.x) - 65, Math.max(dStart, player.x) + 75, 145, dmg, f * 300);
      break;
    }

    case 'power':
      // Lluvia de Mil Lanzas: Volley of 7 giant crimson blood spears
      for (let i = -3; i <= 3; i++) {
        projectiles.push({ x: player.x + f * 25, y: py + i * 16, vx: f * 690, vy: i * 32, radius: 16, damage: dmg * 0.42, fromPlayer: true, color: '#DC2626', life: 0.95, pierce: true, shape: 'arrow' });
      }
      hitInFront(ctx, 420, 140, dmg * 0.65, 250);
      break;

    case 'kirito':
      // Starburst Stream: 6 intersecting cyan-black slashes forward
      for (let i = 0; i < 6; i++) {
        slashes.push({ x: player.x + f * (45 + i * 68), y: py + (i % 2 === 0 ? -15 : 15), w: 170, h: 115, color: i % 2 === 0 ? '#38BDF8' : '#0F172A', secondaryColor: '#E0F2FE', life: 0.48, maxLife: 0.48, kind: 'cross', facing: f });
      }
      hitInFront(ctx, 470, 140, dmg, 280);
      break;

    case 'asuna':
      // Mother's Rosario: 5 blazing rose starlight pierces
      for (let i = 0; i < 5; i++) {
        slashes.push({ x: player.x + f * (60 + i * 75), y: py + (i - 2) * 14, w: 195, h: 42, color: '#FB7185', secondaryColor: '#FFFFFF', life: 0.44, maxLife: 0.44, kind: 'spear', facing: f });
      }
      hitInFront(ctx, 430, 130, dmg, 240);
      break;

    case 'acheron':
      // Sueño Cortado en Carmesí: Screen-wide crimson void cleave!
      slashes.push({ x: player.x + f * 15, y: py, w: 760, h: 120, color: '#DC2626', secondaryColor: '#090D16', life: 0.54, maxLife: 0.54, kind: 'beam', facing: f });
      slashes.push({ x: player.x + f * 260, y: py, w: 500, h: 165, color: '#C084FC', life: 0.44, maxLife: 0.44, kind: 'lightning', facing: f });
      hitInFront(ctx, 760, 175, dmg, 330);
      break;

    case 'kafka':
      // Trino del Crepúsculo: Wide purple-magenta Electro detonation ring
      slashes.push({ x: player.x, y: py, w: 460, h: 460, color: '#C084FC', secondaryColor: '#F43F5E', life: 0.48, maxLife: 0.48, kind: 'ring', facing: f });
      hitRadius(ctx, player.x, player.y, 280, dmg, 240);
      break;

    case 'spike':
      // Fijador ¡Pum!: Huge thorny cactus patch bursting outward
      slashes.push({ x: player.x + f * 110, y: py, w: 420, h: 420, color: '#4ADE80', secondaryColor: '#EC4899', life: 0.55, maxLife: 0.55, kind: 'ring', facing: f });
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2;
        projectiles.push({ x: player.x + f * 90, y: py, vx: Math.cos(ang) * 540, vy: Math.sin(ang) * 260, radius: 13, damage: dmg * 0.35, fromPlayer: true, color: '#4ADE80', life: 0.85, pierce: true, shape: 'cactus' });
      }
      hitRadius(ctx, player.x + f * 110, player.y, 260, dmg * 0.8, 220);
      break;

    case 'leon':
      // Tormenta Camaleón: Launches 9 ninja spinner blades forward
      player.invulnTimer = 1.4;
      for (let i = -4; i <= 4; i++) {
        projectiles.push({ x: player.x + f * 25, y: py + i * 10, vx: f * 720, vy: i * 40, radius: 13, damage: dmg * 0.35, fromPlayer: true, color: '#34D399', life: 0.9, pierce: true, shape: 'shuriken' });
      }
      break;

    case 'shinji':
      // Modo Berserk 400%: Colossal EVA-01 violet cross beam!
      slashes.push({ x: player.x + f * 20, y: py, w: 740, h: 132, color: '#7C3AED', secondaryColor: '#4ADE80', life: 0.56, maxLife: 0.56, kind: 'beam', facing: f });
      hitInFront(ctx, 750, 170, dmg, 380);
      break;

    case 'asuka':
      // Código Bestia 777: Furious red lance slashes advancing forward
      for (let i = 0; i < 5; i++) {
        slashes.push({ x: player.x + f * (55 + i * 80), y: py, w: 175, h: 120, color: '#EF4444', secondaryColor: '#FDE047', life: 0.44, maxLife: 0.44, kind: 'cross', facing: f });
      }
      hitInFront(ctx, 440, 140, dmg, 270);
      break;

    case 'knight':
      // Chillido del Abismo: Towering black-and-white void shockwaves
      for (let i = -1; i <= 1; i++) {
        slashes.push({ x: player.x + i * 95, y: GROUND_Y - player.y, w: 145, h: 270, color: '#090D16', secondaryColor: '#F8FAFC', life: 0.52, maxLife: 0.52, kind: 'pillar', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 285, dmg, 260);
      break;

    case 'hornet':
      // Tormenta de Seda: Swirling sphere of white razor threads around Hornet
      slashes.push({ x: player.x, y: py, w: 410, h: 410, color: '#F8FAFC', secondaryColor: '#F43F5E', life: 0.5, maxLife: 0.5, kind: 'ring', facing: f });
      for (let i = -2; i <= 2; i++) {
        slashes.push({ x: player.x + i * 55, y: py, w: 165, h: 165, color: '#F8FAFC', secondaryColor: '#DC2626', life: 0.42, maxLife: 0.42, kind: 'thread', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 255, dmg, 240);
      break;

    case 'jotaro':
      // Star Platinum: The World -> Time-stop ORA finisher!
      slashes.push({ x: player.x + f * 60, y: py, w: 390, h: 390, color: '#A855F7', secondaryColor: '#FACC15', life: 0.52, maxLife: 0.52, kind: 'ring', facing: f });
      slashes.push({ x: player.x + f * 120, y: py, w: 280, h: 190, color: '#C084FC', secondaryColor: '#FDE047', life: 0.52, maxLife: 0.52, kind: 'stand_fists', facing: f });
      hitRadius(ctx, player.x + f * 90, player.y, 290, dmg, 340);
      break;

    case 'dio':
      // ¡ZA WARUDO! · Apisonadora: Giant golden meteor-like smash + knife ring!
      slashes.push({ x: player.x + f * 140, y: GROUND_Y - player.y, w: 250, h: 280, color: '#FACC15', secondaryColor: '#22C55E', life: 0.58, maxLife: 0.58, kind: 'meteor', facing: f });
      hitRadius(ctx, player.x + f * 140, player.y, 290, dmg, 340);
      break;

    case 'giorno':
      // Réquiem Dorado: Radiant golden rings + 20% party heal
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.2));
      for (let r = 0; r < 2; r++) {
        slashes.push({ x: player.x, y: py, w: 280 + r * 120, h: 280 + r * 120, color: '#FACC15', secondaryColor: '#EC4899', life: 0.5, maxLife: 0.5, kind: 'ring', facing: f });
      }
      hitRadius(ctx, player.x, player.y, 270, dmg, 250);
      break;
  }
}

// =========================================================================
// 4. RICH CANVAS VFX RENDERERS
// =========================================================================
export function drawSlashVfx(ctx: CanvasRenderingContext2D, s: CombatSlashVfx, cameraX: number) {
  const alpha = Math.max(0, s.life / s.maxLife);
  const sx = s.x - cameraX;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = s.color;
  ctx.strokeStyle = s.secondaryColor || '#FFFFFF';
  ctx.lineWidth = 2.6;

  switch (s.kind) {
    case 'beam': {
      const bx = s.facing === 1 ? sx : sx - s.w;
      ctx.fillRect(bx, s.y - s.h / 2, s.w, s.h);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(bx, s.y - s.h * 0.18, s.w, s.h * 0.36);
      break;
    }
    case 'ring': {
      const r = (1 - alpha * 0.45) * (s.w * 0.52);
      ctx.beginPath();
      ctx.arc(sx, s.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.28;
      ctx.fill();
      break;
    }
    case 'pillar': {
      ctx.beginPath();
      ctx.moveTo(sx - s.w * 0.42, s.y);
      ctx.lineTo(sx, s.y - s.h);
      ctx.lineTo(sx + s.w * 0.42, s.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'cross': {
      ctx.lineWidth = 6;
      ctx.strokeStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(sx - s.w * 0.4, s.y - s.h * 0.4);
      ctx.lineTo(sx + s.w * 0.4, s.y + s.h * 0.4);
      ctx.moveTo(sx + s.w * 0.4, s.y - s.h * 0.4);
      ctx.lineTo(sx - s.w * 0.4, s.y + s.h * 0.4);
      ctx.stroke();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = s.secondaryColor || '#FFFFFF';
      ctx.stroke();
      break;
    }
    case 'lightning': {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 5;
      ctx.beginPath();
      const x0 = sx - (s.w * 0.45) * s.facing;
      const seg = (s.w * 0.9) / 4;
      ctx.moveTo(x0, s.y - s.h * 0.45);
      ctx.lineTo(x0 + seg * s.facing, s.y + s.h * 0.1);
      ctx.lineTo(x0 + seg * 2 * s.facing, s.y - s.h * 0.25);
      ctx.lineTo(x0 + seg * 3 * s.facing, s.y + s.h * 0.3);
      ctx.lineTo(x0 + seg * 4 * s.facing, s.y);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }
    case 'water_wave':
    case 'flame_wave': {
      ctx.beginPath();
      ctx.arc(sx, s.y, s.w * 0.45, -Math.PI * 0.65, Math.PI * 0.65, s.facing === -1);
      ctx.lineWidth = 10;
      ctx.strokeStyle = s.color;
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = s.secondaryColor || '#FFFFFF';
      ctx.stroke();
      break;
    }
    case 'spear': {
      const tipX = sx + (s.w * 0.55) * s.facing;
      const tailX = sx - (s.w * 0.45) * s.facing;
      ctx.beginPath();
      ctx.moveTo(tailX, s.y - 6);
      ctx.lineTo(tipX, s.y);
      ctx.lineTo(tailX, s.y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'fist': {
      ctx.beginPath();
      ctx.arc(sx, s.y, s.w * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.stroke();
      break;
    }
    case 'alchemy_circle': {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(sx, s.y - 4, s.w * 0.5, 16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(sx, s.y - 4, s.w * 0.32, 10, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'moon': {
      ctx.beginPath();
      ctx.arc(sx, s.y, s.w * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'shrine': {
      ctx.fillRect(sx - 68, s.y - 160, 14, 160);
      ctx.fillRect(sx + 54, s.y - 160, 14, 160);
      ctx.fillRect(sx - 92, s.y - 178, 184, 20);
      ctx.fillRect(sx - 76, s.y - 142, 152, 12);
      break;
    }
    case 'meteor': {
      const dropY = s.y - alpha * 220 - 50;
      ctx.beginPath();
      ctx.arc(sx, dropY, 64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = alpha * 0.45;
      ctx.beginPath();
      ctx.ellipse(sx, s.y - 6, s.w * 0.65, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ghost': {
      ctx.beginPath();
      ctx.arc(sx, s.y, 58, Math.PI, 0);
      ctx.lineTo(sx + 58, s.y + 45);
      ctx.lineTo(sx + 25, s.y + 28);
      ctx.lineTo(sx, s.y + 45);
      ctx.lineTo(sx - 25, s.y + 28);
      ctx.lineTo(sx - 58, s.y + 45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(sx - 18, s.y - 8, 8, 0, Math.PI * 2);
      ctx.arc(sx + 18, s.y - 8, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ice_crystal': {
      const r = (1 - alpha * 0.35) * (s.w * 0.45);
      ctx.strokeStyle = s.secondaryColor || '#FFFFFF';
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(sx, s.y);
        ctx.lineTo(sx + Math.cos(ang) * r, s.y + Math.sin(ang) * r * 0.72);
        ctx.stroke();
      }
      ctx.globalAlpha = alpha * 0.28;
      ctx.beginPath();
      ctx.arc(sx, s.y, r, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'explosion': {
      const r = (1 - alpha * 0.4) * (s.w * 0.48);
      ctx.beginPath();
      ctx.arc(sx, s.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.secondaryColor || '#FEF08A';
      ctx.beginPath();
      ctx.arc(sx, s.y, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stand_fists': {
      for (let k = -1; k <= 1; k++) {
        const fx = sx + k * 24 * s.facing;
        const fy = s.y + k * 18;
        ctx.beginPath();
        ctx.arc(fx, fy, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'thread': {
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(sx - s.w * 0.5, s.y - 16);
      ctx.lineTo(sx + s.w * 0.5, s.y + 16);
      ctx.moveTo(sx - s.w * 0.5, s.y + 12);
      ctx.lineTo(sx + s.w * 0.5, s.y - 12);
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.ellipse(sx, s.y, s.w * 0.55, s.h * 0.45, 0, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawProjectileVfx(ctx: CanvasRenderingContext2D, p: CombatProjectile, cameraX: number) {
  const px = p.x - cameraX;
  ctx.save();
  ctx.fillStyle = p.color;
  ctx.shadowColor = p.color;
  ctx.shadowBlur = 12;

  if (p.shape === 'arrow' || p.shape === 'knife' || p.shape === 'needle') {
    const dir = p.vx >= 0 ? 1 : -1;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = p.shape === 'knife' ? 2.5 : 3;
    ctx.beginPath();
    ctx.moveTo(px - 16 * dir, p.y);
    ctx.lineTo(px + 14 * dir, p.y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 16 * dir, p.y);
    ctx.lineTo(px + 6 * dir, p.y - 6);
    ctx.lineTo(px + 6 * dir, p.y + 6);
    ctx.closePath();
    ctx.fill();
  } else if (p.shape === 'shuriken' || p.shape === 'cactus') {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      ctx.moveTo(px, p.y);
      ctx.lineTo(px + Math.cos(a) * p.radius * 1.3, p.y + Math.sin(a) * p.radius * 1.3);
    }
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px, p.y, p.radius * 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.shape === 'slash') {
    const dir = p.vx >= 0 ? 1 : -1;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, p.y, p.radius * 1.4, -Math.PI * 0.42, Math.PI * 0.42, dir === -1);
    ctx.stroke();
  } else if (p.shape === 'wolf' || p.shape === 'bat' || p.shape === 'butterfly') {
    const dir = p.vx >= 0 ? 1 : -1;
    ctx.beginPath();
    ctx.moveTo(px + p.radius * 1.3 * dir, p.y);
    ctx.lineTo(px - p.radius * dir, p.y - p.radius * 0.85);
    ctx.lineTo(px - p.radius * 0.4 * dir, p.y);
    ctx.lineTo(px - p.radius * dir, p.y + p.radius * 0.85);
    ctx.closePath();
    ctx.fill();
  } else if (p.shape === 'soul') {
    const dir = p.vx >= 0 ? 1 : -1;
    ctx.beginPath();
    ctx.arc(px, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(px, p.y - p.radius);
    ctx.lineTo(px - p.radius * 2 * dir, p.y);
    ctx.lineTo(px, p.y + p.radius);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(px, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(px, p.y, p.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
