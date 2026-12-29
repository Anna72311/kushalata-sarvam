import "./globals.css";
import { LocaleProvider } from "@/components/LocaleProvider";

export const metadata = {
  metadataBase: new URL("https://kushalata.vercel.app"),
  title: "Kuśalatā — learn a new skill",
  description:
    "A voice-first tutor that turns a life event into a skill, a first lesson in your own language, and a chant you can't forget.",
  openGraph: {
    title: "Kuśalatā — learn a new skill",
    description: "Tell us what's changing. Learn the skill for it.",
    url: "https://kushalata.vercel.app",
    siteName: "Kuśalatā",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Kuśalatā — Tell us what's changing. Learn the skill for it." }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kuśalatā — learn a new skill",
    description: "Tell us what's changing. Learn the skill for it.",
    images: ["/og.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <LocaleProvider>
          {children}
          <footer className="site-footer">
          <div>
            <b>कुशलता · Kuśalatā</b> — learn a new skill from what&apos;s changing in your life.
          </div>
          <div>
            Sarvam Year-End Hackathon 2026 · Learn a New Skill ·{" "}
            <a href="https://github.com/Anna72311/kushalata-sarvam" target="_blank" rel="noreferrer">
              GitHub
            </a>
            </div>
          </footer>
        </LocaleProvider>
      </body>
    </html>
  );
}
