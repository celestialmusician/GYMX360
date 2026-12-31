import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { getSession } from '@/services/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export const HOME = { admin: '/admin', trainer: '/trainer', member: '/member' };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(getSession);
  const signIn = useCallback((session) => {
    localStorage.setItem('gx.session', JSON.stringify(session));
    setUser(session);
  }, []);
  const signOut = useCallback(() => {
    localStorage.removeItem('gx.session');
    setUser(null);
  }, []);
  const value = useMemo(() => ({ user, signIn, signOut }), [user, signIn, signOut]);
  return <Ctx value={value}>{children}</Ctx>;
}
