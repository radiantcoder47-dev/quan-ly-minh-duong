"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useTelegram } from "@/components/layout/TelegramProvider";
import {
  computeLayoutMetrics,
  type LayoutMetrics,
  type LayoutModePreference,
} from "@/lib/layout-metrics";

const MODE_STORAGE_KEY = "md_study_layout_mode";
const SIDEBAR_STORAGE_KEY = "md_study_sidebar_open";

interface ViewportLayoutContextValue {
  isMounted: boolean;
  modePreference: LayoutModePreference;
  setModePreference: (pref: LayoutModePreference) => void;
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  showPixelInspector: boolean;
  setShowPixelInspector: React.Dispatch<React.SetStateAction<boolean>>;
  metrics: LayoutMetrics;
}

const DEFAULT_METRICS = computeLayoutMetrics(390, 844, "auto", false, true);

const ViewportLayoutContext = createContext<ViewportLayoutContextValue>({
  isMounted: false,
  modePreference: "auto",
  setModePreference: () => {},
  sidebarOpen: true,
  setSidebarOpen: () => {},
  toggleSidebar: () => {},
  showPixelInspector: false,
  setShowPixelInspector: () => {},
  metrics: DEFAULT_METRICS,
});

export function ViewportLayoutProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isInTelegram } = useTelegram();
  const [isMounted, setIsMounted] = useState(false);
  const [viewport, setViewport] = useState({ width: 390, height: 844 });
  const [modePreference, setModePreferenceState] =
    useState<LayoutModePreference>("auto");
  const [sidebarOpen, setSidebarOpenState] = useState(true);
  const [showPixelInspector, setShowPixelInspector] = useState(false);

  useEffect(() => {
    try {
      const savedMode = window.localStorage.getItem(MODE_STORAGE_KEY);
      if (
        savedMode === "auto" ||
        savedMode === "pc" ||
        savedMode === "mobile"
      ) {
        setModePreferenceState(savedMode);
      }
      const savedSidebar = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (savedSidebar === "0" || savedSidebar === "false") {
        setSidebarOpenState(false);
      }
    } catch {
      // ignore
    }

    const readViewport = () => {
      const vv = window.visualViewport;
      const width = Math.round(vv?.width ?? window.innerWidth);
      const height = Math.round(vv?.height ?? window.innerHeight);
      setViewport((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height }
      );
    };

    readViewport();
    setIsMounted(true);

    let rafId = 0;
    const handleResize = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(readViewport);
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    window.visualViewport?.addEventListener("resize", handleResize);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("orientationchange", handleResize);
      window.visualViewport?.removeEventListener("resize", handleResize);
    };
  }, []);

  const setModePreference = useCallback((pref: LayoutModePreference) => {
    setModePreferenceState(pref);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, pref);
    } catch {
      // ignore
    }
  }, []);

  const setSidebarOpen = useCallback((open: boolean) => {
    setSidebarOpenState(open);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, open ? "1" : "0");
    } catch {
      // ignore
    }
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarOpenState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const metrics = useMemo(
    () =>
      computeLayoutMetrics(
        viewport.width,
        viewport.height,
        modePreference,
        isInTelegram,
        sidebarOpen
      ),
    [
      viewport.width,
      viewport.height,
      modePreference,
      isInTelegram,
      sidebarOpen,
    ]
  );

  useEffect(() => {
    if (!isMounted) return;
    const root = document.documentElement.style;
    root.setProperty("--app-vw", `${metrics.viewportWidth}px`);
    root.setProperty("--app-vh", `${metrics.viewportHeight}px`);
    root.setProperty("--sidebar-w", `${metrics.sidebarWidth}px`);
    root.setProperty("--topbar-h", `${metrics.topBarHeight}px`);
    root.setProperty("--content-w", `${metrics.contentWidth}px`);
  }, [isMounted, metrics]);

  return (
    <ViewportLayoutContext.Provider
      value={{
        isMounted,
        modePreference,
        setModePreference,
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar,
        showPixelInspector,
        setShowPixelInspector,
        metrics,
      }}
    >
      {children}
    </ViewportLayoutContext.Provider>
  );
}

export function useViewportLayout() {
  return useContext(ViewportLayoutContext);
}
