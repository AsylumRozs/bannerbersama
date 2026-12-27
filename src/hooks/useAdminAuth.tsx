import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleProvider,
} from '@/src/lib/firebase';
import type { AdminUserProfile } from '@/src/types';

interface AdminAuthContextValue {
  user: AdminUserProfile | null;
  isAuthenticated: boolean;
  authReady: boolean;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

async function verifyIsAdminUser(fbUser: User): Promise<boolean> {
  if (!fbUser.emailVerified) {
    return false;
  }
  const email = fbUser.email?.trim().toLowerCase() ?? '';
  if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  try {
    const adminDoc = await getDoc(doc(db, 'admins', fbUser.uid));
    return adminDoc.exists();
  } catch {
    return false;
  }
}

function toProfile(fbUser: User): AdminUserProfile {
  return {
    uid: fbUser.uid,
    displayName: fbUser.displayName || 'Administrator',
    email: fbUser.email || '',
    role: 'organizer',
  };
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      const allowed = await verifyIsAdminUser(fbUser);
      if (!allowed) {
        setUser(null);
        setAuthReady(true);
        await firebaseSignOut(auth).catch(() => undefined);
        return;
      }

      setUser(toProfile(fbUser));
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      const fbUser = credential.user;

      if (!fbUser.emailVerified) {
        await firebaseSignOut(auth).catch(() => undefined);
        return {
          ok: false,
          error: 'Email pada akun Google ini belum terverifikasi.',
        };
      }

      const allowed = await verifyIsAdminUser(fbUser);
      if (!allowed) {
        await firebaseSignOut(auth).catch(() => undefined);
        return {
          ok: false,
          error: `Akun ${fbUser.email ?? ''} tidak terdaftar sebagai administrator #BannerBersama.`,
        };
      }

      setUser(toProfile(fbUser));
      return { ok: true };
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return {
          ok: false,
          error: 'Login Google dibatalkan. Silakan coba lagi.',
        };
      }
      if (code === 'auth/popup-blocked') {
        return {
          ok: false,
          error: 'Jendela login Google diblokir oleh browser. Izinkan pop-up lalu coba kembali.',
        };
      }
      return {
        ok: false,
        error: 'Gagal masuk dengan Google. Silakan periksa koneksi lalu coba lagi.',
      };
    }
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth).catch(() => undefined);
    setUser(null);
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authReady,
        signInWithGoogle,
        signOut,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider');
  }
  return ctx;
}
