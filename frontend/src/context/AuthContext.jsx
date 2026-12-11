import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  // Replace this local placeholder with the agreed backend authentication flow.
  const [user, setUser] = useState(null);
  const value = useMemo(() => ({
    user,
    isAuthenticated: Boolean(user),
    setUser,
    logout: () => setUser(null),
  }), [user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
