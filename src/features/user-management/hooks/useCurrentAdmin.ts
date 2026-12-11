"use client";

import { useEffect, useState } from "react";
import type { User } from "@/features/user-management/types/user.types";

export function useCurrentAdmin() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  useEffect(() => { fetch("/api/auth/session", { cache: "no-store" }).then((response) => response.json()).then((result: { success: boolean; user?: User }) => { if (result.success && result.user) setCurrentUser(result.user); }).catch(() => undefined); }, []);
  return { currentUser };
}
