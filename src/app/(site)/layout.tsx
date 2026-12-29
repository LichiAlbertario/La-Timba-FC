import Image from "next/image";
import Link from "next/link";
import { Footer } from "@/components/site/Footer";
import { MobileNav } from "@/components/site/MobileNav";
import { FotosLink, SidebarNav } from "@/components/site/SidebarNav";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh w-full">
      <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 flex-col gap-8 overflow-y-auto border-r border-black/[0.06] bg-white px-6 py-8 md:flex [@media(max-height:720px)]:gap-4 [@media(max-height:720px)]:py-4">
        <Link href="/" className="flex flex-col items-center gap-3 text-center">
          <Image
            src="/escudo.jpg"
            alt="Escudo La Timba FC"
            width={84}
            height={84}
            className="rounded-full"
          />
          <span className="font-display text-xl font-semibold uppercase tracking-wide text-timba-navy-dark">
            La Timba FC
          </span>
        </Link>

        <SidebarNav />

        <div className="mt-auto flex flex-col gap-3">
          <FotosLink />
          <p className="text-center text-base italic text-timba-blue-dark">
            Redoblo la apuesta por este amor
          </p>
        </div>
      </aside>

      {/* Capa propia y no bg-fixed: Safari de iPhone lo ignora y estira la foto a todo el alto. */}
      <div
        aria-hidden
        className="fixed inset-x-0 top-0 -z-10 h-lvh bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(rgba(245,246,250,0.94), rgba(245,246,250,0.94)), url(/fondo-sitio.webp)",
        }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <MobileNav />
        <main className="mx-auto w-full max-w-6xl 2xl:max-w-[1400px] flex-1 px-4 py-6 md:px-10 md:py-10">{children}</main>
        <Footer />
      </div>
    </div>
  );
}
