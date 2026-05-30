import React, { useEffect, useState } from 'react';
import { EventBus } from '../../game/EventBus';

interface RewardData {
  title: string;
  xp: number;
  characterId: string;
  helperId?: string;
  nextStage?: string;
}

export const MissionCompleteOverlay: React.FC = () => {
  const [data, setData] = useState<RewardData | null>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const handleComplete = (missionData: RewardData) => {
      setData(missionData);
      setShow(true);
      // Play Victory SFX logic here if needed
    };

    EventBus.on('mission:complete', handleComplete);
    return () => {
      EventBus.off('mission:complete', handleComplete);
    };
  }, []);

  if (!show || !data) return null;

  const handleReturn = () => {
    setShow(false);
    EventBus.emit('ui:return-to-hub');
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md animate-in fade-in zoom-in duration-300">
      <div className="w-[450px] bg-[#0d0d1a] border-2 border-[#00e5a0] p-8 rounded-lg shadow-[0_0_40px_rgba(0,229,160,0.2)] text-center">
        
        <div className="mb-6">
          <div className="text-[#00e5a0] text-sm tracking-[0.3em] font-mono mb-2">MISSIÃO CONCLUÍDA</div>
          <h2 className="text-white text-2xl font-bold font-mono uppercase tracking-tighter">{data.title}</h2>
        </div>

        <div className="space-y-6 mb-8">
          {/* Main XP */}
          <div className="bg-[#1a1a2e] p-4 rounded border border-[#2a2a50]">
            <div className="flex justify-between text-xs font-mono mb-2">
              <span className="text-[#aaaacc]">PROGRESSO: {data.characterId.toUpperCase()}</span>
              <span className="text-[#ffd600]">+{data.xp} XP</span>
            </div>
            <div className="h-2 bg-[#050510] rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-[#00e5a0] to-[#ffd600] transition-all duration-1000 ease-out"
                style={{ width: '100%' }} // Simple fill for now
              />
            </div>
          </div>

          {/* Helper XP */}
          {data.helperId && (
            <div className="bg-[#1a1a2e]/50 p-3 rounded border border-[#2a2a50] opacity-80">
              <div className="flex justify-between text-[10px] font-mono">
                <span className="text-[#8888aa]">SUPORTE TÉCNICO: {data.helperId.toUpperCase()}</span>
                <span className="text-[#00e5a0]">+{Math.floor(data.xp * 0.5)} XP (AUXÍLIO)</span>
              </div>
            </div>
          )}

          {data.nextStage && (
            <div className="text-[10px] font-mono text-[#00ff00] animate-pulse">
              [ NOVO ESTÁGIO DESBLOQUEADO: {data.nextStage.toUpperCase()} ]
            </div>
          )}
        </div>

        <button
          onClick={handleReturn}
          className="w-full bg-[#00e5a0] hover:bg-[#00ffa0] text-[#0d0d1a] font-bold py-3 rounded font-mono text-sm tracking-widest transition-colors shadow-[0_0_15px_rgba(0,229,160,0.4)]"
        >
          RETORNAR AO MURAL
        </button>
      </div>
    </div>
  );
};
