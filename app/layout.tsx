import "./globals.css";

export const metadata = {
  title: "Kuśalatā — learn a new skill",
  description:
    "A voice-first tutor that turns a life event into a skill, a first lesson in your own language, and a chant you can't forget.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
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
      </body>
    </html>
  );
}
