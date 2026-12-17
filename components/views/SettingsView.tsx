"use client";

import { useState } from "react";
import { FileText, ShieldCheck, Zap } from "lucide-react";
import { SCHOOL_YEARS, type SavedState, type ThemeColor, type User } from "@/lib/app-types";
import GoalCard from "@/components/GoalCard";
import PageHeader from "@/components/PageHeader";
import SubjectPicker from "@/components/SubjectPicker";


export default function SettingsView({
  state,
  user,
  plan,
  syncStatus,
  save,
  saveGoal,
  exportData,
  deleteAccount,
  onBilling,
}: {
  state: SavedState;
  user: User;
  plan: "free" | "premium";
  syncStatus: "local" | "saving" | "saved" | "error";
  save: (name: string, year: string, subjects: string[]) => void;
  saveGoal: (goal: string, motto: string, color: ThemeColor) => void;
  exportData: () => void;
  deleteAccount: () => void;
  onBilling: () => void;
}) {
  const [name, setName] = useState(state.name);
  const [year, setYear] = useState(state.year);
  const [subjects, setSubjects] = useState<string[]>(state.subjects);
  return (
    <>
      <PageHeader
        title="Profile"
        desc="Your notebook, your student details and what StudyAI stores about you."
      />
      <section className="settings-notebook" aria-labelledby="notebook-title">
        <div className="section-head">
          <h2 id="notebook-title">My notebook</h2>
        </div>
        <p className="settings-copy">
          Your goal and phrase appear at the top of the Today page. The notebook
          color becomes the color of the whole app.
        </p>
        <GoalCard
          goal={state.goal}
          motto={state.motto}
          color={state.themeColor}
          onSave={saveGoal}
          headingLevel={3}
        />
      </section>
      <div className="settings-grid">
        <section className="panel">
          <div className="panel-title">
            <h2>Student profile</h2>
            <span className="plan-chip">
              {plan === "premium" ? "Premium" : "Free"} plan
            </span>
          </div>
          <div className="field">
            <label>Name</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input className="input" value={user.email || "Guest mode (no email)"} disabled />
          </div>
          <div className="field">
            <label>School year</label>
            <select
              className="select-input"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              {SCHOOL_YEARS.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <SubjectPicker value={subjects} onChange={setSubjects} year={year} legend="Your subjects" />
          </div>
          <button
            className="primary"
            onClick={() =>
              save(name, year, subjects)
            }
          >
            Save profile
          </button>
        </section>
        <section className="panel">
          <h2>Your data</h2>
          <p className="settings-copy">
            Online data is only saved once the app confirms the
            sync.
          </p>
          <p className="field-hint" role="status">
            {syncStatus === "saved"
              ? "Sync confirmed."
              : syncStatus === "saving"
                ? "Syncing…"
                : syncStatus === "error"
                  ? "Sync error; local changes are not confirmed."
                  : "No online sync yet."}
          </p>
          <button className="secondary settings-action" onClick={exportData}>
            <FileText size={15} /> Export this data
          </button>
          <button className="secondary settings-action" onClick={onBilling}>
            <Zap size={15} /> View plan
          </button>
          <div className="privacy-card">
            <ShieldCheck />
            <div>
              <b>Privacy</b>
              <small>
                Messages are sent to the AI service only when you ask for an
                answer and the assistant is active. Do not enter sensitive
                personal data.
              </small>
            </div>
          </div>
          <div className="danger-zone">
            <b>Delete online account</b>
            <p>Request deletion of your account and associated data.</p>
            <button className="danger-btn" onClick={deleteAccount}>
              Delete my account
            </button>
          </div>
        </section>
      </div>
      <div className="minor-note">
        If you are a minor, involve a parent or guardian in creating your
        account and in using AI. StudyAI does not collect payments in this
        version.
      </div>
    </>
  );
}

