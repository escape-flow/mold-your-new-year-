import { useRef, useState, type CSSProperties } from 'react';

interface StageOneCardProps {
  visible: boolean;
  isSwallowingNo: boolean;
  onYes: () => void;
  onNo: () => void;
}

export function StageOneCard({ visible, isSwallowingNo, onYes, onNo }: StageOneCardProps) {
  const noBtnRef = useRef<HTMLButtonElement | null>(null);
  const [suckVars, setSuckVars] = useState<CSSProperties | undefined>(undefined);

  if (!visible) return null;

  const handleNoClick = () => {
    if (isSwallowingNo) return;
    if (noBtnRef.current) {
      const rect = noBtnRef.current.getBoundingClientRect();
      const btnCx = rect.left + rect.width / 2;
      const btnCy = rect.top + rect.height / 2;
      const dx = window.innerWidth / 2 - btnCx;
      const dy = window.innerHeight * 0.34 - btnCy;
      setSuckVars({
        ['--bh-dx' as string]: `${dx * 0.65}px`,
        ['--bh-dy' as string]: `${dy * 0.65}px`,
        ['--bh-dx-final' as string]: `${dx}px`,
        ['--bh-dy-final' as string]: `${dy}px`,
      });
    }
    onNo();
  };

  return (
    <div
      className={`w-full max-w-xl mx-auto px-5 transition-opacity duration-500 ${
        isSwallowingNo ? 'pointer-events-none' : ''
      }`}
    >
      <div
        className={`backdrop-blur-md rounded-3xl px-7 py-9 sm:px-12 sm:py-12 text-center transition-all duration-700 ${
          isSwallowingNo
            ? 'bg-transparent border border-transparent shadow-none backdrop-blur-none'
            : 'glass-cosmic animate-card-enter'
        }`}
      >
        <div
          className={`transition-all duration-500 ease-out ${
            isSwallowingNo ? 'opacity-0 scale-95 blur-[4px]' : 'opacity-100 scale-100 blur-0'
          }`}
        >
          <p className="text-sm sm:text-base font-medium text-sky-200/85 tracking-wide">
            A special New Year transmission for
          </p>

          <h1 className="mt-3 text-4xl sm:text-5xl md:text-[3.4rem] font-bold tracking-tight text-white title-cosmic-glow leading-[1.08] text-balance">
            GOURAV MANDI
          </h1>

          <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-slate-300/90 max-w-md mx-auto">
            From the idea maker, creator, and the person who somehow decided to try to make this.
          </p>

          <div className="my-7 h-px w-24 mx-auto bg-gradient-to-r from-transparent via-white/25 to-transparent" />

          <div className="space-y-1.5 text-[15px] sm:text-base leading-relaxed text-slate-100/95">
            <p>Now a little question for u ..</p>
            <p>Would you like to receive this wish from the universe?</p>
            <p className="text-slate-200/90">Or should we let the universe take it away forever?</p>
          </div>
        </div>

        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-5 relative">
          <button
            type="button"
            onClick={onYes}
            className={`w-full sm:w-auto min-w-[144px] h-12 px-8 rounded-full bg-gradient-to-r from-sky-300 via-cyan-200 to-indigo-200 text-slate-950 font-semibold text-sm tracking-wider btn-cosmic-glow hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
              isSwallowingNo ? 'opacity-0 scale-90 pointer-events-none' : 'opacity-100'
            }`}
          >
            YES
          </button>

          <button
            ref={noBtnRef}
            type="button"
            onClick={handleNoClick}
            style={suckVars}
            className={`w-full sm:w-auto min-w-[144px] h-12 px-8 rounded-full bg-white/[0.06] border border-white/20 text-slate-100 font-semibold text-sm tracking-wider hover:bg-white/[0.12] hover:border-white/35 active:scale-[0.98] transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
              isSwallowingNo
                ? 'animate-swallow-no border-amber-200/70 text-amber-100 bg-violet-500/20 shadow-[0_0_24px_rgba(251,191,36,0.45)]'
                : ''
            }`}
          >
            NO
          </button>
        </div>
      </div>
    </div>
  );
}

interface StageTwoCardProps {
  onYes: () => void;
}

