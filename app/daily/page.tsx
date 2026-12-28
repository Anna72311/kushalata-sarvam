import Nav from "@/components/Nav";
import Terms from "@/components/Terms";

export default function DailyPage() {
  return (
    <>
      <Nav active="/daily" />
      <main className="wrap">
        <section className="home-col">
          <h1>Daily life</h1>
          <p className="sub">
            Words for the situations you meet every day — the market, the bus, the bank, the doctor.
            Pick a language and a situation, then tap <b>Hear</b> on any word.
          </p>
          <Terms kind="daily" />
        </section>
      </main>
    </>
  );
}
