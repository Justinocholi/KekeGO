import type { Metadata } from "next";
import { AuthProvider } from "../src/context/AuthContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "KekeGO — Book a keke in Nasarawa and Abuja",
  description: "Book a local keke ride in Nasarawa and Abuja, Nigeria.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-950 text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
