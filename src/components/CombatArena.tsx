import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Gamepad2,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Wind,
  Zap,
} from 'lucide-react';
import { CHARACTERS, STAGES, WEAPONS } from '../data/roster';
import { CharacterDef, PlayerSaveData, StageDef } from '../types/game';
import {
  CombatContext,
  CombatEnemy,
  CombatProjectile,
  CombatSlashVfx,
  drawProjectileVfx,
  drawSlashVfx,
  executeUniqueElemental,
  executeUniqueNormalAttack,
  executeUniqueUltimate,
} from '../utils/characterCombat';
import { applyCharacterXp } from '../utils/gacha';
import { sound } from '../utils/sound';

interface CombatArenaProps {
  save: PlayerSaveData;
  stageId: string;
  onExit: (
    coinsEarned: number,
    kills: number,
    xpEarned: number,
    clearedStageId?: string,
    stayInArena?: boolean
  ) => void;
  onChangeStage: (newStageId: string) => void;
}

interface Platform {
  x: number;
  y: number; // height above ground
  w: number;
}

interface CrateEntity {
  id: number;
  x: number;
  y: number;
  hp: number;
  broken: boolean;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  isCrit?: boolean;
}

interface HudSnapshot {
  hp: number;
  maxHp: number;
  energy: number;
  elementalCd: number;
  maxElementalCd: number;
  coinsEarned: number;
  xpEarned: number;
  liveLevel: number;
  levelsGained: number;
  kills: number;
  progressPct: number;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossName: string;
  status: 'playing' | 'victory' | 'defeat';
  comboCount: number;
}

