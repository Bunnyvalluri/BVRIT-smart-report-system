import { createContext, useContext, useEffect, useState } from 'react';
import { auth, googleProvider } from '../config/firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import api from '../services/api';

const AuthContext = createContext(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  // Sync Firebase user → our backend → local state
  const syncUser = async (firebaseUser) => {
    try {
      const token = await firebaseUser.getIdToken();
      localStorage.setItem('authToken', token);

      const res = await api.post('/auth/register', {
        uid:         firebaseUser.uid,
        email:       firebaseUser.email,
        displayName: firebaseUser.displayName || firebaseUser.email.split('@')[0],
        photoURL:    firebaseUser.photoURL || '',
      });

      const dbUser = res.data.user;
      localStorage.setItem('user', JSON.stringify(dbUser));
      setUser(dbUser);
      return dbUser;
    } catch (err) {
      console.error('syncUser error:', err);
      return null;
    }
  };

  // Listen to Firebase auth state changes
  useEffect(() => {
    // ── DEV BYPASS: Enable dummy user ──────────────────
    const dummyUser = {
      uid: 'dev-user-01',
      email: 'admin@institution.edu',
      role: 'admin',
      displayName: 'Development Admin',
      department: 'General'
    };
    
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        await syncUser(firebaseUser);
      } else {
        // In local development, if firebase is not logged in, 
        // we can still provide a bypass user.
        setUser(dummyUser);
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const loginWithEmail = async (email, password) => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return await syncUser(result.user);
    } catch (err) {
      console.warn("Firebase login failed, trying DEV login:", err.message);
      try {
        const res = await api.post('/auth/dev-login', { email, password });
        localStorage.setItem('authToken', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setUser(res.data.user);
        return res.data.user;
      } catch (devErr) {
        throw err; // throw original firebase error if dev login fails
      }
    }
  };

  const registerWithEmail = async (email, password, displayName) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName });
    // Refresh to pick up the display name
    await result.user.reload();
    return await syncUser(result.user);
  };

  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    return await syncUser(result.user);
  };

  const logout = async () => {
    try { await signOut(auth); } catch {}
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      loginWithEmail,
      registerWithEmail,
      loginWithGoogle,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
};
