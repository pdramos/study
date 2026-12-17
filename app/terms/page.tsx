import type { Metadata } from "next";
import Link from "next/link";
import { getPlanLimits } from "@/lib/plans.mjs";

const freeLimits = getPlanLimits("free");

export const metadata: Metadata = {
  title: "Terms of use · StudyAI",
  description: "The terms for using StudyAI, a school project for students in grades 7–12.",
};

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">School project</div>
      <h1>Terms of Use</h1>
      <p className="legal-lead">
        StudyAI is a school project with no commercial purpose. These terms
        explain how the app works and what you can expect from it.
      </p>

      <section>
        <h2>What StudyAI is</h2>
        <p>
          The current version includes an AI assistant, summaries, organization
          tools, a Pomodoro timer and a CV draft. Online accounts are active
          when the authentication service is configured. Automatic Premium
          subscription is not active yet and no payments are accepted on this
          site.
        </p>
      </section>

      <section>
        <h2>Responsible use</h2>
        <p>
          Automatic answers may contain errors. Use the platform as support for
          understanding and reviewing. Check answers against your materials and
          teachers. Exercises created by the app are not official exams. Do not
          use the platform to cheat, harass anyone or share other people's
          personal data.
        </p>
      </section>

      <section>
        <h2>Student accounts</h2>
        <p>
          Creating an account requires a valid email and email confirmation (a guest session needs neither, but has no recovery). The
          form asks minors to confirm permission from a parent or guardian, but
          the app does not verify age or that permission.
        </p>
      </section>

      <section>
        <h2>Plans and limits</h2>
        <p>
          The Free plan includes {freeLimits.questionsPerDay} AI questions per day
          and {freeLimits.summariesPerMonth} summaries per month. The Premium
          plan has no limit on questions or summaries. Limits are enforced on
          the server. Premium is activated manually by the project author and
          there are no payments: nobody pays anything to use StudyAI.
        </p>
      </section>

      <section>
        <h2>Content and availability</h2>
        <p>
          Students remain responsible for reviewing their CV, summaries and other
          content before using it. StudyAI does not guarantee grades,
          employment or any specific results. The service may be temporarily
          unavailable due to maintenance or provider failures, and may be shut
          down at the end of the school project.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          StudyAI was created by a student as a school project and there is no
          company responsible. For questions, talk to the project author at
          school. These terms have not been reviewed by a professional.
        </p>
      </section>

      <Link href="/" className="primary legal-back">
        Back to StudyAI
      </Link>
    </main>
  );
}
