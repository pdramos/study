import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy and personal data · StudyAI",
  description: "What data StudyAI stores, why, and how to export or delete it.",
};

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">School project</div>
      <h1>Privacy and personal data</h1>
      <p className="legal-lead">
        StudyAI is a school project, with no commercial purpose and no company
        behind it. This page explains, simply and honestly, what data the app
        stores and what you can do with it.
      </p>

      <section>
        <h2>Who is responsible</h2>
        <p>
          The app was created by a student as part of a school project. There is
          no registered entity responsible for data processing. For that
          reason, do not use StudyAI to store sensitive information and, if you
          are a minor, only create an account with the knowledge of your parent
          or guardian.
        </p>
      </section>

      <section>
        <h2>What data the app uses</h2>
        <p>
          With an account, we store your email, name, school year, subjects,
          tasks, conversations with the assistant, summaries, CV and usage
          counters. This data is linked to your account in a Supabase database
          hosted in the European Union (Ireland).
        </p>
        <p>
          The browser only stores your theme preference, accessibility settings,
          the focus timer currently running and your sign-in session. Account
          data is not stored in the browser. If you choose "Try without an
          account", we create an anonymous guest session (no email or
          password): its data is kept under a random identifier, and it is lost
          when you sign out or clear the browser.
        </p>
      </section>

      <section>
        <h2>Use of AI</h2>
        <p>
          Each question or summary text is sent to the AI provider (Groq) to
          generate the answer. That provider may process requests outside the
          European Union. Do not include full names, addresses, health data or
          other personal data in your questions and notes.
        </p>
        <p>
          There are per-account limits on the Free plan. The Premium plan has no
          limit on questions or summaries. Counting is done on the server and
          cannot be changed by the client.
        </p>
      </section>

      <section>
        <h2>Minors</h2>
        <p>
          StudyAI is intended largely for students who are minors. Sign-up asks
          you to confirm that you have permission from a parent or guardian, but
          the app does not verify age or that permission.
        </p>
      </section>

      <section>
        <h2>Your controls</h2>
        <p>
          You can export your account data and delete your account in the
          Profile and privacy area. Deletion removes the account and all
          associated data (state, profile and usage counters).
        </p>
      </section>

      <section>
        <h2>Providers and retention</h2>
        <p>
          The app uses Supabase (authentication and database, in the EU), Vercel
          (site hosting) and Groq (AI answers). Data is kept as long as the
          account exists and is deleted when you delete it. Because this is a
          school project, the app may be shut down at the end of the project; in
          that case, all data will be deleted.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          For questions or to request data deletion, talk to the project author
          at school, or delete your account yourself in the Profile and privacy
          area. This page is not a legal policy reviewed by a professional.
        </p>
      </section>

      <Link href="/" className="secondary legal-back">
        ← Back to StudyAI
      </Link>
    </main>
  );
}
