import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import Script from "next/script";
import { AppShell } from "@/components/layout/AppShell";
import { TelegramProvider } from "@/components/layout/TelegramProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { ToastProvider } from "@/contexts/ToastContext";
import { ViewportLayoutProvider } from "@/contexts/ViewportLayoutContext";
import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Tự Học Chuyên Tin | Quản Lý & Giám Sát Minh Bạch",
  description:
    "Hệ thống lập kế hoạch tự học và báo cáo minh bạch dành cho học sinh chuyên Tin và gia đình.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={beVietnamPro.className} suppressHydrationWarning>
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
        <TelegramProvider>
          <ViewportLayoutProvider>
            <ToastProvider>
              <AuthProvider>
                <AppShell>{children}</AppShell>
              </AuthProvider>
            </ToastProvider>
          </ViewportLayoutProvider>
        </TelegramProvider>
      </body>
    </html>
  );
}
