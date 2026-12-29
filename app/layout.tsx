import "@fontsource-variable/plus-jakarta-sans/index.css";
import "./style.css";
export const metadata = {
  title: "SawitPlan · Kas kebun dan keluarga",
  description:
    "Catat transaksi dan rencanakan arus kas kebun sawit dan keluarga, termasuk saat offline.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon-192.png" },
};
export const viewport = {
  themeColor: "#114c3c",
  width: "device-width",
  initialScale: 1,
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
