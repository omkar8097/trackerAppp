import { createContext, useContext } from 'react';
import type { SecuritySettings } from '../types';

export interface SecurityContextType {
  securitySettings: SecuritySettings;
  isLocked: boolean;
  isBiometricSupported: boolean;
  verifyPin: (inputPin: string) => boolean;
  unlockWithBiometrics: () => Promise<boolean>;
  updateSecuritySettings: (settings: Partial<SecuritySettings>) => void;
  lockApp: () => void;
  resetSecurityLock: () => void;
}

export const SecurityContext = createContext<SecurityContextType | undefined>(undefined);

export const useSecurity = () => {
  const context = useContext(SecurityContext);
  if (!context) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return context;
};
