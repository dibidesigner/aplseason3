import type { Metadata } from "next";
import { ToastProvider } from "@/components/ui/ToastProvider";
import { StoreProvider } from "@/store/StoreProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "APL Season 3 | Cricket Score Management",
  description: "Follow APL Season 3 fixtures, teams, players, and standings.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>{children}</StoreProvider>
        <ToastProvider />
      </body>
    </html>
  );
}
