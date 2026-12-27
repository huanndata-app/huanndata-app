import "./globals.css"
export const metadata = {
  title: "હું અન્નદાતા • AI Khedut",
  description: "તમારા પાક, ખેતર, હવામાન અને બજાર ભાવની માહિતી ગુજરાતીમાં.",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  manifest: "/manifest.webmanifest",
  robots: { index: false, follow: false },
}
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" }
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="gu">
      <body>{children}</body>
    </html>
  )
}
