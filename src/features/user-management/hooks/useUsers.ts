"use client";

import { useCallback, useEffect, useState } from "react";
import type { UserListFilters, UserListResult } from "@/features/user-management/types/user.types";
import { fetchUsers, UserApiError } from "@/features/user-management/services/userApi";

const DEFAULT_FILTERS: UserListFilters = {
  search: "",
  role: "ALL",
  status: "ALL",
  page: 1,
  pageSize: 10,
  sortBy: "fullName",
  sortOrder: "asc",
};

export function useUsers() {
  const [filters, setFilters] = useState<UserListFilters>(DEFAULT_FILTERS);
  const [result, setResult] = useState<UserListResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [requestIndex, setRequestIndex] = useState(0);

  useEffect(() => {
    const abortController = new AbortController();

    fetchUsers(filters, abortController.signal)
      .then(setResult)
      .catch((error: unknown) => {
        if (abortController.signal.aborted) return;
        setErrorMessage(error instanceof UserApiError ? error.message : "Could not load users. Try again.");
      })
      .finally(() => {
        if (!abortController.signal.aborted) setIsLoading(false);
      });

    return () => abortController.abort();
  }, [filters, requestIndex]);

  const updateFilters = useCallback((changes: Partial<UserListFilters>) => {
    setIsLoading(true);
    setErrorMessage(null);
    setFilters((currentFilters) => ({
      ...currentFilters,
      ...changes,
      page: changes.page ?? ("search" in changes || "role" in changes || "status" in changes || "pageSize" in changes ? 1 : currentFilters.page),
    }));
  }, []);

  const refreshUsers = useCallback(() => {
    setIsLoading(true);
    setErrorMessage(null);
    setRequestIndex((currentIndex) => currentIndex + 1);
  }, []);

  return { filters, result, isLoading, errorMessage, updateFilters, refreshUsers };
}
