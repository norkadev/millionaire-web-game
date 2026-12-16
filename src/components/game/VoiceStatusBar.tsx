import React from 'react';
import { Loader2, Mic, Volume2 } from 'lucide-react';
import type { VoiceStatus } from '../../hooks/useVoiceInterviewer';
import type { AnswerPhase, Language } from '../../game/types';
import { getMessages } from '../../i18n/messages';

interface VoiceStatusBarProps {
  voiceEnabled: boolean;
  voiceStatus: VoiceStatus;
  answerPhase: AnswerPhase;
  lastTranscript: string;
  voiceNotice: string | null;
  language: Language;
  onToggleManualListen?: () => void;
  onReplayQuestion?: () => void;
}

export const VoiceStatusBar: React.FC<VoiceStatusBarProps> = ({
  voiceEnabled,
  voiceStatus,
  answerPhase,
  lastTranscript,
  voiceNotice,
  language,
  onToggleManualListen,
  onReplayQuestion,
}) => {
  const msg = getMessages(language).voice;

  if (!voiceEnabled) {
    if (!voiceNotice) return null;
    return (
      <div
        data-testid="voice-notice-banner"
        role="status"
        className="rounded-md border border-amber-600/30 bg-amber-50/75 px-3.5 py-2 text-xs font-medium text-amber-900 dark:border-amber-400/30 dark:bg-[#0c1a30]/90 dark:text-amber-200"
      >
        {voiceNotice}
      </div>
    );
  }

  const statusLabel =
    voiceStatus === 'listening'
      ? msg.listening
      : voiceStatus === 'loading'
        ? msg.loading
        : voiceStatus === 'speaking'
          ? msg.speaking
          : msg.ready;

  return (
    <div
      data-testid="voice-status-bar"
      data-voice-status={voiceStatus}
      className={`rounded-md border px-3.5 py-2.5 text-xs transition-colors ${
        voiceStatus === 'listening'
          ? 'border-emerald-500/50 bg-emerald-50/90 text-emerald-950 dark:border-emerald-400/45 dark:bg-emerald-950/35 dark:text-emerald-100'
          : 'border-amber-600/30 bg-amber-50/75 text-slate-800 dark:border-amber-400/30 dark:bg-[#0c1a30]/90 dark:text-slate-200'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {voiceStatus === 'listening' ? (
            <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
              <span
                className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/55 dark:bg-emerald-400/50"
                aria-hidden="true"
              />
              <span className="relative inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950">
                <Mic className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </span>
          ) : voiceStatus === 'loading' ? (
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
          ) : voiceStatus === 'speaking' ? (
            <Volume2
              className="h-4 w-4 shrink-0 animate-pulse text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
          ) : (
            <Mic className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
          )}

          <span className="min-w-0 truncate font-medium">{statusLabel}</span>

          {lastTranscript && (
            <span className="hidden max-w-[160px] truncate font-mono text-[11px] text-slate-600 md:inline dark:text-slate-300">
              “{lastTranscript}”
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {answerPhase === 'idle' && onToggleManualListen && (
            <button
              type="button"
              onClick={onToggleManualListen}
              className={`inline-flex h-7 items-center gap-1.5 rounded-sm border px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
                voiceStatus === 'listening'
                  ? 'border-emerald-700/40 bg-emerald-600 text-white hover:bg-emerald-500 dark:border-emerald-400/50 dark:bg-emerald-400 dark:text-slate-950'
                  : 'border-slate-900/18 bg-white text-slate-800 hover:border-amber-600 dark:border-white/18 dark:bg-[#091426] dark:text-slate-100 dark:hover:border-amber-400'
              }`}
            >
              <Mic className="h-3 w-3" aria-hidden="true" />
              <span>{voiceStatus === 'listening' ? msg.stop : msg.answer}</span>
            </button>
          )}

          {answerPhase === 'idle' && onReplayQuestion && (
            <button
              type="button"
              onClick={onReplayQuestion}
              className="inline-flex h-7 items-center gap-1 rounded-sm border border-slate-900/18 bg-white px-2 text-[11px] font-semibold text-slate-700 transition-colors hover:border-amber-600 hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:border-white/18 dark:bg-[#091426] dark:text-slate-200 dark:hover:border-amber-400 dark:hover:text-amber-300"
            >
              <Volume2 className="h-3 w-3" aria-hidden="true" />
              <span>{msg.replay}</span>
            </button>
          )}
        </div>
      </div>

      {voiceNotice && (
        <p className="mt-1.5 text-[11px] font-medium text-amber-900 dark:text-amber-200" role="status">
          {voiceNotice}
        </p>
      )}
    </div>
  );
};
