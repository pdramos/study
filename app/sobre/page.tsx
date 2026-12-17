import Link from "next/link";

export const metadata = {
  title: "About StudyAI — mission, team and product",
  description:
    "StudyAI is an AI study platform for students in grades 7–12, created by three students.",
};

export default function AboutPage() {
  return (
    <main className="legal-page about-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">About us</div>
      <h1>Your AI to study, get organized and build your future.</h1>
      <p className="legal-lead">
        StudyAI is a study platform created by three high school students. It
        exists for a simple reason: studying alone is hard when nobody explains
        the way forward.
      </p>

      <section>
        <h2>The problem</h2>
        <p>
          Many students in grades 7–12 use several different tools to study:
          the notebook, the class group chat, search engines, videos and a
          to-do app. The information exists, but it is scattered. When the
          material gets tough or deadlines pile up, the question that remains is
          always the same: <b>where do I start?</b>
        </p>
      </section>

      <section>
        <h2>Our answer</h2>
        <p>
          StudyAI brings together in one place an assistant that explains step by
          step, a summary generator, tasks, a planner, the Pomodoro timer and a
          CV builder. The goal is not to hand over the final answer: it is to
          teach the reasoning so students can solve the next one on their own.
        </p>
      </section>

      <section>
        <h2>What we believe</h2>
        <p>
          <b>Explain, don't replace.</b> The AI is instructed to guide step by
          step and to admit when it doesn't know, instead of making up facts.
        </p>
        <p>
          <b>Privacy from the start.</b> The product is used mostly by minors, so
          data is handled with care: there is data export, account deletion and
          a request for parent or guardian permission at sign-up.
        </p>
        <p>
          <b>Plain, friendly language.</b> Built for school students, with clear
          explanations and a school context.
        </p>
      </section>

      <section>
        <h2>The team</h2>
        <p>
          Pedro Ramos, Martim and Vicente — students responsible for the
          product, design and development. StudyAI started as a school project
          about creating a company and is being developed as a real product.
        </p>
        <p>
          The project code is available at{" "}
          <a href="https://github.com/pdramos/study" rel="noreferrer">
            github.com/pdramos/study
          </a>
          .
        </p>
      </section>

      <section>
        <h2>The product today</h2>
        <p>
          The current version already includes accounts, an AI assistant,
          summaries, tasks, a planner, Pomodoro, a CV builder and a student
          profile. The Free plan has AI usage limits; Premium has no limit.
          Premium activation is handled by the team and payments are not yet
          accepted on the site.
        </p>
      </section>

      <Link href="/" className="secondary legal-back">
        ← Back to StudyAI
      </Link>
    </main>
  );
}
