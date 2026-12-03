import type { Metadata } from "next";
import { SessionControl } from "@/components/auth/session-control";
import "./globals.css";

export const metadata: Metadata = {
  title: "Rationale",
  description: "Architecture decision records with context."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="mx-auto flex max-w-6xl items-center justify-end px-6 pt-5">
          <SessionControl />
        </header>
        {children}
      </body>
    </html>
  );
}
