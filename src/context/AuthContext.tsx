import React, { useEffect, useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  signInWithPopup,
} from 'firebase/auth';
import type { User } from 'firebase/auth';
import { firebaseAuth, firebaseGoogleProvider } from '../firebase/firebase';
import { getStoredFirebaseConfig } from '../firebase/config';
import type { FirebaseConfigState } from '../types';
import { AuthContext } from './authHooks';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [configState] = useState<FirebaseConfigState>(getStoredFirebaseConfig());
  const [loading, setLoading] = useState(() => Boolean(configState.isConfigured && firebaseAuth));
  const [isDemoMode, setIsDemoMode] = useState<boolean>(!configState.isConfigured);

  useEffect(() => {
    if (!configState.isConfigured || !firebaseAuth) {
      return;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, (user) => {
      setCurrentUser(user);
      if (user) {
        setIsDemoMode(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [configState.isConfigured]);

  const loginWithEmail = async (email: string, pass: string) => {
    if (!firebaseAuth) throw new Error('Firebase Auth is not configured.');
    await signInWithEmailAndPassword(firebaseAuth, email, pass);
    setIsDemoMode(false);
  };

  const registerWithEmail = async (email: string, pass: string) => {
    if (!firebaseAuth) throw new Error('Firebase Auth is not configured.');
    await createUserWithEmailAndPassword(firebaseAuth, email, pass);
    setIsDemoMode(false);
  };

  const loginWithGoogle = async () => {
    if (!firebaseAuth || !firebaseGoogleProvider) {
      throw new Error('Firebase Google Auth is not configured.');
    }
    await signInWithPopup(firebaseAuth, firebaseGoogleProvider);
    setIsDemoMode(false);
  };

  const logoutUser = async () => {
    if (firebaseAuth && currentUser) {
      await signOut(firebaseAuth);
    }
    setCurrentUser(null);
    setIsDemoMode(true);
  };

  const enableDemoMode = () => {
    setIsDemoMode(true);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        isDemoMode,
        configState,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        logoutUser,
        enableDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
