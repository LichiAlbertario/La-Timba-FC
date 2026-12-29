export const INSTAGRAM_URL = "https://www.instagram.com/latimbafc_/";

/** Saca el codigo del post de un link o de un embed de Instagram. */
export function codigoDePost(texto: string): string | null {
  return texto.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|tv)\/([\w-]+)/)?.[1] ?? null;
}
