import { getCamisetasEscudos } from "@/lib/queries";
import { Galeria } from "@/components/site/Galeria";
import { PageHeader } from "@/components/site/PageHeader";

export const metadata = { title: "Camisetas y escudos · La Timba FC" };

export default async function CamisetasPage() {
  const items = (await getCamisetasEscudos()).sort(
    (a, b) => (b.temporada ?? "").localeCompare(a.temporada ?? "") || a.orden - b.orden,
  );
  const secciones = [
    { titulo: "Camisetas", items: items.filter((i) => i.tipo === "camiseta") },
    { titulo: "Escudos", items: items.filter((i) => i.tipo === "escudo") },
  ].filter((s) => s.items.length > 0);

  return (
    <div>
      <PageHeader eyebrow="Identidad" title="Camisetas y escudos" />

      <div className="flex flex-col gap-8">
        {secciones.map((s) => (
          <section key={s.titulo}>
            <h2 className="mb-3 font-display text-xl font-semibold text-timba-navy-dark">{s.titulo}</h2>
            <Galeria items={s.items} />
          </section>
        ))}
        {secciones.length === 0 && (
          <p className="text-sm text-black/50">Todavía no hay camisetas ni escudos cargados.</p>
        )}
      </div>
    </div>
  );
}
