"use client";

import { BriefcaseBusiness, FileText, Sparkles, WandSparkles } from "lucide-react";
import type { CvProfile } from "@/lib/app-types";
import PageHeader from "@/components/PageHeader";


export default function CareerView({
  form,
  setForm,
  cv,
  setCv,
  create,
  download,
  print,
}: {
  form: CvProfile;
  setForm: (v: CvProfile) => void;
  cv: string;
  setCv: (v: string) => void;
  create: () => void;
  download: () => void;
  print: () => void;
}) {
  const update = (k: keyof typeof form, v: string) =>
    setForm({ ...form, [k]: v });
  return (
    <>
      <PageHeader
        title="CV"
        desc="Create a first draft from your own information. This builder does not use AI."
      />
      <div className="career-grid">
        <section className="panel">
          <div className="panel-title">
            <h2>CV builder</h2>
            <span className="draft-status">DRAFT</span>
          </div>
          <div className="field">
            <label>Name</label>
            <input
              className="input"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Your name"
            />
          </div>
          <div className="field">
            <label>Contact email</label>
            <input
              className="input"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div className="field">
            <label>Objective or area of interest</label>
            <textarea
              className="input"
              value={form.objective}
              onChange={(e) => update("objective", e.target.value)}
              placeholder="What kind of opportunity are you looking for?"
            />
          </div>
          <div className="field">
            <label>Education</label>
            <textarea
              className="input"
              value={form.education}
              onChange={(e) => update("education", e.target.value)}
              placeholder="School, grade, courses or training you have completed…"
            />
          </div>
          <div className="field">
            <label>Skills you can demonstrate</label>
            <textarea
              className="input"
              value={form.skills}
              onChange={(e) => update("skills", e.target.value)}
              placeholder="E.g. teamwork, Excel…"
            />
          </div>
          <div className="notice">
            Check every detail. This builder only organizes what you write.
            It does not invent experience, skills or qualifications.
          </div>
          <button className="primary" onClick={create}>
            <WandSparkles size={14} /> Create draft
          </button>
        </section>
        <section className="panel cv-preview">
          <div className="panel-title">
            <h2>Preview</h2>
            <div className="cv-actions">
              <button className="secondary" onClick={download}>
                <FileText size={13} /> .txt
              </button>
              <button className="secondary" onClick={print}>
                <FileText size={13} /> Save as PDF
              </button>
            </div>
          </div>
          {cv ? (
            <textarea
              aria-label="Edit CV"
              className="input cv-edit"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
            />
          ) : (
            <div className="cv-empty">
              <div>
                <BriefcaseBusiness />
              </div>
              <b>Your CV will appear here</b>
              <small>Fill in the fields and create your first draft.</small>
            </div>
          )}
          <div className="coming-soon">
            <Sparkles size={14} /> Templates, cover letters and interview practice
            are planned for Phase 2.
          </div>
        </section>
      </div>
    </>
  );
}

