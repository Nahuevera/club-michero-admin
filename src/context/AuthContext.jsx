import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isAuth, setIsAuth]   = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const secret = sessionStorage.getItem('admin_secret');
    setIsAuth(!!secret);
    setLoading(false);
  }, []);

  const login  = (secret) => { sessionStorage.setItem('admin_secret', secret); setIsAuth(true); };
  const logout = ()       => { sessionStorage.removeItem('admin_secret');       setIsAuth(false); };

  return (
    <AuthContext.Provider value={{ isAuth, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
