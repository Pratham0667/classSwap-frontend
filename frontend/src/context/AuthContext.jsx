import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getCurrentUser, logoutSession } from "../services/authService.js";
import { getAuthorizedDepartments } from "../services/departmentService.js";
import { extractList } from "../utils/dataHelpers.js";

const AuthContext = createContext(null);

function deriveInitialDepartment(nextUser, deptList = []) {
  const fromUser = extractList(nextUser?.authorized_departments ?? nextUser?.departments, ["departments", "items", "data"]);
  const available = deptList.length ? deptList : fromUser;

  if (nextUser?.selected_department) return nextUser.selected_department;
  if (available.length === 1) return available[0];
  if (nextUser?.department_id || nextUser?.department_name || nextUser?.department) {
    return {
      id: nextUser.department_id ?? nextUser.department_name ?? nextUser.department,
      name: nextUser.department_name ?? nextUser.department ?? "Assigned Department",
    };
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState(null);

  const syncDepartments = useCallback(async (activeUser) => {
    if (!activeUser) {
      setDepartments([]);
      setSelectedDepartment(null);
      return [];
    }

    const embedded = extractList(activeUser.authorized_departments ?? activeUser.departments, ["departments", "items", "data"]);
    if (embedded.length) {
      setDepartments(embedded);
      setSelectedDepartment((prev) => prev ?? deriveInitialDepartment(activeUser, embedded));
      return embedded;
    }

    try {
      const data = await getAuthorizedDepartments();
      const list = extractList(data, ["departments", "items", "data"]);
      setDepartments(list);
      setSelectedDepartment((prev) => prev ?? deriveInitialDepartment(activeUser, list));
      return list;
    } catch {
      setSelectedDepartment((prev) => prev ?? deriveInitialDepartment(activeUser, []));
      return [];
    }
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((data) => {
        if (!active || !data) return;
        const resolvedUser = data.user ?? data;
        if (resolvedUser?.role) {
          setUserState(resolvedUser);
          syncDepartments(resolvedUser);
        }
      })
      .catch(() => {
        // No active cookie session or backend offline; stay unauthenticated.
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [syncDepartments]);

  const setUser = useCallback(
    (nextUser) => {
      setUserState(nextUser);
      if (!nextUser) {
        setDepartments([]);
        setSelectedDepartment(null);
      } else {
        const embedded = extractList(nextUser.authorized_departments ?? nextUser.departments, ["departments", "items", "data"]);
        setDepartments(embedded);
        setSelectedDepartment(deriveInitialDepartment(nextUser, embedded));
      }
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await logoutSession();
    } catch {
      // Clear local state even if backend logout endpoint is unavailable.
    }
    setUserState(null);
    setDepartments([]);
    setSelectedDepartment(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      authLoading,
      departments,
      selectedDepartment,
      setDepartments,
      setSelectedDepartment,
      syncDepartments,
      setUser,
      logout,
    }),
    [user, authLoading, departments, selectedDepartment, syncDepartments, setUser, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
