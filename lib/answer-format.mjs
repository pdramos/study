const FRACTIONS = /\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g;
const SYMBOLS = [
  ["\\leq", "≤"],
  ["\\le", "≤"],
  ["\\geq", "≥"],
  ["\\ge", "≥"],
  ["\\neq", "≠"],
  ["\\ne", "≠"],
  ["\\approx", "≈"],
  ["\\equiv", "≡"],
  ["\\times", "×"],
  ["\\cdot", "·"],
  ["\\div", "÷"],
  ["\\pm", "±"],
  ["\\rightarrow", "→"],
  ["\\Rightarrow", "⇒"],
  ["\\to", "→"],
  ["\\infty", "∞"],
  ["\\partial", "∂"],
  ["\\alpha", "α"],
  ["\\beta", "β"],
  ["\\theta", "θ"],
  ["\\Delta", "Δ"],
  ["\\delta", "δ"],
  ["\\sum", "Σ"],
  ["\\int", "∫"],
  ["\\pi", "π"],
  ["\\euro", "€"],
];

/**
 * Converte os restos de LaTeX mais comuns numa resposta legível em texto
 * simples. Não tenta ser um interpretador de LaTeX: serve para evitar que o
 * aluno veja delimitadores e comandos em bruto no chat.
 */
export function normalizeStudyAnswer(value) {
  if (typeof value !== "string") return "";

  let text = value;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const next = text.replace(FRACTIONS, "($1)/($2)");
    if (next === text) break;
    text = next;
  }

  text = text
    .replace(
      /\\sqrt(?:\[([^\]]*)\])?\{([^{}]*)\}/g,
      (_match, index, body) => (index ? `${index}√(${body})` : `√(${body})`),
    )
    .replace(/\\text\{([^{}]*)\}/g, "$1")
    .replace(/\\mathrm\{([^{}]*)\}/g, "$1")
    .replace(/\\mathbf\{([^{}]*)\}/g, "$1")
    .replace(/\\left|\\right/g, "")
    .replace(/\\begin\{[^}]+\}|\\end\{[^}]+\}/g, "")
    .replace(/\\qquad|\\quad/g, " ")
    .replace(/\\[,;:!]/g, "")
    .replace(/\\displaystyle|\\limits|\\nolimits/g, "");

  for (const [from, to] of SYMBOLS) {
    text = text.split(from).join(to);
  }

  return text
    .replace(/\\\(/g, "")
    .replace(/\\\)/g, "")
    .replace(/\\\[/g, "")
    .replace(/\\\]/g, "")
    .replace(/\$\$/g, "")
    .replace(/\\\\/g, "\n")
    .replace(/\\([a-zA-Z]+)/g, "$1")
    .replace(/\\ /g, " ")
    .replace(/\u2011/g, "-")
    .replace(/\bauto-estradas?\b/gi, (word) =>
      word.toLowerCase().endsWith("s") ? "autoestradas" : "autoestrada",
    )
    .replace(/\bco-financiamento\b/gi, "cofinanciamento")
    .replace(/\binfra-estruturas?\b/gi, (word) =>
      word.toLowerCase().endsWith("s") ? "infraestruturas" : "infraestrutura",
    )
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/```[a-zA-Z0-9-]*\n?([\s\S]*?)```/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^>\s?/gm, "")
    .replace(/^\s*(?:---+|\*\*\*+|___+)\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
