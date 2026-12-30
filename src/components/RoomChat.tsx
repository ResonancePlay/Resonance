import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import type { ChatMessage } from '../shared/protocol';
import { useLanguage } from '../i18n/LanguageContext';

interface RoomChatProps {
  messages: ChatMessage[];
  yourId: string;
  onSend: (text: string) => void;
}

const SEAT_COLORS = ['text-[#E5A93B]', 'text-[#2DC4B6]', 'text-[#E05252]', 'text-[#9B8AFB]'];

export const RoomChat: React.FC<RoomChatProps> = ({ messages, yourId, onSend }) => {
  const { locale, t } = useLanguage();
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const quickReplies = [
    t.quickReactions.gg.label,
    t.quickReactions.hez2.label,
    t.quickReactions.uno.label,
    t.quickReactions.nice.label,
    t.quickReactions.turn.label,
  ];

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) return;
    onSend(cleaned);
    setDraft('');
  };

  return (
    <section
      aria-label={t.roomChat}
      className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-4 flex flex-col"
    >
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold text-[#F1F5F9]">{t.roomChat}</h2>
        <span className="text-xs text-[#94A3B8] tabular-nums">
          {t.messagesCount(messages.length)}
        </span>
      </div>

      <div ref={listRef} role="log" aria-live="polite" className="h-32 sm:h-40 overflow-y-auto space-y-2 pe-1">
        {messages.length === 0 ? (
          <p className="text-xs text-[#64748B] py-7 text-center">
            {t.noMessagesYet}
          </p>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === yourId;
            const isSpectatorMsg = msg.senderSeat < 0;
            const seatColor = isSpectatorMsg
              ? 'text-[#6CE8DB]'
              : SEAT_COLORS[msg.senderSeat % SEAT_COLORS.length];
            const specLabel =
              locale === 'ar'
                ? 'مشاهد'
                : locale === 'pl'
                  ? 'Widz'
                  : locale === 'es'
                    ? 'Espectador'
                    : 'Spectator';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[11px] text-[#94A3B8] mb-0.5 px-1 inline-flex items-center gap-1.5">
                  <span className={`font-semibold ${seatColor}`}>
                    {isMine ? t.you : msg.senderName}
                  </span>
                  {isSpectatorMsg && (
                    <span className="text-[10px] text-[#6CE8DB]/90 font-medium">
                      ({specLabel})
                    </span>
                  )}
                </span>
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-1.5 text-sm break-words ${
                    isMine
                      ? 'bg-[#262F3B] text-[#F1F5F9]'
                      : 'bg-[#11151B] border border-[#222B36] text-[#E2E8F0]'
                  }`}
                >
                  {msg.translations?.[locale] || msg.text}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto py-2.5">
        {quickReplies.map((reply) => (
          <button
            key={reply}
            type="button"
            onClick={() => onSend(reply)}
            className="shrink-0 whitespace-nowrap rounded-lg bg-[#11151B] border border-[#262F3B] px-2.5 py-1.5 text-xs text-[#CBD5E1] hover:bg-[#1E2530] hover:text-[#F1F5F9] transition-colors"
          >
            {reply}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={220}
          placeholder={t.writeMessage}
          aria-label={t.writeMessage}
          className="flex-1 min-w-0 min-h-[44px] rounded-xl bg-[#11151B] border border-[#262F3B] px-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#E5A93B]/60"
        />
        <button
          type="submit"
          aria-label={t.send}
          disabled={!draft.trim()}
          className="min-w-[44px] min-h-[44px] rounded-xl bg-[#262F3B] text-[#F1F5F9] flex items-center justify-center hover:bg-[#334155] disabled:opacity-40 transition-colors shrink-0"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
};
