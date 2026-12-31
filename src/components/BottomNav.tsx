import React from 'react';
import { Home, MessageCircle, User, Users } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { AppLocale } from '../shared/protocol';

export type MainTab = 'home' | 'community' | 'messages' | 'profile';

interface BottomNavProps {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  unreadMessagesCount: number;
  pendingRequestsCount: number;
}

const LABELS: Record<
  AppLocale,
  {
    navAria: string;
    home: string;
    community: string;
    messages: string;
    profile: string;
    messagesAria: (unread: number, requests: number) => string;
  }
> = {
  en: {
    navAria: 'Primary navigation',
    home: 'Home',
    community: 'Community',
    messages: 'Messages',
    profile: 'Profile',
    messagesAria: (unread, requests) => {
      const parts: string[] = [];
      if (unread > 0) parts.push(`${unread} unread ${unread === 1 ? 'message' : 'messages'}`);
      if (requests > 0)
        parts.push(`${requests} pending friend ${requests === 1 ? 'request' : 'requests'}`);
      return parts.length > 0 ? `Messages, ${parts.join(' and ')}` : 'Messages';
    },
  },
  es: {
    navAria: 'Navegación principal',
    home: 'Inicio',
    community: 'Comunidad',
    messages: 'Mensajes',
    profile: 'Perfil',
    messagesAria: (unread, requests) => {
      const parts: string[] = [];
      if (unread > 0) parts.push(`${unread} ${unread === 1 ? 'mensaje sin leer' : 'mensajes sin leer'}`);
      if (requests > 0)
        parts.push(`${requests} ${requests === 1 ? 'solicitud de amistad pendiente' : 'solicitudes de amistad pendientes'}`);
      return parts.length > 0 ? `Mensajes, ${parts.join(' y ')}` : 'Mensajes';
    },
  },
  ar: {
    navAria: 'التنقل الرئيسي',
    home: 'الرئيسية',
    community: 'المجتمع',
    messages: 'الرسائل',
    profile: 'الملف',
    messagesAria: (unread, requests) => {
      const parts: string[] = [];
      if (unread > 0) parts.push(`${unread} رسائل غير مقروءة`);
      if (requests > 0) parts.push(`${requests} طلبات صداقة معلّقة`);
      return parts.length > 0 ? `الرسائل، ${parts.join(' و')}` : 'الرسائل';
    },
  },
  pl: {
    navAria: 'Nawigacja główna',
    home: 'Start',
    community: 'Społeczność',
    messages: 'Wiadomości',
    profile: 'Profil',
    messagesAria: (unread, requests) => {
      const parts: string[] = [];
      if (unread > 0) parts.push(`${unread} nieprzeczytanych wiadomości`);
      if (requests > 0) parts.push(`${requests} oczekujących zaproszeń do znajomych`);
      return parts.length > 0 ? `Wiadomości, ${parts.join(' oraz ')}` : 'Wiadomości';
    },
  },
};

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  unreadMessagesCount,
  pendingRequestsCount,
}) => {
  const { locale } = useLanguage();
  const l = LABELS[locale];
  const badgeTotal = unreadMessagesCount + pendingRequestsCount;

  const tabs: Array<{
    id: MainTab;
    label: string;
    ariaLabel: string;
    icon: React.FC<{ className?: string; 'aria-hidden'?: boolean }>;
    badge?: number;
  }> = [
    { id: 'home', label: l.home, ariaLabel: l.home, icon: Home },
    { id: 'community', label: l.community, ariaLabel: l.community, icon: Users },
    {
      id: 'messages',
      label: l.messages,
      ariaLabel: l.messagesAria(unreadMessagesCount, pendingRequestsCount),
      icon: MessageCircle,
      badge: badgeTotal > 0 ? badgeTotal : undefined,
    },
    { id: 'profile', label: l.profile, ariaLabel: l.profile, icon: User },
  ];

  return (
    <nav
      aria-label={l.navAria}
      className="fixed bottom-0 inset-x-0 z-30 bg-[#0E1116]/95 backdrop-blur-md border-t border-[#1E2530] pb-safe"
    >
      <div className="max-w-3xl mx-auto grid grid-cols-4 h-16 px-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              aria-label={tab.ariaLabel}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 my-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] ${
                active
                  ? 'text-[#E5A93B] bg-[#161B22]'
                  : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#141921]'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="w-5 h-5" aria-hidden />
                {tab.badge !== undefined && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1.5 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E05252] text-white text-[10px] font-extrabold leading-none flex items-center justify-center tabular-nums ring-2 ring-[#0E1116]"
                  >
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </span>
              <span className="text-[11px] font-semibold leading-none truncate max-w-full px-1">
                {tab.label}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-[#E5A93B]"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
