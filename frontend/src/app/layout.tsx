import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthHydrator } from "@/components/auth-hydrator";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "IRIA Innovation & Ecosystem Management Platform",
  description: "Secure, multi-tenant platform for managing Azerbaijan's innovation ecosystem.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <AuthHydrator />
        {children}
      </body>
    </html>
  );
}
