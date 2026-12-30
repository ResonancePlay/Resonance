import React, { useEffect, useState } from 'react';
import { BookOpen, Lightbulb, Mic, Square, Volume2 } from 'lucide-react';
import {
  buildGuideSpeechText,
  GAME_GUIDES,
  HOW_TO_PLAY_LABELS,
  type HowToPlaySpecialItem,
} from '../i18n/howToPlay';
import { useLanguage } from '../i18n/LanguageContext';
import { GAME_CATALOG, type GameType } from '../shared/protocol';
import { StandalonePage } from './StandalonePage';

interface HowToPlayModalProps {
  game: GameType | null;
  isSpeaking?: boolean;
  onSelectGame: (game: GameType) => void;
  onReadAloud: (text: string) => void;
  onStopReading: () => void;
  onClose: () => void;
}

const GAME_ORDER: GameType[] = ['xo', 'uno', 'domino', 'lkarta', 'animals', 'goalball', 'tennis', 'truthwheel'];

const BADGE_TONE_CLASS: Record<HowToPlaySpecialItem['tone'], string> = {
  gold: 'bg-[#E5A93B]/20 text-[#F4C462] border-[#E5A93B]/45',
  teal: 'bg-[#2DC4B6]/20 text-[#6CE8DB] border-[#2DC4B6]/45',
  red: 'bg-[#DC2626]/20 text-[#FCA5A5] border-[#DC2626]/45',
  slate: 'bg-[#334155]/50 text-[#F1F5F9] border-[#64748B]/50',
};

export const HowToPlayModal: React.FC<HowToPlayModalProps> = ({
  game,
  isSpeaking = false,
  onSelectGame,
  onReadAloud,
  onStopReading,
  onClose,
}) => {
  const { locale } = useLanguage();
  const [readingGuide, setReadingGuide] = useState(false);

  useEffect(() => {
    if (!isSpeaking) {
      setReadingGuide(false);
    }
  }, [isSpeaking]);

  if (!game) return null;

  const labels = HOW_TO_PLAY_LABELS[locale];
  const guide = GAME_GUIDES[locale][game];

  const handleToggleRead = () => {
    if (readingGuide && isSpeaking) {
      onStopReading();
      setReadingGuide(false);
      return;
    }
    setReadingGuide(true);
    onReadAloud(buildGuideSpeechText(locale, game));
  };

  return (
    <StandalonePage
      title={guide.title}
      subtitle={guide.subtitle}
      eyebrow={labels.modalTitle}
      icon={<BookOpen className="w-5 h-5 text-[#E5A93B]" aria-hidden="true" />}
      onBack={onClose}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        {/* Game Tabs */}
        <div
          role="tablist"
          aria-label={labels.modalTitle}
          className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#161B22] border border-[#262F3B]"
        >
          {GAME_ORDER.map((id) => {
            const active = game === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (readingGuide) {
                    onStopReading();
                    setReadingGuide(false);
                  }
                  onSelectGame(id);
                }}
                className={`min-h-[38px] px-2 rounded-lg text-xs font-bold transition-colors truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                  active
                    ? 'bg-[#E5A93B] text-[#11151B]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {GAME_CATALOG[id].name}
              </button>
            );
          })}
        </div>

        {/* Read Aloud button for accessibility */}
        <div className="mt-3.5">
          <button
            type="button"
            onClick={handleToggleRead}
            className={`w-full min-h-[44px] rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
              readingGuide && isSpeaking
                ? 'bg-[#2DC4B6]/20 border-[#2DC4B6] text-[#6CE8DB]'
                : 'bg-[#11151B] border-[#2C3746] text-[#2DC4B6] hover:bg-[#1C2430]'
            }`}
          >
            {readingGuide && isSpeaking ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                {labels.stopReading}
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                {labels.readAloud}
              </>
            )}
          </button>
        </div>

        {/* Goal */}
        <section className="mt-4 rounded-xl bg-[#11151B] border border-[#E5A93B]/35 p-3.5">
          <h3 className="text-xs font-bold text-[#E5A93B] mb-1">{labels.goalHeading}</h3>
          <p className="text-sm text-[#F1F5F9] leading-relaxed">{guide.goal}</p>
        </section>

        {/* Step-by-Step Rules */}
        <section className="mt-4">
          <h3 className="text-xs font-bold text-[#CBD5E1] mb-2">{labels.rulesHeading}</h3>
          <ol className="space-y-2">
            {guide.steps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl bg-[#11151B] border border-[#222B36] p-3 text-xs sm:text-sm text-[#E2E8F0] leading-relaxed"
              >
                <span className="w-6 h-6 rounded-full bg-[#262F3B] text-[#E5A93B] font-bold text-xs flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* Special Cards / Rules */}
        {guide.specials && guide.specials.length > 0 && (
          <section className="mt-4">
            <h3 className="text-xs font-bold text-[#CBD5E1] mb-2">
              {guide.specialsTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {guide.specials.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl bg-[#11151B] border border-[#222B36] p-3 flex items-start gap-2.5"
                >
                  <span
                    className={`min-w-[34px] h-9 px-1.5 rounded-lg border font-display font-extrabold text-sm flex items-center justify-center shrink-0 ${BADGE_TONE_CLASS[item.tone]}`}
                    aria-hidden="true"
                  >
                    {item.badge}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F8FAFC]">{item.title}</div>
                    <div className="text-[11px] text-[#94A3B8] leading-relaxed mt-0.5">
                      {item.description}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tips */}
        <section className="mt-4 rounded-xl bg-[#11151B] border border-[#222B36] p-3.5">
          <h3 className="text-xs font-bold text-[#E5A93B] flex items-center gap-1.5 mb-2">
            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
            {labels.tipsHeading}
          </h3>
          <ul className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed list-disc ps-4">
            {guide.tips.map((tip, idx) => (
              <li key={idx}>{tip}</li>
            ))}
          </ul>
        </section>

        {/* Voice Commands */}
        <section className="mt-3 rounded-xl bg-[#11151B] border border-[#222B36] p-3.5">
          <h3 className="text-xs font-bold text-[#2DC4B6] flex items-center gap-1.5 mb-2">
            <Mic className="w-3.5 h-3.5" aria-hidden="true" />
            {labels.voiceHeading}
          </h3>
          <ul className="space-y-1.5 text-xs text-[#CBD5E1] leading-relaxed list-disc ps-4">
            {guide.voiceCommands.map((cmd, idx) => (
              <li key={idx}>{cmd}</li>
            ))}
          </ul>
        </section>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#E5A93B] text-[#11151B] text-sm font-bold hover:bg-[#EEB651]"
        >
          {labels.gotIt}
        </button>
      </div>
    </StandalonePage>
  );
};