export const CombatArena: React.FC<CombatArenaProps> = ({
  save,
  stageId,
  onExit,
  onChangeStage,
}) => {
  const stage: StageDef = STAGES.find((s) => s.id === stageId) || STAGES[0];
  const character: CharacterDef =
    CHARACTERS.find((c) => c.id === save.selectedCharacterId) || CHARACTERS[0];
  const charState = save.ownedCharacters[character.id] || {
    level: 1,
    xp: 0,
    constellation: 0,
    equippedWeaponId: null,
  };
  const weapon = charState.equippedWeaponId
    ? WEAPONS.find((w) => w.id === charState.equippedWeaponId) || null
    : null;
  const weaponRef = weapon ? save.ownedWeapons[weapon.id]?.refinement || 1 : 1;

  // Dynamic level scaling: Enemies grow stronger alongside the player's level!
  const enemyLevel = Math.max(
    1,
    charState.level + (stage.id === 'stage_1' ? 0 : stage.id === 'stage_2' ? 3 : 6)
  );
  const enemyScale = 1 + (enemyLevel - 1) * 0.14;

  // Computed player stats
  const levelMult = 1 + (charState.level - 1) * 0.1 + charState.constellation * 0.12;
  const refMult = 1 + (weaponRef - 1) * 0.15;
  const maxHp = Math.round(
    character.baseHp * levelMult + (weapon ? weapon.hpBonus * refMult : 0)
  );
  const baseAtk = Math.round(
    character.baseAtk * levelMult + (weapon ? weapon.atkBonus * refMult : 0)
  );
  const critRate = Math.min(0.85, character.critRate + (weapon ? weapon.critBonus : 0));

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [runSeed, setRunSeed] = useState(0);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 1024 || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  });

  const [hud, setHud] = useState<HudSnapshot>({
    hp: maxHp,
    maxHp,
    energy: 40,
    elementalCd: 0,
    maxElementalCd: character.elemental.cooldown,
    coinsEarned: 0,
    xpEarned: 0,
    liveLevel: charState.level,
    levelsGained: 0,
    kills: 0,
    progressPct: 0,
    bossHp: null,
    bossMaxHp: null,
    bossName: `${stage.bossName} (Nv.${enemyLevel})`,
    status: 'playing',
    comboCount: 0,
  });

  // Mutable action triggers for both keyboard & clickable HUD buttons
  const actionQueueRef = useRef<{
    normal: boolean;
    elemental: boolean;
    ultimate: boolean;
    jump: boolean;
    dash: boolean;
  }>({
    normal: false,
    elemental: false,
    ultimate: false,
    jump: false,
    dash: false,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const committedRewardRef = useRef(false);

  const restartStage = useCallback(() => {
    committedRewardRef.current = false;
    setRunSeed((s) => s + 1);
  }, []);

  useEffect(() => {
    committedRewardRef.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const VIEW_W = 1120;
    const VIEW_H = 540;
    const GROUND_Y = 448;
    const GRAVITY = 1550;

    // Generate platforms across the long map
    const platforms: Platform[] = [];
    for (let px = 480; px < stage.mapWidth - 1150; px += 460) {
      platforms.push({ x: px, y: 108, w: 170 });
      if (px + 220 < stage.mapWidth - 1150) {
        platforms.push({ x: px + 210, y: 185, w: 145 });
      }
    }
    // Boss arena elevated pedestal on the right (matching user sketch!)
    platforms.push({ x: stage.mapWidth - 360, y: 115, w: 220 });

    // Generate destructible supply crates
    const crates: CrateEntity[] = [];
    for (let cx = 560; cx < stage.mapWidth - 1100; cx += 620) {
      crates.push({ id: cx, x: cx, y: 0, hp: 60, broken: false });
    }

    // Generate enemy waves along the long map + Boss at the end (scaled dynamically with player level!)
    const stageBaseScale = stage.id === 'stage_1' ? 1 : stage.id === 'stage_2' ? 1.35 : 1.75;
    const totalEnemyScale = stageBaseScale * enemyScale;
    const enemies: CombatEnemy[] = [];
    let eid = 1;
    for (let ex = 620; ex < stage.mapWidth - 1050; ex += 310) {
      const roll = eid % 3;
      const type: CombatEnemy['type'] = roll === 0 ? 'brute' : roll === 1 ? 'rusher' : 'shooter';
      const eHp = Math.round(
        (type === 'brute' ? 430 : type === 'shooter' ? 220 : 265) * totalEnemyScale
      );
      enemies.push({
        id: eid++,
        type,
        name:
          type === 'brute'
            ? 'Titán Guardián'
            : type === 'shooter'
            ? 'Sombra Lanzadora'
            : 'Maldición Veloz',
        x: ex,
        y: 0,
        vx: 0,
        vy: 0,
        w: type === 'brute' ? 62 : 44,
        h: type === 'brute' ? 78 : 54,
        hp: eHp,
        maxHp: eHp,
        atk: Math.round((type === 'brute' ? 30 : 20) * totalEnemyScale),
        facing: -1,
        attackCd: 0.9 + (eid % 3) * 0.35,
        telegraphTimer: 0,
        hitFlash: 0,
        coinValue: Math.round((type === 'brute' ? 65 : 35) * (1 + (enemyLevel - 1) * 0.05)),
        expValue: Math.round((type === 'brute' ? 55 : 32) * (1 + (enemyLevel - 1) * 0.06)),
        color:
          type === 'brute' ? '#DC2626' : type === 'shooter' ? '#9333EA' : '#0EA5E9',
      });
    }

    // Boss at far end of the map!
    const scaledBossHp = Math.round(stage.bossHp * enemyScale);
    enemies.push({
      id: 9999,
      type: 'boss',
      name: `${stage.bossName} (Nv.${enemyLevel})`,
      x: stage.mapWidth - 420,
      y: 0,
      vx: 0,
      vy: 0,
      w: 108,
      h: 132,
      hp: scaledBossHp,
      maxHp: scaledBossHp,
      atk: Math.round(44 * totalEnemyScale),
      facing: -1,
      attackCd: 1.4,
      telegraphTimer: 0,
      hitFlash: 0,
      coinValue: stage.rewardCoins + (enemyLevel - 1) * 40,
      expValue: 220 + (enemyLevel - 1) * 28,
      color: stage.accentColor,
    });

    const player = {
      x: 140,
      y: 0,
      vx: 0,
      vy: 0,
      w: 48,
      h: 56,
      facing: 1 as 1 | -1,
      onGround: true,
      jumpsLeft: 2,
      hp: maxHp,
      maxHp,
      energy: 40,
      elementalCd: 0,
      attackCd: 0,
      comboStep: 0,
      comboResetTimer: 0,
      dashTimer: 0,
      dashCd: 0,
      invulnTimer: 0,
      animTime: 0,
      swingTimer: 0,
    };

    const projectiles: CombatProjectile[] = [];
    const slashes: CombatSlashVfx[] = [];
    const floatTexts: FloatingText[] = [];

    let cameraX = 0;
    let coinsEarned = 0;
    let xpEarned = 0;
    let liveLevel = charState.level;
    let levelsGained = 0;
    let kills = 0;
    let comboCount = 0;
    let comboDecay = 0;
    let status: 'playing' | 'victory' | 'defeat' = 'playing';

    // Impact Frame & Screen Shake state!
    let hitstopTimer = 0;
    let impactFlashTimer = 0;
    let impactCallout = '';
    let impactColor = character.palette.glow;
    let shakeTimer = 0;
    let shakeIntensity = 0;

    const spawnText = (x: number, y: number, text: string, color: string, isCrit = false) => {
      floatTexts.push({ x, y, vy: -55, text, color, life: 0.75, isCrit });
    };

    const damageEnemy = (enemy: CombatEnemy, rawDmg: number, knockbackX: number) => {
      const isCrit = Math.random() < critRate;
      const dmg = Math.round(rawDmg * (isCrit ? 1.65 : 0.92 + Math.random() * 0.16));
      enemy.hp = Math.max(0, enemy.hp - dmg);
      enemy.hitFlash = 0.14;
      enemy.vx += knockbackX * (enemy.type === 'boss' ? 0.22 : 1);
      comboCount += 1;
      comboDecay = 2.6;
      sound.playHit();

      spawnText(
        enemy.x + (Math.random() - 0.5) * 24,
        GROUND_Y - enemy.y - enemy.h - 10,
        isCrit ? `${dmg}!` : `${dmg}`,
        isCrit ? '#FBBF24' : '#F8FAFC',
        isCrit
      );

      player.energy = Math.min(100, player.energy + 9);

      if (enemy.hp <= 0) {
        kills += 1;
        coinsEarned += enemy.coinValue;
        xpEarned += enemy.expValue;
        sound.playCoin();
        spawnText(
          enemy.x,
          GROUND_Y - enemy.y - enemy.h - 32,
          `+${enemy.coinValue} Monedas · +${enemy.expValue} EXP`,
          '#FCD34D',
          true
        );

        const levelCheck = applyCharacterXp(charState.level, charState.xp || 0, xpEarned);
        if (levelCheck.level > liveLevel) {
          liveLevel = levelCheck.level;
          levelsGained = levelCheck.levelsGained;
          player.maxHp = Math.round(player.maxHp * 1.08);
          player.hp = player.maxHp;
          spawnText(
            player.x,
            GROUND_Y - player.y - 82,
            `¡SUBIDA DE NIVEL! Nv.${liveLevel}`,
            '#38BDF8',
            true
          );
        }

        if (enemy.type === 'boss') {
          status = 'victory';
          sound.playVictory();
          impactFlashTimer = 0.28;
          impactCallout = `¡JEFE DERROTADO! +${enemy.coinValue} (x10)`;
          impactColor = '#FBBF24';
          shakeTimer = 0.4;
          shakeIntensity = 12;
        }
      }
    };

    const triggerImpactFrame = (duration: number, callout: string, color: string, shake = 10) => {
      hitstopTimer = duration;
      impactFlashTimer = duration + 0.14;
      impactCallout = callout;
      impactColor = color;
      shakeTimer = 0.28;
      shakeIntensity = shake;
      sound.playImpactFrame();
    };

    const breakCratesInRange = (minX: number, maxX: number) => {
      crates.forEach((c) => {
        if (c.broken) return;
        if (c.x >= minX - 24 && c.x <= maxX + 24 && player.y < 110) {
          c.hp -= baseAtk;
          if (c.hp <= 0) {
            c.broken = true;
            const heal = Math.round(player.maxHp * 0.18);
            player.hp = Math.min(player.maxHp, player.hp + heal);
            coinsEarned += 40;
            sound.playCoin();
            spawnText(c.x, GROUND_Y - 45, `+${heal} PS · +40 Monedas`, '#34D399', true);
          }
        }
      });
    };

    const getCombatContext = (): CombatContext => ({
      GROUND_Y,
      mapWidth: stage.mapWidth,
      character,
      baseAtk,
      weaponColor: weapon ? weapon.color : null,
      player,
      enemies,
      slashes,
      projectiles,
      damageEnemy,
      breakCratesInRange,
      triggerImpactFrame,
      spawnText,
    });

    const performNormalAttack = () => {
      if (player.attackCd > 0) return;
      player.comboStep = (player.comboStep % 3) + 1;
      player.comboResetTimer = 0.78;
      player.swingTimer = 0.18;
      sound.playSlash(player.comboStep);
      player.attackCd = executeUniqueNormalAttack(getCombatContext());
    };

    const performElemental = () => {
      if (player.elementalCd > 0) return;
      player.elementalCd = character.elemental.cooldown;
      player.swingTimer = 0.28;
      player.energy = Math.min(100, player.energy + 20);
      executeUniqueElemental(getCombatContext());
    };

    const performUltimate = () => {
      if (player.energy < 100) return;
      player.energy = 0;
      player.invulnTimer = 0.75;
      player.swingTimer = 0.42;
      if (!['nezuko', 'nazuna', 'hutao'].includes(character.id)) {
        const healAmt = Math.round(player.maxHp * 0.08);
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
      }
      sound.playUltimate();
      executeUniqueUltimate(getCombatContext());
    };

    const performJump = () => {
      if (player.jumpsLeft > 0) {
        player.vy = 610;
        player.onGround = false;
        player.jumpsLeft -= 1;
      }
    };

    const performDash = () => {
      if (player.dashCd <= 0) {
        player.dashTimer = 0.16;
        player.dashCd = 0.65;
        player.invulnTimer = 0.24;
        player.vx = player.facing * 720;
      }
    };

    let lastTime = performance.now();
    let hudSyncAccum = 0;
    let rafId = 0;

    // Draw Plushie Character on Canvas
    const drawPlushieCharacter = (
      x: number,
      y: number,
      facing: 1 | -1,
      char: CharacterDef,
      anim: number,
      swinging: boolean,
      invuln: boolean
    ) => {
      ctx.save();
      ctx.translate(x, y);
      if (invuln && Math.floor(anim * 22) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }
      ctx.scale(facing, 1);

      const bob = player.onGround ? Math.sin(anim * 11) * 2.5 : 0;

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      // Stubby legs
      const walkSwing = player.vx !== 0 && player.onGround ? Math.sin(anim * 14) * 5 : 0;
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(-8 + walkSwing, -6, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.ellipse(8 - walkSwing, -6, 6, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Plush torso
      ctx.fillStyle = char.palette.outfit;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-15, -30 + bob, 30, 22, 10);
      ctx.fill();
      ctx.stroke();

      // Checkered accent or cape
      if (char.palette.accessory === 'scarf_red') {
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(-15, -31 + bob, 30, 6);
      } else {
        ctx.fillStyle = char.palette.outfitAccent;
        ctx.fillRect(-6, -28 + bob, 12, 10);
      }

      // Weapon swing arc / held weapon
      ctx.save();
      ctx.translate(12, -20 + bob);
      ctx.rotate(swinging ? 1.1 : -0.45);
      ctx.fillStyle = weapon ? weapon.color : char.palette.glow;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(0, -24, 6, 26, 3);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Plush Head
      ctx.fillStyle = char.palette.skin;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -43 + bob, 18, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hair cap
      ctx.fillStyle = char.palette.hair;
      ctx.beginPath();
      ctx.arc(0, -46 + bob, 18, Math.PI, Math.PI * 2);
      ctx.fill();

      // Distinctive character accessories on battlefield
      const acc = char.palette.accessory;
      if (acc === 'knight_horns') {
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-11, -54 + bob);
        ctx.quadraticCurveTo(-16, -68 + bob, -6, -65 + bob);
        ctx.lineTo(-3, -55 + bob);
        ctx.moveTo(11, -54 + bob);
        ctx.quadraticCurveTo(16, -68 + bob, 6, -65 + bob);
        ctx.lineTo(3, -55 + bob);
        ctx.fill();
        ctx.stroke();
      } else if (acc === 'hornet_mask') {
        ctx.fillStyle = '#F8FAFC';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-12, -52 + bob);
        ctx.lineTo(-16, -72 + bob);
        ctx.lineTo(-4, -56 + bob);
        ctx.moveTo(12, -52 + bob);
        ctx.lineTo(16, -72 + bob);
        ctx.lineTo(4, -56 + bob);
        ctx.fill();
        ctx.stroke();
      } else if (acc === 'chainsaw_head') {
        ctx.fillStyle = '#94A3B8';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.roundRect(4, -67 + bob, 18, 8, 3);
        ctx.fill();
        ctx.stroke();
      } else if (acc === 'blood_horns' || acc === 'oni_horns') {
        ctx.fillStyle = acc === 'blood_horns' ? '#EF4444' : '#7C3AED';
        ctx.beginPath();
        ctx.moveTo(-9, -56 + bob);
        ctx.lineTo(-13, -70 + bob);
        ctx.lineTo(-3, -57 + bob);
        ctx.moveTo(9, -56 + bob);
        ctx.lineTo(13, -70 + bob);
        ctx.lineTo(3, -57 + bob);
        ctx.fill();
      } else if (acc === 'frost_crown') {
        ctx.fillStyle = '#BAE6FD';
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-10, -56 + bob);
        ctx.lineTo(-6, -68 + bob);
        ctx.lineTo(0, -60 + bob);
        ctx.lineTo(6, -69 + bob);
        ctx.lineTo(10, -56 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (acc === 'cactus_flower') {
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.arc(0, -61 + bob, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.arc(0, -61 + bob, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (acc === 'jotaro_cap') {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(-17, -60 + bob, 34, 9);
        ctx.fillRect(6, -54 + bob, 16, 4);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(2, -59 + bob, 5, 4);
      } else if (acc === 'eva_horn') {
        ctx.fillStyle = '#A3E635';
        ctx.beginPath();
        ctx.moveTo(0, -58 + bob);
        ctx.lineTo(7, -72 + bob);
        ctx.lineTo(6, -56 + bob);
        ctx.closePath();
        ctx.fill();
      } else if (acc === 'eva_clips') {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-13, -61 + bob, 5, 6);
        ctx.fillRect(8, -61 + bob, 5, 6);
      } else if (acc === 'giorno_curls') {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(-6, -59 + bob, 5, 0, Math.PI * 2);
        ctx.arc(2, -60 + bob, 5, 0, Math.PI * 2);
        ctx.arc(10, -59 + bob, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (acc === 'chameleon_hood') {
        ctx.fillStyle = '#10B981';
        ctx.beginPath();
        ctx.arc(0, -47 + bob, 19, Math.PI, Math.PI * 2);
        ctx.fill();
      }

      // Eyes or blindfold / shades
      if (acc === 'blindfold') {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-16, -47 + bob, 32, 8);
      } else if (acc === 'kafka_shades') {
        ctx.fillStyle = '#4C0519';
        ctx.fillRect(1, -46 + bob, 16, 6);
      } else {
        ctx.fillStyle = char.palette.eyes;
        ctx.beginPath();
        ctx.arc(5, -42 + bob, 3, 0, Math.PI * 2);
        ctx.arc(13, -42 + bob, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(4.2, -43 + bob, 1.1, 0, Math.PI * 2);
        ctx.arc(12.2, -43 + bob, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    };

    const drawEnemy = (e: CombatEnemy) => {
      if (e.hp <= 0) return;
      const sx = e.x - cameraX;
      if (sx < -150 || sx > VIEW_W + 150) return;
      const sy = GROUND_Y - e.y;

      ctx.save();
      ctx.translate(sx, sy);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 0, e.w * 0.45, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Telegraph attack warning glow
      if (e.telegraphTimer > 0) {
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -e.h / 2, e.w * 0.68, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Body
      ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : e.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-e.w / 2, -e.h, e.w, e.h, e.type === 'boss' ? 18 : 12);
      ctx.fill();
      ctx.stroke();

      // Horns / Crown for Boss
      if (e.type === 'boss') {
        ctx.fillStyle = '#FBBF24';
        ctx.beginPath();
        ctx.moveTo(-26, -e.h);
        ctx.lineTo(-16, -e.h - 24);
        ctx.lineTo(-4, -e.h);
        ctx.lineTo(0, -e.h - 28);
        ctx.lineTo(6, -e.h);
        ctx.lineTo(18, -e.h - 24);
        ctx.lineTo(28, -e.h);
        ctx.fill();
      }

      // Glowing enemy eyes
      ctx.fillStyle = e.hitFlash > 0 ? '#0F172A' : '#FEF08A';
      const eyeX = e.facing * (e.w * 0.16);
      ctx.beginPath();
      ctx.arc(eyeX - 7, -e.h * 0.66, e.type === 'boss' ? 6 : 4, 0, Math.PI * 2);
      ctx.arc(eyeX + 7, -e.h * 0.66, e.type === 'boss' ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();

      // Overhead Enemy HP Bar (matches "Enemigos que atacan" in sketch!)
      const barW = e.type === 'boss' ? 110 : 54;
      const barY = -e.h - (e.type === 'boss' ? 38 : 16);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(-barW / 2, barY, barW, 7);
      ctx.fillStyle = e.type === 'boss' ? '#F59E0B' : '#EF4444';
      ctx.fillRect(-barW / 2 + 1, barY + 1, (barW - 2) * (e.hp / e.maxHp), 5);

      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = Math.min(0.04, (now - lastTime) / 1000);
      lastTime = now;

      // Consume queued button triggers
      if (status === 'playing') {
        if (actionQueueRef.current.jump) {
          performJump();
          actionQueueRef.current.jump = false;
        }
        if (actionQueueRef.current.dash) {
          performDash();
          actionQueueRef.current.dash = false;
        }
        if (actionQueueRef.current.normal) {
          performNormalAttack();
          actionQueueRef.current.normal = false;
        }
        if (actionQueueRef.current.elemental) {
          performElemental();
          actionQueueRef.current.elemental = false;
        }
        if (actionQueueRef.current.ultimate) {
          performUltimate();
          actionQueueRef.current.ultimate = false;
        }
      }

      if (impactFlashTimer > 0) impactFlashTimer -= rawDt;
      if (shakeTimer > 0) shakeTimer -= rawDt;

      // Hitstop freeze during Impact Frames!
      const dt = hitstopTimer > 0 ? 0 : rawDt;
      if (hitstopTimer > 0) {
        hitstopTimer -= rawDt;
      }

      if (status === 'playing' && dt > 0) {
        player.animTime += dt;
        player.elementalCd = Math.max(0, player.elementalCd - dt);
        player.attackCd = Math.max(0, player.attackCd - dt);
        player.dashCd = Math.max(0, player.dashCd - dt);
        player.invulnTimer = Math.max(0, player.invulnTimer - dt);
        player.swingTimer = Math.max(0, player.swingTimer - dt);

        if (player.comboResetTimer > 0) {
          player.comboResetTimer -= dt;
          if (player.comboResetTimer <= 0) player.comboStep = 0;
        }
        if (comboDecay > 0) {
          comboDecay -= dt;
          if (comboDecay <= 0) comboCount = 0;
        }

        // Horizontal Movement
        if (player.dashTimer > 0) {
          player.dashTimer -= dt;
        } else {
          const left = keysRef.current['ArrowLeft'] || keysRef.current['KeyA'];
          const right = keysRef.current['ArrowRight'] || keysRef.current['KeyD'];
          if (left && !right) {
            player.vx = -character.moveSpeed;
            player.facing = -1;
          } else if (right && !left) {
            player.vx = character.moveSpeed;
            player.facing = 1;
          } else {
            player.vx *= 0.72;
            if (Math.abs(player.vx) < 10) player.vx = 0;
          }
        }

        player.x = Math.max(36, Math.min(stage.mapWidth - 44, player.x + player.vx * dt));

        // Vertical Gravity & Platform Collision
        const prevY = player.y;
        player.vy -= GRAVITY * dt;
        player.y += player.vy * dt;

        if (player.y <= 0) {
          player.y = 0;
          player.vy = 0;
          player.onGround = true;
          player.jumpsLeft = 2;
        } else {
          player.onGround = false;
          if (player.vy <= 0) {
            for (const plat of platforms) {
              if (
                player.x >= plat.x - 16 &&
                player.x <= plat.x + plat.w + 16 &&
                prevY >= plat.y &&
                player.y <= plat.y
              ) {
                player.y = plat.y;
                player.vy = 0;
                player.onGround = true;
                player.jumpsLeft = 2;
                break;
              }
            }
          }
        }

        // Smooth camera follow across long map
        const targetCam = Math.max(
          0,
          Math.min(stage.mapWidth - VIEW_W, player.x - VIEW_W * 0.36)
        );
        cameraX += (targetCam - cameraX) * Math.min(1, dt * 8);

        // Enemy AI & Attacks
        for (const e of enemies) {
          if (e.hp <= 0) continue;
          if (e.hitFlash > 0) e.hitFlash -= dt;

          const dx = player.x - e.x;
          const dist = Math.abs(dx);
          e.vx *= 0.85;
          e.x = Math.max(40, Math.min(stage.mapWidth - 50, e.x + e.vx * dt));

          if (e.vy !== 0 || e.y > 0) {
            e.vy -= GRAVITY * dt;
            e.y = Math.max(0, e.y + e.vy * dt);
          }

          const aggroRange = e.type === 'boss' ? 880 : 620;
          if (dist < aggroRange) {
            e.facing = dx >= 0 ? 1 : -1;

            if (e.telegraphTimer > 0) {
              e.telegraphTimer -= dt;
              if (e.telegraphTimer <= 0) {
                // Execute enemy attack
                if (e.type === 'shooter') {
                  projectiles.push({
                    x: e.x + e.facing * 24,
                    y: GROUND_Y - e.y - 34,
                    vx: e.facing * 350,
                    vy: 0,
                    radius: 10,
                    damage: e.atk,
                    fromPlayer: false,
                    color: '#E879F9',
                    life: 2.2,
                  });
                } else if (e.type === 'boss') {
                  // Boss alternates dash slam and 3-orb volley!
                  if (dist > 190) {
                    for (let k = -1; k <= 1; k++) {
                      projectiles.push({
                        x: e.x + e.facing * 30,
                        y: GROUND_Y - 56,
                        vx: e.facing * 390,
                        vy: k * 75,
                        radius: 13,
                        damage: Math.round(e.atk * 0.85),
                        fromPlayer: false,
                        color: '#F59E0B',
                        life: 2.5,
                      });
                    }
                    e.vx = e.facing * 340;
                  } else if (player.invulnTimer <= 0 && Math.abs(player.y - e.y) < 95) {
                    player.hp = Math.max(0, player.hp - e.atk);
                    player.invulnTimer = 0.55;
                    player.vx = e.facing * 260;
                    spawnText(player.x, GROUND_Y - player.y - 68, `-${e.atk}`, '#EF4444', true);
                  }
                } else {
                  // Rusher / Brute melee strike
                  if (dist < 84 && Math.abs(player.y - e.y) < 68 && player.invulnTimer <= 0) {
                    player.hp = Math.max(0, player.hp - e.atk);
                    player.invulnTimer = 0.5;
                    player.vx = e.facing * 200;
                    spawnText(player.x, GROUND_Y - player.y - 62, `-${e.atk}`, '#EF4444');
                  }
                }
                e.attackCd = e.type === 'boss' ? 1.45 : 1.35;
              }
            } else {
              e.attackCd -= dt;
              const desiredRange = e.type === 'shooter' ? 320 : 62;
              if (dist > desiredRange) {
                const speed = e.type === 'boss' ? 145 : e.type === 'brute' ? 95 : 140;
                e.x += e.facing * speed * dt;
              } else if (e.attackCd <= 0) {
                e.telegraphTimer = e.type === 'boss' ? 0.45 : 0.36;
              }
            }
          }
        }

        // Projectiles update
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.life -= dt;
          let remove = p.life <= 0;

          if (p.fromPlayer) {
            for (const e of enemies) {
              if (e.hp <= 0) continue;
              if (p.pierce && p.hitIds?.includes(e.id)) continue;
              const ex = e.x;
              const ey = GROUND_Y - e.y - e.h / 2;
              if (Math.abs(p.x - ex) < e.w / 2 + p.radius && Math.abs(p.y - ey) < e.h / 2 + p.radius) {
                damageEnemy(e, p.damage, p.vx >= 0 ? 120 : -120);
                if (p.pierce) {
                  if (!p.hitIds) p.hitIds = [];
                  p.hitIds.push(e.id);
                } else {
                  remove = true;
                  break;
                }
              }
            }
            for (const c of crates) {
              if (c.broken) continue;
              if (Math.abs(p.x - c.x) < 22 + p.radius && Math.abs(p.y - (GROUND_Y - 18)) < 22 + p.radius) {
                breakCratesInRange(c.x - 10, c.x + 10);
                if (!p.pierce) {
                  remove = true;
                  break;
                }
              }
            }
          } else if (player.invulnTimer <= 0) {
            const py = GROUND_Y - player.y - player.h / 2;
            if (Math.abs(p.x - player.x) < 24 + p.radius && Math.abs(p.y - py) < 28 + p.radius) {
              player.hp = Math.max(0, player.hp - p.damage);
              player.invulnTimer = 0.45;
              spawnText(player.x, GROUND_Y - player.y - 62, `-${p.damage}`, '#EF4444');
              remove = true;
            }
          }

          if (remove) projectiles.splice(i, 1);
        }

        if (player.hp <= 0) {
          status = 'defeat';
        }
      }

      // VFX timers
      for (let i = slashes.length - 1; i >= 0; i--) {
        slashes[i].life -= rawDt;
        if (slashes[i].life <= 0) slashes.splice(i, 1);
      }
      for (let i = floatTexts.length - 1; i >= 0; i--) {
        floatTexts[i].y += floatTexts[i].vy * rawDt;
        floatTexts[i].life -= rawDt;
        if (floatTexts[i].life <= 0) floatTexts.splice(i, 1);
      }

      // ==================== RENDER CANVAS ====================
      ctx.save();
      if (shakeTimer > 0) {
        const sx = (Math.random() - 0.5) * shakeIntensity;
        const sy = (Math.random() - 0.5) * shakeIntensity;
        ctx.translate(sx, sy);
      }

      // Sky gradient
      const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      skyGrad.addColorStop(0, stage.skyTop);
      skyGrad.addColorStop(1, stage.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Parallax Moon / Sun
      ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
      ctx.beginPath();
      ctx.arc(VIEW_W * 0.78 - cameraX * 0.05, 110, 56, 0, Math.PI * 2);
      ctx.fill();

      // Parallax Distant Mountains
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let mx = -100; mx <= VIEW_W + 200; mx += 180) {
        const offset = (cameraX * 0.22) % 360;
        ctx.lineTo(mx - offset, GROUND_Y - 120 - ((mx / 180) % 2) * 55);
        ctx.lineTo(mx + 90 - offset, GROUND_Y - 60);
      }
      ctx.lineTo(VIEW_W, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Parallax Pillars / Torii silhouettes
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      for (let bx = 240; bx < stage.mapWidth; bx += 520) {
        const sx = bx - cameraX * 0.65;
        if (sx < -80 || sx > VIEW_W + 80) continue;
        ctx.fillRect(sx - 6, GROUND_Y - 150, 12, 150);
        ctx.fillRect(sx + 48, GROUND_Y - 150, 12, 150);
        ctx.fillRect(sx - 18, GROUND_Y - 158, 90, 14);
      }

      // Ground
      ctx.fillStyle = stage.groundColor;
      ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
      ctx.fillStyle = stage.accentColor;
      ctx.fillRect(0, GROUND_Y, VIEW_W, 4);

      // Boss Zone Gate Marker at End of Map
      const bossGateX = stage.mapWidth - 920 - cameraX;
      if (bossGateX > -100 && bossGateX < VIEW_W + 100) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
        ctx.setLineDash([8, 6]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bossGateX, 80);
        ctx.lineTo(bossGateX, GROUND_Y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FCD34D';
        ctx.font = 'bold 12px Outfit, sans-serif';
        ctx.fillText('ZONA DE JEFE', bossGateX + 10, 100);
      }

      // Platforms
      platforms.forEach((plat) => {
        const px = plat.x - cameraX;
        if (px + plat.w < -20 || px > VIEW_W + 20) return;
        const py = GROUND_Y - plat.y;
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = stage.accentColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px, py, plat.w, 16, 6);
        ctx.fill();
        ctx.stroke();
      });

      // Crates
      crates.forEach((c) => {
        if (c.broken) return;
        const cx = c.x - cameraX;
        if (cx < -50 || cx > VIEW_W + 50) return;
        ctx.fillStyle = '#B45309';
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2;
        ctx.fillRect(cx - 18, GROUND_Y - 36, 36, 36);
        ctx.strokeRect(cx - 18, GROUND_Y - 36, 36, 36);
      });

      // Enemies
      enemies.forEach(drawEnemy);

      // Player Plushie
      drawPlushieCharacter(
        player.x - cameraX,
        GROUND_Y - player.y,
        player.facing,
        character,
        player.animTime,
        player.swingTimer > 0,
        player.invulnTimer > 0
      );

      // Slashes & Skill VFX (Unique per character)
      slashes.forEach((s) => drawSlashVfx(ctx, s, cameraX));

      // Projectiles (Unique per character)
      projectiles.forEach((p) => drawProjectileVfx(ctx, p, cameraX));

      // Floating Damage / Coin Texts
      floatTexts.forEach((ft) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / 0.75);
        ctx.font = ft.isCrit ? '800 18px Outfit, sans-serif' : '700 14px Outfit, sans-serif';
        ctx.fillStyle = ft.color;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 3;
        ctx.strokeText(ft.text, ft.x - cameraX, ft.y);
        ctx.fillText(ft.text, ft.x - cameraX, ft.y);
        ctx.restore();
      });

      // ANIME IMPACT FRAME OVERLAY!
      if (impactFlashTimer > 0) {
        ctx.save();
        // High-contrast monochrome manga flash during peak frame
        if (impactFlashTimer > 0.14) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.fillRect(0, 0, VIEW_W, VIEW_H);

          // Speed lines radiating from player
          const px = player.x - cameraX;
          const py = GROUND_Y - player.y - 30;
          ctx.strokeStyle = '#090D16';
          ctx.lineWidth = 4;
          for (let a = 0; a < 18; a++) {
            const ang = (a / 18) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(px + Math.cos(ang) * 70, py + Math.sin(ang) * 70);
            ctx.lineTo(px + Math.cos(ang) * 900, py + Math.sin(ang) * 900);
            ctx.stroke();
          }

          // Dark impact silhouette burst
          ctx.fillStyle = '#090D16';
          ctx.beginPath();
          ctx.arc(px, py, 56, 0, Math.PI * 2);
          ctx.fill();
        }

        // Dramatic Skill Callout Banner
        ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
        ctx.fillRect(0, 74, VIEW_W, 56);
        ctx.fillStyle = impactColor;
        ctx.fillRect(0, 74, VIEW_W, 3);
        ctx.fillRect(0, 127, VIEW_W, 3);

        ctx.font = '800 30px Outfit, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(impactCallout, VIEW_W / 2, 112);
        ctx.restore();
      }

      ctx.restore();

      // Sync React HUD at ~15fps so UI stays silky without React re-render overhead
      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.065 || status !== 'playing') {
        hudSyncAccum = 0;
        const boss = enemies.find((e) => e.type === 'boss');
        const showBossBar = boss && Math.abs(player.x - boss.x) < 920 && boss.hp > 0;
        setHud({
          hp: player.hp,
          maxHp: player.maxHp,
          energy: Math.round(player.energy),
          elementalCd: Number(player.elementalCd.toFixed(1)),
          maxElementalCd: character.elemental.cooldown,
          coinsEarned,
          xpEarned,
          liveLevel,
          levelsGained,
          kills,
          progressPct: Math.min(100, Math.round((player.x / (stage.mapWidth - 420)) * 100)),
          bossHp: showBossBar ? boss.hp : null,
          bossMaxHp: showBossBar ? boss.maxHp : null,
          bossName: `${stage.bossName} (Nv.${enemyLevel})`,
          status,
          comboCount,
        });
      }

      if (status === 'playing') {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        actionQueueRef.current.jump = true;
      } else if (e.code === 'KeyC' || e.code === 'KeyJ') {
        actionQueueRef.current.normal = true;
      } else if (e.code === 'KeyE') {
        actionQueueRef.current.elemental = true;
      } else if (e.code === 'KeyZ' || e.code === 'KeyQ') {
        actionQueueRef.current.ultimate = true;
      } else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        actionQueueRef.current.dash = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [baseAtk, charState.level, charState.xp, character, critRate, enemyLevel, enemyScale, maxHp, runSeed, stage, weapon]);

  const handleLeave = (cleared: boolean) => {
    if (!committedRewardRef.current) {
      committedRewardRef.current = true;
      onExit(hud.coinsEarned, hud.kills, hud.xpEarned, cleared ? stage.id : undefined);
    }
  };

  const nextStage = STAGES.find((_, idx) => STAGES[idx - 1]?.id === stage.id);

  return (
    <div className="mx-auto max-w-[1260px] px-2 sm:px-4 py-2 sm:py-4 select-none pb-safe">
      {/* Top Bar Info */}
      <div className="flex items-center justify-between gap-2 mb-2 sm:mb-3">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            onClick={() => handleLeave(hud.status === 'victory')}
            className="min-h-[40px] px-2.5 sm:px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Volver</span>
          </button>
          <div className="min-w-0">
            <h1 className="text-xs sm:text-base font-bold text-white leading-tight truncate">
              {stage.name}
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-400 truncate">
              {character.name} Nv.{hud.liveLevel} · Nv.{enemyLevel}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 text-xs font-mono-num shrink-0">
          <button
            onClick={() => setShowTouchControls((v) => !v)}
            className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
              showTouchControls
                ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title="Mostrar u ocultar mandos táctiles"
          >
            <Gamepad2 className="w-3.5 h-3.5" />
            <span className="hidden xs:inline sm:inline">Táctil</span>
          </button>
          <div className="text-slate-300">
            <span className="hidden sm:inline">Jefe: </span>
            <span className="text-sky-300 font-bold">{hud.progressPct}%</span>
          </div>
          <div className="text-amber-300 font-bold flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4" />+{hud.coinsEarned}
          </div>
        </div>
      </div>

      {/* GAME CANVAS + SKETCH-INSPIRED HUD */}
      <div className="relative rounded-2xl border border-slate-800 bg-[#090D16] overflow-hidden shadow-2xl">
        <canvas
          ref={canvasRef}
          width={1120}
          height={540}
          onClick={() => {
            actionQueueRef.current.normal = true;
          }}
          className="w-full h-auto block cursor-crosshair touch-none"
        />

        {/* COMPACT MOBILE STATUS STRIP (when touch controls replace canvas overlay buttons) */}
        {showTouchControls && (
          <div className="lg:hidden absolute top-2 left-2 flex items-center gap-2 pointer-events-none">
            <div className="w-36 sm:w-44 bg-slate-950/85 rounded-lg p-1.5 border border-slate-800/90">
              <div className="flex items-center justify-between text-[10px] font-mono-num mb-0.5">
                <span className="text-emerald-300 font-semibold flex items-center gap-1">
                  <Shield className="w-3 h-3" /> PS
                </span>
                <span className="text-white">
                  {hud.hp}/{hud.maxHp}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden mb-1">
                <div
                  className="h-full bg-emerald-500 transition-all duration-150"
                  style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
                />
              </div>
              <div className="h-1 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${Math.min(100, hud.energy)}%` }}
                />
              </div>
            </div>
          </div>
        )}

        {/* TOP-LEFT HUD (Sketch-faithful on Desktop, or on Mobile if touch gamepad hidden) */}
        <div
          className={`${
            showTouchControls ? 'hidden lg:flex' : 'flex'
          } absolute top-2.5 left-2.5 sm:top-3 sm:left-3 items-start gap-3 pointer-events-auto scale-75 origin-top-left sm:scale-100`}
        >
          {/* Ultimate Button (Z) */}
          <button
            onClick={() => {
              actionQueueRef.current.ultimate = true;
            }}
            disabled={hud.energy < 100}
            title={`Definitiva (Z): ${character.ultimate.name}`}
            className={`relative w-16 h-16 rounded-full border-2 flex flex-col items-center justify-center transition-all cursor-pointer ${
              hud.energy >= 100
                ? 'bg-amber-500 text-slate-950 border-amber-200 shadow-lg scale-105 animate-pulse'
                : 'bg-slate-950/85 text-slate-300 border-slate-600'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span className="text-[10px] font-extrabold leading-none mt-0.5">ULTI · Z</span>
            <span className="text-[10px] font-mono-num opacity-85">{hud.energy}%</span>
          </button>

          {/* Elemental (E) + Normal (C) + HP */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  actionQueueRef.current.normal = true;
                }}
                title={`Ataque Normal (C / J / Clic): ${character.normalDesc}`}
                className="px-3 py-1.5 rounded-lg bg-slate-950/85 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1.5 cursor-pointer"
              >
                <Swords className="w-3.5 h-3.5 text-sky-400" />
                <span>C · Básico</span>
              </button>

              <button
                onClick={() => {
                  actionQueueRef.current.elemental = true;
                }}
                disabled={hud.elementalCd > 0}
                title={`Elemental (E): ${character.elemental.name}`}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  hud.elementalCd > 0
                    ? 'bg-slate-950/75 border-slate-800 text-slate-500'
                    : 'bg-sky-500/20 hover:bg-sky-500/35 border-sky-400 text-sky-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {hud.elementalCd > 0 ? `E · ${hud.elementalCd}s` : 'E · Elemental'}
                </span>
              </button>
            </div>

            {/* Player HP Bar */}
            <div className="w-56 bg-slate-950/85 rounded-lg p-1.5 border border-slate-800">
              <div className="flex items-center justify-between text-[11px] font-mono-num mb-1">
                <span className="text-emerald-300 font-semibold flex items-center gap-1">
                  <Shield className="w-3 h-3" /> PS
                </span>
                <span className="text-white">
                  {hud.hp} / {hud.maxHp}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-150"
                  style={{ width: `${Math.max(0, (hud.hp / hud.maxHp) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Combo Counter Top-Right */}
        {hud.comboCount > 1 && (
          <div className="absolute top-2.5 right-3 sm:top-4 sm:right-4 text-right pointer-events-none">
            <p className="text-xl sm:text-2xl font-extrabold text-amber-400 font-mono-num leading-none">
              {hud.comboCount}x
            </p>
            <p className="text-[10px] sm:text-[11px] font-semibold text-slate-300">COMBO</p>
          </div>
        )}

        {/* Boss HP Bar Top-Center when Boss is on screen */}
        {hud.bossHp !== null && hud.bossMaxHp !== null && (
          <div className="absolute top-2 sm:top-3 left-1/2 -translate-x-1/2 w-[min(64vw,320px)] sm:w-[420px] bg-slate-950/90 border border-amber-500/50 rounded-xl px-2.5 py-1.5 sm:px-4 sm:py-2 pointer-events-none">
            <div className="flex items-center justify-between text-[11px] sm:text-xs mb-1 gap-2">
              <span className="font-bold text-amber-300 truncate">{hud.bossName}</span>
              <span className="font-mono-num text-slate-300 shrink-0">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="h-2 sm:h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-amber-500 transition-all duration-100"
                style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
              />
            </div>
          </div>
        )}

        {/* VICTORY / DEFEAT OVERLAY */}
        {hud.status !== 'playing' && (
          <div className="absolute inset-0 z-30 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
            <div className="max-w-md w-full max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-700 bg-[#131826] p-4 sm:p-6 text-center shadow-2xl animate-pop-reveal">
              <div
                className={`w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-2xl flex items-center justify-center mb-2.5 sm:mb-3 ${
                  hud.status === 'victory'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
                    : 'bg-red-500/20 text-red-300 border border-red-400/50'
                }`}
              >
                {hud.status === 'victory' ? (
                  <Trophy className="w-6 h-6 sm:w-7 sm:h-7" />
                ) : (
                  <RotateCcw className="w-6 h-6 sm:w-7 sm:h-7" />
                )}
              </div>

              <h2 className="text-lg sm:text-2xl font-extrabold text-white">
                {hud.status === 'victory' ? '¡Boss Derrotado! · Multi x10 Listo' : 'Has caído en combate'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-400 mt-1">
                {hud.status === 'victory'
                  ? `Venciste a ${stage.bossName} y conseguiste monedas suficientes para tirar un Multi x10 en la máquina de garras.`
                  : 'Conservas las monedas recogidas de los enemigos. ¡Mejora tu peluche en la Taquilla!'}
              </p>

              <div className="my-3.5 sm:my-4 grid grid-cols-3 gap-2 text-left">
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#0C0F17] border border-slate-800">
                  <p className="text-[10px] sm:text-[11px] text-slate-400">Monedas</p>
                  <p className="text-base sm:text-lg font-bold text-amber-300 font-mono-num">
                    +{hud.coinsEarned.toLocaleString('es-ES')}
                  </p>
                </div>
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#0C0F17] border border-slate-800">
                  <p className="text-[10px] sm:text-[11px] text-slate-400">EXP ganada</p>
                  <p className="text-base sm:text-lg font-bold text-sky-300 font-mono-num">
                    +{hud.xpEarned}
                  </p>
                  {hud.levelsGained > 0 && (
                    <p className="text-[10px] text-emerald-400 font-bold">
                      ¡Nv.{hud.liveLevel}! (+{hud.levelsGained})
                    </p>
                  )}
                </div>
                <div className="p-2.5 sm:p-3 rounded-xl bg-[#0C0F17] border border-slate-800">
                  <p className="text-[10px] sm:text-[11px] text-slate-400">Enemigos</p>
                  <p className="text-base sm:text-lg font-bold text-white font-mono-num">{hud.kills}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 justify-center">
                <button
                  onClick={() => handleLeave(hud.status === 'victory')}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                >
                  Recoger y Volver al Gacha
                </button>
                {hud.status === 'victory' && nextStage ? (
                  <button
                    onClick={() => {
                      if (!committedRewardRef.current) {
                        committedRewardRef.current = true;
                        onExit(hud.coinsEarned, hud.kills, hud.xpEarned, stage.id, true);
                      }
                      onChangeStage(nextStage.id);
                      setRunSeed((s) => s + 1);
                    }}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
                  >
                    Siguiente Sector
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      if (!committedRewardRef.current && (hud.coinsEarned > 0 || hud.xpEarned > 0)) {
                        committedRewardRef.current = true;
                        onExit(hud.coinsEarned, hud.kills, hud.xpEarned, undefined, true);
                      }
                      restartStage();
                    }}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 cursor-pointer"
                  >
                    Reintentar
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ERGONOMIC MOBILE / TOUCH GAMEPAD */}
      {showTouchControls && hud.status === 'playing' && (
        <div className="mt-2.5 sm:mt-3 p-2.5 sm:p-3 rounded-2xl bg-[#131826] border border-slate-800 flex items-center justify-between gap-2 touch-none select-none">
          {/* Left Thumb: Move + Dash */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-1.5 sm:gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  keysRef.current['ArrowLeft'] = true;
                }}
                onPointerUp={() => {
                  keysRef.current['ArrowLeft'] = false;
                }}
                onPointerCancel={() => {
                  keysRef.current['ArrowLeft'] = false;
                }}
                onPointerLeave={() => {
                  keysRef.current['ArrowLeft'] = false;
                }}
                aria-label="Mover izquierda"
                className="w-14 h-14 sm:w-16 sm:h-14 rounded-xl bg-slate-800 active:bg-amber-500 active:text-slate-950 text-white border border-slate-600 flex items-center justify-center shadow-md cursor-pointer touch-none"
              >
                <ArrowLeft className="w-6 h-6" />
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  keysRef.current['ArrowRight'] = true;
                }}
                onPointerUp={() => {
                  keysRef.current['ArrowRight'] = false;
                }}
                onPointerCancel={() => {
                  keysRef.current['ArrowRight'] = false;
                }}
                onPointerLeave={() => {
                  keysRef.current['ArrowRight'] = false;
                }}
                aria-label="Mover derecha"
                className="w-14 h-14 sm:w-16 sm:h-14 rounded-xl bg-slate-800 active:bg-amber-500 active:text-slate-950 text-white border border-slate-600 flex items-center justify-center shadow-md cursor-pointer touch-none"
              >
                <ArrowRight className="w-6 h-6" />
              </button>
            </div>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                actionQueueRef.current.dash = true;
              }}
              aria-label="Esquivar"
              className="w-full sm:w-auto min-h-[44px] sm:h-14 px-3 sm:px-4 rounded-xl bg-slate-800 active:bg-sky-500 active:text-slate-950 text-slate-200 border border-slate-600 flex items-center sm:flex-col justify-center gap-1.5 sm:gap-0 text-[11px] font-bold shadow-md cursor-pointer touch-none"
            >
              <Wind className="w-4 h-4" />
              <span>Esquivar</span>
            </button>
          </div>

          {/* Right Thumb: 2x2 Arcade Grid on Mobile, Row on Tablet/Desktop */}
          <div className="grid grid-cols-2 sm:flex items-center gap-1.5 sm:gap-2 ml-auto">
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                actionQueueRef.current.jump = true;
              }}
              aria-label="Saltar"
              className="min-w-[68px] h-12 sm:w-16 sm:h-14 rounded-xl bg-slate-800 active:bg-emerald-500 active:text-slate-950 text-white border border-slate-600 flex flex-col items-center justify-center text-[11px] font-bold shadow-md cursor-pointer touch-none"
            >
              <ArrowUp className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>Saltar</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                actionQueueRef.current.normal = true;
              }}
              aria-label="Ataque básico"
              className="min-w-[72px] h-12 sm:w-18 sm:h-14 rounded-xl bg-slate-700 active:bg-white active:text-slate-950 text-white border border-slate-500 flex flex-col items-center justify-center text-[11px] font-bold shadow-md cursor-pointer touch-none"
            >
              <Swords className="w-4 h-4 sm:w-5 sm:h-5 text-sky-300" />
              <span>Básico</span>
            </button>

            <button
              type="button"
              disabled={hud.elementalCd > 0}
              onPointerDown={(e) => {
                e.preventDefault();
                actionQueueRef.current.elemental = true;
              }}
              aria-label="Habilidad Elemental"
              className={`min-w-[68px] h-12 sm:w-18 sm:h-14 rounded-xl border flex flex-col items-center justify-center text-[11px] font-bold shadow-md cursor-pointer touch-none ${
                hud.elementalCd > 0
                  ? 'bg-slate-900 border-slate-800 text-slate-500'
                  : 'bg-sky-500/25 active:bg-sky-400 active:text-slate-950 border-sky-400 text-sky-100'
              }`}
            >
              <Sparkles className="w-4 h-4 mb-0.5" />
              <span>{hud.elementalCd > 0 ? `${hud.elementalCd}s` : 'Elem.'}</span>
            </button>

            <button
              type="button"
              disabled={hud.energy < 100}
              onPointerDown={(e) => {
                e.preventDefault();
                actionQueueRef.current.ultimate = true;
              }}
              aria-label="Definitiva Ulti"
              className={`min-w-[72px] h-12 sm:w-16 sm:h-14 rounded-xl border flex flex-col items-center justify-center text-[11px] font-extrabold shadow-md cursor-pointer touch-none ${
                hud.energy >= 100
                  ? 'bg-amber-500 active:bg-amber-300 text-slate-950 border-amber-200 animate-pulse'
                  : 'bg-slate-900 border-slate-800 text-slate-500'
              }`}
            >
              <Zap className="w-4 h-4 mb-0.5" />
              <span>{hud.energy >= 100 ? 'ULTI' : `${hud.energy}%`}</span>
            </button>
          </div>
        </div>
      )}

      {/* Desktop Keyboard Hints */}
      <div className="mt-2.5 hidden lg:flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#131826] border border-slate-800 text-xs text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span>
            <strong className="text-slate-200">A / D</strong> o{' '}
            <strong className="text-slate-200">← / →</strong> Moverse
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-slate-200">Espacio / W</strong> Saltar (doble salto)
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-slate-200">Shift</strong> Esquivar
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="text-slate-200">C / Clic</strong> Básico ·{' '}
            <strong className="text-sky-300">E</strong> Elemental ·{' '}
            <strong className="text-amber-300">Z</strong> Ulti
          </span>
        </div>
        <span className="text-slate-500">
          Gana EXP derrotando enemigos · Los enemigos escalan con tu nivel
        </span>
      </div>
    </div>
  );
};
