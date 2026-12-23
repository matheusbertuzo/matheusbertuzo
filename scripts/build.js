// Lê data/profile.json e gera os cartões SVG em assets/ (claro e escuro).
// Uso: node scripts/build.js
const fs = require("node:fs");
const path = require("node:path");

const raiz = path.join(__dirname, "..");
const perfil = JSON.parse(fs.readFileSync(path.join(raiz, "data/profile.json"), "utf8"));

const temas = {
  dark: { fundo: "#120d1f", barra: "#1c1530", borda: "#3a2b63", texto: "#efeaff", suave: "#a99bcf", roxo: "#b794ff", chip: "#231a3d" },
  light: { fundo: "#fbf9ff", barra: "#efe9fd", borda: "#cfc0f5", texto: "#241a3d", suave: "#65588a", roxo: "#6a35d9", chip: "#efe9fd" },
};

const FONTE = "ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace";
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// textLength fixa a largura do texto, porque cada sistema usa uma fonte diferente.
const texto = (x, y, tam, cor, s, extra = "") =>
  `<text x="${x}" y="${y}" font-size="${tam}" fill="${cor}" textLength="${(s.length * tam * 0.6).toFixed(1)}" lengthAdjust="spacingAndGlyphs" ${extra}>${esc(s)}</text>`;

const svg = (w, h, titulo, corpo, css = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(titulo)}" font-family="${FONTE}" xml:space="preserve"><title>${esc(titulo)}</title><style>${css}</style>${corpo}</svg>\n`;

const janela = (t, w, h, titulo) =>
  `<rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="12" fill="${t.fundo}" stroke="${t.borda}" stroke-width="2"/>` +
  `<path d="M2 40V13A11 11 0 0 1 13 2H${w - 13}A11 11 0 0 1 ${w - 2} 13V40Z" fill="${t.barra}"/>` +
  `<rect x="20" y="16" width="10" height="10" rx="2" fill="${t.roxo}"/>` +
  texto(42, 26, 15, t.suave, titulo);

function cabecalho(t) {
  const linhas = [
    { cmd: "dev.nome()", saida: perfil.nome, y: 82, tam: 54, ySaida: 142 },
    { cmd: "dev.foco()", saida: perfil.foco, y: 196, tam: 24, ySaida: 228 },
    { cmd: "dev.busca()", saida: perfil.busca, y: 276, tam: 24, ySaida: 308 },
  ];
  let css =
    "@keyframes digita{from{transform:scaleX(1)}to{transform:scaleX(0)}}" +
    "@keyframes surge{from{opacity:0}to{opacity:1}}" +
    "@keyframes pisca{50%{opacity:0}}" +
    ".c{transform:scaleX(0);transform-box:fill-box;transform-origin:right}" +
    ".k{animation:pisca 1.1s steps(1) infinite}";
  let corpo = janela(t, 840, 372, "jshell");
  let inicio = 0.4;
  linhas.forEach((l, i) => {
    const n = l.cmd.length;
    const largura = n * 20 * 0.6;
    css += `.c${i}{animation:digita ${(n * 0.06).toFixed(2)}s steps(${n}) ${inicio.toFixed(2)}s both}`;
    inicio += n * 0.06 + 0.15;
    css += `.s${i}{animation:surge .25s ${inicio.toFixed(2)}s both}`;
    inicio += 0.45;
    corpo += texto(28, l.y, 20, t.roxo, "jshell>");
    corpo += texto(124, l.y, 20, t.texto, l.cmd);
    // Retângulo da cor do fundo que encolhe e revela o comando letra por letra.
    corpo += `<rect class="c c${i}" x="124" y="${l.y - 20}" width="${largura + 2}" height="28" fill="${t.fundo}"/>`;
    corpo += texto(28, l.ySaida, l.tam, i === 0 ? t.roxo : t.texto, l.saida, `font-weight="${i === 0 ? 700 : 400}" class="s${i}"`);
  });
  corpo += texto(28, 350, 20, t.roxo, "jshell>") + `<rect class="k" x="124" y="333" width="11" height="22" fill="${t.roxo}"/>`;
  css += "@media (prefers-reduced-motion:reduce){*{animation:none!important}}";
  return svg(840, 372, `${perfil.nome}: ${perfil.foco}. Busca: ${perfil.busca}`, corpo, css);
}

function chips(t, itens, x, y, tam) {
  let out = "";
  for (const item of itens) {
    const w = item.length * tam * 0.6 + 32;
    out += `<rect x="${x}" y="${y}" width="${w}" height="${tam + 22}" rx="6" fill="${t.chip}" stroke="${t.borda}"/>`;
    out += texto(x + 16, y + tam + 8, tam, t.texto, item);
    x += w + 12;
  }
  return out;
}

const stack = (t) =>
  svg(840, 122, `Tecnologias: ${perfil.stack.join(", ")}`, janela(t, 840, 122, "stack") + chips(t, perfil.stack, 28, 60, 20));

const projeto = (t, p) =>
  svg(840, 182, `${p.titulo}: ${p.descricao}`,
    janela(t, 840, 182, "projeto") +
    texto(28, 80, 26, t.roxo, p.titulo, 'font-weight="700"') +
    texto(28, 110, 19, t.texto, p.descricao) +
    chips(t, p.tags, 28, 128, 16) +
    `<path d="M790 66h20v20M810 66l-22 22" fill="none" stroke="${t.roxo}" stroke-width="3"/>`);

const contato = (t, c) => {
  const w = c.rotulo.length * 18 * 0.6 + 62;
  return svg(Math.round(w), 44, c.rotulo,
    `<rect x="1" y="1" width="${Math.round(w) - 2}" height="42" rx="8" fill="${t.chip}" stroke="${t.borda}" stroke-width="2"/>` +
    `<rect x="17" y="17" width="10" height="10" rx="2" fill="${t.roxo}"/>` + texto(40, 28, 18, t.texto, c.rotulo));
};

const saida = path.join(raiz, "assets");
fs.mkdirSync(saida, { recursive: true });
for (const [nome, t] of Object.entries(temas)) {
  const grava = (id, s) => fs.writeFileSync(path.join(saida, `${id}-${nome}.svg`), s);
  grava("cabecalho", cabecalho(t));
  grava("stack", stack(t));
  perfil.projetos.forEach((p) => grava(`projeto-${p.id}`, projeto(t, p)));
  perfil.contatos.forEach((c) => grava(`contato-${c.id}`, contato(t, c)));
}
console.log("Cartões gerados em assets/");
