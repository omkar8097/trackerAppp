import React, { useState, useEffect, useCallback } from 'react';
import { Lock, Fingerprint, Delete, ShieldAlert, RotateCcw } from 'lucide-react';
import { useSecurity } from '../../context/securityHooks';

export const PasscodeLockModal: React.FC = () => {
  const { isLocked } = useSecurity();
  if (!isLocked) return null;
  return <PasscodeLockContent />;
};

const PasscodeLockContent: React.FC = () => {
  const { securitySettings, verifyPin, unlockWithBiometrics, resetSecurityLock } = useSecurity();
  const [pinInput, setPinInput] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);

  const triggerError = useCallback(() => {
    setIsShaking(true);
    setErrorMsg('Incorrect PIN. Please try again.');
    setPinInput('');
    setTimeout(() => setIsShaking(false), 500);
  }, []);

  const handlePressDigit = useCallback(
    (digit: string) => {
      if (pinInput.length < 4) {
        const nextPin = pinInput + digit;
        setPinInput(nextPin);
        setErrorMsg(null);

        if (nextPin.length === 4) {
          setTimeout(() => {
            const success = verifyPin(nextPin);
            if (!success) {
              triggerError();
            }
          }, 150);
        }
      }
    },
    [pinInput, verifyPin, triggerError]
  );

  const handleDeleteDigit = useCallback(() => {
    setPinInput((prev) => prev.slice(0, -1));
    setErrorMsg(null);
  }, []);

  // Handle Physical Keyboard Numbers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handlePressDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleDeleteDigit();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handlePressDigit, handleDeleteDigit]);

  const handleBiometricClick = async () => {
    const success = await unlockWithBiometrics();
    if (!success) {
      setErrorMsg('Biometric authentication failed.');
    }
  };

  const handleConfirmResetLock = () => {
    resetSecurityLock();
    setShowConfirmReset(false);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0a0b0e] text-zinc-100 flex flex-col items-center justify-center p-4 selection:bg-emerald-300/25 animate-in fade-in duration-200">
      <div className="w-full max-w-sm flex flex-col items-center space-y-6 text-center">
        
        {/* App Logo & Header */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-emerald-400/25 via-teal-400/15 to-sky-400/20 p-[1px] shadow-sm flex items-center justify-center">
            <div className="w-full h-full bg-[#12141a] rounded-[23px] flex items-center justify-center">
              <Lock className="w-7 h-7 text-emerald-300/90" />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-center gap-2">
              <h2 className="text-xl font-semibold text-zinc-100 tracking-tight">ExpenseFlow Security</h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-400/10 border border-emerald-400/20 text-emerald-300/90">
                Locked
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-1">Enter your 4-digit PIN to access your tracker</p>
          </div>
        </div>

        {/* PIN 4-Dot Display */}
        <div className={`flex items-center gap-4 py-4 ${isShaking ? 'animate-bounce text-rose-400' : ''}`}>
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pinInput.length > index;
            return (
              <div
                key={index}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-200 ${
                  isFilled
                    ? 'bg-emerald-300 shadow-sm scale-110'
                    : 'border-2 border-zinc-700 bg-[#12141a]'
                }`}
              />
            );
          })}
        </div>

        {/* Error Message */}
        {errorMsg && (
          <div className="flex items-center gap-1.5 text-xs text-rose-300 bg-rose-400/10 border border-rose-400/20 px-3 py-1.5 rounded-xl animate-in fade-in duration-150">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Numeric Keypad Grid */}
        <div className="grid grid-cols-3 gap-4 w-full max-w-[280px] pt-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              onClick={() => handlePressDigit(num)}
              className="w-16 h-16 rounded-full bg-[#12141a] border border-white/[0.08] hover:bg-white/[0.06] active:scale-95 text-xl font-semibold text-zinc-100 transition-all mx-auto flex items-center justify-center shadow-sm"
            >
              {num}
            </button>
          ))}

          {/* Biometric Button */}
          {securitySettings.isBiometricEnabled ? (
            <button
              onClick={handleBiometricClick}
              className="w-16 h-16 rounded-full bg-[#12141a]/80 border border-emerald-400/25 text-emerald-300 hover:bg-emerald-400/15 active:scale-95 transition-all mx-auto flex items-center justify-center shadow-sm"
              title="Unlock with Biometrics (Fingerprint / Face ID)"
            >
              <Fingerprint className="w-7 h-7" />
            </button>
          ) : (
            <div className="w-16 h-16" />
          )}

          {/* Zero Button */}
          <button
            onClick={() => handlePressDigit('0')}
            className="w-16 h-16 rounded-full bg-[#12141a] border border-white/[0.08] hover:bg-white/[0.06] active:scale-95 text-xl font-semibold text-zinc-100 transition-all mx-auto flex items-center justify-center shadow-sm"
          >
            0
          </button>

          {/* Backspace Delete Button */}
          <button
            onClick={handleDeleteDigit}
            disabled={!pinInput.length}
            className="w-16 h-16 rounded-full bg-[#12141a]/70 border border-white/[0.07] hover:bg-white/[0.06] active:scale-95 text-zinc-400 hover:text-zinc-100 transition-all mx-auto flex items-center justify-center disabled:opacity-30"
            title="Delete digit"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        {/* Forgot PIN / Emergency Reset Lock */}
        <div className="pt-4 border-t border-white/[0.06] w-full max-w-[280px]">
          {!showConfirmReset ? (
            <button
              type="button"
              onClick={() => setShowConfirmReset(true)}
              className="text-xs font-medium text-rose-300/90 hover:text-rose-200 transition-colors py-1 flex items-center justify-center gap-1.5 mx-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Forgot PIN? Reset Lock
            </button>
          ) : (
            <div className="p-3 rounded-2xl bg-rose-400/10 border border-rose-400/25 space-y-2 animate-in fade-in duration-150">
              <p className="text-[11px] text-rose-200 font-medium">Clear 4-digit PIN & unlock ExpenseFlow?</p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmReset(false)}
                  className="px-3 py-1 rounded-xl text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-[#12141a] border border-white/[0.08]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmResetLock}
                  className="px-3 py-1 rounded-xl text-xs font-semibold text-zinc-950 bg-rose-400/90 hover:bg-rose-300 shadow-sm"
                >
                  Yes, Unlock & Reset PIN
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};
