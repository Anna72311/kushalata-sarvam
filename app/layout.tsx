import "./globals.css";

export const metadata = {
  title: "Kuśalatā — learn a new skill",
  description:
    "A voice-first tutor that turns a life event into a skill, a first lesson in your own language, and a chant you can't forget.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
