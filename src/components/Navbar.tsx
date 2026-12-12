import React, { useState } from 'react';
import { Wallet, LogIn, LogOut, Sparkles, RefreshCw, Database, Download, LayoutDashboard, PieChart, BellRing, BellOff, ShieldCheck, Lock, Settings2 } from 'lucide-react';
import { useAuth } from '../context/authHooks';
import { useExpense } from '../context/expenseHooks';
import { usePWA } from '../hooks/usePWA';
import { useSecurity } from '../context/securityHooks';
import { AuthModal } from './auth/AuthModal';
import { SecuritySettingsModal } from './auth/SecuritySettingsModal';
import { formatCurrency } from '../utils/formatters';
import { isNotificationEnabledByUser, toggleNotifications } from '../utils/notifications';

interface Props {
  activeTab: 'dashboard' | 'analytics';
  setActiveTab: (tab: 'dashboard' | 'analytics') => void;
}

export const Navbar: React.FC<Props> = ({ activeTab, setActiveTab }) => {
  const { currentUser, isDemoMode, logoutUser } = useAuth();
  const { summary, resetToDemoData } = useExpense();
  const { isInstallable, isInstalled, promptInstall } = usePWA();
  const { securitySettings, lockApp } = useSecurity();
  
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isSecurityOpen, setIsSecurityOpen] = useState(false);
  const [notifActive, setNotifActive] = useState<boolean>(() => isNotificationEnabledByUser());
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleToggleNotifications = async () => {
    const res = await toggleNotifications();
    setNotifActive(res.isEnabled);
    setToastMessage(res.message);
    setTimeout(() => setToastMessage(null), 4000);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#0a0b0e]/80 backdrop-blur-xl border-b border-white/[0.06] px-4 lg:px-8 py-3 transition-all">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          
          {/* Logo & Navigation Tabs */}
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-400/25 via-teal-400/15 to-sky-400/20 p-[1px] shadow-sm flex items-center justify-center">
                <div className="w-full h-full bg-[#12141a] rounded-[15px] flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-emerald-300/90" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-semibold text-lg text-zinc-100 tracking-tight">ExpenseFlow</h1>
                  {isDemoMode ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-400/10 border border-amber-400/20 text-amber-300/90 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" /> Offline Mode
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-400/10 border border-emerald-400/20 text-emerald-300/90 flex items-center gap-1">
                      <Database className="w-3 h-3" /> Firebase Live
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 hidden sm:block">Firebase Auth & Realtime Cloud Firestore Expense Tracker</p>
              </div>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center gap-1 p-1 bg-[#12141a]/90 rounded-xl border border-white/[0.07] text-xs">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'dashboard'
                    ? 'bg-white/[0.09] text-zinc-100 border border-white/[0.08] shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> Dashboard
              </button>
              <button
                onClick={() => setActiveTab('analytics')}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all flex items-center gap-1.5 ${
                  activeTab === 'analytics'
                    ? 'bg-white/[0.09] text-zinc-100 border border-white/[0.08] shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <PieChart className="w-3.5 h-3.5" /> Analytics
              </button>
            </nav>
          </div>

          {/* Center Summary Quick Badge */}
          <div className="hidden lg:flex items-center gap-6 px-4 py-1.5 rounded-2xl bg-[#12141a]/75 border border-white/[0.07]">
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400">Balance:</span>
              <span className={`text-sm font-semibold ${summary.netBalance >= 0 ? 'text-emerald-300/90' : 'text-rose-300/90'}`}>
                {formatCurrency(summary.netBalance)}
              </span>
            </div>
            <div className="w-px h-4 bg-white/[0.08]" />
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400">Income:</span>
              <span className="text-sm font-semibold text-emerald-300/90">+{formatCurrency(summary.monthlyIncome)}</span>
            </div>
            <div className="w-px h-4 bg-white/[0.08]" />
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-400">Expense:</span>
              <span className="text-sm font-semibold text-rose-300/90">-{formatCurrency(summary.monthlyExpense)}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            
            {/* Passcode Security & Lock Button */}
            <div className="flex items-center gap-1">
              <button
                onClick={() => {
                  if (securitySettings.isLockEnabled && securitySettings.pin) {
                    lockApp();
                  } else {
                    setIsSecurityOpen(true);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setIsSecurityOpen(true);
                }}
                className={`p-2 rounded-xl text-xs font-medium border transition-all flex items-center gap-1.5 ${
                  securitySettings.isLockEnabled
                    ? 'bg-emerald-400/10 border-emerald-400/25 text-emerald-300/90'
                    : 'bg-[#12141a] border-white/[0.07] text-zinc-400 hover:text-zinc-100 hover:border-white/[0.12]'
                }`}
                title={securitySettings.isLockEnabled ? 'Lock App Now' : 'Configure Passcode Lock'}
              >
                {securitySettings.isLockEnabled ? (
                  <Lock className="w-4 h-4 text-emerald-300/90" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-zinc-400" />
                )}
                <span className="hidden sm:inline">
                  {securitySettings.isLockEnabled ? 'Lock' : 'App Lock'}
                </span>
              </button>

              {securitySettings.isLockEnabled && (
                <button
                  onClick={() => setIsSecurityOpen(true)}
                  className="p-2 rounded-xl text-xs font-medium border bg-[#12141a] border-white/[0.07] text-zinc-400 hover:text-zinc-100 hover:border-white/[0.12] transition-all"
                  title="Security & PIN Settings"
                >
                  <Settings2 className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Mobile / PWA Notification Bell Toggle */}
            <button
              onClick={handleToggleNotifications}
              className={`p-2 rounded-xl text-xs font-medium border transition-all flex items-center gap-1.5 ${
                notifActive
                  ? 'bg-emerald-400/10 border-emerald-400/25 text-emerald-300/90'
                  : 'bg-[#12141a] border-white/[0.07] text-zinc-400 hover:text-zinc-100 hover:border-white/[0.12]'
              }`}
              title={notifActive ? 'Tap to Turn OFF Notifications & Reminders' : 'Tap to Turn ON Mobile Notifications & Daily 9 PM Reminders'}
            >
              {notifActive ? (
                <BellRing className="w-4 h-4 text-emerald-300/90" />
              ) : (
                <BellOff className="w-4 h-4 text-zinc-400" />
              )}
              <span className="hidden sm:inline">
                {notifActive ? 'Alerts ON' : 'Alerts OFF'}
              </span>
            </button>

            {isInstallable && !isInstalled && (
              <button
                onClick={promptInstall}
                title="Install ExpenseFlow App"
                className="px-3 py-1.5 rounded-xl bg-emerald-400/10 border border-emerald-400/25 text-xs font-medium text-emerald-300/90 hover:bg-emerald-400/15 transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Install App</span>
              </button>
            )}

            {isDemoMode && (
              <button
                onClick={resetToDemoData}
                title="Reset sample offline data"
                className="px-3 py-1.5 rounded-xl bg-[#12141a] border border-white/[0.07] text-xs font-medium text-zinc-300 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Reset Sample Data</span>
              </button>
            )}

            {currentUser ? (
              <div className="flex items-center gap-2 pl-2 border-l border-white/[0.08]">
                <div className="w-8 h-8 rounded-xl bg-emerald-400/15 text-emerald-300 border border-emerald-400/25 flex items-center justify-center font-semibold text-xs">
                  {currentUser.email ? currentUser.email[0].toUpperCase() : 'U'}
                </div>
                <div className="hidden md:block text-left text-xs">
                  <p className="font-medium text-zinc-200 truncate max-w-[120px]">{currentUser.email}</p>
                  <p className="text-[10px] text-emerald-300/80 font-mono">Authenticated</p>
                </div>
                <button
                  onClick={logoutUser}
                  className="p-2 rounded-xl text-zinc-400 hover:text-rose-300 hover:bg-rose-400/10 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsAuthOpen(true)}
                className="px-4 py-2 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <LogIn className="w-4 h-4" /> Sign In with Firebase
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Notification Toast Alert Banner */}
      {toastMessage && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-2xl bg-[#14171f]/95 border border-emerald-400/25 text-emerald-200 text-xs shadow-2xl backdrop-blur-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-4 duration-200">
          <BellRing className="w-4 h-4 text-emerald-300 flex-shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modals */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <SecuritySettingsModal isOpen={isSecurityOpen} onClose={() => setIsSecurityOpen(false)} />
    </>
  );
};
