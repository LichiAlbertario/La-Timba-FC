"use client";

import { useState } from "react";

// Vercel rechaza los envios de mas de 4,5 MB: se deja margen para el resto del formulario.
const MAXIMO_BYTES = 4_000_000;
const LADOS_MAXIMOS = [2400, 1600, 1000];

/** Achica la imagen hasta que entre. Devuelve null si no se pudo leer o sigue siendo muy pesada. */
async function achicar(archivo: File): Promise<File | null> {
  const imagen = await createImageBitmap(archivo).catch(() => null);
  if (!imagen) return null;

  // JPG para las fotos; WebP para el resto, que puede tener fondo transparente.
  const tipo = archivo.type === "image/jpeg" ? "image/jpeg" : "image/webp";
  for (const lado of LADOS_MAXIMOS) {
    const escala = Math.min(1, lado / Math.max(imagen.width, imagen.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(imagen.width * escala);
    canvas.height = Math.round(imagen.height * escala);
    canvas.getContext("2d")?.drawImage(imagen, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((listo) => canvas.toBlob(listo, tipo, 0.85));
    if (blob && blob.size <= MAXIMO_BYTES) {
      // Safari no genera WebP y devuelve PNG: la extension sale del tipo real.
      const nombre = `${archivo.name.replace(/\.[^.]+$/, "")}.${blob.type.split("/")[1]}`;
      return new File([blob], nombre, { type: blob.type });
    }
  }
  return null;
}

/** Selector de imagen que achica las muy pesadas antes de enviarlas. */
export function ImagenInput({ id, name, required }: { id: string; name: string; required?: boolean }) {
  const [mensaje, setMensaje] = useState("");

  async function alElegir(input: HTMLInputElement) {
    const archivo = input.files?.[0];
    input.setCustomValidity("");
    setMensaje("");
    if (!archivo || archivo.size <= MAXIMO_BYTES) return;

    // Mientras achica, el formulario no se puede enviar.
    input.setCustomValidity("Esperá a que termine de prepararse la imagen.");
    setMensaje("Preparando la imagen…");
    const liviana = await achicar(archivo).catch(() => null);
    if (input.files?.[0] !== archivo) return;

    input.setCustomValidity("");
    if (liviana) {
      const lista = new DataTransfer();
      lista.items.add(liviana);
      input.files = lista.files;
      setMensaje("La imagen era muy pesada: se achicó para poder subirla.");
    } else {
      input.value = "";
      setMensaje("Esa imagen es muy pesada y no se pudo achicar. Probá con un JPG de menos de 4 MB.");
    }
  }

  return (
    <>
      <input
        id={id}
        name={name}
        type="file"
        accept="image/*"
        required={required}
        onChange={(e) => alElegir(e.currentTarget)}
        className="text-sm"
      />
      {mensaje && (
        <p role="status" className="text-sm text-black/60">
          {mensaje}
        </p>
      )}
    </>
  );
}
