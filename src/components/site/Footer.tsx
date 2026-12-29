import { InstagramIcon } from "@/components/site/InstagramIcon";
import { INSTAGRAM_URL } from "@/lib/instagram";

export function Footer() {
  return (
    <footer className="border-t border-black/[0.06] px-4 py-6 md:px-10">
      <div className="mx-auto flex w-full max-w-6xl 2xl:max-w-[1400px] flex-col items-center gap-4 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="text-xs leading-relaxed text-black/40">
          <p>© 2026 La Timba FC · Fundado en 2023</p>
          <p>Creado y diseñado por Lisandro Albertario</p>
        </div>

        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram de La Timba FC"
          className="flex items-center gap-2 rounded-full border border-black/[0.08] px-3 py-1.5 text-xs font-semibold text-timba-navy-dark transition hover:border-timba-gold hover:text-timba-gold"
        >
          <InstagramIcon className="h-4 w-4" />
          @latimbafc_
        </a>
      </div>
    </footer>
  );
}
