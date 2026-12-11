import React, { useState } from 'react';
import { Download, X, WifiOff, Sparkles, Smartphone, Share } from 'lucide-react';
import { usePWA } from '../hooks/usePWA';

export const PWAInstallPrompt: React.FC = () => {
  const { isInstallable, isInstalled, isOnline, isIOS, promptInstall } = usePWA();
  const [dismissed, setDismissed] = useState(false);

  return (
    <>
      {/* Offline Toast Banner */}
      {!isOnline && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#181510]/95 text-amber-200 font-medium text-xs shadow-xl backdrop-blur-md border border-amber-400/30 flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-300">
          <WifiOff className="w-4 h-4 text-amber-300 flex-shrink-0" />
          <span>You are currently offline. ExpenseFlow is running with offline caching.</span>
        </div>
      )}

      {/* Android / Chrome PWA Floating Install Prompt */}
      {isInstallable && !isInstalled && !dismissed && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-50 max-w-md p-4 rounded-2xl bg-[#12141a]/95 border border-white/[0.1] text-zinc-100 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-6 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center text-emerald-300 flex-shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="font-semibold text-sm text-zinc-100">Install ExpenseFlow App</h4>
                  <span className="px-1.5 py-0.5 text-[10px] font-medium bg-emerald-400/10 text-emerald-300 rounded-md border border-emerald-400/20 flex items-center gap-0.5">
                    <Sparkles className="w-2.5 h-2.5" /> PWA
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Install on your home screen for fast offline access and an app-like experience.
                </p>
              </div>
            </div>
            <button
              onClick={() => setDismissed(true)}
              className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2 pt-3 border-t border-white/[0.06]">
            <button
              onClick={() => setDismissed(true)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              Not now
            </button>
            <button
              onClick={promptInstall}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-emerald-400/90 hover:bg-emerald-300 text-zinc-950 transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" /> Install App
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari Instructions Banner */}
      {isIOS && !isInstalled && !dismissed && (
        <div className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:right-6 z-50 max-w-md p-4 rounded-2xl bg-[#12141a]/95 border border-white/[0.1] text-zinc-100 shadow-2xl backdrop-blur-xl animate-in fade-in slide-in-from-bottom-6 duration-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-400/10 border border-sky-400/20 flex items-center justify-center text-sky-300 flex-shrink-0">
                <Share className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-zinc-100">Install on iPhone / iPad</h4>
                <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
                  Tap the <span className="font-semibold text-sky-300 inline-flex items-center gap-0.5"><Share className="w-3 h-3 inline" /> Share</span> icon in Safari, then select <span className="font-semibold text-emerald-300">"Add to Home Screen"</span>.
                </p>
              </div>
            </div>
            <button
              onClick={() => setDismissed(true)}
              className="p-1 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06] transition-colors"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
