import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Ikon, Logo } from "@/components/ikon";
import { NavBawah, NavBawahAktif, NavSamping, NavSampingAktif } from "@/components/nav-bawah";
import { ChatbotAi } from "@/components/chatbot-ai";
import { AkunBawaan, IdentitasAkun } from "@/components/identitas-akun";
import { DaftarkanSW } from "@/components/daftarkan-sw";
import { PengirimCatatan } from "@/components/catatan-tertunda";
import { idPengguna, pilihanHp } from "@/lib/data";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const display = Space_Grotesk({ variable: "--font-space", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  title: { default: "ServisMate", template: "%s · ServisMate" },
  description: "Rekan AI untuk pembukuan teknisi servis elektronik",
  appleWebApp: { capable: true, title: "ServisMate", statusBarStyle: "default" },
  icons: { icon: "/ikon/logo-servismate.png", apple: "/ikon/apple-touch-icon.png" },
};

export const viewport: Viewport = { themeColor: "#10375c", width: "device-width", initialScale: 1 };

async function CatatanTertunda() {
  const pemilik = await idPengguna();
  return <PengirimCatatan pemilik={pemilik} pilihan={pemilik ? await pilihanHp() : null} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${inter.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <div className="mx-auto flex min-h-dvh max-w-md flex-col md:max-w-3xl lg:max-w-none lg:flex-row">
          <header data-kerangka className="pola-gelap sticky top-0 z-10 flex items-center justify-between gap-3 px-4 pt-3 pb-3 lg:hidden print:hidden">
            <Link href="/" className="flex min-h-11 w-fit items-center gap-2.5">
              <Logo />
              <span>
                <span className="block font-display text-lg leading-none font-bold tracking-tight">
                  Servis<span className="text-kuning">Mate</span>
                </span>
                <span className="mt-1 block text-[11px] leading-none text-white/70">Rekan AI pembukuan teknisi servis</span>
              </span>
            </Link>
            <Link
              href="/akun"
              aria-label="Akun"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15"
            >
              <Ikon nama="akun" className="h-5 w-5" />
            </Link>
          </header>

          <Suspense fallback={<NavSamping akun={<AkunBawaan />} />}>
            <NavSampingAktif
              akun={
                <Suspense fallback={<AkunBawaan />}>
                  <IdentitasAkun />
                </Suspense>
              }
            />
          </Suspense>

          <main className="min-w-0 flex-1 p-4 pb-28 lg:px-8 lg:py-8">
            <div className="mx-auto w-full lg:max-w-6xl">
              <Suspense fallback={null}>
                <CatatanTertunda />
              </Suspense>
            </div>
            <div className="mx-auto w-full space-y-5 lg:max-w-6xl lg:space-y-6">{children}</div>
          </main>

          <Suspense fallback={<NavBawah />}>
            <NavBawahAktif />
          </Suspense>
        </div>
        <Suspense fallback={null}>
          <ChatbotAi />
        </Suspense>
        <DaftarkanSW />
      </body>
    </html>
  );
}
