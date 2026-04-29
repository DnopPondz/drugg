import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Medicine Storage Admin",
  description:
    "Admin-only medicine storage management with MongoDB inventory, stock movement, price records, and medicine lookup.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-950">
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
