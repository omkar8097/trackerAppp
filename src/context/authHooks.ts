import { createContext, useContext } from 'react';
import type { User } from 'firebase/auth';
import type { FirebaseConfigState } from '../types';

export interface AuthContextType {
  currentUser: User | null;
  loading: boolean;
  isDemoMode: boolean;
  configState: FirebaseConfigState;
  loginWithEmail: (e: string, p: string) => Promise<void>;
  registerWithEmail: (e: string, p: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logoutUser: () => Promise<void>;
  enableDemoMode: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
