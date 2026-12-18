import React, { useMemo, useState } from 'react';
import { ArrowUpCircle, Check, Play, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { CHARACTERS, STAGES, WEAPONS } from '../data/roster';
import { CharacterDef, PlayerSaveData, Universe } from '../types/game';
import { xpRequiredForLevel } from '../utils/gacha';
import { PlushieAvatar, WeaponPlushIcon } from './PlushieAvatar';

interface LockerViewProps {
  save: PlayerSaveData;
  onSelectCharacter: (charId: string) => void;
  onEquipWeapon: (charId: string, weaponId: string | null) => void;
  onLevelUpCharacter: (charId: string) => void;
  onGoToPlay: (stageId: string) => void;
}

const UNIVERSES: Array<'Todos' | Universe> = [
  'Todos',
  'Genshin Impact',
  'Chainsaw Man',
  'Sword Art Online',
  'Honkai',
  'Brawl Stars',
  'Evangelion',
  'Hollow Knight',
  "JoJo's Bizarre Adventure",
  'Jujutsu Kaisen',
  'Kimetsu no Yaiba',
  'Fullmetal Alchemist',
  'Call of the Night',
  'Shingeki no Kyojin',
];

export const LockerView: React.FC<LockerViewProps> = ({
  save,
  onSelectCharacter,
  onEquipWeapon,
  onLevelUpCharacter,
  onGoToPlay,
}) => {
  const [filterUniverse, setFilterUniverse] = useState<'Todos' | Universe>('Todos');
  const [inspectedId, setInspectedId] = useState<string>(save.selectedCharacterId);

  const filteredChars = useMemo(() => {
    return CHARACTERS.filter((c) => filterUniverse === 'Todos' || c.universe === filterUniverse).sort(
      (a, b) => {
        const aOwned = Boolean(save.ownedCharacters[a.id]);
        const bOwned = Boolean(save.ownedCharacters[b.id]);
        if (aOwned !== bOwned) return aOwned ? -1 : 1;
        return b.rarity - a.rarity;
      }
    );
  }, [filterUniverse, save.ownedCharacters]);

  const inspectedChar: CharacterDef =
    CHARACTERS.find((c) => c.id === inspectedId) || CHARACTERS[0];
  const ownedState = save.ownedCharacters[inspectedChar.id];
  const isOwned = Boolean(ownedState);
  const isEquipped = save.selectedCharacterId === inspectedChar.id;

  const equippedWeapon = ownedState?.equippedWeaponId
    ? WEAPONS.find((w) => w.id === ownedState.equippedWeaponId) || null
    : null;
  const weaponRefinement = equippedWeapon
    ? save.ownedWeapons[equippedWeapon.id]?.refinement || 1
    : 1;

  const level = ownedState?.level || 1;
  const currentXp = ownedState?.xp || 0;
  const nextXp = xpRequiredForLevel(level);
  const constellation = ownedState?.constellation || 0;
  const levelCost = level * 120;

  // Computed combat stats
  const levelMult = 1 + (level - 1) * 0.1 + constellation * 0.12;
  const refMult = 1 + (weaponRefinement - 1) * 0.15;
  const totalHp = Math.round(
    inspectedChar.baseHp * levelMult + (equippedWeapon ? equippedWeapon.hpBonus * refMult : 0)
  );
  const totalAtk = Math.round(
    inspectedChar.baseAtk * levelMult + (equippedWeapon ? equippedWeapon.atkBonus * refMult : 0)
  );
  const totalCrit = Math.round(
    (inspectedChar.critRate + (equippedWeapon ? equippedWeapon.critBonus : 0)) * 100
  );

  const ownedWeaponList = Object.keys(save.ownedWeapons)
    .map((id) => WEAPONS.find((w) => w.id === id))
    .filter((w): w is NonNullable<typeof w> => Boolean(w))
    .sort((a, b) => b.rarity - a.rarity);

  return (
    <div className="mx-auto max-w-[1380px] px-3 sm:px-6 py-4 sm:py-5 pb-safe">
      {/* Header & Universe Filter */}
      <div className="flex flex-col gap-3 mb-4 sm:mb-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Taquilla de Peluches y Armas
          </h1>
          <span className="text-xs text-slate-400 font-mono-num">
            {Object.keys(save.ownedCharacters).length} / {CHARACTERS.length} desbloqueados
          </span>
        </div>

        <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-[#131826] border border-slate-800 overflow-x-auto touch-pan-x">
          {UNIVERSES.map((uni) => (
            <button
              key={uni}
              onClick={() => setFilterUniverse(uni)}
              className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterUniverse === uni
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {uni}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: On mobile Inspector sits cleanly at top so taps update immediately; on desktop 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ROSTER GRID */}
        <div className="lg:col-span-7 order-last lg:order-first grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
          {filteredChars.map((char) => {
            const state = save.ownedCharacters[char.id];
            const owned = Boolean(state);
            const active = save.selectedCharacterId === char.id;
            const inspecting = inspectedChar.id === char.id;

            return (
              <button
                key={char.id}
                onClick={() => setInspectedId(char.id)}
                className={`relative flex flex-col items-center text-center p-2 sm:p-3 rounded-xl border transition-all cursor-pointer ${
                  inspecting
                    ? 'border-amber-400 bg-[#1B2236] shadow-lg'
                    : owned
                    ? 'border-slate-800 bg-[#131826] hover:border-slate-600'
                    : 'border-slate-800/60 bg-[#0F131E] opacity-70 hover:opacity-95'
                }`}
              >
                {active && (
                  <span className="absolute top-1.5 right-1.5 text-[10px] font-bold text-emerald-400 flex items-center gap-0.5">
                    <Check className="w-3 h-3" />
                    <span className="hidden sm:inline">En uso</span>
                  </span>
                )}
                <PlushieAvatar character={char} size={64} locked={!owned} className="sm:w-[78px] sm:h-[78px]" />
                <p
                  className={`mt-1 text-[10px] sm:text-[11px] font-bold ${
                    char.rarity === 5 ? 'text-amber-300' : 'text-purple-300'
                  }`}
                >
                  {'★'.repeat(char.rarity)}
                </p>
                <p className="text-[11px] sm:text-xs font-bold text-white truncate w-full">{char.name}</p>
                <p className="text-[10px] sm:text-[11px] text-slate-400 truncate w-full">
                  {owned ? `Nv.${state.level} · C${state.constellation}` : 'Bloqueado'}
                </p>
              </button>
            );
          })}
        </div>

        {/* INSPECTOR & LOADOUT */}
        <aside className="lg:col-span-5 order-first lg:order-last rounded-2xl border border-slate-800 bg-[#131826] p-4 sm:p-6 lg:sticky lg:top-20">
          <div className="flex items-start gap-3 sm:gap-4 pb-4 border-b border-slate-800">
            <div
              className="p-2 sm:p-3 rounded-2xl border border-slate-700 bg-[#0D111C] shrink-0"
              style={{
                boxShadow: isOwned ? `0 0 28px ${inspectedChar.palette.glow}33` : undefined,
              }}
            >
              <PlushieAvatar
                character={inspectedChar}
                size={84}
                locked={!isOwned}
                className="sm:w-[108px] sm:h-[108px]"
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-slate-400">
                <span className={inspectedChar.rarity === 5 ? 'text-amber-300 font-bold' : 'text-purple-300 font-bold'}>
                  {'★'.repeat(inspectedChar.rarity)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{inspectedChar.universe}</span>
                <span aria-hidden="true">·</span>
                <span>{inspectedChar.element}</span>
              </div>
              <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold text-white truncate">
                {inspectedChar.name}
              </h2>
              <p className="text-xs text-slate-400 truncate">{inspectedChar.title}</p>

              {isOwned ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => onSelectCharacter(inspectedChar.id)}
                    disabled={isEquipped}
                    className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      isEquipped
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 cursor-default'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    }`}
                  >
                    {isEquipped ? 'Seleccionado' : 'Equipar'}
                  </button>

                  <button
                    onClick={() => onLevelUpCharacter(inspectedChar.id)}
                    disabled={save.coins < levelCost || level >= 99}
                    className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 disabled:opacity-45 text-slate-100 border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowUpCircle className="w-3.5 h-3.5 text-sky-400" />
                    Nv.{level + 1} ({levelCost})
                  </button>
                </div>
              ) : (
                <p className="mt-2.5 text-xs text-amber-300/90">
                  {inspectedChar.id === 'annastasia'
                    ? 'Exclusiva del banner de Genshin Impact en la máquina de garras.'
                    : 'Consigue este peluche tirando en la Máquina de Garras.'}
                </p>
              )}

              {isOwned && (
                <div className="mt-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono-num mb-1">
                    <span>Nv. {level} · C{constellation}</span>
                    <span>EXP {currentXp} / {nextXp}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-sky-400 transition-all duration-300"
                      style={{ width: `${Math.min(100, Math.round((currentXp / nextXp) * 100))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 py-3 sm:py-4 border-b border-slate-800">
            <div className="p-2 sm:p-2.5 rounded-xl bg-[#0D111C] border border-slate-800/80">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Shield className="w-3 h-3 text-emerald-400" /> PS
              </p>
              <p className="mt-0.5 text-base sm:text-lg font-bold text-white font-mono-num">{totalHp}</p>
            </div>
            <div className="p-2 sm:p-2.5 rounded-xl bg-[#0D111C] border border-slate-800/80">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Swords className="w-3 h-3 text-amber-400" /> ATQ
              </p>
              <p className="mt-0.5 text-base sm:text-lg font-bold text-white font-mono-num">{totalAtk}</p>
            </div>
            <div className="p-2 sm:p-2.5 rounded-xl bg-[#0D111C] border border-slate-800/80">
              <p className="text-[11px] text-slate-400 flex items-center gap-1">
                <Zap className="w-3 h-3 text-purple-400" /> Crít.
              </p>
              <p className="mt-0.5 text-base sm:text-lg font-bold text-white font-mono-num">{totalCrit}%</p>
            </div>
          </div>

          {/* Skills Kit (Genshin Style) */}
          <div className="py-3 sm:py-4 space-y-2 border-b border-slate-800">
            <h3 className="text-xs font-bold text-slate-300">Habilidades de Combate</h3>
            <div className="p-2.5 rounded-xl bg-[#0D111C]">
              <p className="text-xs font-bold text-slate-200">
                Básico · {inspectedChar.normalComboNames.join(' → ')}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {inspectedChar.normalDesc}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D111C]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-sky-300 truncate">
                  Elemental (E) · {inspectedChar.elemental.name}
                </p>
                <span className="text-[11px] text-slate-400 font-mono-num shrink-0">
                  {inspectedChar.elemental.cooldown}s
                  {inspectedChar.elemental.hasImpactFrame ? ' · Impact' : ''}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {inspectedChar.elemental.description}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0D111C]">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-amber-300 truncate">
                  Ulti (Z) · {inspectedChar.ultimate.name}
                </p>
                {inspectedChar.ultimate.hasImpactFrame && (
                  <span className="text-[11px] text-amber-400 font-mono-num shrink-0">Impact Frame</span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {inspectedChar.ultimate.description}
              </p>
            </div>
          </div>

          {/* Weapon Equipment Selector */}
          {isOwned && (
            <div className="pt-3 sm:pt-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold text-slate-300 truncate">
                  Arma {equippedWeapon ? `· ${equippedWeapon.name} (R${weaponRefinement})` : '· Ninguna'}
                </h3>
                <span className="text-[11px] text-slate-400 shrink-0">{ownedWeaponList.length} disp.</span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-2 touch-pan-x">
                {ownedWeaponList.map((weapon) => {
                  const selected = ownedState.equippedWeaponId === weapon.id;
                  const refLevel = save.ownedWeapons[weapon.id]?.refinement || 1;
                  return (
                    <button
                      key={weapon.id}
                      onClick={() => onEquipWeapon(inspectedChar.id, weapon.id)}
                      className={`shrink-0 flex flex-col items-center p-2 rounded-xl border w-24 text-center transition-colors cursor-pointer ${
                        selected
                          ? 'border-amber-400 bg-amber-500/10'
                          : 'border-slate-800 bg-[#0D111C] hover:border-slate-600'
                      }`}
                    >
                      <WeaponPlushIcon weapon={weapon} size={44} />
                      <span className="text-[10px] font-bold text-white truncate w-full mt-1">
                        {weapon.name}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono-num">
                        +{weapon.atkBonus} ATQ · R{refLevel}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  if (!isEquipped) onSelectCharacter(inspectedChar.id);
                  onGoToPlay(STAGES[0].id);
                }}
                className="mt-2.5 w-full min-h-[46px] py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-98 text-slate-950 font-extrabold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Salir al Mapa con {inspectedChar.name}
                <Sparkles className="w-4 h-4" />
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
