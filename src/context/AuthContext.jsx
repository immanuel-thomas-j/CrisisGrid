import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';

const AuthContext = createContext({});

const DEMO_USER_STORAGE_KEY = 'crisis_grid_demo_user';

const DEMO_USER = {
  id: 'demo-operator-001',
  email: 'demo.operator@crisisgrid.local',
  role: 'authenticated',
  user_metadata: {
    full_name: 'Demo Operator',
    name: 'Demo Operator',
  },
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        localStorage.removeItem(DEMO_USER_STORAGE_KEY);
        setSession(session);
        setUser(session.user);
      } else if (localStorage.getItem(DEMO_USER_STORAGE_KEY) === 'true') {
        setSession(null);
        setUser(DEMO_USER);
      } else {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        localStorage.removeItem(DEMO_USER_STORAGE_KEY);
        setSession(session);
        setUser(session.user);
      } else if (event === 'SIGNED_OUT') {
        localStorage.removeItem(DEMO_USER_STORAGE_KEY);
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const loginAsDemo = () => {
    localStorage.setItem(DEMO_USER_STORAGE_KEY, 'true');
    setSession(null);
    setUser(DEMO_USER);
    setLoading(false);
    setIsAuthModalOpen(false);
  };

  const logOut = async () => {
    localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    setSession(null);
    setUser(null);
    await supabase.auth.signOut();
  };

  const openAuthModal = () => setIsAuthModalOpen(true);
  const closeAuthModal = () => setIsAuthModalOpen(false);

  return (
    <AuthContext.Provider value={{ user, session, loading, loginAsDemo, logOut, isAuthModalOpen, openAuthModal, closeAuthModal }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
