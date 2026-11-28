import type { Metadata } from "next";
import "./globals.css";
import Link from "next/link";
import { Header } from "@/components/header";

export const metadata: Metadata = {
  title: "Ancrage",
  description: "Plateforme de révision avec répétition espacée pour enseignants et élèves.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <Header />
        <main className="mx-auto w-full max-w-4xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-4xl px-4 pb-8 text-sm text-slate-500">
          <Link href="/confidentialite" className="underline">Politique de confidentialité</Link>
        </footer>
      </body>
    </html>
  );
}
