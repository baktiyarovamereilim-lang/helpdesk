import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types/auth.types.js';
import { api } from '../services/api.js';

interface AuthContextType {
  user: User | null;
  role: Role;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loginWithCode: (email: string, code: string) => Promise<void>;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  switchRole: (role: Role) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  role: 'CLIENT',
  token: null,
  isAuthenticated: false,
  isLoading: true,
  loginWithCode: async () => {},
  loginWithPassword: async () => {},
  switchRole: async () => {},
  logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('alias_desk_token'));
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('alias_desk_token');
      if (savedToken) {
        setToken(savedToken);
        try {
          const remoteUser = await api.getMe();
          if (remoteUser) {
            setUser(remoteUser);
          } else {
            localStorage.removeItem('alias_desk_token');
            setToken(null);
            setUser(null);
          }
        } catch {
          localStorage.removeItem('alias_desk_token');
          setToken(null);
          setUser(null);
        }
      } else {
        setUser(null);
        setToken(null);
      }
      setIsLoading(false);
    };

    initAuth();
  }, []);

  const loginWithCode = async (email: string, code: string) => {
    setIsLoading(true);
    try {
      const data = await api.loginWithCode(email, code);
      setUser(data.user);
      setToken(data.token);
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithPassword = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const data = await api.loginWithPassword(email, password);
      setUser(data.user);
      setToken(data.token);
    } finally {
      setIsLoading(false);
    }
  };

  const switchRole = async (newRole: Role) => {
    setIsLoading(true);
    try {
      const data = await api.switchDemoRole(newRole);
      setUser(data.user);
      setToken(data.token);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('alias_desk_token');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || 'CLIENT',
        token,
        isAuthenticated: !!user,
        isLoading,
        loginWithCode,
        loginWithPassword,
        switchRole,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
