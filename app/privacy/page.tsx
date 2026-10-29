import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">Projeto escolar</div>
      <h1>Privacidade e dados pessoais</h1>
      <p className="legal-lead">
        A StudyAI é um trabalho escolar, sem fins comerciais e sem empresa por
        trás. Esta página explica, de forma simples e honesta, que dados a
        aplicação guarda e o que podes fazer com eles.
      </p>

      <section>
        <h2>Quem é responsável</h2>
        <p>
          A aplicação foi criada por um estudante no âmbito de um trabalho escolar.
          Não existe uma entidade registada responsável pelo tratamento de
          dados. Por isso, não uses a StudyAI para guardar informação sensível
          e, se fores menor, cria conta apenas com conhecimento do teu
          encarregado de educação.
        </p>
      </section>

      <section>
        <h2>Que dados usa a aplicação</h2>
        <p>
          Com uma conta, são guardados o email, o nome, o ano escolar, as
          disciplinas, as tarefas, as conversas com o assistente, os resumos, o
          CV e os contadores de utilização. Estes dados ficam associados à tua
          conta numa base de dados Supabase alojada na União Europeia
          (Irlanda).
        </p>
        <p>
          O navegador guarda apenas a preferência de tema e o temporizador
          Pomodoro em curso. Os dados da conta não ficam guardados no
          navegador.
        </p>
      </section>

      <section>
        <h2>Utilização de IA</h2>
        <p>
          Cada pergunta ou texto de resumo é enviado ao fornecedor de IA (Groq)
          para gerar a resposta. Esse fornecedor pode processar os pedidos fora
          da União Europeia. Não incluas nomes completos, moradas, dados de
          saúde ou outros dados pessoais nas perguntas e nos apontamentos.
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
          A StudyAI destina-se em grande parte a alunos menores. O registo pede
          que confirmes ter autorização do encarregado de educação, mas a
          aplicação não verifica a idade nem essa autorização.
        </p>
      </section>

      <section>
        <h2>Os teus controlos</h2>
        <p>
          Podes exportar os dados da conta e eliminar a conta na área Perfil e
          privacidade. A eliminação apaga a conta e todos os dados associados
          (estado, perfil e contadores de utilização).
        </p>
      </section>

      <section>
        <h2>Fornecedores e conservação</h2>
        <p>
          A aplicação usa Supabase (autenticação e base de dados, na UE),
          Vercel (alojamento do site) e Groq (respostas da IA). Os dados são
          conservados enquanto a conta existir e apagados quando a eliminas.
          Como é um trabalho escolar, a aplicação pode ser desligada no fim do
          projeto; nesse caso, todos os dados serão apagados.
        </p>
      </section>

      <section>
        <h2>Contacto</h2>
        <p>
          Para dúvidas ou para pedir a eliminação de dados, fala com o autor do
          projeto na escola, ou elimina tu mesmo a conta na área Perfil e
          privacidade. Esta página não é uma política jurídica revista por um
          profissional.
        </p>
      </section>

      <Link href="/" className="secondary legal-back">
        ← Voltar à StudyAI
      </Link>
    </main>
  );
}
