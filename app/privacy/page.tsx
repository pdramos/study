import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">Rascunho para revisão</div>
      <h1>Privacidade e dados pessoais</h1>
      <p className="legal-lead">
        Esta minuta não é uma política jurídica pronta para lançamento. Os dados
        do responsável, contactos, prazos de retenção e acordos com fornecedores
        têm de ser revistos e preenchidos pela entidade responsável.
      </p>

      <section>
        <h2>Quem é responsável</h2>
        <p>
          A StudyAI é um projeto em desenvolvimento. Antes de recolher dados
          reais, identifica aqui a entidade responsável pelo tratamento, morada
          e contacto de privacidade: <b>[preencher antes do lançamento]</b>.
        </p>
      </section>

      <section>
        <h2>Que dados usa a aplicação</h2>
        <p>
          Com uma conta, são guardados o email, o nome, o ano escolar, as
          disciplinas, as tarefas, as conversas com o assistente, os resumos e
          os contadores de utilização. Estes dados ficam associados à conta na
          base de dados Supabase configurada pelo responsável do projeto.
        </p>
        <p>
          O navegador guarda uma cópia local para melhorar a utilização e evitar
          perdas de ligação. Podes exportar os dados ou eliminar a conta na área
          de perfil.
        </p>
      </section>

      <section>
        <h2>Utilização de IA</h2>
        <p>
          Quando o servidor tem uma chave de fornecedor configurada, cada
          pergunta ou texto de resumo é enviado a esse fornecedor (por exemplo
          Groq) para gerar a resposta. Sem chave configurada, a funcionalidade
          fica indisponível e nenhum texto é enviado para fora. Não incluas
          nomes completos, moradas, dados de saúde ou outros dados pessoais nos
          apontamentos.
        </p>
        <p>
          Existem limites por conta no plano Free. O plano Premium não tem
          limite de perguntas nem de resumos. A contagem é feita no servidor e
          não pode ser alterada pelo cliente.
        </p>
      </section>

      <section>
        <h2>Menores</h2>
        <p>
          A StudyAI destina-se em grande parte a menores. O registo pede uma
          confirmação de autorização do encarregado de educação, mas esta versão
          não verifica idade nem essa autorização de forma independente. Antes
          de disponibilizar contas a menores em produção, é necessário definir e
          validar um fluxo apropriado de consentimento e autorização.
        </p>
      </section>

      <section>
        <h2>Os teus controlos</h2>
        <p>
          Podes exportar os dados da conta e eliminar a conta na área Perfil e
          privacidade. A eliminação remove o utilizador autenticado e os
          registos associados através das regras da base de dados.
        </p>
      </section>

      <section>
        <h2>Fornecedores e conservação</h2>
        <p>
          A aplicação usa Supabase para autenticação e base de dados, Vercel
          para alojamento e um fornecedor de IA para as respostas. Os contratos
          de tratamento de dados, as localizações dos servidores e os prazos de
          conservação têm de ser confirmados e documentados antes do lançamento.
          <b> [preencher antes do lançamento]</b>.
        </p>
      </section>

      <section>
        <h2>Contacto</h2>
        <p>
          Contacto de privacidade: <b>[preencher antes do lançamento]</b>. Esta
          minuta não substitui uma política revista por profissional
          qualificado.
        </p>
      </section>

      <Link href="/" className="secondary legal-back">
        ← Voltar à StudyAI
      </Link>
    </main>
  );
}
