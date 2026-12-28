import { useCallback, useEffect, useRef, useState } from 'react';
import { CosmicCanvas, type CosmicStage } from './components/CosmicCanvas';
import {
  StageFourCard,
  StageOneCard,
  StageThreeCard,
  StageTwoCard,
} from './components/StageCards';

export default function App() {
  const [stage, setStage] = useState<CosmicStage>('intro');
  const [introCardVisible, setIntroCardVisible] = useState(false);
  const [isSwallowingNo, setIsSwallowingNo] = useState(false);
  const transitionTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const handleIntroReady = useCallback(() => {
    setIntroCardVisible(true);
  }, []);

  const handleNo = useCallback(() => {
    if (isSwallowingNo) return;
    setIsSwallowingNo(true);
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      setStage('blackhole');
      setIsSwallowingNo(false);
    }, 1050);
  }, [isSwallowingNo]);

  const handleYes = useCallback(() => {
    setStage('clouds');
  }, []);

  const handleContinueToAurora = useCallback(() => {
    setStage('aurora');
  }, []);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#020205] text-slate-100">
      <CosmicCanvas
        stage={stage}
        isSwallowingNo={isSwallowingNo}
        onIntroReady={handleIntroReady}
      />

      <div className="relative z-10 h-full w-full flex items-center justify-center">
        {stage === 'intro' && (
          <StageOneCard
            visible={introCardVisible}
            isSwallowingNo={isSwallowingNo}
            onYes={handleYes}
            onNo={handleNo}
          />
        )}

        {stage === 'blackhole' && <StageTwoCard onYes={handleYes} />}

        {stage === 'clouds' && <StageThreeCard onContinue={handleContinueToAurora} />}

        {stage === 'aurora' && <StageFourCard />}
      </div>
    </main>
  );
}
