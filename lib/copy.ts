/** Textos partilhados da aplicação. Centralizados para manter o pt-PT consistente. */

/** Mensagens de erro de autenticação do Supabase, traduzidas. */
export const LOGIN_ERRORS: { match: string[]; pt: string }[] = [
  {
    match: ["invalid login credentials"],
    pt: "Email ou palavra-passe incorretos.",
  },
  {
    match: ["email not confirmed"],
    pt: "Confirma o email antes de iniciares sessão. Se não recebeste o link, reenvia abaixo.",
  },
  {
    match: ["already confirmed"],
    pt: "Este email já está confirmado. Podes iniciar sessão.",
  },
  {
    match: ["user already registered"],
    pt: "Já existe uma conta com este email. Inicia sessão ou repõe a palavra-passe.",
  },
  {
    match: ["password should be at least"],
    pt: "A palavra-passe tem de ter pelo menos 8 caracteres.",
  },
  {
    match: ["unable to validate email"],
    pt: "O email indicado não parece válido.",
  },
  {
    match: ["email address not authorized"],
    pt: "Este projeto ainda não tem o envio de email autorizado. Contacta o responsável.",
  },
  {
    match: ["rate limit"],
    pt: "Muitas tentativas. Tenta novamente dentro de alguns minutos.",
  },
  {
    match: ["security purposes", "only request this after"],
    pt: "Espera um pouco antes de pedir outro email. O Supabase limita os reenvios.",
  },
];

/** Notas de estado vazio, para não deixar ecrãs sem orientação. */
export const EMPTY_COPY = {
  tasks: "Ainda não tens tarefas abertas. Cria o primeiro passo.",
  calendar: "Ainda não há prazos. Cria um evento para começares.",
  chat: "Escreve uma pergunta para começares. Podes pedir uma explicação passo a passo, um exemplo ou um plano de estudo.",
  summaries: "Cola apontamentos para pedir à IA um resumo organizado.",
  subjects: "Ainda não tens disciplinas. Adiciona-as no Perfil para começares.",
} as const;

/** Sugestões de arranque do chat (primeira mensagem). */
export const CHAT_SUGGESTIONS: [string, string][] = [
  [
    "Exemplo resolvido",
    "Resolve uma equação do 2.º grau passo a passo e confirma a solução.",
  ],
  [
    "Revisão guiada",
    "Faz-me 3 perguntas sobre a Revolução Francesa, uma de cada vez, e explica os meus erros.",
  ],
  [
    "Plano semanal",
    "Ajuda-me a organizar 5 sessões para estudar Matemática A esta semana. Pergunta primeiro a data do teste.",
  ],
];
