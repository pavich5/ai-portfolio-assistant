import { LOCAL_CONNECT_SOURCES } from "@tensorpass/aiconnect/local-connection";

const dev = process.env.NODE_ENV !== "production";
// Next embeds the initial RSC payload in inline scripts. The assistant never
// renders model HTML, remote scripts, images or arbitrary Markdown links.
const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (dev ? " 'unsafe-eval'" : ""),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self' https://plan.tensorpass.app " +
    LOCAL_CONNECT_SOURCES.join(" ") +
    (dev ? " ws: wss:" : ""),
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  devIndicators: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: policy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default config;
