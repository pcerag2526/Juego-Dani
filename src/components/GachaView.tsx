import React, { useState } from 'react';
import { Backpack, Coins, Info, Play, Sparkles, Swords } from 'lucide-react';
import { BANNERS, CHARACTERS, STAGES, WEAPONS } from '../data/roster';
import { BannerDef, PlayerSaveData } from '../types/game';
import { PlushieAvatar, WeaponPlushIcon } from './PlushieAvatar';

interface GachaViewProps {
  save: PlayerSaveData;
  onSelectBanner: (bannerId: string) => void;
  onPull: (count: 1 | 10) => void;
  onOpenLocker: () => void;
  onStartPlay: (stageId: string) => void;
}

export const GachaView: React.FC<GachaViewProps> = ({
  save,
  onSelectBanner,
  onPull,
  onOpenLocker,
  onStartPlay,
}) => {
  const [showRates, setShowRates] = useState(false);
  const [selectedStageId, setSelectedStageId] = useState(STAGES[0].id);

  const activeBanner: BannerDef =
    BANNERS.find((b) => b.id === save.selectedBannerId) || BANNERS[0];

  const featured5 = CHARACTERS.filter((c) => activeBanner.featured5StarIds.includes(c.id));
  const featured4 = CHARACTERS.filter((c) => activeBanner.featured4StarIds.includes(c.id));
  const featuredWeapons = activeBanner.featuredWeaponIds
    ? WEAPONS.filter((w) => activeBanner.featuredWeaponIds!.includes(w.id))
    : [];

  const activeCharacter =
    CHARACTERS.find((c) => c.id === save.selectedCharacterId) || CHARACTERS[0];

  const cost1 = activeBanner.costPerPull;
  const cost10 = activeBanner.costPerPull * 10;

  return (
    <div className="mx-auto max-w-[1380px] px-3 sm:px-6 py-3 sm:py-5 pb-safe">
      {/* Main Sketch Layout: Left Vertical Banners + Center Selected Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 items-stretch">
        {/* LEFT SIDEBAR: Distintos Banners (Horizontal snap-scroll on mobile, vertical list on desktop) */}
        <aside className="lg:col-span-3 flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs sm:text-sm font-semibold text-slate-300">Banners disponibles</h2>
            <span className="text-[11px] sm:text-xs text-slate-400 font-mono-num">{BANNERS.length} activos</span>
          </div>

          <div className="flex lg:flex-col gap-2 overflow-x-auto lg:overflow-y-auto lg:max-h-[430px] snap-x snap-mandatory pb-1.5 lg:pb-0 lg:pr-1">
            {BANNERS.map((banner) => {
              const isSelected = banner.id === activeBanner.id;
              return (
                <button
                  key={banner.id}
                  onClick={() => onSelectBanner(banner.id)}
                  className={`group relative text-left rounded-xl overflow-hidden border transition-all duration-200 shrink-0 snap-start w-48 sm:w-56 lg:w-full cursor-pointer ${
                    isSelected
                      ? 'border-amber-400 bg-[#1B2236] shadow-lg'
                      : 'border-slate-800 bg-[#131826] hover:border-slate-600'
                  }`}
                >
                  <div className="relative h-16 sm:h-20 overflow-hidden">
                    <img
                      src={banner.imagePath}
                      alt={banner.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0C0F17]/95 via-[#0C0F17]/75 to-transparent" />
                    <div className="absolute inset-0 p-2.5 sm:p-3 flex flex-col justify-between">
                      <span
                        className="text-[10px] sm:text-[11px] font-semibold tracking-wide truncate"
                        style={{ color: banner.accentColor }}
                      >
                        {banner.tag}
                      </span>
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-white leading-tight truncate">
                          {banner.name}
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-slate-400 truncate mt-0.5">
                          {banner.costPerPull} monedas / tirada
                        </p>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Character Quick Card (Desktop) */}
          <div className="mt-auto hidden lg:flex items-center gap-3 p-3.5 rounded-xl border border-slate-800 bg-[#131826]">
            <div className="shrink-0 rounded-lg bg-slate-900/90 p-1.5 border border-slate-800">
              <PlushieAvatar character={activeCharacter} size={52} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] text-slate-400">Personaje equipado</p>
              <p className="text-sm font-bold text-white truncate">{activeCharacter.name}</p>
              <p className="text-xs text-slate-400 truncate">
                Nv. {save.ownedCharacters[activeCharacter.id]?.level || 1} ·{' '}
                {activeCharacter.universe}
              </p>
            </div>
            <button
              onClick={onOpenLocker}
              className="px-3 py-1.5 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cambiar
            </button>
          </div>
        </aside>

        {/* CENTER: Banner Elegido */}
        <section className="lg:col-span-9 flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#131826] overflow-hidden shadow-xl">
          {/* Featured Banner Art */}
          <div className="relative min-h-[260px] sm:min-h-[410px] flex flex-col justify-between p-4 sm:p-6 overflow-hidden">
            <img
              src={activeBanner.imagePath}
              alt={activeBanner.name}
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0C0F17] via-[#0C0F17]/60 to-[#0C0F17]/35" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#0C0F17]/90 via-[#0C0F17]/45 to-transparent" />

            {/* Banner Top Metadata */}
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-2.5 sm:gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-amber-300 font-medium">
                  <span>{activeBanner.tag}</span>
                  <span aria-hidden="true">·</span>
                  <span>Máquina de Garras</span>
                  {activeBanner.exclusiveUniverse && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-300">Exclusivo {activeBanner.exclusiveUniverse}</span>
                    </>
                  )}
                </div>
                <h1 className="mt-1 text-xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">
                  {activeBanner.name}
                </h1>
                <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm text-slate-300 line-clamp-2">
                  {activeBanner.subtitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700/80 text-[11px] sm:text-xs text-slate-300 font-mono-num">
                  Pity 5★: <span className="text-amber-300 font-bold">{save.pity5}</span>/75
                  <span className="mx-1.5 text-slate-600">|</span>
                  4★: <span className="text-purple-300 font-bold">{save.pity4}</span>/10
                </div>
                <button
                  onClick={() => setShowRates((v) => !v)}
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-950/80 border border-slate-700/80 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  aria-label="Ver probabilidades"
                  title="Ver probabilidades del banner"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Rates Drawer */}
            {showRates && (
              <div className="relative z-20 my-3 p-3.5 sm:p-4 rounded-xl bg-slate-950/90 border border-slate-700 text-xs text-slate-300 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <p className="font-bold text-amber-300">Peluches 5★ (1.8% base)</p>
                  <p className="text-slate-400 mt-0.5">
                    Soft pity desde tirada 60 · Garantizado a los 75 intentos.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-purple-300">Peluches y Armas 4★ (11%)</p>
                  <p className="text-slate-400 mt-0.5">
                    1 objeto 4★ o superior garantizado cada 10 tiradas.
                  </p>
                </div>
                <div>
                  <p className="font-bold text-sky-300">Armas 3★ y Duplicados</p>
                  <p className="text-slate-400 mt-0.5">
                    Duplicados suben Constelación (C1-C6) o Refinamiento (R1-R5) y devuelven Monedas.
                  </p>
                </div>
              </div>
            )}

            {/* Featured Plushie Showcase (Scrollable horizontally on tight mobile viewports) */}
            <div className="relative z-10 mt-4 sm:mt-6 flex items-end gap-2.5 sm:gap-4 overflow-x-auto sm:flex-wrap pb-1">
              {activeBanner.weaponFocus && featuredWeapons.length > 0 ? (
                featuredWeapons.slice(0, 4).map((weapon, i) => (
                  <div
                    key={weapon.id}
                    className="shrink-0 flex flex-col items-center p-2.5 sm:p-3 rounded-xl bg-slate-950/75 border border-slate-700/70 backdrop-blur-xs animate-float-slow"
                    style={{ animationDelay: `${i * 220}ms` }}
                  >
                    <WeaponPlushIcon weapon={weapon} size={64} className="sm:w-[78px] sm:h-[78px]" />
                    <span className="mt-1 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap">{weapon.name}</span>
                    <span className="text-[10px] sm:text-[11px] text-amber-300">{'★'.repeat(weapon.rarity)}</span>
                  </div>
                ))
              ) : (
                <>
                  {featured5.slice(0, 3).map((char, i) => (
                    <div
                      key={char.id}
                      className="shrink-0 flex flex-col items-center p-2.5 sm:p-3 rounded-xl bg-slate-950/75 border border-amber-400/50 backdrop-blur-xs animate-float-slow"
                      style={{ animationDelay: `${i * 240}ms` }}
                    >
                      <PlushieAvatar character={char} size={68} className="sm:w-[88px] sm:h-[88px]" />
                      <span className="mt-1 text-[11px] sm:text-xs font-bold text-white whitespace-nowrap">{char.name}</span>
                      <span className="text-[10px] sm:text-[11px] text-amber-300 whitespace-nowrap">
                        5★ · {char.universe}
                      </span>
                    </div>
                  ))}
                  {featured4.slice(0, 2).map((char) => (
                    <div
                      key={char.id}
                      className="shrink-0 flex flex-col items-center p-2 sm:p-2.5 rounded-xl bg-slate-950/65 border border-purple-400/40 backdrop-blur-xs"
                    >
                      <PlushieAvatar character={char} size={56} className="sm:w-[68px] sm:h-[68px]" />
                      <span className="mt-1 text-[11px] sm:text-xs font-semibold text-slate-200 whitespace-nowrap">{char.name}</span>
                      <span className="text-[10px] sm:text-[11px] text-purple-300 whitespace-nowrap">4★ · {char.element}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>

          {/* BOTTOM ACTION BAR (Mobile-first thumb-zone friendly!) */}
          <div className="px-3.5 sm:px-6 py-3.5 sm:py-4 bg-[#171E30] border-t border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Left Group: Jugar & Taquilla */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex items-center rounded-xl bg-slate-900 border border-slate-700 p-1 gap-1">
                <select
                  aria-label="Seleccionar sector del mapa"
                  value={selectedStageId}
                  onChange={(e) => setSelectedStageId(e.target.value)}
                  className="flex-1 min-w-0 bg-transparent text-xs font-medium text-slate-200 px-2 py-2 focus:outline-none cursor-pointer truncate"
                >
                  {STAGES.map((st) => (
                    <option key={st.id} value={st.id} className="bg-slate-900 text-slate-100">
                      {st.name} (+{st.rewardCoins.toLocaleString('es-ES')} · Boss = x10)
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => onStartPlay(selectedStageId)}
                  className="min-h-[42px] px-4 sm:px-5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 font-bold text-sm transition-all flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Jugar
                </button>
              </div>

              <button
                onClick={onOpenLocker}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-98 text-white font-semibold text-sm border border-slate-700 transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Backpack className="w-4 h-4 text-sky-400" />
                Taquilla ({Object.keys(save.ownedCharacters).length}/{CHARACTERS.length})
              </button>
            </div>

            {/* Right Group: x1 / x10 Multi Claw Pulls */}
            <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
              {save.coins < cost10 && (
                <button
                  onClick={() => onStartPlay(selectedStageId)}
                  className="col-span-2 min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold border border-emerald-500/40 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5" />
                  Mata 1 Boss = Multi x10
                </button>
              )}

              <button
                onClick={() => onPull(1)}
                disabled={save.coins < cost1}
                className="min-h-[46px] px-4 sm:px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-sm border border-slate-600 transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Swords className="w-4 h-4 text-sky-400" />
                <span>Tirar x1</span>
                <span className="text-xs font-mono-num text-amber-300">{cost1}</span>
              </button>

              <button
                onClick={() => onPull(10)}
                disabled={save.coins < cost10}
                className="min-h-[46px] px-4 sm:px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-extrabold text-sm transition-all flex items-center justify-center gap-2 shadow-lg whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Multi x10</span>
                <span className="text-xs font-mono-num bg-slate-950/20 px-1.5 py-0.5 rounded">
                  {cost10}
                </span>
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
