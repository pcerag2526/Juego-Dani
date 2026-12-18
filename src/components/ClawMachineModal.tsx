import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, Star, X } from 'lucide-react';
import { CHARACTERS, WEAPONS } from '../data/roster';
import { PullOutcome, Rarity } from '../types/game';
import { sound } from '../utils/sound';
import { PlushieAvatar, WeaponPlushIcon } from './PlushieAvatar';

interface ClawMachineModalProps {
  outcomes: PullOutcome[];
  onClose: () => void;
}

type AnimPhase =
  | 'selecting'
  | 'dropping'
  | 'grabbing'
  | 'lifting'
  | 'opening'
  | 'legendary'
  | 'summary';

const CAPSULE_POOL = [
  { x: 16, y: 72, color: '#38BDF8', rim: '#BAE6FD' },
  { x: 30, y: 76, color: '#A855F7', rim: '#E9D5FF' },
  { x: 44, y: 70, color: '#F59E0B', rim: '#FDE68A' },
  { x: 58, y: 75, color: '#EC4899', rim: '#FBCFE8' },
  { x: 72, y: 71, color: '#22C55E', rim: '#BBF7D0' },
  { x: 85, y: 76, color: '#6366F1', rim: '#C7D2FE' },
  { x: 23, y: 85, color: '#EF4444', rim: '#FECACA' },
  { x: 38, y: 86, color: '#14B8A6', rim: '#99F6E4' },
  { x: 52, y: 84, color: '#FBBF24', rim: '#FEF08A' },
  { x: 66, y: 86, color: '#8B5CF6', rim: '#DDD6FE' },
  { x: 80, y: 85, color: '#3B82F6', rim: '#BFDBFE' },
];

function getRarityColors(rarity: Rarity) {
  if (rarity === 5) {
    return {
      glow: 'rgba(245, 158, 11, 0.85)',
      ring: 'border-amber-400',
      text: 'text-amber-300',
      bg: 'from-amber-500/25 via-amber-900/20 to-slate-900',
      capsuleTop: '#F59E0B',
      capsuleBottom: '#FEF3C7',
      label: '5 Estrellas · Legendario',
    };
  }
  if (rarity === 4) {
    return {
      glow: 'rgba(168, 85, 247, 0.65)',
      ring: 'border-purple-400',
      text: 'text-purple-300',
      bg: 'from-purple-500/25 via-purple-950/30 to-slate-900',
      capsuleTop: '#9333EA',
      capsuleBottom: '#F3E8FF',
      label: '4 Estrellas',
    };
  }
  return {
    glow: 'rgba(56, 189, 248, 0.5)',
    ring: 'border-sky-400',
    text: 'text-sky-300',
    bg: 'from-sky-500/20 via-slate-900 to-slate-950',
    capsuleTop: '#0284C7',
    capsuleBottom: '#E0F2FE',
    label: '3 Estrellas',
  };
}

