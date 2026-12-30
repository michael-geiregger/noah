import type { NextConfig } from "next";

const securityHeaders = [
  // Nur verschlüsselte Verbindungen (HTTPS) erlauben
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  // Die App darf nicht in fremde Seiten eingebettet werden (nur in sich selbst: Simulation im Podcast)
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Kamera/Mikro bleiben erlaubt – der Funkraum (Daily-Video im iframe) braucht sie
  { key: "Permissions-Policy", value: "geolocation=(), payment=(), usb=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
