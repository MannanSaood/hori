/* eslint-disable react-refresh/only-export-components */
import PropTypes from 'prop-types';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../../firebase/client';

const AdminAuthContext = createContext(undefined);

export const AdminAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      error,
      async signInWithGoogle() {
        try {
          setError(null);
          googleAuthProvider.setCustomParameters({ prompt: 'select_account' });
          await signInWithPopup(auth, googleAuthProvider);
        } catch (signInError) {
          console.error('Failed to sign in with Google', signInError);
          setError(signInError);
        }
      },
      async signOutUser() {
        try {
          await signOut(auth);
        } catch (signOutError) {
          console.error('Failed to sign out', signOutError);
          setError(signOutError);
        }
      },
    }),
    [error, loading, user],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
};

AdminAuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export const useAdminAuth = () => {
  const context = useContext(AdminAuthContext);
  if (context === undefined) {
    throw new Error('useAdminAuth must be used within an AdminAuthProvider');
  }
  return context;
};


