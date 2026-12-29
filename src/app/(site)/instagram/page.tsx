import { getInstagramPosts } from "@/lib/queries";
import { PageHeader } from "@/components/site/PageHeader";
import { InstagramGrilla } from "@/components/site/InstagramGrilla";
import { InstagramIcon } from "@/components/site/InstagramIcon";
import { INSTAGRAM_URL } from "@/lib/instagram";
import { cardClass } from "@/lib/site-ui";

export const metadata = { title: "Instagram · La Timba FC" };

export default async function InstagramPage() {
  const posts = await getInstagramPosts();

  return (
    <div>
      <PageHeader
        eyebrow="Redes"
        title="Instagram"
        action={
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-full bg-timba-navy px-4 py-2 text-sm font-semibold text-white transition hover:bg-timba-navy-light"
          >
            <InstagramIcon className="h-4 w-4" /> Seguir a @latimbafc_
          </a>
        }
      />

      {posts.length > 0 ? (
        <InstagramGrilla posts={posts} />
      ) : (
        <div className={cardClass}>
          <p className="text-sm text-black/50">Todavía no hay posts cargados.</p>
        </div>
      )}
    </div>
  );
}
