import { AVISOS, type CodigoAviso } from "@/lib/avisos";

export function Aviso({ codigo }: { codigo?: string }) {
  if (!codigo || !Object.hasOwn(AVISOS, codigo)) return null;
  const { ok, texto } = AVISOS[codigo as CodigoAviso];

  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-lg px-4 py-3 text-sm font-medium ${
        ok ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-700"
      }`}
    >
      {texto}
    </p>
  );
}
