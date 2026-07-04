import type { Metadata } from "next";
import "./globals.css";
import "@/styles/themes.css";
import { ThemeRoot } from "@/components/theme/ThemeRoot";
import { SpeedInsights } from "@vercel/speed-insights/next";

export const metadata: Metadata = {
  title: "Steam Value Finder - Finde das naechste Spiel, das seinen Preis wert ist.",
  description: "Analysiere deine oeffentliche Steam-Wunschliste und sortiere Spiele nach Preis, erwarteter Spielzeit, Bewertungen und persoenlichem Kaufwert.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="de" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem("svf_theme");
                  var valid = ["classic","afterfall","crystal","verdant"];
                  if (valid.indexOf(theme) !== -1) {
                    document.documentElement.setAttribute("data-theme", theme);
                    // Preload hero background for non-classic themes
                    if (theme !== "classic") {
                      var link = document.createElement("link");
                      link.rel = "preload";
                      link.as = "image";
                      // Only reference formats that actually exist per theme
                      var hasWebp = theme === "afterfall" || theme === "crystal";
                      link.href = "/themes/" + theme + "/hero-bg." + (hasWebp ? "webp" : "jpg");
                      document.head.appendChild(link);
                    }
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--page-bg)] text-[var(--text-primary)]">
        <ThemeRoot>{children}</ThemeRoot>
        <SpeedInsights />
      </body>
    </html>
  );
}
