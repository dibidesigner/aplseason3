"use client";

import { Toaster, toast } from "sonner";

export function ToastProvider() {
  return <Toaster closeButton position="bottom-right" />;
}

export const showToast = toast;
