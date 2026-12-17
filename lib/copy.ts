/** Shared app copy, centralised to keep the wording consistent. */

/** Supabase authentication error messages, in plain English. */
export const LOGIN_ERRORS: { match: string[]; text: string }[] = [
  {
    match: ["invalid login credentials"],
    text: "Incorrect email or password.",
  },
  {
    match: ["email not confirmed"],
    text: "Confirm your email before signing in. If you did not get the link, resend it below.",
  },
  {
    match: ["already confirmed"],
    text: "This email is already confirmed. You can sign in.",
  },
  {
    match: ["user already registered"],
    text: "An account with this email already exists. Sign in or reset your password.",
  },
  {
    match: ["password should be at least"],
    text: "Your password must be at least 8 characters long.",
  },
  {
    match: ["unable to validate email"],
    text: "That email address does not look valid.",
  },
  {
    match: ["email address not authorized"],
    text: "This project is not yet authorised to send email. Please contact the administrator.",
  },
  {
    match: ["rate limit"],
    text: "Too many attempts. Please try again in a few minutes.",
  },
  {
    match: ["security purposes", "only request this after"],
    text: "Wait a moment before requesting another email. Supabase limits resends.",
  },
];

/** Empty-state notes, so no screen is left without guidance. */
export const EMPTY_COPY = {
  tasks: "You have no open tasks yet. Create your first step.",
  calendar: "There are no deadlines yet. Create an event to get started.",
  chat: "Type a question to get started. You can ask for a step-by-step explanation, an example or a study plan.",
  summaries: "Paste your notes to ask the AI for an organised summary.",
  subjects: "You have no subjects yet. Add them in your Profile to get started.",
} as const;

/** Chat starter suggestions (first message). */
export const CHAT_SUGGESTIONS: [string, string][] = [
  [
    "Worked example",
    "Solve a quadratic equation step by step and check the solution.",
  ],
  [
    "Guided review",
    "Ask me 3 questions about the French Revolution, one at a time, and explain my mistakes.",
  ],
  [
    "Weekly plan",
    "Help me plan 5 sessions to study Mathematics (A) this week. Ask me the test date first.",
  ],
];

/**
 * Suggestions tied to the conversation's subject. Tapping one only fills the
 * message box: the student reviews and sends it, so it does not use up questions.
 */
export function chatSuggestions(subject?: string): [string, string][] {
  const name = subject && subject !== "General" && subject !== "Geral" ? subject : "";
  if (!name) return CHAT_SUGGESTIONS;
  return [
    [
      "Explain a topic",
      `Explain a ${name} topic to me, step by step. Ask me which one first.`,
    ],
    [
      "Quiz me",
      `Ask me 3 ${name} questions, one at a time, and explain my mistakes. Ask me the topic first.`,
    ],
    [
      "Study plan",
      `Help me organise my week to study ${name}. Ask me the test date first.`,
    ],
  ];
}
