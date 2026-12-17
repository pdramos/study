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
  // Registo: as disciplinas escolhem-se com toques, conforme o ano.
  const [signupYear, setSignupYear] = useState("11.º ano");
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
        "O link de confirmação expirou ou já foi usado. Pede um novo email ou inicia sessão.",
      );
    } else if (auth === "confirmed") {
      setLinkTone("success");
      setLinkNotice("Email confirmado. Já podes iniciar sessão.");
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
            <div className="hero-kicker">Contas online</div>
            <h1>Falta ligar o serviço de contas.</h1>
            <p>
              Este ambiente ainda não tem o Supabase configurado. Sem essas
              credenciais não é possível criar contas nem garantir limites por
              utilizador — por isso não há modo de demonstração.
            </p>
          </div>
          <div className="small-note">
            StudyAI · autenticação e dados por conta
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
              ← Voltar à página inicial
            </button>
            <div className="eyebrow">Configuração necessária</div>
            <h2>Contas ainda não disponíveis.</h2>
            <p>
              O proprietário do projeto tem de configurar as variáveis do
              Supabase antes de ativar o início de sessão e o registo.
            </p>
            <div className="notice">
              São necessárias as chaves públicas e a chave administrativa do
              Supabase, e a migração SQL em <code>supabase/migrations</code>.
            </div>
            {process.env.NODE_ENV === "development" && (
              <p className="small-note">
                Desenvolvimento: consulta o README para configurar o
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
            <div className="hero-kicker">Aprende ao teu ritmo</div>
            <h1>O teu espaço de estudo, em qualquer dispositivo.</h1>
            <p>
              Cria uma conta para guardar tarefas, resumos e conversas. O plano
              Free inclui limites diários de IA; o Premium não tem limite.
            </p>
          </div>
          <div className="small-note">
            StudyAI · contas protegidas e dados sincronizados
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
              ← Voltar à página inicial
            </button>
            <div className="eyebrow">
              {authView === "login" ? "Olá de novo" : "Começa aqui"}
            </div>
            <h2>
              {authView === "login" ? "Entra na StudyAI" : "Cria a tua conta"}
            </h2>
            <p>
              {authView === "login"
                ? "Continua de onde ficaste."
                : "O teu espaço de estudo começa aqui."}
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
                  <label htmlFor="name">Nome</label>
                  <input
                    id="name"
                    name="name"
                    className="input"
                    autoComplete="name"
                    required
                    placeholder="Como te chamamos?"
                  />
                </div>
                <div className="field">
                  <label htmlFor="year">Ano escolar</label>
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
                  <small className="field-hint">Toca nas tuas disciplinas. Podes alterá-las mais tarde.</small>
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
                placeholder="tu@exemplo.pt"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="password">Palavra-passe</label>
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
                placeholder="Pelo menos 8 caracteres"
              />
            </div>
            {authView === "login" && hasSupabase && (
              <button
                type="button"
                className="recover-link"
                onClick={() => onRecover(emailInput)}
                disabled={busy}
              >
                Esqueceste-te da palavra-passe?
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
                    Li e aceito os <a href="/terms">Termos de utilização</a> e a{" "}
                    <a href="/privacy">Política de privacidade</a>.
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
                    Confirmo que tenho autorização para criar uma conta. Se sou
                    menor de idade, obtive autorização do meu encarregado de
                    educação. Este protótipo não verifica essa autorização.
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
                      ? "A reenviar…"
                      : "Reenviar email de confirmação"}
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
                  ? "A entrar…"
                  : "Entrar"
                : busy
                  ? "A criar conta…"
                  : "Criar conta"}{" "}
              {!busy && <ArrowRight size={14} />}
            </button>
            <p className="small-note" style={{ marginTop: 15 }}>
              {authView === "signup" ? (
                <>
                  A conta requer confirmação do email. A reposição de
                  palavra-passe está disponível no início de sessão.
                </>
              ) : (
                <>
                  Ao iniciar sessão, aplica-se a versão atual dos{" "}
                  <a href="/terms">Termos de utilização</a> e da{" "}
                  <a href="/privacy">Política de privacidade</a>.
                </>
              )}
            </p>
            <div className="auth-switch">
              {authView === "login"
                ? "Ainda não tens conta?"
                : "Já tens conta?"}{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  setAuthView(authView === "login" ? "signup" : "login")
                }
              >
                {authView === "login" ? "Criar conta" : "Iniciar sessão"}
              </button>
            </div>
            <div className="auth-switch">
              Só queres espreitar?{" "}
              <button type="button" disabled={busy || guestBusy} onClick={onGuest}>
                Experimentar sem conta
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
          aria-label="Principal"
          className={menu ? "open" : ""}
          onClick={() => setMenu(false)}
        >
          <a href="#como-funciona">Como funciona</a>
          <a href="#ferramentas">Ferramentas</a>
          <a href="#precos">Planos</a>
          <a href="/sobre">Sobre</a>
        </nav>
        <div className="landing-actions">
          <button
            className="login-link"
            onClick={() => {
              setAuthView("login");
              setOpen(true);
            }}
          >
            Iniciar sessão
          </button>
          <button
            className="primary"
            onClick={() => {
              setAuthView("signup");
              setOpen(true);
            }}
          >
            Criar conta <ArrowRight size={14} />
          </button>
        </div>
        <button
          className="icon-btn landing-menu"
          onClick={() => setMenu(!menu)}
          type="button"
          aria-label={menu ? "Fechar menu" : "Abrir menu"}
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
            Iniciar sessão
          </button>
        </div>
      )}

      <section className="landing-hero">
        <div className="landing-copy">
          <div className="landing-pill">
            <Sparkles size={13} /> Feito para o 7.º ao 12.º ano em Portugal
          </div>
          <h1>
            Sabe sempre o que <span>estudar a seguir.</span>
          </h1>
          <p>
            A StudyAI junta assistente, resumos e organização num só espaço.
            Começa pelo próximo passo — e percebe a matéria, em vez de só copiar
            a resposta.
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
                  <LoaderCircle className="spin" size={15} /> A entrar…
                </>
              ) : (
                <>
                  Experimentar sem conta <ArrowRight size={15} />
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
              Criar conta grátis
            </button>
            <button
              className="learn-link"
              onClick={() => {
                setAuthView("login");
                setOpen(true);
              }}
            >
              <span>→</span> Já tenho conta
            </button>
          </div>
          <div className="trustline">
            <span id="guest-note">
              Sem email nem palavra-passe. Grátis, sem cartão. Se és menor,
              pede autorização a um encarregado de educação.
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
              <small>Pré-visualização</small>
            </div>
            <div className="mock-content">
              <div className="mock-greet">Olá, Inês.</div>
              <div className="mock-goal">
                <small>O meu objetivo</small>
                <b>Entrar em Medicina</b>
              </div>
              <div className="mock-priority">
                <div className="mock-kicker">
                  Agora <span>Hoje</span>
                </div>
                <b>Acabar o resumo de Biologia</b>
                <small>Biologia e Geologia · Abre o assistente</small>
                <span className="mock-button">
                  Estudar agora <ArrowRight />
                </span>
              </div>
              <div className="mock-tiny-title">A seguir</div>
              <div className="mock-event">
                <i /> <span>Ler o capítulo 4 de Português · Amanhã</span>
              </div>
              <div className="mock-event">
                <i style={{ background: "#1e7a52" }} />{" "}
                <span>Rever funções quadráticas · Esta semana</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-section" id="como-funciona">
        <div className="section-intro">
          <div className="eyebrow">Como funciona</div>
          <h2>
            Um passo de cada vez.
            <br />
            Sempre com o porquê.
          </h2>
          <p>
            A StudyAI não despeja respostas. Guia-te pela matéria até
            conseguires resolver sozinho.
          </p>
        </div>
        <div className="landing-steps">
          <article className="step-card">
            <span>01</span>
            <h3>Diz o que queres aprender</h3>
            <p>
              Escolhe a disciplina e escreve a dúvida, o enunciado ou cola os
              apontamentos da aula.
            </p>
          </article>
          <article className="step-card">
            <span>02</span>
            <h3>Recebe um caminho, não um atalho</h3>
            <p>
              A IA divide o problema em passos, faz perguntas e explica cada
              parte em português europeu.
            </p>
          </article>
          <article className="step-card">
            <span>03</span>
            <h3>Organiza e acompanha</h3>
            <p>
              Transforma o estudo em tarefas e sessões de foco, e vê o
              progresso a crescer na semana.
            </p>
          </article>
        </div>
      </section>

      <section className="landing-tools" id="ferramentas">
        <div>
          <div className="eyebrow">Ferramentas</div>
          <h2>
            Tudo o que precisas
            <br />
            para estudar melhor.
          </h2>
          <p>
            Um espaço único para organizar o estudo e tirar dúvidas, sem andar a
            saltar entre cinco aplicações.
          </p>
          <button
            className="primary"
            onClick={() => {
              setAuthView("signup");
              setOpen(true);
            }}
          >
            Criar conta grátis <ArrowRight size={14} />
          </button>
        </div>
        <div className="landing-tool-list">
          <div>
            <span className="tool-badge purple">
              <Sparkles />
            </span>
            <b>Estudar</b>
            <small>Assistente, resumos e disciplinas</small>
          </div>
          <div>
            <span className="tool-badge green">
              <ListChecks />
            </span>
            <b>Organizar</b>
            <small>Tarefas, calendário e sessões de foco</small>
          </div>
          <div>
            <span className="tool-badge orange">
              <BriefcaseBusiness />
            </span>
            <b>Preparar</b>
            <small>Currículo e próximos passos</small>
          </div>
        </div>
      </section>

      <section className="landing-section" id="seguranca">
        <div className="section-intro">
          <div className="eyebrow">Privacidade</div>
          <h2>
            Feito com cuidado.
            <br />
            Porque são dados de menores.
          </h2>
          <p>
            Privacidade não é um extra: é parte do produto desde o primeiro dia.
          </p>
        </div>
        <div className="privacy-strip">
          <div className="privacy-item">
            <ShieldCheck />
            <div>
              <b>Dados sob controlo</b>
              <small>Exporta os teus dados ou elimina a conta no perfil.</small>
            </div>
          </div>
          <div className="privacy-item">
            <Users />
            <div>
              <b>Pensado para famílias</b>
              <small>
                No registo, quem é menor confirma que tem autorização do
                encarregado de educação. Ainda não verificamos essa
                autorização.
              </small>
            </div>
          </div>
          <div className="privacy-item">
            <Target />
            <div>
              <b>Usa a IA com espírito crítico</b>
              <small>
                A IA pode errar — confirma sempre com os teus materiais e
                professores.
              </small>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-pricing" id="precos">
        <div className="eyebrow">Planos</div>
        <h2>
          Começa grátis.
          <br />
          Sem limites quando precisares.
        </h2>
        <p>Uma conta, dois níveis de utilização. Sem cartão para começar.</p>
        <div className="landing-plan-grid">
          <article className="landing-plan-card">
            <div className="landing-plan-top">
              <small>StudyAI Free</small>
              <span className="plan-badge">Para começar</span>
            </div>
            <b>Organiza o estudo e experimenta a IA.</b>
            <ul>
              <li>
                <Check size={13} /> {Number(freeLimits.questionsPerDay)}{" "}
                perguntas à IA por dia
              </li>
              <li>
                <Check size={13} /> {Number(freeLimits.summariesPerMonth)}{" "}
                resumos por mês
              </li>
              <li>
                <Check size={13} /> Tarefas, calendário, foco e currículo
              </li>
            </ul>
            <button
              className="primary"
              onClick={() => {
                setAuthView("signup");
                setOpen(true);
              }}
            >
              Criar conta grátis <ArrowRight size={14} />
            </button>
          </article>
          <article className="landing-plan-card is-premium">
            <div className="landing-plan-top">
              <small>StudyAI Premium</small>
              <span className="plan-badge">
                <Zap size={11} /> Sem limite
              </span>
            </div>
            <b>Para quem usa a IA todos os dias.</b>
            <ul>
              <li>
                <Check size={13} /> Perguntas à IA sem limite
              </li>
              <li>
                <Check size={13} /> Resumos sem limite
              </li>
              <li>
                <Check size={13} /> Tudo o que está incluído no Free
              </li>
            </ul>
            <div className="landing-plan-meta">
              A ativação Premium é gerida pela equipa nesta versão. Não são
              feitas cobranças no site.
            </div>
          </article>
        </div>
        <div className="landing-footnote">
          O Free tem limites de utilização da IA. O Premium não tem limite de
          perguntas nem de resumos. A subscrição automática ainda não está
          ativa.
        </div>
      </section>

      <section className="landing-section" id="equipa">
        <div className="section-intro">
          <div className="eyebrow">Quem somos</div>
          <h2>
            Um projeto de três estudantes,
            <br />
            para estudantes.
          </h2>
          <p>
            A StudyAI nasceu num trabalho escolar de criação de empresa, com um
            objetivo simples: construir a ferramenta que gostaríamos de ter tido
            mais cedo.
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
            <small>Produto e desenvolvimento</small>
          </div>
          <div className="team-card">
            <b>Martim</b>
            <small>Equipa StudyAI</small>
          </div>
          <div className="team-card">
            <b>Vicente</b>
            <small>Equipa StudyAI</small>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <Brand />
        <span>© 2026 StudyAI. Aprende ao teu ritmo.</span>
        <span>
          <a href="/sobre">Sobre</a> · <a href="/privacy">Privacidade</a> ·{" "}
          <a href="/terms">Termos</a>
        </span>
      </footer>
    </div>
  );
}