export function StageTwoCard({ onYes }: StageTwoCardProps) {
  return (
    <div className="relative h-full w-full">
      {/* YES button emerging straight out of the black hole center */}
      <button
        type="button"
        onClick={onYes}
        style={{ animationDelay: '0.28s' }}
        className="fixed left-1/2 top-[34%] z-20 min-w-[136px] h-12 px-9 rounded-full bg-gradient-to-r from-amber-200 via-yellow-100 to-violet-200 text-slate-950 font-semibold text-sm tracking-wider btn-event-horizon animate-pop-blackhole hover:brightness-105 active:scale-95 transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/90"
      >
        YES
      </button>

      {/* Message card placed cleanly below the unobstructed black hole */}
      <div className="fixed inset-x-0 bottom-7 sm:bottom-11 z-10 flex justify-center px-5">
        <div
          className="w-full max-w-lg backdrop-blur-md glass-cosmic rounded-3xl px-7 py-7 sm:px-10 sm:py-8 text-center opacity-0 animate-card-enter border-amber-200/20"
          style={{ animationDelay: '0.18s' }}
        >
          <div className="space-y-3 text-[14px] sm:text-[15px] leading-relaxed text-slate-100/95">
            <p className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-white">
              OH.
            </p>

            <p className="text-slate-200/95">Well, that was unexpected.</p>

            <p className="text-slate-200/95">
              The universe has officially reported that your NO was swallowed by a black hole.
            </p>

            <p className="text-slate-200/95">
              Unfortunately, due to some cosmic technical difficulties the universe has rejected your rejection.
              <br />
              <span className="inline-block mt-1.5 font-semibold text-amber-200">
                You have ONE option left.
              </span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface StageThreeCardProps {
  onContinue: () => void;
}

const STAGE_THREE_PARAGRAPHS = [
  'May this new year bring you dher saari happiness, good health, and countless beautiful moments for you and your family.',
  'And for you, I hope you get everything you wish for, everything you work for, and everything your heart hopes for.',
  'May all ur problems drift away like these clouds.',
  'And whenever life decides to throw another one of its unnecessary plot twists at you, remember something:',
  "There's another being on this planet, known to humans as Samriddhi.",
  'Jiske itne issue hote h ki In fact, most of the time, woh khud hi ek issue ban jaati hai. 💀',
  'So, whenever things get a little too much, just remember that and laugh.',
  'Keep moving forward.',
  "And listen, I won't tell you to always keep smiling and keep moving forward as ek toh ye purana ho gya hai and dusra aisa hota toh nhi",
  'Sometimes, you might want to cry. Sometimes, you might want to shout, get angry, scream into the void, or just sit quietly and do absolutely nothing.',
  "And that's okay.",
  "Shed a tear or two. Maybe they're bad tears that simply needed to get out.",
  'Sing out loud, dance your heart out, take a break, revisit some beautiful memories, or just smile for no particular reason.',
  'Do whatever your heart needs.',
  "Just don't stop living.",
  'Keep living in the best way you can, in your own way, at your own pace.',
  "And I can't promise to solve those problems or ans all ur questions (as I myself can't ans my own questions) but will always be there to help u all in whatever way I can ab chahe vo hasana hi ho ya uss problem se bhi bara problem khara kar dena taki vo bhul jaye 😂",
  "May you, the legendary INTERDIMENSIONAL SENIOR CITIZEN, successfully dodge Earth's researchers for yet another year.",
  'Kahin iss baar researchers tujhe pakad na lein then mujhe problem ho jayega ek jan jisko pareshan karti hu vo reduce ho jayega.',
];

export function StageThreeCard({ onContinue }: StageThreeCardProps) {
  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 max-h-[100dvh] flex items-center justify-center">
      <div
        className="backdrop-blur-md glass-twilight rounded-3xl w-full max-h-[82dvh] flex flex-col overflow-hidden opacity-0 animate-card-enter"
        style={{ animationDelay: '3.25s' }}
      >
        {/* Scrollable wish body */}
        <div className="cosmic-scroll overflow-y-auto px-6 py-8 sm:px-11 sm:py-10 space-y-5">
          <h2 className="text-2xl sm:text-3xl md:text-[2.1rem] font-bold tracking-tight text-white text-center leading-tight text-balance pb-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            HAPPY NEW YEAR, CHIPKALI! 🦎✨
          </h2>

          <div className="h-px w-20 mx-auto bg-gradient-to-r from-transparent via-rose-200/45 to-transparent" />

          <div className="pt-2 space-y-5 text-[15px] sm:text-[16px] leading-[1.75] text-white/95 text-left drop-shadow-[0_1px_6px_rgba(0,0,0,0.38)]">
            {STAGE_THREE_PARAGRAPHS.map((text, index) => (
              <p
                key={index}
                className="animate-para-reveal"
                style={{ animationDelay: `${Math.min(3.65 + index * 0.14, 6.05)}s` }}
              >
                {text}
              </p>
            ))}
          </div>

          <div className="pt-7 pb-2 flex justify-center animate-para-reveal" style={{ animationDelay: '6.25s' }}>
            <button
              type="button"
              onClick={onContinue}
              className="h-12 px-8 rounded-full bg-gradient-to-r from-sky-200 via-teal-200 to-emerald-200 text-slate-950 font-semibold text-sm sm:text-[15px] tracking-wide shadow-[0_0_28px_rgba(110,231,183,0.3)] hover:shadow-[0_0_38px_rgba(110,231,183,0.5)] hover:scale-[1.03] active:scale-[0.98] transition-all duration-200 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            >
              Continue to Final Toast ✨
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const STAGE_FOUR_LINES = [
  'A very, very HAPPY NEW YEAR MOAOC 🦎',
  "This year, here's a little toast to something special:",
  'You spend so much time creating websites and bringing your ideas to life.',
  'So, this time...',
  "Here's one for you, your very own website wish with all the things u like vala theme.",
  'With lots of cosmic chaos,',
  "From the girl jiske bare mein koi kabhi socha tha 'isse dosti hone se accha fayda hoga 😂'",
];

export function StageFourCard() {
  return (
    <div className="w-full max-w-xl mx-auto px-5 py-6 max-h-[100dvh] flex items-center justify-center">
      <div className="backdrop-blur-md glass-aurora rounded-3xl px-7 py-10 sm:px-11 sm:py-12 text-center animate-card-enter w-full max-h-[86dvh] overflow-y-auto cosmic-scroll">
        <div className="space-y-4 sm:space-y-5 text-[15px] sm:text-[16px] leading-[1.7] text-slate-100/95">
          {STAGE_FOUR_LINES.map((line, idx) => (
            <p
              key={idx}
              className={`animate-para-reveal ${
                idx === 0
                  ? 'text-2xl sm:text-3xl font-bold font-display tracking-tight text-white title-aurora-glow leading-snug pb-2'
                  : idx === 3
                    ? 'text-emerald-200/95 font-medium'
                    : idx === 6
                      ? 'text-cyan-100/95 pt-1 font-medium'
                      : 'text-slate-100/92'
              }`}
              style={{ animationDelay: `${0.16 + idx * 0.22}s` }}
            >
              {line}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
