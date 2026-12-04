"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

const STORAGE_KEY = "md_study_student_pin";

interface AuthContextValue {
  isStudent: boolean;
  isChecking: boolean;
  studentPin: string | null;
  unlockWithPin: (pin: string) => Promise<{ ok: boolean; message?: string }>;
  lock: () => void;
  authHeaders: () => Record<string, string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [studentPin, setStudentPin] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  const verifyPinOnServer = useCallback(async (pin: string) => {
    const res = await fetch("/api/auth/verify-pin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { valid?: boolean };
    return Boolean(data.valid);
  }, []);

  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const valid = await verifyPinOnServer(saved);
          if (active && valid) {
            setStudentPin(saved);
          } else if (active) {
            window.localStorage.removeItem(STORAGE_KEY);
          }
        }
      } catch {
        // Bỏ qua lỗi đọc localStorage nếu bị chặn
      } finally {
        if (active) setIsChecking(false);
      }
    }
    restoreSession();
    return () => {
      active = false;
    };
  }, [verifyPinOnServer]);

  const unlockWithPin = useCallback(
    async (pin: string) => {
      const trimmed = pin.trim();
      if (!trimmed) {
        return { ok: false, message: "Vui lòng nhập mã PIN học sinh." };
      }
      try {
        const valid = await verifyPinOnServer(trimmed);
        if (!valid) {
          return {
            ok: false,
            message: "Mã PIN không đúng. Chế độ Gia đình vẫn được giữ nguyên.",
          };
        }
        setStudentPin(trimmed);
        window.localStorage.setItem(STORAGE_KEY, trimmed);
        return { ok: true };
      } catch {
        return {
          ok: false,
          message: "Không thể kết nối máy chủ để kiểm tra PIN.",
        };
      }
    },
    [verifyPinOnServer]
  );

  const lock = useCallback(() => {
    setStudentPin(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

  const authHeaders = useCallback((): Record<string, string> => {
    if (!studentPin) return {};
    return { "x-student-pin": studentPin };
  }, [studentPin]);

  return (
    <AuthContext.Provider
      value={{
        isStudent: Boolean(studentPin),
        isChecking,
        studentPin,
        unlockWithPin,
        lock,
        authHeaders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth phải được dùng bên trong AuthProvider");
  }
  return ctx;
}