export const ClawMachineModal: React.FC<ClawMachineModalProps> = ({ outcomes, onClose }) => {
  const [phase, setPhase] = useState<AnimPhase>('selecting');
  const [aimIndex, setAimIndex] = useState<number>(2);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const bestOutcome = useMemo(() => {
    return [...outcomes].sort((a, b) => b.rarity - a.rarity)[0];
  }, [outcomes]);

  const bestColors = getRarityColors(bestOutcome.rarity);
  const activeIndex = selectedIndex ?? aimIndex;
  const activeCapsule = CAPSULE_POOL[activeIndex];
  const targetX = activeCapsule.x;

  const launchClaw = (idx: number) => {
    if (phase !== 'selecting') return;
    setAimIndex(idx);
    setSelectedIndex(idx);
    setPhase('dropping');
    sound.playClawMove();
  };

  // Keyboard navigation while choosing a ball
  useEffect(() => {
    if (phase !== 'selecting') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        setAimIndex((prev) => (prev - 1 + CAPSULE_POOL.length) % CAPSULE_POOL.length);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        setAimIndex((prev) => (prev + 1) % CAPSULE_POOL.length);
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        launchClaw(aimIndex);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, aimIndex]);

  // Automatic sequence: drop -> touch & grab -> lift straight up -> auto open -> legendary / summary
  useEffect(() => {
    if (phase === 'dropping') {
      const t = window.setTimeout(() => {
        setPhase('grabbing');
        sound.playClawGrab();
      }, 480);
      return () => clearTimeout(t);
    }
    if (phase === 'grabbing') {
      const t = window.setTimeout(() => {
        setPhase('lifting');
      }, 220);
      return () => clearTimeout(t);
    }
    if (phase === 'lifting') {
      const t = window.setTimeout(() => {
        sound.playCapsuleOpen(bestOutcome.rarity);
        if (bestOutcome.rarity === 5) {
          setPhase('legendary');
        } else {
          setPhase('opening');
        }
      }, 650);
      return () => clearTimeout(t);
    }
    if (phase === 'opening') {
      const t = window.setTimeout(() => {
        setPhase('summary');
      }, 850);
      return () => clearTimeout(t);
    }
    if (phase === 'legendary') {
      const t = window.setTimeout(() => {
        setPhase('summary');
      }, 2600);
      return () => clearTimeout(t);
    }
  }, [phase, bestOutcome.rarity]);

  const renderOutcomeVisual = (outcome: PullOutcome, size: number) => {
    if (outcome.kind === 'character') {
      const char = CHARACTERS.find((c) => c.id === outcome.id)!;
      return <PlushieAvatar character={char} size={size} />;
    }
    const weapon = WEAPONS.find((w) => w.id === outcome.id)!;
    return <WeaponPlushIcon weapon={weapon} size={size} />;
  };

  const renderOutcomeSubtitle = (outcome: PullOutcome) => {
    if (outcome.kind === 'character') {
      const char = CHARACTERS.find((c) => c.id === outcome.id)!;
      return `${char.universe} · ${char.element}`;
    }
    const weapon = WEAPONS.find((w) => w.id === outcome.id)!;
    return `Arma · +${weapon.atkBonus} ATQ`;
  };

  const clawLeft = phase === 'opening' ? '50%' : `${targetX}%`;
  const dropCablePct = activeCapsule.y >= 80 ? '56%' : '46%';
  const cableHeight =
    phase === 'dropping' || phase === 'grabbing'
      ? dropCablePct
      : phase === 'lifting'
      ? '10%'
      : '12%';
  const clawsClosed = phase === 'grabbing' || phase === 'lifting';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Máquina de garras gachapón"
    >
      <div className="relative w-full max-w-4xl max-h-[94vh] overflow-y-auto rounded-2xl border border-slate-700/80 bg-[#121725] shadow-2xl">
        {/* Top Cabinet Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-[#171D2E]">
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
              Máquina de Garras · {outcomes.length === 10 ? 'Multi x10' : 'Tirada x1'}
            </h2>
            <p className="text-xs text-slate-400">
              {phase === 'selecting'
                ? 'Toca cualquier bola para atraparla y abrirla'
                : phase === 'legendary'
                ? '¡DESTELLO LEGENDARIO 5★!'
                : phase !== 'summary'
                ? 'Subiendo y abriendo cápsula...'
                : `Has obtenido ${outcomes.length} ${outcomes.length === 1 ? 'peluche' : 'objetos'}`}
            </p>
          </div>

          {phase !== 'summary' ? (
            <button
              onClick={() => {
                sound.playCapsuleOpen(bestOutcome.rarity);
                setPhase('summary');
              }}
              className="px-3.5 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors cursor-pointer"
            >
              Saltar
            </button>
          ) : (
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* STAGE 1: INTERACTIVE CLAW MACHINE */}
        {phase !== 'summary' && phase !== 'legendary' && (
          <div className="relative h-[300px] sm:h-[430px] bg-gradient-to-b from-[#0E1320] via-[#151C30] to-[#1D243C] overflow-hidden select-none touch-none">
            {/* Arcade glass grid lines */}
            <div
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
                backgroundSize: '48px 48px',
              }}
            />

            {/* Instruction Prompt while selecting */}
            {phase === 'selecting' && (
              <div className="absolute top-10 sm:top-12 left-1/2 -translate-x-1/2 z-30 px-3.5 sm:px-4 py-1.5 rounded-xl bg-slate-950/90 border border-amber-400/50 text-[11px] sm:text-xs font-semibold text-amber-200 shadow-lg whitespace-nowrap pointer-events-none">
                Toca la bola que quieras atrapar
              </div>
            )}

            {/* Top Rail */}
            <div className="absolute top-4 left-4 right-4 h-4 rounded-full bg-slate-800 border border-slate-600 shadow-inner" />

            {/* Moving Claw Carriage */}
            <div
              className="absolute top-4 bottom-0 -translate-x-1/2 flex flex-col items-center transition-all duration-300 ease-out z-20 pointer-events-none"
              style={{ left: clawLeft }}
            >
              {/* Trolley */}
              <div className="w-12 sm:w-14 h-6 sm:h-7 rounded-lg bg-amber-500 border-2 border-amber-300 shadow-lg flex items-center justify-center shrink-0">
                <div className="w-4 sm:w-5 h-2 rounded-full bg-slate-900" />
              </div>

              {/* Dynamic Cable */}
              <div
                className="w-1.5 bg-gradient-to-b from-slate-300 to-slate-500 transition-all duration-500 ease-in-out shrink-0"
                style={{ height: cableHeight }}
              />

              {/* Claw Head & Arms */}
              <div className="relative -mt-1 flex flex-col items-center">
                <div className="w-8 h-5 rounded-t-md bg-slate-300 border border-slate-500" />
                <svg width="78" height="58" viewBox="0 0 80 60" className="-mt-1 overflow-visible">
                  <path
                    d={clawsClosed ? 'M34 4 L18 28 L30 50' : 'M34 4 L10 26 L18 50'}
                    stroke="#CBD5E1"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    className="transition-all duration-200"
                  />
                  <path
                    d={clawsClosed ? 'M46 4 L62 28 L50 50' : 'M46 4 L70 26 L62 50'}
                    stroke="#CBD5E1"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                    className="transition-all duration-200"
                  />
                </svg>

                {/* Aim laser guide while choosing */}
                {phase === 'selecting' && (
                  <div className="w-0.5 h-24 sm:h-32 border-l-2 border-dashed border-amber-300/45 -mt-2" />
                )}

                {/* Grabbed Capsule lifting straight up */}
                {(phase === 'grabbing' || phase === 'lifting') && (
                  <div
                    className="-mt-8 relative flex items-center justify-center transition-transform duration-300"
                    style={{
                      filter: `drop-shadow(0 0 24px ${bestColors.glow})`,
                    }}
                  >
                    <div
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-white/85 overflow-hidden shadow-xl animate-pulse"
                      style={{
                        background:
                          phase === 'grabbing'
                            ? `linear-gradient(180deg, ${activeCapsule.color} 0%, ${activeCapsule.color} 48%, #1E293B 49%, #1E293B 53%, ${activeCapsule.rim} 54%, ${activeCapsule.rim} 100%)`
                            : `linear-gradient(180deg, ${bestColors.capsuleTop} 0%, ${bestColors.capsuleTop} 48%, #1E293B 49%, #1E293B 53%, ${bestColors.capsuleBottom} 54%, ${bestColors.capsuleBottom} 100%)`,
                      }}
                    >
                      <div className="w-4 h-2.5 rounded-full bg-white/50 ml-3 mt-2 rotate-[-25deg]" />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Automatic Opening Burst (3★ / 4★) */}
            {phase === 'opening' && (
              <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/55 backdrop-blur-xs">
                <div
                  className="w-44 h-44 sm:w-48 sm:h-48 rounded-full animate-ping opacity-45"
                  style={{ backgroundColor: bestColors.glow }}
                />
                <div className="absolute flex flex-col items-center animate-pop-reveal">
                  <div
                    className="p-4 sm:p-5 rounded-full border-2 border-white/50 shadow-2xl"
                    style={{
                      background: `radial-gradient(circle, ${bestColors.glow} 0%, rgba(15,23,42,0.9) 72%)`,
                    }}
                  >
                    {renderOutcomeVisual(bestOutcome, 110)}
                  </div>
                  <p className={`mt-3 text-lg sm:text-xl font-bold ${bestColors.text}`}>{bestOutcome.name}</p>
                </div>
              </div>
            )}

            {/* Gachapon Capsule Pit (Touch-friendly buttons!) */}
            <div className="absolute bottom-0 inset-x-0 h-28 sm:h-32 bg-gradient-to-t from-[#0A0D16] to-transparent pointer-events-none" />
            {CAPSULE_POOL.map((cap, idx) => {
              const hiddenBecauseGrabbed =
                idx === selectedIndex &&
                (phase === 'grabbing' || phase === 'lifting' || phase === 'opening');
              if (hiddenBecauseGrabbed) return null;

              const isTargeted = phase === 'selecting' && aimIndex === idx;

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={phase !== 'selecting'}
                  onMouseEnter={() => {
                    if (phase === 'selecting') setAimIndex(idx);
                  }}
                  onFocus={() => {
                    if (phase === 'selecting') setAimIndex(idx);
                  }}
                  onClick={() => launchClaw(idx)}
                  aria-label={`Elegir bola ${idx + 1}`}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] w-11 h-11 sm:w-14 sm:h-14 rounded-full border-2 shadow-lg transition-transform duration-150 ${
                    phase === 'selecting'
                      ? 'cursor-pointer hover:scale-115 active:scale-95 focus-visible:outline-none'
                      : 'cursor-default'
                  } ${
                    isTargeted
                      ? 'border-amber-300 scale-115 z-10 ring-4 ring-amber-400/40'
                      : 'border-slate-900/80'
                  }`}
                  style={{
                    left: `${cap.x}%`,
                    top: `${cap.y}%`,
                    background: `linear-gradient(180deg, ${cap.color} 0%, ${cap.color} 48%, #0F172A 49%, #0F172A 53%, ${cap.rim} 54%, ${cap.rim} 100%)`,
                  }}
                >
                  <div className="w-3.5 h-2 rounded-full bg-white/55 ml-2 -mt-4 rotate-[-20deg]" />
                </button>
              );
            })}
          </div>
        )}

        {/* STAGE 1.5: LEGENDARY 5-STAR CINEMATIC ANIMATION */}
        {phase === 'legendary' && (
          <div
            onClick={() => setPhase('summary')}
            className="relative h-[380px] sm:h-[440px] bg-gradient-to-b from-[#080510] via-[#1B1004] to-[#0C0F17] flex flex-col items-center justify-center overflow-hidden cursor-pointer select-none p-6 text-center"
          >
            {/* Shooting Golden Meteors */}
            <div className="absolute top-12 left-1/4 w-48 h-1.5 rounded-full bg-gradient-to-r from-transparent via-amber-300 to-white animate-meteor-fall pointer-events-none" />
            <div
              className="absolute top-20 right-1/4 w-56 h-2 rounded-full bg-gradient-to-r from-transparent via-yellow-200 to-amber-400 animate-meteor-fall pointer-events-none"
              style={{ animationDelay: '180ms' }}
            />

            {/* Rotating Golden Halo Rays */}
            <div
              className="absolute w-72 h-72 sm:w-88 sm:h-88 rounded-full animate-legendary-halo pointer-events-none opacity-65"
              style={{
                background:
                  'conic-gradient(from 0deg, transparent 0deg, rgba(251,191,36,0.45) 20deg, transparent 40deg, rgba(251,191,36,0.4) 80deg, transparent 105deg, rgba(253,224,71,0.5) 145deg, transparent 175deg, rgba(251,191,36,0.45) 220deg, transparent 250deg, rgba(253,224,71,0.45) 300deg, transparent 340deg)',
              }}
            />

            {/* Central Legendary Plushie Reveal */}
            <div className="relative z-10 flex flex-col items-center animate-star-burst">
              <div className="flex items-center gap-1.5 text-amber-300 mb-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-300" />
                ))}
              </div>
              <p className="text-xs font-extrabold tracking-[0.25em] text-amber-200 uppercase mb-3">
                ¡Peluche Legendario!
              </p>

              <div
                className="p-6 rounded-full border-2 border-amber-300 shadow-2xl"
                style={{
                  background:
                    'radial-gradient(circle, rgba(245,158,11,0.55) 0%, rgba(15,23,42,0.92) 72%)',
                  boxShadow: '0 0 65px rgba(245, 158, 11, 0.75)',
                }}
              >
                {renderOutcomeVisual(bestOutcome, 136)}
              </div>

              <h3 className="mt-4 text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {bestOutcome.name}
              </h3>
              <p className="mt-1 text-sm text-amber-200">{renderOutcomeSubtitle(bestOutcome)}</p>
              <p className="mt-3 text-xs text-slate-400">Toca para continuar</p>
            </div>
          </div>
        )}

        {/* STAGE 2: REVEAL SUMMARY */}
        {phase === 'summary' && (
          <div className="p-4 sm:p-6 bg-gradient-to-b from-[#131929] to-[#0D111C]">
            {outcomes.length === 1 ? (
              <div className="flex flex-col items-center text-center py-4 sm:py-6 animate-pop-reveal">
                <div
                  className={`relative p-5 sm:p-6 rounded-2xl border ${bestColors.ring} bg-gradient-to-b ${bestColors.bg} shadow-2xl`}
                  style={{ boxShadow: `0 0 42px ${bestColors.glow}` }}
                >
                  {renderOutcomeVisual(outcomes[0], 136)}
                </div>
                <div className="mt-5">
                  <div className="flex items-center justify-center gap-1.5 text-sm font-semibold">
                    <span className={bestColors.text}>{'★'.repeat(outcomes[0].rarity)}</span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-300">
                      {outcomes[0].isNew
                        ? '¡Nuevo en tu Taquilla!'
                        : outcomes[0].kind === 'character'
                        ? `Constelación C${outcomes[0].constellationOrRefinement}`
                        : `Refinamiento R${outcomes[0].constellationOrRefinement}`}
                    </span>
                  </div>
                  <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white">{outcomes[0].name}</h3>
                  <p className="mt-1 text-sm text-slate-400">{renderOutcomeSubtitle(outcomes[0])}</p>
                  {outcomes[0].refundCoins > 0 && (
                    <p className="mt-2 text-xs text-amber-300 font-mono-num">
                      +{outcomes[0].refundCoins} Monedas extra por duplicado
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 sm:gap-3">
                {outcomes.map((item, idx) => {
                  const colors = getRarityColors(item.rarity);
                  return (
                    <div
                      key={`${item.id}-${idx}`}
                      className={`flex flex-col items-center text-center p-2.5 sm:p-3 rounded-xl border ${colors.ring} bg-gradient-to-b ${colors.bg} animate-pop-reveal`}
                      style={{ animationDelay: `${idx * 45}ms` }}
                    >
                      <div className="relative">
                        {renderOutcomeVisual(item, 68)}
                        {item.isNew && (
                          <span className="absolute -top-1 -right-2 text-[10px] font-bold text-amber-300 bg-slate-950/90 px-1.5 py-0.5 rounded border border-amber-400/50">
                            NUEVO
                          </span>
                        )}
                      </div>
                      <p className={`mt-1 text-xs font-bold ${colors.text}`}>
                        {'★'.repeat(item.rarity)}
                      </p>
                      <p className="text-xs font-semibold text-white truncate w-full mt-0.5">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate w-full">
                        {item.kind === 'character'
                          ? item.isNew
                            ? 'Peluche'
                            : `Constelación C${item.constellationOrRefinement}`
                          : `Arma R${item.constellationOrRefinement}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Guardar en Taquilla
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
