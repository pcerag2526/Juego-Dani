import { useEffect, useState } from 'react';
import { Coins, Volume2, VolumeX } from 'lucide-react';
import { ClawMachineModal } from './components/ClawMachineModal';
import { CombatArena } from './components/CombatArena';
import { GachaView } from './components/GachaView';
import { LockerView } from './components/LockerView';
import { STAGES } from './data/roster';
import { PlayerSaveData, PullOutcome } from './types/game';
import { applyCharacterXp, executeGachaPulls, loadSaveData, persistSaveData } from './utils/gacha';
import { sound } from './utils/sound';

type ScreenMode = 'gacha' | 'locker' | 'combat';

export default function App() {
  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveData());
  const [screen, setScreen] = useState<ScreenMode>('gacha');
  const [activeStageId, setActiveStageId] = useState<string>(STAGES[0].id);
  const [pendingOutcomes, setPendingOutcomes] = useState<PullOutcome[] | null>(null);

  useEffect(() => {
    sound.muted = save.muted;
    persistSaveData(save);
  }, [save]);

  const handleSelectBanner = (bannerId: string) => {
    setSave((prev) => ({ ...prev, selectedBannerId: bannerId }));
  };

  const handlePull = (count: 1 | 10) => {
    const { updatedSave, outcomes } = executeGachaPulls(save, save.selectedBannerId, count);
    if (outcomes.length === 0) return;
    setSave(updatedSave);
    setPendingOutcomes(outcomes);
  };

  const handleSelectCharacter = (charId: string) => {
    if (!save.ownedCharacters[charId]) return;
    setSave((prev) => ({ ...prev, selectedCharacterId: charId }));
  };

  const handleEquipWeapon = (charId: string, weaponId: string | null) => {
    setSave((prev) => {
      const charState = prev.ownedCharacters[charId];
      if (!charState) return prev;
      return {
        ...prev,
        ownedCharacters: {
          ...prev.ownedCharacters,
          [charId]: {
            ...charState,
            equippedWeaponId: weaponId,
          },
        },
      };
    });
  };

  const handleLevelUpCharacter = (charId: string) => {
    setSave((prev) => {
      const charState = prev.ownedCharacters[charId];
      if (!charState || charState.level >= 99) return prev;
      const cost = charState.level * 120;
      if (prev.coins < cost) return prev;
      return {
        ...prev,
        coins: prev.coins - cost,
        ownedCharacters: {
          ...prev.ownedCharacters,
          [charId]: {
            ...charState,
            level: charState.level + 1,
          },
        },
      };
    });
  };

  const handleCombatExit = (
    coinsEarned: number,
    kills: number,
    xpEarned: number,
    clearedStageId?: string,
    stayInArena = false
  ) => {
    setSave((prev) => {
      const activeId = prev.selectedCharacterId;
      const activeChar = prev.ownedCharacters[activeId];
      let updatedOwned = prev.ownedCharacters;

      if (activeChar && xpEarned > 0) {
        const leveled = applyCharacterXp(
          activeChar.level,
          activeChar.xp || 0,
          xpEarned
        );
        updatedOwned = {
          ...prev.ownedCharacters,
          [activeId]: {
            ...activeChar,
            level: leveled.level,
            xp: leveled.xp,
          },
        };
      }

      return {
        ...prev,
        coins: prev.coins + coinsEarned,
        totalKills: prev.totalKills + kills,
        ownedCharacters: updatedOwned,
        clearedStages:
          clearedStageId && !prev.clearedStages.includes(clearedStageId)
            ? [...prev.clearedStages, clearedStageId]
            : prev.clearedStages,
      };
    });
    if (!stayInArena) {
      setScreen('gacha');
    }
  };

  const startCombat = (stageId: string) => {
    setActiveStageId(stageId);
    setScreen('combat');
  };

  return (
    <div className="min-h-screen bg-[#0C0F17] text-slate-100 flex flex-col">
      {/* Top Navigation Bar (Clean 3-Zone Contract, Mobile-Optimized) */}
      <header className="border-b border-slate-800/90 bg-[#111623]/95 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto max-w-[1380px] px-2.5 sm:px-6 h-12 sm:h-16 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            onClick={() => setScreen('gacha')}
            className="text-xs sm:text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 min-h-[40px] flex items-center cursor-pointer"
          >
            Kawaii Claw
          </button>

          {/* Zone 2: Primary Navigation Links */}
          <nav className="flex items-center gap-2 sm:gap-6 text-xs sm:text-sm font-medium">
            <button
              onClick={() => setScreen('gacha')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] px-1.5 sm:px-0 flex items-center ${
                screen === 'gacha'
                  ? 'text-amber-400 border-b-2 border-amber-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Gacha
            </button>
            <button
              onClick={() => setScreen('locker')}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] px-1.5 sm:px-0 flex items-center ${
                screen === 'locker'
                  ? 'text-amber-400 border-b-2 border-amber-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Taquilla
            </button>
            <button
              onClick={() => startCombat(activeStageId)}
              className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[40px] px-1.5 sm:px-0 flex items-center ${
                screen === 'combat'
                  ? 'text-amber-400 border-b-2 border-amber-400'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Combate
            </button>
          </nav>

          {/* Zone 3: Monedas & Audio */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <div className="flex items-center gap-1 px-2 sm:px-3.5 py-1.5 rounded-lg bg-[#1A2135] border border-slate-700/80 text-xs sm:text-sm font-bold text-amber-300 font-mono-num whitespace-nowrap">
              <Coins className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" />
              <span>{save.coins.toLocaleString('es-ES')}</span>
            </div>
            <button
              onClick={() => setSave((prev) => ({ ...prev, muted: !prev.muted }))}
              aria-label={save.muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
            >
              {save.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {screen === 'gacha' && (
          <GachaView
            save={save}
            onSelectBanner={handleSelectBanner}
            onPull={handlePull}
            onOpenLocker={() => setScreen('locker')}
            onStartPlay={startCombat}
          />
        )}

        {screen === 'locker' && (
          <LockerView
            save={save}
            onSelectCharacter={handleSelectCharacter}
            onEquipWeapon={handleEquipWeapon}
            onLevelUpCharacter={handleLevelUpCharacter}
            onGoToPlay={startCombat}
          />
        )}

        {screen === 'combat' && (
          <CombatArena
            save={save}
            stageId={activeStageId}
            onExit={handleCombatExit}
            onChangeStage={setActiveStageId}
          />
        )}
      </main>

      {/* Claw Machine Gacha Modal */}
      {pendingOutcomes && (
        <ClawMachineModal
          outcomes={pendingOutcomes}
          onClose={() => setPendingOutcomes(null)}
        />
      )}
    </div>
  );
}
