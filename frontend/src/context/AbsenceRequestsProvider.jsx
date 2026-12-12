import { useCallback, useMemo, useState } from "react";
import { HOD_ABSENCE_DEMO_REQUESTS } from "../constants/absenceDemoData.js";
import { AbsenceRequestsContext } from "./absenceRequestsContext.js";

export function AbsenceRequestsProvider({ children }) {
  const [requests, setRequests] = useState(HOD_ABSENCE_DEMO_REQUESTS);

  const addRequest = useCallback((request) => {
    setRequests((previous) => [request, ...previous]);
  }, []);

  const updateRequest = useCallback((requestId, updates) => {
    setRequests((previous) => previous.map(
      (request) => request.id === requestId ? { ...request, ...updates } : request,
    ));
  }, []);

  const value = useMemo(
    () => ({ requests, addRequest, updateRequest }),
    [requests, addRequest, updateRequest],
  );

  return (
    <AbsenceRequestsContext.Provider value={value}>
      {children}
    </AbsenceRequestsContext.Provider>
  );
}
