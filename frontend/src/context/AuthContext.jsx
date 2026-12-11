import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import { extractList } from "../utils/dataHelpers.js";

const AuthContext = createContext(null);

function deriveInitialDepartment(nextUser, departmentList = []) {
  if (nextUser?.selected_department) return nextUser.selected_department;

  const available = departmentList.length
    ? departmentList
    : extractList(nextUser?.authorized_departments ?? nextUser?.departments, [
        "departments",
        "items",
        "data",
      ]);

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
  const [departments, setDepartments] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState(null);

  const setUser = useCallback((nextUser) => {
    if (!nextUser) {
      setUserState(null);
      setDepartments([]);
      setSelectedDepartment(null);
      return;
    }

    const normalizedUser = {
      ...nextUser,
      role: String(nextUser.role ?? "").toLowerCase(),
    };
    const embedded = extractList(
      normalizedUser.authorized_departments ?? normalizedUser.departments,
      ["departments", "items", "data"],
    );

    setUserState(normalizedUser);
    setDepartments(embedded);
    setSelectedDepartment(deriveInitialDepartment(normalizedUser, embedded));
  }, []);

  const logout = useCallback(() => {
    setUserState(null);
    setDepartments([]);
    setSelectedDepartment(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      authLoading: false,
      departments,
      selectedDepartment,
      setDepartments,
      setSelectedDepartment,
      setUser,
      logout,
    }),
    [user, departments, selectedDepartment, setUser, logout],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
