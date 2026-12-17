"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ListChecks,
  LoaderCircle,
  Menu,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import SubjectPicker from "@/components/SubjectPicker";
import type { AuthNotice } from "@/lib/app-types";
import { freeLimits, SCHOOL_YEARS } from "@/lib/app-types";

export default function AuthOrLanding({
  authView,
  setAuthView,
  onSubmit,
  onRecover,
  onResend,
  notice,
  busy,
  resendBusy,
  hasSupabase,
  onGuest,
  guestBusy,
}: {
  authView: "login" | "signup";
  setAuthView: (view: "login" | "signup") => void;
  onSubmit: (form: FormData) => void;
  onRecover: (email: string) => void;
  onResend: (email: string) => void;
  notice: AuthNotice | null;
  busy: boolean;
  resendBusy: boolean;
  hasSupabase: boolean;
  onGuest: () => void;
  guestBusy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  // Sign-up: subjects are picked by tapping, depending on the grade.
  const [signupYear, setSignupYear] = useState("Grade 11");
  const [signupSubjects, setSignupSubjects] = useState<string[]>([]);
  const [linkNotice, setLinkNotice] = useState("");
  const [linkTone, setLinkTone] = useState<"error" | "success">("error");
  const feedbackRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => {
      feedbackRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const auth = params.get("auth");
    if (auth === "confirm-error") {
      setLinkTone("error");
      setLinkNotice(
        "The confirmation link has expired or was already used. Request a new email or log in.",
      );
    } else if (auth === "confirmed") {
      setLinkTone("success");
      setLinkNotice("Email confirmed. You can now log in.");
    }
    if (auth) {
      params.delete("auth");
      const query = params.toString();
      window.history.replaceState(
        {},
        "",
        `${window.location.pathname}${query ? `?${query}` : ""}`,
      );
    }
  }, []);
  if (open && !hasSupabase)
    return (
      <div className="auth-page">
        <div className="auth-side">
          <Brand />
          <div>
            <div className="hero-kicker">Online accounts</div>
            <h1>The accounts service isn't connected yet.</h1>
            <p>
              This environment doesn't have Supabase configured yet. Without
              those credentials we can't create accounts or enforce per-user
              limits, so there is no demo mode.
            </p>
          </div>
          <div className="small-note">
            StudyAI · authentication and per-account data
          </div>
        </div>
        <div className="auth-form">
          <div className="auth-box">
            <button
              type="button"
              className="secondary"
              onClick={() => setOpen(false)}
              style={{ marginBottom: 25 }}
            >
              ← Back to home page
            </button>
            <div className="eyebrow">Setup required</div>
            <h2>Accounts aren't available yet.</h2>
            <p>
              The project owner needs to configure the Supabase variables
              before logging in and sign-up can be enabled.
            </p>
            <div className="notice">
              The Supabase public keys and admin key are required, along with
              the SQL migration in <code>supabase/migrations</code>.
            </div>
            {process.env.NODE_ENV === "development" && (
              <p className="small-note">
                Development: see the README to configure the
                <code> .env.local</code>.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  if (open)
    return (
      <div className="auth-page">
        <div className="auth-side">
          <Brand />
          <div>
            <div className="hero-kicker">Learn at your own pace</div>
            <h1>Your study space, on any device.</h1>
            <p>
              Create an account to save your tasks, summaries and chats. The
              Free plan includes daily AI limits; Premium has no limits.
            </p>
          </div>
          <div className="small-note">
            StudyAI · protected accounts and synced data
          </div>
        </div>
        <div className="auth-form">
          <form
            className="auth-box"
            aria-busy={busy}
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) onSubmit(new FormData(e.currentTarget));
            }}
          >
            <button
              type="button"
              className="secondary"
              onClick={() => setOpen(false)}
              style={{ marginBottom: 25 }}
            >
              ← Back to home page
            </button>
            <div className="eyebrow">
              {authView === "login" ? "Welcome back" : "Start here"}
            </div>
            <h2>
              {authView === "login" ? "Log in to StudyAI" : "Create your account"}
            </h2>
            <p>
              {authView === "login"
                ? "Pick up where you left off."
                : "Your study space starts here."}
            </p>
            {linkNotice && (
              <div
                className={`auth-feedback ${linkTone}`}
                role={linkTone === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                <p>{linkNotice}</p>
              </div>
            )}
            {authView === "signup" && (
              <>
                <div className="field">
                  <label htmlFor="name">Name</label>
                  <input
                    id="name"
                    name="name"
                    className="input"
                    autoComplete="name"
                    required
                    placeholder="What should we call you?"
                  />
                </div>
                <div className="field">
                  <label htmlFor="year">School year</label>
                  <select
                    id="year"
                    name="year"
                    className="select-input"
                    value={signupYear}
                    onChange={(e) => setSignupYear(e.target.value)}
                  >
                    {SCHOOL_YEARS.map((year) => (
                      <option key={year}>{year}</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <SubjectPicker
                    value={signupSubjects}
                    onChange={setSignupSubjects}
                    year={signupYear}
                    name="subjects"
                  />
                  <small className="field-hint">Tap your subjects. You can change them later.</small>
                </div>
              </>
            )}
            <div className="field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                name="email"
                className="input"
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                className="input"
                type="password"
                autoComplete={
                  authView === "login" ? "current-password" : "new-password"
                }
                minLength={8}
                required
                placeholder="At least 8 characters"
              />
            </div>
            {authView === "login" && hasSupabase && (
              <button
                type="button"
                className="recover-link"
                onClick={() => onRecover(emailInput)}
                disabled={busy}
              >
                Forgot your password?
              </button>
            )}
            {authView === "signup" && (
              <div className="notice">
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    marginBottom: 9,
                  }}
                >
                  <input
                    type="checkbox"
                    name="terms"
                    required
                  />
                  <span>
                    I have read and accept the <a href="/terms">Terms of Use</a> and the{" "}
                    <a href="/privacy">Privacy Policy</a>.
                  </span>
                </label>
                <label
                  style={{ display: "flex", alignItems: "flex-start", gap: 8 }}
                >
                  <input
                    type="checkbox"
                    name="guardian"
                    required
                  />
                  <span>
                    I confirm that I am allowed to create an account. If I am a
                    minor, I have obtained permission from my parent or
                    guardian. This prototype does not verify that permission.
                  </span>
                </label>
              </div>
            )}
            {notice && (
              <div
                ref={feedbackRef}
                className={`auth-feedback ${notice.tone}`}
                role={notice.tone === "error" ? "alert" : "status"}
                aria-live="polite"
              >
                <p>{notice.message}</p>
                {notice.canResend && notice.email && (
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => onResend(notice.email || "")}
                    disabled={resendBusy || busy}
                  >
                    {resendBusy
                      ? "Resending…"
                      : "Resend confirmation email"}
                  </button>
                )}
              </div>
            )}
            <button className="primary" type="submit" disabled={busy}>
              {busy ? (
                <LoaderCircle className="spin" size={14} />
              ) : null}
              {authView === "login"
                ? busy
                  ? "Logging in…"
                  : "Log in"
                : busy
                  ? "Creating account…"
                  : "Create account"}{" "}
              {!busy && <ArrowRight size={14} />}
            </button>
            <p className="small-note" style={{ marginTop: 15 }}>
              {authView === "signup" ? (
                <>
                  Your account requires email confirmation. Password reset
                  is available on the log-in screen.
                </>
              ) : (
                <>
                  By logging in, the current version of the{" "}
                  <a href="/terms">Terms of Use</a> and the{" "}
                  <a href="/privacy">Privacy Policy</a> applies.
                </>
              )}
            </p>
            <div className="auth-switch">
              {authView === "login"
                ? "Don't have an account yet?"
                : "Already have an account?"}{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  setAuthView(authView === "login" ? "signup" : "login")
                }
              >
                {authView === "login" ? "Create account" : "Log in"}
              </button>
            </div>
            <div className="auth-switch">
              Just want to take a look?{" "}
              <button type="button" disabled={busy || guestBusy} onClick={onGuest}>
                Try without an account
              </button>
            </div>
          </form>
        </div>
      </div>
    );

  return (
    <div className="landing">
      <header className="landing-nav">
        <Brand />
        <nav
          id="landing-nav-links"
          aria-label="Main"
          className={menu ? "open" : ""}
          onClick={() => setMenu(false)}
        >
          <a href="#como-funciona">How it works</a>
          <a href="#ferramentas">Tools</a>
          <a href="#precos">Plans</a>
          <a href="/sobre">About</a>
        </nav>
        <div className="landing-actions">
          <button
            className="login-link"
            onClick={() => {
              setAuthView("login");
              setOpen(true);
            }}
          >
            Log in
          </button>
          <button
            className="primary"
            onClick={() => {
              setAuthView("signup");
              setOpen(true);
            }}
          >
            Create account <ArrowRight size={14} />
          </button>
        </div>
        <button
          className="icon-btn landing-menu"
          onClick={() => setMenu(!menu)}
          type="button"
          aria-label={menu ? "Close menu" : "Open menu"}
          aria-controls="landing-nav-links"
          aria-expanded={menu}
        >
          <Menu />
        </button>
      </header>

      {linkNotice && (
        <div
          className={`auth-feedback ${linkTone} landing-banner`}
          role={linkTone === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          <p>{linkNotice}</p>
          <button
            className="secondary"
            onClick={() => {
              setAuthView("login");
              setOpen(true);
            }}
          >
            Log in
          </button>
        </div>
      )}

      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-pill">
            <Sparkles size={13} /> Made for students in grades 7–12
          </div>
          <h1>
            Always know <span>what to study next.</span>
          </h1>
          <p>
            StudyAI brings an assistant, summaries and planning together in one
            place. Start with your next step, and actually understand the
            material instead of just copying the answer.
          </p>
          <div className="landing-buttons">
            <button
              className="primary"
              onClick={onGuest}
              disabled={guestBusy}
              aria-describedby="guest-note"
            >
              {guestBusy ? (
                <>
                  <LoaderCircle className="spin" size={15} /> Logging in…
                </>
              ) : (
                <>
                  Try without an account <ArrowRight size={15} />
                </>
              )}
            </button>
            <button
              className="secondary"
              onClick={() => {
                setAuthView("signup");
                setOpen(true);
              }}
            >
              Create free account
            </button>
            <button
              className="learn-link"
              onClick={() => {
                setAuthView("login");
                setOpen(true);
              }}
            >
              <span>→</span> I already have an account
            </button>
          </div>
          <div className="trustline">
            <span id="guest-note">
              No email or password needed. Free, no card required. If you're a
              minor, ask a parent or guardian for permission.
            </span>
          </div>
          {notice && !open && (
            <div className={`auth-feedback ${notice.tone}`} role="alert">
              <p>{notice.message}</p>
            </div>
          )}
        </div>
        <div className="landing-visual">
          <div className="visual-glow" />
          <div className="mock-window" aria-hidden="true">
            <div className="mock-top">
              <span />
              <span />
              <span />
              <small>Preview</small>
            </div>
            <div className="mock-content">
              <div className="mock-greet">Hi, Inês.</div>
              <div className="mock-goal">
                <small>My goal</small>
                <b>Get into medical school</b>
              </div>
              <div className="mock-priority">
                <div className="mock-kicker">
                  Now <span>Today</span>
                </div>
                <b>Finish the Biology summary</b>
                <small>Biology and Geology · Opens the Assistant</small>
                <span className="mock-button">
                  Study now <ArrowRight />
                </span>
              </div>
              <div className="mock-tiny-title">Up next</div>
              <div className="mock-event">
                <i /> <span>Read chapter 4 for Portuguese · Tomorrow</span>
              </div>
              <div className="mock-event">
                <i style={{ background: "#1e7a52" }} />{" "}
                <span>Review quadratic functions · This week</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" id="como-funciona">
        <div className="section-intro">
          <div className="eyebrow">How it works</div>
          <h2>
            One step at a time.
            <br />
            Always with the why.
          </h2>
          <p>
            StudyAI doesn't just dump answers. It guides you through the
            material until you can solve it on your own.
          </p>
        </div>
        <div className="landing-steps">
          <article className="step-card">
            <span>01</span>
            <h3>Say what you want to learn</h3>
            <p>
              Pick the subject and write your question or the problem, or paste
              your class notes.
            </p>
          </article>
          <article className="step-card">
            <span>02</span>
            <h3>Get a path, not a shortcut</h3>
            <p>
              The AI breaks the problem into steps, asks questions and
              explains each part in plain language.
            </p>
          </article>
          <article className="step-card">
            <span>03</span>
            <h3>Organize and track</h3>
            <p>
              Turn studying into tasks and focus sessions, and watch your
              progress grow through the week.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-tools" id="ferramentas">
        <div>
          <div className="eyebrow">Tools</div>
          <h2>
            Everything you need
            <br />
            to study better.
          </h2>
          <p>
            One place to organize your studying and get your questions
            answered, without jumping between five apps.
          </p>
          <button
            className="primary"
            onClick={() => {
              setAuthView("signup");
              setOpen(true);
            }}
          >
            Create free account <ArrowRight size={14} />
          </button>
        </div>
        <div className="landing-tool-list">
          <div>
            <span className="tool-badge purple">
              <Sparkles />
            </span>
            <b>Study</b>
            <small>Assistant, summaries and subjects</small>
          </div>
          <div>
            <span className="tool-badge green">
              <ListChecks />
            </span>
            <b>Organize</b>
            <small>Tasks, planner and focus sessions</small>
          </div>
          <div>
            <span className="tool-badge orange">
              <BriefcaseBusiness />
            </span>
            <b>Prepare</b>
            <small>CV and next steps</small>
          </div>
        </div>
      </section>

      <section className="landing-section" id="seguranca">
        <div className="section-intro">
          <div className="eyebrow">Privacy</div>
          <h2>
            Built with care.
            <br />
            Because this is minors' data.
          </h2>
          <p>
            Privacy isn't an extra: it has been part of the product from day one.
          </p>
        </div>
        <div className="privacy-strip">
          <div className="privacy-item">
            <ShieldCheck />
            <div>
              <b>Your data, under your control</b>
              <small>Export your data or delete your account from your profile.</small>
            </div>
          </div>
          <div className="privacy-item">
            <Users />
            <div>
              <b>Designed with families in mind</b>
              <small>
                At sign-up, minors confirm they have permission from a parent
                or guardian. We don't verify that permission yet.
              </small>
            </div>
          </div>
          <div className="privacy-item">
            <Target />
            <div>
              <b>Use AI with a critical eye</b>
              <small>
                AI can make mistakes. Always check against your own materials
                and teachers.
              </small>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-pricing" id="precos">
        <div className="eyebrow">Plans</div>
        <h2>
          Start for free.
          <br />
          No limits when you need them.
        </h2>
        <p>One account, two usage levels. No card needed to get started.</p>
        <div className="landing-plan-grid">
          <article className="landing-plan-card">
            <div className="landing-plan-top">
              <small>StudyAI Free</small>
              <span className="plan-badge">To get started</span>
            </div>
            <b>Organize your studying and try the AI.</b>
            <ul>
              <li>
                <Check size={13} /> {Number(freeLimits.questionsPerDay)}{" "}
                AI questions per day
              </li>
              <li>
                <Check size={13} /> {Number(freeLimits.summariesPerMonth)}{" "}
                summaries per month
              </li>
              <li>
                <Check size={13} /> Tasks, planner, focus and CV
              </li>
            </ul>
            <button
              className="primary"
              onClick={() => {
                setAuthView("signup");
                setOpen(true);
              }}
            >
              Create free account <ArrowRight size={14} />
            </button>
          </article>
          <article className="landing-plan-card is-premium">
            <div className="landing-plan-top">
              <small>StudyAI Premium</small>
              <span className="plan-badge">
                <Zap size={11} /> Unlimited
              </span>
            </div>
            <b>For people who use the AI every day.</b>
            <ul>
              <li>
                <Check size={13} /> Unlimited AI questions
              </li>
              <li>
                <Check size={13} /> Unlimited summaries
              </li>
              <li>
                <Check size={13} /> Everything included in Free
              </li>
            </ul>
            <div className="landing-plan-meta">
              Premium activation is handled by the team in this version. No
              payments are taken on the site.
            </div>
          </article>
        </div>
        <div className="landing-footnote">
          Free has AI usage limits. Premium has no limit on questions or
          summaries. Automatic subscription is not active yet.
        </div>
      </section>

      <section className="landing-section" id="equipa">
        <div className="section-intro">
          <div className="eyebrow">Who we are</div>
          <h2>
            A project by three students,
            <br />
            for students.
          </h2>
          <p>
            StudyAI started as a school project about creating a company, with
            a simple goal: to build the tool we wish we'd had sooner.
          </p>
        </div>
        <div className="team-grid">
          <div className="team-card">
            <img
              className="team-photo"
              src="/equipa/pedro-ramos.jpg"
              alt="Pedro Ramos"
              width={64}
              height={64}
              loading="lazy"
            />
            <b>Pedro Ramos</b>
            <small>Product and development</small>
          </div>
          <div className="team-card">
            <b>Martim</b>
            <small>StudyAI team</small>
          </div>
          <div className="team-card">
            <b>Vicente</b>
            <small>StudyAI team</small>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <Brand />
        <span>© 2026 StudyAI. Learn at your own pace.</span>
        <span>
          <a href="/sobre">About</a> · <a href="/privacy">Privacy</a> ·{" "}
          <a href="/terms">Terms</a>
        </span>
      </footer>
    </div>
  );
}

