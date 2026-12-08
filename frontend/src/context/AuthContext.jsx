import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);
const STORAGE_KEY = 'swiftparcel_auth';

// Read saved auth session from localStorage safely
function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { customer: null, token: null };
    const parsed = JSON.parse(raw);
    if (parsed && parsed.token && parsed.customer) {
      return { customer: parsed.customer, token: parsed.token };
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return { customer: null, token: null };
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadStoredAuth);

  // Save session in state and localStorage
  const login = (customer, token) => {
    const next = { customer, token };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  };

  // Clear session from state and localStorage
  const logout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth({ customer: null, token: null });
  };

  const value = {
    customer: auth.customer,
    token: auth.token,
    role: auth.customer?.role || null,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
