"use client";

import React, { useEffect } from "react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export default function ToastNotification({
  show,
  message,
  type = "success",
  toast,
  onClose,
}) {
  const isVisible = Boolean(show || toast);
  const displayMessage = toast?.message || message;
  const displayType = toast?.type || type;

  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        onClose?.();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isVisible, toast?.id, displayMessage, onClose]);

  if (!isVisible) return null;

  const isSuccess = displayType === "success";

  return (
    <div className="fixed top-5 right-5 z-[9999999] flex min-w-[240px] animate-bounce items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 text-xs font-medium shadow-xl transition-all">
      <div className="flex items-center gap-2">
        {isSuccess ? (
          <CheckCircle2 size={16} className="shrink-0 text-emerald-500" />
        ) : (
          <AlertCircle size={16} className="shrink-0 text-red-500" />
        )}
        <span className="text-gray-700">{displayMessage}</span>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="shrink-0 cursor-pointer rounded-md p-0.5 text-gray-400 hover:text-gray-600"
      >
        <X size={14} />
      </button>
    </div>
  );
}
