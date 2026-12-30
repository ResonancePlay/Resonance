import React from 'react';
import { Download, Smartphone } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { StandalonePage } from './StandalonePage';

interface InstallModalProps {
  open: boolean;
  isInstallable: boolean;
  isIOS: boolean;
  onClose: () => void;
  onInstall: () => Promise<boolean>;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  open,
  isInstallable,
  isIOS,
  onClose,
  onInstall,
}) => {
  const { t } = useLanguage();
  if (!open) return null;

  const handleInstallClick = async () => {
    const installed = await onInstall();
    if (installed) onClose();
  };

  return (
    <StandalonePage
      title={t.installModalTitle}
      subtitle={t.installModalSubtitle}
      icon={
        <img
          src="/pwa-192x192.png"
          alt="Resonance"
          className="w-11 h-11 rounded-xl border border-[#262F3B]"
        />
      }
      onBack={onClose}
      maxWidthClass="max-w-lg"
    >
      <div className="rounded-2xl bg-[#161B22] border border-[#262F3B] p-6 space-y-5">
        <p className="text-sm text-[#CBD5E1] leading-relaxed">
          {t.installModalBody}
        </p>

        {isInstallable ? (
          <button
            type="button"
            onClick={handleInstallClick}
            className="w-full min-h-[48px] rounded-xl bg-[#E5A93B] text-[#11151B] font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#EEB651] active:scale-[0.98] transition-all"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {t.installNowBtn}
          </button>
        ) : isIOS ? (
          <div className="rounded-xl bg-[#11151B] border border-[#262F3B] p-4 space-y-2.5 text-sm text-[#CBD5E1]">
            <div className="font-semibold text-[#F1F5F9]">{t.installIosTitle}</div>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#94A3B8]">
              <li>Safari → <span className="text-[#F1F5F9] font-medium">Share</span></li>
              <li><span className="text-[#F1F5F9] font-medium">Add to Home Screen</span></li>
              <li><span className="text-[#F1F5F9] font-medium">Add</span> — Resonance</li>
            </ol>
          </div>
        ) : (
          <div className="rounded-xl bg-[#11151B] border border-[#262F3B] p-4 space-y-2.5 text-sm text-[#CBD5E1]">
            <div className="flex items-center gap-2 font-semibold text-[#F1F5F9]">
              <Smartphone className="w-4 h-4 text-[#E5A93B]" aria-hidden="true" />
              {t.installAndroidTitle}
            </div>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-[#94A3B8]">
              <li>Chrome → <span className="text-[#F1F5F9] font-medium">⋮</span></li>
              <li><span className="text-[#F1F5F9] font-medium">Install app / Add to Home screen</span></li>
              <li><span className="text-[#F1F5F9] font-medium">Resonance</span></li>
            </ol>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-xl bg-[#11151B] border border-[#2C3746] text-sm font-semibold text-[#CBD5E1] hover:text-[#F1F5F9] hover:bg-[#1E2530] transition-colors"
        >
          {t.close}
        </button>
      </div>
    </StandalonePage>
  );
};
