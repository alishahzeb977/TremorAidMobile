// Authentication Context for TremorAid
import React, { createContext, useContext, useState, useEffect } from 'react';
import { getUserData, storeUserData, clearUserData, isLoggedIn } from '../utils/authUtils';

const AuthContext = createContext({});

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);

  // Check authentication status on app start
  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      setLoading(true);
      const loggedIn = await isLoggedIn();
      if (loggedIn) {
        const userData = await getUserData();
        if (userData) {
          setUser(userData);
          setAuthenticated(true);
        }
      }
    } catch (error) {
      console.error('Error checking auth status:', error);
    } finally {
      setLoading(false);
    }
  };

  const login = async (userData) => {
    try {
      const stored = await storeUserData(userData);
      if (stored) {
        setUser(userData);
        setAuthenticated(true);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error in login:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      const cleared = await clearUserData();
      if (cleared) {
        setUser(null);
        setAuthenticated(false);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error in logout:', error);
      return false;
    }
  };

  const updateUser = async (newUserData) => {
    try {
      const updatedUser = { ...user, ...newUserData };
      const stored = await storeUserData(updatedUser);
      if (stored) {
        setUser(updatedUser);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error updating user:', error);
      return false;
    }
  };

  const value = {
    user,
    authenticated,
    loading,
    login,
    logout,
    updateUser,
    checkAuthStatus
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};