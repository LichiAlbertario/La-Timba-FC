import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Las Server Actions (subida de fotos/escudos/camisetas) por defecto
    // limitan el body a 1MB, y una foto en PNG sin comprimir lo supera
    // facil (a diferencia de un JPG). Vercel igual corta en 4,5 MB: las que
    // pesan mas se achican en el navegador (ver ImagenInput).
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  images: {
    // Cada foto subida tiene un nombre unico: se puede guardar un mes sin riesgo de verla vieja.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      // Escudos de equipos que vienen del sync con la plataforma de la liga (iBaires / Todo Torneos).
      { protocol: "https", hostname: "ibaires.com.ar" },
      { protocol: "https", hostname: "*.ibaires.com.ar" },
      { protocol: "https", hostname: "ihotelapp.com" },
      { protocol: "https", hostname: "*.ihotelapp.com" },
    ],
  },
};

export default nextConfig;
