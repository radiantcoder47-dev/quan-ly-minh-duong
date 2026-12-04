"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface TelegramWebAppInstance {
  initData?: string;
  platform?: string;
  ready: () => void;
  expand: () => void;
  openLink?: (url: string) => void;
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

interface TelegramContextValue {
  isInTelegram: boolean;
  openExternalUrl: (url: string) => void;
}

const TelegramContext = createContext<TelegramContextValue>({
  isInTelegram: false,
  openExternalUrl: (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  },
});

export function TelegramProvider({ children }: { children: React.ReactNode }) {
  const [isInTelegram, setIsInTelegram] = useState(false);

  useEffect(() => {
    const tg = window.Telegram?.WebApp;
    if (tg) {
      tg.ready();
      tg.expand();
      if (tg.initData || (tg.platform && tg.platform !== "unknown")) {
        setIsInTelegram(true);
      }
    }
  }, []);

  const openExternalUrl = (url: string) => {
    const tg = window.Telegram?.WebApp;
    if (tg?.openLink && isInTelegram) {
      tg.openLink(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <TelegramContext.Provider value={{ isInTelegram, openExternalUrl }}>
      {children}
    </TelegramContext.Provider>
  );
}

export function useTelegram() {
  return useContext(TelegramContext);
}
