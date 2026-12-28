import Nav from "@/components/Nav";
import Terms from "@/components/Terms";

export default function ProfessionPage() {
  return (
    <>
      <Nav active="/profession" />
      <main className="wrap">
        <section className="home-col">
          <h1>Work terms</h1>
          <p className="sub">
            The common words of your profession, in the language you are learning. Pick a language and
            a field, then tap <b>Hear</b> on any term.
          </p>
          <Terms kind="professions" />
        </section>
      </main>
    </>
  );
}
