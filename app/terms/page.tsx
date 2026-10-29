import Link from "next/link";
import { getPlanLimits } from "@/lib/plans.mjs";

const freeLimits = getPlanLimits("free");

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">Rascunho para revisão</div>
      <h1>Termos de utilização</h1>
      <p className="legal-lead">
        Esta minuta descreve a versão atual do serviço. Antes do lançamento
        comercial, os termos completos, a entidade responsável e os mecanismos
        de apoio precisam de validação jurídica em Portugal e na UE.
      </p>

      <section>
        <h2>O que é a StudyAI</h2>
        <p>
          A versão atual inclui um assistente de IA, resumos, ferramentas de
          organização, um temporizador Pomodoro e um rascunho de CV. As contas
          online estão ativas quando o serviço de autenticação está configurado.
          A subscrição automática Premium ainda não está ativa e não são aceites
          pagamentos neste site.
        </p>
      </section>

      <section>
        <h2>Utilização responsável</h2>
        <p>
          As respostas automáticas podem conter erros. Usa a plataforma como
          apoio para compreender e rever. Confirma respostas com os materiais e
          professores. Exercícios criados pela aplicação não são exames
          oficiais. Não uses a plataforma para copiar, assediar ou partilhar
          dados pessoais de terceiros.
        </p>
      </section>

      <section>
        <h2>Contas de estudantes</h2>
        <p>
          A criação de conta exige um email válido e confirmação do email. O
          formulário pede uma confirmação de autorização do encarregado de
          educação para menores, mas esta versão não verifica idade nem essa
          autorização de forma independente. O responsável deve garantir que o
          fluxo é adequado antes de disponibilizar o serviço a menores.
        </p>
      </section>

      <section>
        <h2>Planos e limites</h2>
        <p>
          O plano Free inclui {freeLimits.questionsPerDay} perguntas à IA por dia
          e {freeLimits.summariesPerMonth} resumos por mês. O
          plano Premium não tem limite de perguntas nem de resumos. Os limites
          são aplicados no servidor. A ativação Premium é gerida pela equipa
          nesta versão e não existe checkout público.
        </p>
        <p>
          Renovação, cancelamento, reembolso, impostos e informação
          pré-contratual terão de ser apresentados antes de ativar uma
          subscrição comercial.
        </p>
      </section>

      <section>
        <h2>Conteúdo e disponibilidade</h2>
        <p>
          O estudante mantém a responsabilidade por rever o seu CV, resumos e
          demais conteúdo antes de o utilizar. A StudyAI não garante notas,
          emprego nem resultados específicos. O serviço pode ficar
          temporariamente indisponível por manutenção ou falhas de fornecedores.
        </p>
      </section>

      <section>
        <h2>Contacto</h2>
        <p>
          Responsável pelo serviço e contacto:{" "}
          <b>[preencher antes do lançamento]</b>. Esta minuta não substitui
          termos legais revistos por profissional qualificado.
        </p>
      </section>

      <Link href="/" className="primary legal-back">
        Voltar à StudyAI
      </Link>
    </main>
  );
}
