import Link from "next/link";

export const metadata = {
  title: "Sobre a StudyAI — missão, equipa e produto",
  description:
    "A StudyAI é uma plataforma de estudo com IA para o 7.º ao 12.º ano em Portugal, criada por três estudantes.",
};

export default function AboutPage() {
  return (
    <main className="legal-page about-page">
      <Link href="/" className="legal-brand">
        StudyAI
      </Link>
      <div className="eyebrow">Sobre nós</div>
      <h1>A tua IA para estudar, organizar e construir o teu futuro.</h1>
      <p className="legal-lead">
        A StudyAI é uma plataforma de estudo criada por três estudantes do
        ensino secundário, em Portugal. Existe por uma razão simples: estudar
        sozinho é difícil quando ninguém explica o caminho.
      </p>

      <section>
        <h2>O problema</h2>
        <p>
          Um aluno do 7.º ao 12.º ano usa, em média, cinco ferramentas
          diferentes para estudar: o caderno, o grupo de turma, motores de
          busca, vídeos e uma aplicação de tarefas. A informação existe, mas
          está espalhada. Quando a matéria aperta ou os prazos se acumulam, a
          pergunta que fica é sempre a mesma: <b>por onde começo?</b>
        </p>
      </section>

      <section>
        <h2>A nossa resposta</h2>
        <p>
          A StudyAI junta num só espaço o assistente que explica passo a passo,
          o gerador de resumos, as tarefas, o calendário, o Pomodoro e um
          construtor de CV. O objetivo não é dar a resposta final: é ensinar o
          raciocínio para que o aluno consiga resolver a próxima sozinho.
        </p>
      </section>

      <section>
        <h2>Em que acreditamos</h2>
        <p>
          <b>Explicar, não substituir.</b> A IA é instruída a guiar por passos e
          a admitir quando não sabe, em vez de inventar factos.
        </p>
        <p>
          <b>Privacidade desde o início.</b> O produto é usado sobretudo por
          menores, por isso os dados são tratados com cuidado: há exportação de
          dados, eliminação de conta e pedido de autorização do encarregado de
          educação no registo.
        </p>
        <p>
          <b>Português de Portugal.</b> Feito para o currículo português, com
          linguagem e contexto de escola portuguesa.
        </p>
      </section>

      <section>
        <h2>A equipa</h2>
        <p>
          Pedro Ramos, Martim e Vicente — estudantes responsáveis pelo produto,
          pelo design e pelo desenvolvimento. A StudyAI começou como um trabalho
          escolar de criação de empresa e está a ser desenvolvida como um
          produto real.
        </p>
        <p>
          O código do projeto está disponível em{" "}
          <a href="https://github.com/pdramos/study" rel="noreferrer">
            github.com/pdramos/study
          </a>
          .
        </p>
      </section>

      <section>
        <h2>O produto hoje</h2>
        <p>
          A versão atual já inclui contas, assistente de IA, resumos, tarefas,
          calendário, Pomodoro, construtor de CV e perfil de estudante. O plano
          Free tem limites de utilização da IA; o Premium não tem limite. A
          ativação Premium é gerida pela equipa e ainda não são aceites
          pagamentos no site.
        </p>
      </section>

      <Link href="/" className="secondary legal-back">
        ← Voltar à StudyAI
      </Link>
    </main>
  );
}
