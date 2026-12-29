import { InstagramIcon } from "@/components/site/InstagramIcon";
import { formatFechaCorta } from "@/lib/format";
import { codigoDePost } from "@/lib/instagram";
import type { InstagramPost } from "@/types/database";

/**
 * Muestra solo la foto de cada post: el iframe oficial de Instagram trae un
 * encabezado (perfil) y un pie (likes, comentarios) que quedan fuera del recorte.
 */
export function InstagramGrilla({ posts }: { posts: InstagramPost[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post) => {
        const codigo = codigoDePost(post.embed_code);
        if (!codigo) return null;
        const pie = [post.descripcion, post.fecha && formatFechaCorta(post.fecha)].filter(Boolean);

        return (
          <a
            key={post.id}
            href={`https://www.instagram.com/p/${codigo}/`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ver en Instagram: ${pie.join(" · ") || "publicación"}`}
            className="group relative block aspect-square overflow-hidden rounded-3xl bg-timba-navy-dark shadow-[0_2px_6px_rgba(16,22,46,0.05)]"
          >
            <iframe
              src={`https://www.instagram.com/p/${codigo}/embed/`}
              title=""
              loading="lazy"
              tabIndex={-1}
              scrolling="no"
              className="pointer-events-none absolute inset-x-0 -top-[56px] h-[calc(100%+400px)] w-full border-0"
            />
            <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-timba-navy-dark/90 to-transparent px-5 pb-4 pt-14 text-white">
              <span className="min-w-0">
                {post.descripcion && <span className="block truncate font-semibold">{post.descripcion}</span>}
                {post.fecha && <span className="block text-sm text-white/80">{formatFechaCorta(post.fecha)}</span>}
              </span>
              <InstagramIcon className="h-5 w-5 shrink-0 transition-transform group-hover:scale-110" />
            </span>
          </a>
        );
      })}
    </div>
  );
}
