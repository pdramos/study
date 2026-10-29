import Link from "next/link";
import { getPlanLimits } from "@/lib/plans.mjs";

const freeLimits = getPlanLimits("free");

export default function TermsPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">Projeto escolar</div>
      <h1>Termos de utilização</h1>
      <p className="legal-lead">
        A StudyAI é um trabalho escolar, sem fins comerciais. Estes termos
        explicam como a aplicação funciona e o que podes esperar dela.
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
          educação para menores, mas a aplicação não verifica a idade nem essa
          autorização.
        </p>
      </section>

      <section>
        <h2>Planos e limites</h2>
        <p>
          O plano Free inclui {freeLimits.questionsPerDay} perguntas à IA por dia
          e {freeLimits.summariesPerMonth} resumos por mês. O
          plano Premium não tem limite de perguntas nem de resumos. Os limites
          são aplicados no servidor. O Premium é ativado manualmente pelo autor
          do projeto e não existem pagamentos: ninguém paga nada para usar a
          StudyAI.
        </p>
      </section>

      <section>
        <h2>Conteúdo e disponibilidade</h2>
        <p>
          O estudante mantém a responsabilidade por rever o seu CV, resumos e
          demais conteúdo antes de o utilizar. A StudyAI não garante notas,
          emprego nem resultados específicos. O serviço pode ficar
          temporariamente indisponível por manutenção ou falhas de fornecedores,
          e pode ser desligado no fim do projeto escolar.
        </p>
      </section>

      <section>
        <h2>Contacto</h2>
        <p>
          A StudyAI foi criada por um estudante como trabalho escolar e não há uma
          empresa responsável. Para dúvidas, fala com o autor do projeto na
          escola. Estes termos não foram revistos por um profissional.
        </p>
      </section>

      <Link href="/" className="primary legal-back">
        Voltar à StudyAI
      </Link>
    </main>
  );
}
