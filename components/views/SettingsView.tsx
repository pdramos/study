"use client";

import { useState } from "react";
import { FileText, ShieldCheck, Zap } from "lucide-react";
import { SCHOOL_YEARS, type SavedState, type User } from "@/lib/app-types";


export default function SettingsView({
  state,
  user,
  plan,
  syncStatus,
  save,
  exportData,
  deleteAccount,
  onBilling,
}: {
  state: SavedState;
  user: User;
  plan: "free" | "premium";
  syncStatus: "local" | "saving" | "saved" | "error";
  save: (name: string, year: string, subjects: string[]) => void;
  exportData: () => void;
  deleteAccount: () => void;
  onBilling: () => void;
}) {
  const [name, setName] = useState(state.name);
  const [year, setYear] = useState(state.year);
  const [subjects, setSubjects] = useState(state.subjects.join(", "));
  return (
    <>
      <div className="view-head">
        <div>
          <div className="eyebrow">Conta · privacidade</div>
          <h1 className="view-title">Perfil</h1>
          <p className="view-desc">
            Revê as tuas preferências, exporta os dados da StudyAI ou elimina a
            conta.
          </p>
        </div>
      </div>
      <div className="settings-grid">
        <section className="panel">
          <div className="panel-title">
            <h3>Perfil de estudante</h3>
            <span className="plan-chip">
              Plano {plan === "premium" ? "Premium" : "Free"}
            </span>
          </div>
          <div className="field">
            <label>Nome</label>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Email</label>
            <input className="input" value={user.email} disabled />
          </div>
          <div className="field">
            <label>Ano escolar</label>
            <select
              className="select-input"
              value={year}
              onChange={(e) => setYear(e.target.value)}
            >
              {[
                "7.º ano",
                "8.º ano",
                "9.º ano",
                "10.º ano",
                "11.º ano",
                "12.º ano",
                "Ensino superior",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Disciplinas (separadas por vírgulas)</label>
            <input
              className="input"
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
            />
          </div>
          <button
            className="primary"
            onClick={() =>
              save(
                name,
                year,
                subjects
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              )
            }
          >
            Guardar perfil
          </button>
        </section>
        <section className="panel">
          <h3>Os teus dados</h3>
          <p className="settings-copy">
            Os dados online só ficam guardados quando a aplicação confirma a
            sincronização.
          </p>
          <p className="field-hint" role="status">
            {syncStatus === "saved"
              ? "Sincronização confirmada."
              : syncStatus === "saving"
                ? "A sincronizar…"
                : syncStatus === "error"
                  ? "Erro de sincronização; as alterações locais não estão confirmadas."
                  : "Ainda não há sincronização online."}
          </p>
          <button className="secondary settings-action" onClick={exportData}>
            <FileText size={15} /> Exportar estes dados
          </button>
          <button className="secondary settings-action" onClick={onBilling}>
            <Zap size={15} /> Consultar plano
          </button>
          <div className="privacy-card">
            <ShieldCheck />
            <div>
              <b>Privacidade</b>
              <small>
                As mensagens são enviadas ao serviço de IA apenas quando pedes
                uma resposta e o assistente está ativo. Não introduzas dados
                pessoais sensíveis.
              </small>
            </div>
          </div>
          <div className="danger-zone">
            <b>Eliminar conta online</b>
            <p>Pede a eliminação da conta e dos dados associados.</p>
            <button className="danger-btn" onClick={deleteAccount}>
              Eliminar a minha conta
            </button>
          </div>
        </section>
      </div>
      <div className="minor-note">
        Se és menor de idade, envolve o teu encarregado de educação na criação
        da conta e na utilização da IA. A StudyAI não recolhe pagamentos nesta
        versão.
      </div>
    </>
  );
}
