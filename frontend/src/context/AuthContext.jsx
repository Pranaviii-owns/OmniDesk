import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { auth, isFirebaseConfigured, mapFirebaseError } from '../config/firebase';
import { userService } from '../services';
import { getErrorMessage } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ savedWebsitesCount: 0, organizationsCount: 0 });
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState('');

  const refreshProfile = useCallback(async () => {
    if (!auth?.currentUser) return null;
    try {
      setProfileError('');
      const data = await userService.getMe();
      setProfile(data.user);
      if (data.stats) setStats(data.stats);
      return data.user;
    } catch (err) {
      setProfileError(getErrorMessage(err, 'Could not load your account profile from the server.'));
      return null;
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await refreshProfile();
      } else {
        setProfile(null);
        setStats({ savedWebsitesCount: 0, organizationsCount: 0 });
        setProfileError('');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [refreshProfile]);

  const register = useCallback(async ({ fullName, email, password }) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured. Please add your Firebase Web SDK keys to frontend/.env.'
      );
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: fullName.trim() });
      // Ensure fresh token with displayName
      await cred.user.getIdToken(true);
      const data = await userService.updateMe({ fullName: fullName.trim(), preferredLanguage: 'English' });
      setFirebaseUser(cred.user);
      setProfile(data.user);
      setProfileError('');
      return data.user;
    } catch (err) {
      if (err?.code?.startsWith?.('auth/')) {
        throw new Error(mapFirebaseError(err));
      }
      throw new Error(getErrorMessage(err, 'Registration failed. Please try again.'));
    }
  }, []);

  const login = useCallback(async ({ email, password }) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured. Please add your Firebase Web SDK keys to frontend/.env.'
      );
    }
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setFirebaseUser(cred.user);
      await refreshProfile();
      return cred.user;
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }, [refreshProfile]);

  const resetPassword = useCallback(async (email) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured. Please add your Firebase Web SDK keys to frontend/.env.');
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(mapFirebaseError(err));
    }
  }, []);

  const logout = useCallback(async () => {
    if (auth) {
      await signOut(auth);
    }
    setFirebaseUser(null);
    setProfile(null);
    setProfileError('');
  }, []);

  const value = {
    firebaseUser,
    profile,
    stats,
    loading,
    profileError,
    isAuthenticated: Boolean(firebaseUser),
    isFirebaseConfigured,
    register,
    login,
    resetPassword,
    logout,
    refreshProfile,
    setProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
