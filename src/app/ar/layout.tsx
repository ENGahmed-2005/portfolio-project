import type { ReactNode } from "react";
import type { Viewport } from "next";
import "../globals.css";

export const viewport: Viewport = { themeColor: "#171918" };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
