import type { Metadata } from "next";
import "./globals.css";
import Motion from "@/components/Motion";
export const metadata: Metadata = {
  title: "LOOKS HUT — The Finishing Touch",
  description:
    "Shop glasses, jewelry and watches from LOOKS HUT in Lagos. Delivery across Nigeria.",
  icons: { icon: "/favicon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Motion />
        {children}
      </body>
    </html>
  );
}
