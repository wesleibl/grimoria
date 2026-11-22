"use strict";

/* ============================ DADOS ============================ */

var ATTR = {
  poder: { nome: "Poder", cor: "var(--poder)" },
  destreza: { nome: "Destreza", cor: "var(--destreza)" },
  inteligencia: { nome: "Inteligência", cor: "var(--inteligencia)" }
};

function extras(o, e) { if (e) { for (var k in e) { if (Object.prototype.hasOwnProperty.call(e, k)) o[k] = e[k]; } } return o; }
function sp(nome, custo, tipo, texto, e) { return extras({ nome: nome, custo: custo, tipo: tipo, texto: texto }, e); }
function fu(marco, nome, custo, tipo, texto, e) { return extras({ marco: marco, nome: nome, custo: custo, tipo: tipo, texto: texto }, e); }
function dotRes(attr, cd) { return "Lembrete: a cada turno do alvo, role resistência (" + attr + " contra " + cd + "). Se passar, ele evita o dano desse turno."; }
function dotSem() { return "Lembrete: este dano contínuo não pode ser resistido. Ele acontece todo turno."; }

var ABREV = { "Inteligência": "INT", "Poder": "POD", "Destreza": "DES" };
function numerico(t) {
  return t.replace(/\b(\d*)d(\d+)\b/g, function (m, n, f) {
    var q = n === "" ? 1 : parseInt(n, 10);
    return "(" + q + "-" + (q * parseInt(f, 10)) + ")";
  }).replace(/Inteligência|Poder|Destreza/g, function (w) { return ABREV[w]; });
}
function marcaDados(t) { return t.replace(/\b(\d*d\d+)\b/g, '<span class="dado">$1</span>'); }
function desc(t) {
  var n = numerico(t);
  if (n === t) return "<p>" + t + "</p>";
  return '<p class="desc" tabindex="0"><span class="d-a">' + marcaDados(t) + '</span><span class="d-b">' + n + "</span></p>";
}
/* O que cada estado significa: aparece ao passar o mouse (ou focar) na etiqueta do feitiço. */
var ESTADOS = {
  "Molhado": "Alvo encharcado. Combina com outros estados: o choque de raio se espalha, o gelo congela com mais facilidade e a Semente Vital cura +1.",
  "Eletrizado": "Carregado de eletricidade. Se sofrer dano de raio, faz um teste de Poder contra 13; se falhar, fica Atordoado por 1 turno. Dura até o fim do combate ou até ser atordoado.",
  "Congelado": "Gelo prende o alvo: deslocamento 0 e -2 de Defesa até o fim da próxima rodada. Um ataque de fogo quebra o gelo.",
  "Lento": "O alvo perde deslocamento (o quanto, o feitiço diz).",
  "Em chamas": "O alvo sofre dano de fogo por turno (o feitiço diz quanto e por quanto tempo). A água apaga o fogo.",
  "Envenenado": "O alvo sofre dano de veneno no início de cada turno dele, pelo tempo que o feitiço diz.",
  "Sangrando": "O alvo perde 1 de vida por turno, durante 2 turnos.",
  "Preso": "O alvo não pode se mover. Só perde a ação se o feitiço disser o que foi preso (por exemplo, os braços).",
  "Cego": "O alvo não enxerga bem: -3 nas rolagens de ataque, pelo tempo que o feitiço diz.",
  "Atordoado": "O alvo perde a ação (por 1 turno, ou a próxima ação, conforme o feitiço).",
  "Silenciado": "O alvo não pode lançar feitiços por 1 turno.",
  "Enferrujado": "A Defesa do alvo cai e a ferrugem pode acumular, conforme o feitiço.",
  "Marcado": "O alvo foi marcado: na próxima vez que ferir um aliado, sofre dano radiante (uma vez)."
};
function flagsHTML(s) {
  var f = [];
  if (s.limite) f.push('<span class="flag">' + ic("relogio") + s.limite + "</span>");
  if (s.dot) f.push('<span class="flag flag-dot">' + ic("ampulheta") + "Dano contínuo</span>");
  (s.aplica || []).forEach(function (a) {
    var d = ESTADOS[a];
    f.push('<span class="flag flag-st"' + (d ? ' tabindex="0" data-tip="' + d.replace(/"/g, "&quot;") + '"' : "") + ">" + ic("etiqueta") + a + "</span>");
  });
  var h = f.length ? '<div class="flags">' + f.join("") + "</div>" : "";
  if (s.dot) h += '<p class="lembrete">' + ic("ampulheta") + s.dot + "</p>";
  return h;
}

var VILAREJOS = [
  { nome: "Vale das Colheitas", tema: "agrícola, pacífico", desc: "Gente simples, forte de tanto trabalhar na terra.",
    attr: "poder" },
  { nome: "Porto Salgado", tema: "pesqueiro, comércio", desc: "Pessoas falantes e espertas, acostumadas com viajantes e contrabando.",
    attr: "inteligencia" },
  { nome: "Floresta dos Cedros", tema: "caçadores, isolado", desc: "Rastreadores que vivem entre as árvores.",
    attr: "destreza" },
  { nome: "Pedra Velha", tema: "mineradores, perto das ruínas", desc: "Gente teimosa e resistente, que já ouviu histórias do que existe nas minas.",
    attr: "inteligencia" }
];

/* ============================ HELPERS ============================ */

var ICON_PATHS = {
  dado: '<path d="M12 2l8.5 5v10L12 22l-8.5-5V7z"/><path d="M12 8l4.2 7.2H7.8z"/><path d="M12 2v6M20.5 7l-4.3 8.2M3.5 7l4.3 8.2M7.8 15.2L12 22M16.2 15.2L12 22"/>',
  espada: '<g transform="rotate(45 12 12)"><path d="M12 2v14M8 16h8M12 16v6"/><path d="M10 4l2-2 2 2"/></g>',
  escudo: '<path d="M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z"/>',
  megafone: '<path d="M3 10v4h3l8 4V6L6 10z"/><path d="M18 9a4 4 0 010 6"/>',
  reacao: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 016 6v3"/>',
  estrela: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z"/>',
  brilho: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
  gota: '<path d="M12 3c4 4.5 6 7.5 6 10.5a6 6 0 01-12 0C6 10.5 8 7.500 12 3z"/>',
  orbe: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/>',
  infinito: '<path d="M8 8c-2.500 0-4 1.800-4 4s1.500 4 4 4c4 0 4-8 8-8 2.500 0 4 1.800 4 4s-1.500 4-4 4c-4 0-4-8-8-8z"/>',
  olho: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  cima: '<path d="M12 19V5"/><path d="M5 12l7-7 7 7"/>',
  coracao: '<path d="M12 20s-8-4.500-8-10a4.500 4.500 0 018-2.500A4.500 4.500 0 0120 10c0 5.500-8 10-8 10z"/>',
  martelo: '<path d="M14 4l6 6-3 3-6-6z"/><path d="M12.500 9.500L4 18l2 2 8.500-8.500"/>',
  vento: '<path d="M3 9h11a3 3 0 10-3-3"/><path d="M3 15h15a3 3 0 11-3 3"/>',
  livro: '<path d="M4 5a2 2 0 012-2h14v16H6a2 2 0 00-2 2z"/><path d="M4 19v1a2 2 0 002 2h14"/>',
  tesouro: '<path d="M4 10h16v10H4z"/><path d="M4 10a8 5 0 0116 0"/><path d="M12 13v3"/>',
  corrente: '<path d="M10 14a4 4 0 005.600 0l3-3a4 4 0 00-5.600-5.600l-1 1"/><path d="M14 10a4 4 0 00-5.600 0l-3 3a4 4 0 005.600 5.600l1-1"/>',
  bussola: '<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>',
  casa: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
  prancheta: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/>',
  pata: '<circle cx="7" cy="10" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="17" cy="10" r="2"/><path d="M8 17c0-3 2-5 4-5s4 2 4 5c0 2-2 3-4 2.500-2 .5-4-.5-4-2.500z"/>',
  pino: '<path d="M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.500"/>',
  grupo: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.500 3-6 6-6s6 2.500 6 6"/><circle cx="17" cy="9" r="2.500"/><path d="M17 14c2.500 0 4 2 4 5"/>',
  cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  ampulheta: '<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 5 6 5 9s-5 4-5 9"/><path d="M17 3c0 5-5 6-5 9s5 4 5 9"/>',
  relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  etiqueta: '<path d="M3 4h8l10 10-8 8-10-10z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  mochila: '<path d="M9 5a3 3 0 016 0"/><rect x="5" y="6" width="14" height="15" rx="4"/><path d="M9 13h6M9 17h6"/>',
  certo: '<path d="M5 13l4 4L19 7"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v1"/>'
};
var KIND_ICON = { "ataque simples": "espada", "básico": "orbe", "médio": "brilho", "ultimate": "estrela", "reação": "reacao", "provocar": "megafone", "provocar sutil": "olho", "passiva": "infinito", "habilidade": "brilho", "ataque": "espada" };
var ATTR_ICON = { poder: "martelo", destreza: "vento", inteligencia: "livro" };
var PAPEL_ICON = { Dano: "espada", Tank: "escudo", Suporte: "grupo" };
function ic(n) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICON_PATHS[n] || "") + "</svg>"; }
function legenda() {
  var itens = [["espada", "Ataque simples"], ["orbe", "Básico"], ["brilho", "Médio"], ["estrela", "Ultimate"], ["reacao", "Reação"], ["megafone", "Provocar"], ["olho", "Provocar sutil"], ["cima", "Melhora"], ["infinito", "Passiva"], ["gota", "Custo em mana"], ["ampulheta", "Dano contínuo"], ["relogio", "Limite de uso"], ["etiqueta", "Estado aplicado"]];
  return '<div class="legend" role="group" aria-label="Legenda dos ícones">' + itens.map(function (i) { return "<span>" + ic(i[0]) + i[1] + "</span>"; }).join("") + "</div>";
}

function table(heads, rows) {
  return '<div class="scroll"><table><thead><tr>' + heads.map(function (h) { return "<th>" + h + "</th>"; }).join("") +
    "</tr></thead><tbody>" + rows.map(function (r) {
      return "<tr>" + r.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>";
    }).join("") + "</tbody></table></div>";
}
function panel(titulo, html) { return '<section class="panel"><h3>' + titulo + "</h3>" + html + "</section>"; }
function costLabel(c) {
  if (c === "reação" || c === "passiva") return "";
  return '<span class="cost">' + ic("gota") + (typeof c === "number" ? c + " de mana" : c) + "</span>";
}
function spellItem(s, marco, extra) {
  return '<li class="sp"><span class="sico">' + ic(KIND_ICON[s.tipo] || "brilho") + '</span><div class="sbody"><div class="shead">' +
    (marco ? '<span class="marco">Nível ' + (marco + 1) + "</span>" : "") +
    '<span class="sname">' + s.nome + "</span>" + costLabel(s.custo) +
    '<span class="kind">' + s.tipo + "</span>" + (extra || "") + "</div>" + desc(s.texto) + flagsHTML(s) +
    ((s.melhorias || []).length ? '<ul class="spell-melhorias">' + s.melhorias.map(function (m) { return '<li>' + ic("cima") + esc(m) + '</li>'; }).join("") + '</ul>' : "") + "</div></li>";
}
/* libHTML (opcional, só do mestre) devolve o botão de liberar de cada feitiço. */
function bookCard(g, paraJogador, libHTML) {
  var a = ATTR[g.attr];
  var cor = g.papel === "Tank" ? "var(--tank)" : a.cor;
  var h = '<article class="book" style="--attr:' + cor + '"><header><h3>' + g.nome + '</h3><div class="meta">' +
    '<span class="tag" style="--attr:' + a.cor + '">' + ic(ATTR_ICON[g.attr]) + a.nome + "</span>" +
    '<span class="tag role">' + ic(PAPEL_ICON[g.papel]) + g.papel + "</span>" +
    '<span class="tag role">' + g.elem + "</span>" +
    (g.tier ? '<span class="tag leg">' + g.tier + "</span>" : "") +
    (g.reservado && !paraJogador ? '<span class="tag role" title="Fora do sorteio: o mestre entrega à mão">Reservado</span>' : "") +
    "<span>" + g.sub + "</span></div></header>";
  h += '<ul class="spells">' + g.spells.map(function (s) { return spellItem(s, s.marco, libHTML ? libHTML(s) : ""); }).join("") + "</ul>";
  if (!paraJogador && g.futuras && g.futuras.length) {
    h += '<div class="future"><h4>Habilidades futuras</h4><ul class="spells">' +
      g.futuras.map(function (f) { return spellItem(f, f.marco, libHTML ? libHTML(f) : ""); }).join("") + "</ul></div>";
  }
  if (g.nota && !paraJogador) h += '<p class="bnote">' + g.nota + "</p>";
  return h + "</article>";
}

/* ============================ VIEWS ============================ */

function viewRegras() {
  var h = '<div class="rules"><h1>Regras</h1><p class="lead">O essencial para jogar sem folhear anotações.</p>';

  h += "<h2>Atributos</h2>" + table(["Atributo", "Para que serve"], [
    ["<b>Poder</b>", "Ataque físico, fortalecimento, magias de dano, saltos, empurrar, aguentar pancada."],
    ["<b>Destreza</b>", "Furtividade, precisão, esquiva, mobilidade."],
    ["<b>Inteligência</b>", "Suporte, cura, controle, conhecimento, percepção e manter feitiços de efeito contínuo (barreiras, auras, invocações)."]
  ]);

  h += "<h2>Perícias</h2>" + panel("Perícias do D&D", "<p>Teste de perícia: d20 + metade do atributo (arredondada para baixo: a cada 2 pontos do atributo, 1 na perícia), mais o bônus de proficiência se você for proficiente na perícia. O bônus é +2 nos níveis 1 e 2, e +3 do nível 3 em diante. Você é proficiente em 4 perícias no nível 1, mais 1 a cada 2 níveis (níveis 3 e 5). Marque no Perfil.</p>" +
    "<p>Sabedoria e Carisma viram Inteligência; Força e Constituição viram Poder. <b>Poder:</b> Atletismo. <b>Destreza:</b> Acrobacia, Furtividade, Prestidigitação. <b>Inteligência:</b> todas as outras.</p>");

  h += "<h2>Criar o personagem</h2>" + panel("Números", "<ul>" +
    "<li><b>Treino prévio:</b> distribua +5 pontos entre os atributos, no máximo +3 em um. Isso é feito antes de ver o grimório.</li>" +
    "<li><b>Vida:</b> 20.</li><li><b>Mana:</b> 10, mais 1 a cada 2 pontos de Inteligência.</li>" +
    "<li><b>Defesa:</b> 10 + Destreza.</li>" +
    "<li><b>Redução de dano:</b> 1 para cada 2 pontos de Poder (Poder 2 = 1, Poder 4 = 2; o dano mínimo é sempre 1).</li>" +
    "<li><b>Deslocamento:</b> 6 casas por turno, mais 1 a cada 2 pontos de Destreza.</li>" +
    '<li>Ao subir de nível, veja a aba <a href="#niveis">Níveis</a>.</li></ul>');

  h += "<h2>Rolagens</h2>" + panel("Teste", "<p>Role d20 + atributo contra a dificuldade que o mestre define. Exemplo: um salto usa Poder, não Atletismo.</p>" +
    table(["Dificuldade", "Valor"], [["Fácil", "10"], ["Média", "15"], ["Difícil", "20"]]) +
    "<p><b>Vantagem e desvantagem:</b> com vantagem, role dois d20 e fique com o maior. Com desvantagem, role dois e fique com o menor. Vantagens e desvantagens não se acumulam: se houver das duas, uma anula a outra.</p>");

  h += "<h2>Combate</h2>" + panel("Como começar",
    "<ol><li>O mestre anuncia o combate e descreve a cena.</li>" +
    "<li><b>Iniciativa:</b> cada jogador rola d20 + Destreza. A ordem fica visível na mesa, do maior para o menor.</li>" +
    "<li>Em cada turno: 1 movimento e 1 ação. Depois de todos agirem, começa uma nova rodada na mesma ordem.</li></ol>");

  h += panel("Acertar e causar dano", "<p>São dois passos separados. Primeiro se verifica se acertou. Só depois se calcula o dano.</p>" +
    table(["Momento", "Rolagem", "Compara com"], [
      ["Acertou?", "d20 + ataque", "Defesa do alvo (jogador: 10 + Destreza; bandido: 10)"],
      ["Quanto de dano?", "dado de dano", "Nada. Se o alvo é jogador, subtrai a redução de dano dele (1 para cada 2 de Poder; mínimo 1)."]
    ]) +
    "<p><b>Exemplo:</b> a Lia (Destreza +3, Poder +2) tem Defesa 13. O bandido rola 12 + 2 = 14 e acerta. Rola o dano: 1d6 + 1 = 5. Ela subtrai a redução de dano (Poder 2 = 1) e perde 4 de vida.</p>" +
    "");

  h += panel("Ataque com arma", "<p>Atacar com uma arma não gasta mana e usa a sua ação. Role d20 + <b>Poder</b> (arma corpo a corpo, pesada ou de duas mãos) ou d20 + <b>Destreza</b> (arma à distância, leve, de acuidade ou de arremesso) contra a Defesa do alvo. Se acertar, role o dado da arma (sem somar atributo, como nos feitiços). Você escolhe qual dos dois usar quando a arma for leve ou de acuidade.</p>");

  h += "<h2>Mana</h2>" + panel("Custos e recuperação", "<ul><li>Mana máxima: 10, mais 1 a cada 2 pontos de Inteligência.</li><li>Custo: cada feitiço mostra o próprio custo no card. Eles variam: alguns custam mais, outros menos.</li><li>Recupera 1 por turno em combate, ou tudo em um descanso.</li><li><b>Mana no fim:</b> com 1 ou 0 de mana, todas as suas ações e rolagens (ataques e testes) são feitas com desvantagem, até você recuperar mana.</li></ul>");

  h += "<h2>Vida, queda e descanso</h2>" + panel(ic("coracao") + "Cair a 0 de Vida",
    "<ol><li>Ao chegar a <b>0 de Vida</b>, o personagem <b>cai</b>: fica inconsciente, não age e não se move.</li>" +
    "<li>Ele tem <b>3 salvaguardas</b>. No início de cada turno dele, role um d20 (sem somar atributo): <b>10 ou mais</b> é um sucesso, <b>9 ou menos</b> é uma falha.</li>" +
    "<li><b>3 sucessos:</b> ele estabiliza. Continua caído, mas fora de perigo, e volta com 1 de Vida quando o combate acabar. <b>3 falhas:</b> o personagem morre.</li>" +
    "<li>Um <b>20</b> no d20 levanta o personagem na hora, com 1 de Vida. Um <b>1</b> conta como 2 falhas.</li>" +
    "<li>Sofrer dano enquanto está caído conta como 1 falha.</li>" +
    "<li>Qualquer cura (feitiço, poção, erva) levanta o personagem e zera as salvaguardas. O Kit de curandeiro estabiliza um aliado caído sem precisar de salvaguarda.</li></ol>") +
    panel(ic("ampulheta") + "Descanso",
      "<p>Um descanso é uma pausa longa fora de combate (uma noite no acampamento, numa estalagem ou em casa). Quem descansa recupera <b>toda a Vida e toda a Mana</b>. O mestre decide quando a situação permite descansar.</p>");

  h += "<h2>Deslocamento</h2>" + panel("Com mapa e sem mapa",
    "<ul><li><b>Com mapa:</b> 6 casas por turno (1 casa = 1,5 m). Perder 2 de deslocamento deixa o alvo com 4. Dobrar deixa com 12.</li>" +
    "<li><b>Sem diagonal:</b> o movimento é só na horizontal e na vertical, e cada passo reto custa 1 casa. A diagonal só vale para alcançar um alvo no combate, nunca para andar.</li><li><b>Teatro da mente:</b> use faixas de distância (corpo a corpo, perto, longe). “Perder deslocamento” vira gastar um movimento a mais para se aproximar.</li>" +
    "<li>Com deslocamento 0 o alvo fica imobilizado, mas ainda pode atacar e lançar feitiços.</li></ul>");

  h += "<h2>Itens e carga</h2>" + panel(ic("mochila") + "Inventário",
    "<ul><li><b>Capacidade:</b> 20 kg + 5 kg por ponto de Poder. Acima disso, você fica sobrecarregado: -1 de deslocamento a cada 5 kg a mais.</li>" +
    "<li><b>Equipado:</b> só os itens marcados como equipados dão bônus (Defesa, deslocamento, mana). Conta <b>uma</b> armadura e <b>um</b> escudo, o de maior Defesa.</li>" +
    "<li>Armaduras pesadas atrapalham o movimento (-1 de deslocamento).</li></ul>");

  h += "<h2>Dano contínuo</h2>" + panel(ic("ampulheta") + "Resistência a cada turno",
    "<p>Feitiços com dano contínuo (veneno, queimadura, sangramento) têm um aviso no card. A cada turno do alvo:</p>" +
    "<ol><li>No início do turno dele, o alvo rola a resistência indicada no card (por exemplo, Poder contra 12), se o efeito permitir.</li>" +
    "<li>Se passar, ele evita o dano daquele turno. Se falhar, sofre o dano normalmente.</li>" +
    "<li>Sugestão: se passar por 5 ou mais, o efeito termina.</li></ol>" +
    "<p>Alguns efeitos não podem ser resistidos. O card avisa quando for assim.</p>");

  if (MESTRE) h += MESTRE.regrasExtra();

  return h + "</div>";
}

/* ============================ CAMINHOS DE MANA ============================ */

/* Técnicas de mana: independentes do grimório (como o reforço do corpo e o encantamento de armas em Black Clover). O personagem aprende
   um caminho quando a história permitir, com a aprovação do mestre. As técnicas são um extra: não tiram nada do crescimento do grimório. */
var CAMINHOS = [
  { id: "reforco", nome: "Reforço de Mana", attr: "poder", ideia: "Mana espalhada pelo corpo: mais resistência e mais força nos golpes. Quem confia no físico.",
    combina: "Fortaleza, Reforço, Aço, Ira do Leão, Lâminas",
    tecnicas: [
      { nome: "Pele de Mana", custo: 1, tipo: "básico", texto: "Até o fim do seu próximo turno, +1 de redução de dano e +1 de Defesa." },
      { nome: "Punho de Mana", custo: 2, tipo: "médio", texto: "O seu próximo ataque (com arma ou sem) causa +1d6 de dano e empurra o alvo 1 casa." },
      { nome: "Corpo de Mana Pleno", custo: 4, tipo: "ultimate", texto: "Por 3 turnos, +2 de redução de dano e +2 de dano nos ataques corpo a corpo. Você não pode ser derrubado nem empurrado." }
    ]
  },
  { id: "zona", nome: "Zona de Mana", attr: "destreza", ideia: "Sentir a mana ao redor: criaturas, feitiços, armadilhas, golpes antes de acontecerem. Quem confia na percepção.",
    combina: "Sombras, Vento, Névoa, Espelho, Raios",
    tecnicas: [
      { nome: "Sentir Mana", custo: 1, tipo: "básico", texto: "Por 2 turnos, você percebe criaturas e feitiços ativos, mesmo escondidos ou invisíveis, até longe. Ninguém surpreende você." },
      { nome: "Antecipação", custo: 2, tipo: "médio", texto: "Por 2 turnos, os ataques à distância contra você têm -2 e você ganha +2 nos testes para evitar armadilhas e efeitos de área." },
      { nome: "Zona de Mana", custo: 4, tipo: "ultimate", texto: "Por 3 turnos, uma zona de 3 casas em volta de você: você e os aliados dentro dela ganham +2 de Defesa. Invisíveis e ilusões dentro da zona são revelados." }
    ]
  },
  { id: "encantamento", nome: "Encantamento", attr: "inteligencia", ideia: "Pôr mana nas armas e nas armaduras, as suas ou as dos aliados. Efeito que dura exige muito controle, por isso é de Inteligência.",
    combina: "Lâminas, Aço, Mercúrio, Fogo Régio, Gelo, qualquer grimório que aplique um estado",
    regra: "Só um encantamento ativo por vez (dois, se a Inteligência for 4 ou mais). Só vale em item equipado (marcado no Inventário).",
    tecnicas: [
      { nome: "Afiar com Mana", custo: 1, tipo: "básico", texto: "Por 3 turnos, a arma equipada (sua ou de um aliado perto) causa +1d4 de dano e conta como mágica." },
      { nome: "Reforçar Armadura", custo: 2, tipo: "médio", texto: "Por 3 turnos, a armadura ou o escudo equipado (seu ou de um aliado perto) dá +1 de Defesa e +1 de redução de dano." },
      { nome: "Imbuir", custo: 4, tipo: "ultimate", texto: "Por 3 turnos, uma arma equipada ganha o elemento do seu grimório: os ataques com ela causam +1d6 de dano e aplicam o estado que o grimório aplica (como Em chamas ou Molhado). O alvo faz teste de Inteligência contra 13 para evitar o estado." }
    ]
  }
];
function caminhoPorId(id) { var r = null; CAMINHOS.forEach(function (c) { if (c.id === id) r = c; }); return r; }
function caminhoCardHTML(c, qtd, mestre) {
  var a = ATTR[c.attr];
  var h = '<article class="book" style="--attr:' + a.cor + '"><header><h3>' + c.nome + '</h3><div class="meta"><span class="tag" style="--attr:' + a.cor + '">' + ic(ATTR_ICON[c.attr]) + a.nome + "</span><span>Caminho de mana</span></div></header><p>" + c.ideia + "</p>";
  var lista = typeof qtd === "number" ? c.tecnicas.slice(0, qtd) : c.tecnicas;
  h += '<ul class="spells">' + lista.map(function (t, i) { return spellItem(t, i + 1); }).join("") + "</ul>";
  if (c.regra && (typeof qtd !== "number" || qtd > 0)) h += '<p class="mdica"><b>Regra:</b> ' + c.regra + "</p>";
  if (typeof qtd !== "number") h += '<p class="mdica"><b>Combina com:</b> ' + c.combina + ".</p>";
  if (mestre && typeof CAMINHO_NOTAS !== "undefined" && CAMINHO_NOTAS[c.id]) h += '<p class="bnote">' + CAMINHO_NOTAS[c.id] + "</p>";
  return h + "</article>";
}
/* Texto de regra, igual para o jogador e para o mestre. */
function caminhosHTML(mestre) {
  var h = "<h2>Caminhos de mana</h2>" + panel(ic("brilho") + "Aprender uma técnica de mana",
    "<p>Além do grimório, um personagem pode aprender um <b>caminho de mana</b>: técnicas que não dependem do grimório (como reforçar o corpo ou encantar uma arma). Isso <b>não é sorteado</b>: acontece quando a história faz sentido (um mentor, um treino, ruínas antigas, um item raro) e o mestre aprova.</p>" +
    "<ul><li><b>Um caminho só</b> por personagem, a partir do nível 3.</li>" +
    "<li><b>As técnicas não substituem nada:</b> o grimório continua crescendo normalmente (aprimorar, nova habilidade, despertar). O caminho é um extra.</li>" +
    "<li><b>Ritmo:</b> a 1ª técnica pode vir a partir do nível 3, a 2ª a partir do nível 4 e a 3ª a partir do nível 5, sempre na ordem. Cada uma só depende de uma cena de aprendizado e da aprovação do mestre, então ele controla quando chega.</li>" +
    "<li>As técnicas gastam a mesma mana dos feitiços e funcionam mesmo sem usar o atributo do grimório.</li></ul>");
  return h + '<div class="grid">' + CAMINHOS.map(function (c) { return caminhoCardHTML(c, null, mestre); }).join("") + "</div>";
}
/* No Meu grimório, o jogador vê só as técnicas que já aprendeu. */
function meuCaminhoHTML(j) {
  var c = j && j.caminho ? caminhoPorId(j.caminho) : null;
  var q = Math.max(0, Math.min(3, parseInt(j && j.caminhoTec, 10) || 0));
  if (!c || !q) return "";
  return "<h2>Meu caminho de mana</h2>" + '<div class="cer-card">' + caminhoCardHTML(c, q, false) + "</div>";
}

function tabelaXpHTML() {
  return "<h2>Tabela de níveis</h2>" + table(["Nível", "XP acumulado", "Vida máx.", "Limite por atributo"], XP_MARCOS.map(function (xp, i) {
    return [String(i + 1), xp.toLocaleString("pt-BR"), String(VIDA_NIVEL[i]), "+" + LIM_NIVEL[i]];
  }));
}

function viewNiveis() {
  if (MESTRE) return MESTRE.niveis();
  var h = "<h1>Níveis e evolução</h1>" +
    '<p class="lead">O mestre concede XP. Ao atingir um marco, seu nível sobe automaticamente e você ganha 1 ponto para distribuir nos atributos da ficha. Os marcos seguem a tabela de XP do D&amp;D 5e, do nível 1 ao 20 (veja a tabela abaixo).</p>' + tabelaXpHTML();

  h += "<h2>O que acontece ao subir de nível</h2>" +
    panel(ic("cima") + "Todo nível", "<ul><li>A Vida e a Mana voltam ao máximo, já com o novo máximo.</li><li>O personagem ganha +1 ponto de atributo, respeitando o limite do seu nível.</li><li>O grimório evolui (veja abaixo).</li></ul>") +
    panel(ic("brilho") + "Aprimorar um feitiço",
      "<p>Você escolhe um feitiço do seu grimório e um aprimoramento:</p>" +
      "<ul><li><b>Mais dano:</b> +1 dado de dano, ou +3 de dano fixo.</li><li><b>Mais barato:</b> -1 de mana (mínimo 1).</li><li><b>Mais alcance:</b> +1 alvo (apenas se a magia já acerta 2 ou mais alvos), ou uma área maior.</li><li><b>Mais duradouro:</b> +1 turno de duração.</li><li><b>Mais difícil de resistir:</b> +2 na dificuldade do teste que o feitiço impõe, ou +2 na rolagem de ataque dele.</li></ul>" +
      "<p>Cada feitiço recebe no máximo 2 aprimoramentos, e nunca o mesmo duas vezes. Um feitiço de 4 mana não pode custar menos de 3. O mestre aprova cada escolha.</p>") +
    panel(ic("espada") + "Nova habilidade",
      "<p>Em algum momento, o grimório ganha uma habilidade nova, já pronta. O mestre avisa quando isso acontecer.</p>") +
    panel(ic("estrela") + "Despertar do grimório",
      "<p>Em algum momento, você cria com o mestre um feitiço novo, ligado ao tema do seu grimório.</p>" +
      "<ul><li>Custa 4 de mana e só pode ser usado uma vez por combate.</li><li>Tem um efeito de impacto, na altura de um ultimate.</li><li>O mestre aprova o efeito para não quebrar o equilíbrio.</li></ul>");
  return h + caminhosHTML(false);
}

/* O jogador só vê o bônus depois de ter um personagem ligado à conta, e só o do próprio vilarejo. */
function bonusVilaJogador(v) {
  if (PUB.jogador && PUB.jogador.vila === v.nome && PUB.vilaBonus) return "<p><b>Seu bônus de origem:</b> " + esc(PUB.vilaBonus) + "</p>";
  return "";
}

function viewVilarejos() {
  var h = "<h1>Vilarejos</h1>" + '<p class="lead">Todo personagem é plebeu e vem de um dos quatro vilarejos. Cada um dá um pequeno bônus de origem.</p>' +
    (!MESTRE && !PUB.jogador ? '<div class="note"><p>O bônus de origem aparece aqui depois que o mestre ligar a sua conta ao seu personagem.</p></div>' : "") + '<div class="cols">';
  VILAREJOS.forEach(function (v) {
    h += '<section class="panel" style="border-left:8px solid ' + ATTR[v.attr].cor + '"><h3>' + v.nome + '</h3><p class="meta">' + v.tema + "</p><p>" + v.desc + "</p>" +
      (MESTRE ? MESTRE.vilaExtra(v) : bonusVilaJogador(v)) + "</section>";
  });
  h += "</div>" + (MESTRE ? MESTRE.vilaRodape() : "");
  return h;
}

/* ============================ MAPA ============================ */

var CONTINENTE = [[120,260],[150,190],[230,150],[300,110],[390,90],[470,70],[560,85],[650,70],[740,100],[820,150],[860,230],[850,300],[880,370],[860,450],[810,520],[740,560],[660,610],[560,630],[470,610],[390,630],[300,600],[220,560],[160,500],[120,430],[100,350]];
var ILHA = [[895,170],[935,155],[965,185],[960,225],[925,245],[890,225]];
var FLORESTA = [[140,270],[210,262],[252,312],[246,392],[200,432],[150,412],[125,340]];
var DESERTO = [[700,470],[780,445],[820,485],[795,512],[740,538],[690,512]];
var RIO = [[500,105],[490,190],[520,260],[500,335],[530,420],[510,500],[520,560],[516,628]];
var PICOS = [[240,185,13],[262,165,17],[286,150,16],[316,138,19],[346,128,17],[376,120,19],[408,112,16],[438,108,18],[468,100,15],[498,96,16],[528,100,13],[262,200,11],[334,170,12],[398,148,13],[452,134,13]];
var ESTRADAS = [
  [[500,335],[540,290],[590,235],[630,190]],
  [[500,335],[580,338],[670,322],[760,310],[848,300]],
  [[500,335],[450,272],[380,222],[330,200],[300,188]],
  [[500,335],[430,346],[340,352],[262,353],[232,352]],
  [[500,335],[492,400],[470,470],[445,525],[430,545]],
  [[630,190],[680,150],[725,108]]
];

function suave(pts, fechado) {
  var n = pts.length;
  var d = "M" + pts[0][0] + "," + pts[0][1];
  var total = fechado ? n : n - 1;
  for (var i = 0; i < total; i++) {
    var p1 = pts[i];
    var p2 = pts[(i + 1) % n];
    var p0 = fechado ? pts[(i - 1 + n) % n] : pts[Math.max(i - 1, 0)];
    var p3 = fechado ? pts[(i + 2) % n] : pts[Math.min(i + 2, n - 1)];
    var c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    var c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += " C" + c1x.toFixed(1) + "," + c1y.toFixed(1) + " " + c2x.toFixed(1) + "," + c2y.toFixed(1) + " " + p2[0] + "," + p2[1];
  }
  return d + (fechado ? "Z" : "");
}
function dentro(poly, x, y) {
  var c = false;
  for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) c = !c;
  }
  return c;
}
function gerador(seed) {
  var s = seed;
  return function () { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
}
function pontosDentro(poly, n, seed) {
  var rnd = gerador(seed), out = [], t = 0;
  var xs = poly.map(function (p) { return p[0]; }), ys = poly.map(function (p) { return p[1]; });
  var minx = Math.min.apply(null, xs), maxx = Math.max.apply(null, xs), miny = Math.min.apply(null, ys), maxy = Math.max.apply(null, ys);
  while (out.length < n && t < 5000) {
    t++;
    var x = minx + rnd() * (maxx - minx), y = miny + rnd() * (maxy - miny);
    if (dentro(poly, x, y)) out.push([Math.round(x), Math.round(y)]);
  }
  return out;
}

function terreno() {
  var h = "";
  var rnd = gerador(7), k = 0, t = 0;
  while (k < 30 && t < 900) {
    t++;
    var x = 20 + rnd() * 950, y = 20 + rnd() * 640;
    if (dentro(CONTINENTE, x, y) || dentro(ILHA, x, y) || (x < 280 && y < 90) || (x < 150 && y > 560)) continue;
    k++;
    h += '<path class="onda" d="M' + Math.round(x) + "," + Math.round(y) + " q6,-6 12,0 t12,0\"/>";
  }
  h += '<path class="terra" d="' + suave(CONTINENTE, true) + '"/>';
  h += '<path class="terra" d="' + suave(ILHA, true) + '"/>';
  h += '<path class="deserto" d="' + suave(DESERTO, true) + '"/>';
  pontosDentro(DESERTO, 26, 3).forEach(function (p) { h += '<circle class="duna" cx="' + p[0] + '" cy="' + p[1] + '" r="1.6"/>'; });
  h += '<path class="florestaarea" d="' + suave(FLORESTA, true) + '"/>';
  pontosDentro(FLORESTA, 34, 11).forEach(function (p) {
    h += '<path class="arvore" d="M' + (p[0] - 5) + "," + (p[1] + 5) + " L" + p[0] + "," + (p[1] - 8) + " L" + (p[0] + 5) + "," + (p[1] + 5) + 'Z"/>';
  });
  for (var i = 0; i < 10; i++) {
    var cx = 360 + (i % 5) * 26, cy = 562 + Math.floor(i / 5) * 18;
    h += '<rect class="' + (i % 2 ? "campo1" : "campo2") + '" x="' + cx + '" y="' + cy + '" width="22" height="14" rx="2"/>';
  }
  h += '<ellipse class="agua" cx="640" cy="425" rx="42" ry="24"/>';
  h += '<path class="rio" d="' + suave(RIO, false) + '"/>';
  PICOS.forEach(function (p) {
    h += '<path class="pico" d="M' + (p[0] - p[2]) + "," + (p[1] + p[2] * 0.8) + " L" + p[0] + "," + (p[1] - p[2]) + " L" + (p[0] + p[2]) + "," + (p[1] + p[2] * 0.8) + 'Z"/>';
  });
  ESTRADAS.forEach(function (e) { h += '<path class="estrada" d="' + suave(e, false) + '"/>'; });
  h += '<text class="reino" x="400" y="448" text-anchor="middle">REINO DE ALVORADA</text>';
  h += '<text class="mar-nome" x="925" y="470" text-anchor="middle">Mar das Brumas</text>';
  h += '<text class="titulo" x="28" y="52">Grimoria</text>';
  h += '<g class="rosa" transform="translate(75,605)"><circle r="28"/><path d="M0,-36 L6,0 L0,36 L-6,0Z"/><path d="M-36,0 L0,-6 L36,0 L0,6Z"/><text y="-44" text-anchor="middle">N</text></g>';
  return h;
}


var TIPO_NOME = { cidade: "Cidade", vilarejo: "Vilarejo", misterio: "Mistério", perigo: "Perigo", secreto: "Segredo" };
var filtroMapa = "todos", modoMesa = false, localSel = null, confirmarDelImg = 0;

/* O mestre tem a lista completa (LOCAIS, em mestre.js). O jogador recebe do servidor só os locais revelados. */
function listaLocais() { return souMestre() ? LOCAIS : (PUB.locais || []); }
function getRev() {
  var out = {};
  if (!souMestre()) { listaLocais().forEach(function (l) { out[l.id] = true; }); return out; }
  var saved = EST.rev;
  LOCAIS.forEach(function (l) { out[l.id] = saved && typeof saved[l.id] === "boolean" ? saved[l.id] : !!REV_PADRAO[l.id]; });
  return out;
}
function camadaMestre() { return souMestre() && mestreAberto && !modoMesa; }

function glifo(tipo) {
  if (tipo === "cidade") return '<circle class="m-bg" r="13"/><path class="m-ico" d="M-7,5 L-7,-2 L-3.5,-5 L0,-2 L3.5,-5 L7,-2 L7,5Z"/>';
  if (tipo === "vilarejo") return '<circle class="m-bg" r="10"/><path class="m-ico" d="M-5,2 L0,-5 L5,2 L5,6 L-5,6Z"/>';
  if (tipo === "perigo") return '<circle class="m-bg" r="11"/><text class="m-q" y="5" text-anchor="middle">!</text>';
  return '<circle class="m-bg" r="11"/><text class="m-q" y="5" text-anchor="middle">?</text>';
}

function locaisVisiveis() {
  var rev = getRev();
  return listaLocais().filter(function (l) {
    if (l.secreto && !camadaMestre()) return false;
    if (modoMesa && !rev[l.id]) return false;
    if (filtroMapa !== "todos" && l.tipo !== filtroMapa) return false;
    return true;
  });
}

function desenharMapa() {
  var svg = document.getElementById("mapaSvg");
  if (!svg) return;
  var rev = getRev();
  var h = terreno();
  if (camadaMestre()) {
    ROTAS_SECRETAS.forEach(function (r) { h += '<path class="rota" d="' + suave(r, false) + '"/>'; });
  }
  locaisVisiveis().forEach(function (l) {
    var cls = "marker t-" + l.tipo + (l.id === localSel ? " sel" : "") + (!modoMesa && !rev[l.id] && !l.secreto ? " oculto" : "");
    h += '<g class="' + cls + '" tabindex="0" role="button" aria-label="' + l.nome + '" data-id="' + l.id + '" transform="translate(' + l.x + "," + l.y + ')">' +
      '<circle class="m-hit" r="18"/>' + glifo(l.tipo) + '<text class="m-label" x="' + l.lab[0] + '" y="' + l.lab[1] + '" text-anchor="' + l.lab[2] + '">' + l.nome + "</text></g>";
  });
  svg.innerHTML = h;
  desenharDetalhe();
}

function introMapa() {
  return "<h3>Grimoria</h3>" +
    "<p>Grimoria é o mundo onde a magia nasce nos grimórios. O continente conhecido abriga o Reino de Alvorada, governado a partir de Alta Lumen, onde fica a Ordem dos Cavaleiros Mágicos.</p>" +
    "<p>Toque em um marcador para ver o que há ali." + (souMestre() ? " Os nomes são provisórios: troque pelos que combinarem mais com você." : "") + "</p>";
}

function imgUrl(id) { return API + "?a=img&id=" + encodeURIComponent(id); }

/* Cada local do mapa pode ter um cenário ligado (foto, grid e história). O mestre faz o vínculo; o jogador
   recebe só o id e a versão da foto dos locais já revelados. */
function cenarioDoLocal(l) {
  if (!souMestre()) return l.cenario ? { id: l.cenario, v: l.cv, nome: l.cenNome, resumo: l.cenResumo } : null;
  var id = (EST.locais_cen || {})[l.id], c = id ? acharEnvio(id) : null;
  return c ? { id: c.id, v: c.v, nome: c.nome, resumo: String(((EST.cenarios_info || {})[c.id] || {}).resumo || "") } : null;
}

function desenharDetalhe() {
  var box = document.getElementById("mapaDetalhe");
  if (!box) return;
  var l = null;
  listaLocais().forEach(function (x) { if (x.id === localSel) l = x; });
  var rev = getRev();
  if (!l || (l.secreto && !camadaMestre()) || (modoMesa && !rev[l.id])) { box.innerHTML = introMapa(); return; }
  var h = "<h3>" + l.nome + '</h3><div class="meta"><span class="tag role">' + TIPO_NOME[l.tipo] + "</span>" + (camadaMestre() ? '<span class="tag role">' + l.arco + "</span>" : "") + "</div>";
  var cen = cenarioDoLocal(l);
  if (cen) {
    var u = API + "?a=cena_img&id=" + encodeURIComponent(cen.id) + (cen.v ? "&v=" + cen.v : "");
    h += (cen.nome ? '<p class="meta"><span class="tag role">' + ic("pino") + esc(cen.nome) + "</span></p>" : "") +
      '<a href="' + u + '" target="_blank" rel="noopener"><img class="local-img" src="' + u + '" alt="' + esc(cen.nome || "Cenário de " + l.nome) + '"></a>' +
      (cen.resumo ? '<p class="resumo">' + esc(cen.resumo) + "</p>" : "");
  } else if (!souMestre()) {
    h += '<p class="mdica">Ainda não há nada para ver aqui.</p>';
  }
  if (souMestre() && !modoMesa) {
    if (!l.secreto) h += '<label class="rev-label"><input type="checkbox" class="rev" data-id="' + l.id + '"' + (rev[l.id] ? " checked" : "") + "> 1. Local visível no mapa dos jogadores</label>" +
      '<p class="mdica rev-dica">Mostra o ponto “' + esc(l.nome) + '” no mapa. Sem isso, o jogador nem sabe que o lugar existe.</p>';
    h += MESTRE.localExtra(l);
    if (l.ganchos.length) h += "<h4>Ganchos</h4><ul>" + l.ganchos.map(function (g) { return "<li>" + g + "</li>"; }).join("") + "</ul>";
    if (l.inimigos.length) h += "<h4>Inimigos (veja o Bestiário)</h4><p>" + l.inimigos.join(", ") + ".</p>";
    if (camadaMestre() && (l.segredo || l.inimigosSec)) {
      h += '<div class="note"><p><b>Segredo do mestre.</b>' + (l.ideia ? " <i>Ideia ainda não confirmada.</i>" : "") + "</p>";
      if (l.segredo) h += "<p>" + l.segredo + "</p>";
      if (l.inimigosSec) h += "<p><b>Inimigos secretos:</b> " + l.inimigosSec.join(", ") + ".</p>";
      h += "</div>";
    }
  }
  box.innerHTML = h;
}

function selecionarLocal(id) {
  localSel = id;
  document.querySelectorAll(".marker").forEach(function (m) { m.classList.toggle("sel", m.dataset.id === id); });
  desenharDetalhe();
  try {
    document.getElementById("mapaDetalhe").scrollIntoView({ block: "nearest", behavior: "smooth" });
  } catch (e) { /* sem rolagem: ignora */ }
}

function legendaMapa() {
  var itens = [["cidade", "Cidade"], ["vilarejo", "Vilarejo"], ["misterio", "Mistério"], ["perigo", "Perigo"]];
  if (camadaMestre()) itens.push(["secreto", "Segredo (mestre)"]);
  return '<div class="mlegenda" role="group" aria-label="Legenda do mapa">' + itens.map(function (i) {
    return '<span><svg class="lg t-' + i[0] + '" viewBox="-15 -15 30 30" width="26" height="26" aria-hidden="true">' + glifo(i[0]) + "</svg>" + i[1] + "</span>";
  }).join("") + "</div>";
}

function galeriaMapas() {
  var edita = souMestre() && !modoMesa;
  var lista = IMAGENS.filter(function (i) { return i.tipo === "mapa" && (edita || i.liberado); });
  var h = "<h2>Mapas</h2>";
  if (edita) {
    h += '<p class="mdica">Envie mapas e imagens da campanha. Os jogadores só veem os que você liberar.</p>' +
      '<p class="pj-botoes"><input type="file" accept="image/*" class="vh" id="mapaUp"><label class="btn" for="mapaUp">Enviar mapa</label></p>';
  }
  if (!lista.length) return h + '<div class="empty">' + (edita ? "Nenhum mapa enviado ainda." : "Nenhum mapa liberado ainda.") + "</div>";
  return h + '<div class="galeria">' + lista.map(function (i) {
    var t = '<figure class="panel gal-item"><a href="' + imgUrl(i.id) + '" target="_blank" rel="noopener"><img src="' + imgUrl(i.id) + '" alt="' + esc(i.titulo || "Mapa") + '" loading="lazy"></a>';
    if (edita) {
      t += '<input class="sorteio-in" type="text" maxlength="120" placeholder="Título do mapa" aria-label="Título do mapa" data-imgtit="' + i.id + '" value="' + esc(i.titulo) + '">' +
        '<label class="rev-label"><input type="checkbox" data-imglib="' + i.id + '"' + (i.liberado ? " checked" : "") + "> Liberado aos jogadores</label>" +
        '<button type="button" data-imgdel="' + i.id + '">' + (confirmarDelImg === i.id ? "Clique de novo para excluir" : "Excluir") + "</button>";
    } else if (i.titulo) {
      t += "<figcaption>" + esc(i.titulo) + "</figcaption>";
    }
    return t + "</figure>";
  }).join("") + "</div>";
}

function viewMapa() {
  var m = souMestre();
  var h = "<h1>Mapa de Grimoria</h1>" +
    '<p class="lead">' + (m ? "O mundo da campanha: o reino, os vilarejos e os mistérios que os jogadores podem explorar. Toque em um marcador para ver os detalhes."
      : "O mundo da campanha. Novos lugares aparecem aqui conforme vocês os descobrem. Toque em um marcador para ver os detalhes.") + "</p>";
  h += '<div class="controls"><div class="fgroup"><span>Mostrar</span><div class="chips" id="fMapa">' +
    [["todos", "Tudo"], ["cidade", "Cidades"], ["vilarejo", "Vilarejos"], ["misterio", "Mistérios"], ["perigo", "Perigos"]].map(function (t) {
      return '<button type="button" class="chip" data-mtipo="' + t[0] + '" aria-pressed="' + (filtroMapa === t[0]) + '">' + t[1] + "</button>";
    }).join("") + "</div></div></div>";
  if (m) {
    h += '<div class="controls"><button type="button" class="chip" id="btnMesa" aria-pressed="' + modoMesa + '">' + ic("grupo") + "Modo mesa</button>" +
      (modoMesa ? "" : '<button type="button" class="chip" id="btnMestre" aria-pressed="' + mestreAberto + '">' + ic("cadeado") + (mestreAberto ? "Ocultar a camada do mestre" : "Mostrar a camada do mestre") + "</button>") + "</div>";
    h += '<p class="mdica">' + (modoMesa
      ? "Modo mesa ligado: aparece só o que você marcou como revelado, sem ganchos nem segredos. Pode mostrar a tela aos jogadores."
      : "Marque “Local visível no mapa dos jogadores” em cada local conforme eles descobrirem. Os jogadores veem no site só os locais revelados. Os locais esmaecidos ainda não foram revelados.") + "</p>";
  }
  h += legendaMapa();
  h += '<div class="mapa-grid"><div class="mapa-box"><svg id="mapaSvg" viewBox="0 0 1000 680" role="img" aria-label="Mapa de Grimoria com o reino, os vilarejos e os mistérios"></svg></div>' +
    '<aside class="panel mapa-detalhe" id="mapaDetalhe" aria-live="polite"></aside></div>';
  h += galeriaMapas();
  if (camadaMestre()) h += "<h2>Roteiro por arco</h2>" + tabelaArcos();
  return h;
}

/* ============================ JOGADOR ============================ */

function criarPersonagemHTML() {
  return '<div class="note"><p><b>Você ainda não tem um personagem.</b> Dê um nome a ele para começar; depois você distribui os atributos e conta a sua história no Perfil.</p>' +
    '<p><label>Nome do personagem <input class="sorteio-in" type="text" id="novoPersonagem" maxlength="60" autocomplete="off"></label></p>' +
    '<p><button type="button" class="primary" id="criarPersonagem">Criar personagem</button> <span id="criarMsg" role="status" class="mdica"></span></p></div>';
}

function criarPersonagem() {
  var i = document.getElementById("novoPersonagem"), b = document.getElementById("criarPersonagem"), m = document.getElementById("criarMsg");
  var nome = i ? i.value.trim() : "";
  if (!nome) { if (m) m.textContent = "Dê um nome ao personagem."; return; }
  if (b.disabled) return;
  b.disabled = true;
  api("perfil_criar", { personagem: nome }).then(function () { carregar(); }, function (e) { b.disabled = false; if (m) m.textContent = e.message; });
}

function viewInicioJogador() {
  var j = PUB.jogador;
  var h = "<h1>Olá, " + esc(USUARIO.nome) + "</h1>" +
    '<p class="lead">Bem-vindo à campanha. Aqui ficam as regras, o seu grimório e o mapa do que o grupo já descobriu. O mestre vai liberando o resto aos poucos.</p>';
  if (!j) {
    return h + criarPersonagemHTML() + atalhosJogador();
  }
  if (!j.questionarioFeito) h += '<div class="note"><p><b>Falta responder o questionário do grimório.</b> São 5 perguntas rápidas, e o mestre usa as respostas na cerimônia. <a href="#perfil">Responder agora</a></p></div>';
  if (j.kit) h += '<div class="note"><p><b>Falta escolher o seu kit inicial.</b> Você monta a mochila do seu personagem uma única vez. <a href="#inventario">Escolher agora</a></p></div>';
  var url = j.img ? imgUrl(j.img) : "";
  h += '<div class="pj-form"><div class="pj-lado">' +
    (url ? '<img class="pj-avatar grande" src="' + url + '" alt="Imagem de ' + esc(j.personagem || j.nome || "personagem") + '">' : '<span class="pj-avatar grande vazio" aria-hidden="true">' + ic("grupo") + "</span>") +
    '</div><div class="pj-campos"><h2 style="margin-top:0">' + esc(j.personagem || "Personagem sem nome") + "</h2>";
  var campos = [["Jogador", j.nome], ["Vilarejo", j.vila], ["Altura", j.altura], ["Descrição", j.descricao], ["Sonho ou objetivo", j.sonho], ["Medo ou fraqueza", j.medo]];
  if (j.caminho && caminhoPorId(j.caminho)) campos.push(["Caminho de mana", caminhoPorId(j.caminho).nome + " (" + Math.max(0, Math.min(3, parseInt(j.caminhoTec, 10) || 0)) + " de 3 técnicas)"]);
  if (j.atrTravado) campos.push(["Atributos", ATRS.map(function (a) { return a[1] + " " + sinal(atrTotal(j, a[0])); }).join(", ")]);
  campos.forEach(function (c) { if (c[1]) h += '<p><b>' + c[0] + ":</b> " + esc(c[1]) + "</p>"; });
  if (PUB.vilaBonus) h += "<p><b>Bônus de origem:</b> " + esc(PUB.vilaBonus) + "</p>";
  return h + "</div></div>" + xpBarHTML(j) + atalhosJogador();
}

function atalhosJogador() {
  return "<h2>Atalhos</h2>" + '<div class="cols">' +
    panel(ic("livro") + "Meu grimório", '<p>' + (PUB.grimorio ? "Veja as magias que você já desbloqueou." : "Seu grimório aparece aqui depois da cerimônia.") + '</p><p><a href="#meu-grimorio">Abrir</a></p>') +
    panel(ic("mochila") + "Inventário", '<p>Seus itens, moedas e equipamento.</p><p><a href="#inventario">Abrir</a></p>') +
    panel(ic("grupo") + "Perfil", '<p>Edite o nome, a descrição e o retrato do seu personagem.</p><p><a href="#perfil">Abrir</a></p>') +
    panel(ic("prancheta") + "Regras", '<p>Atributos, combate, mana e deslocamento.</p><p><a href="#regras">Abrir</a></p>') +
    panel(ic("bussola") + "Mapa", '<p>Os lugares que o grupo já descobriu.</p><p><a href="#mapa">Abrir</a></p>') + "</div>";
}

var OPCOES_APRIMORAMENTO = [
  { id: "dano-dado", categoria: "dano", texto: "Mais dano: +1 dado de dano" },
  { id: "dano-fixo", categoria: "dano", texto: "Mais dano: +3 de dano fixo" },
  { id: "barato", categoria: "barato", texto: "Mais barato: -1 de mana" },
  { id: "alcance-alvo", categoria: "alcance", texto: "Mais alcance: +1 alvo" },
  { id: "alcance-area", categoria: "alcance", texto: "Mais alcance: área maior" },
  { id: "duracao", categoria: "duracao", texto: "Mais duradouro: +1 turno de duração" },
  { id: "resistencia-cd", categoria: "resistencia", texto: "Mais difícil de resistir: +2 na dificuldade do teste" },
  { id: "resistencia-ataque", categoria: "resistencia", texto: "Mais difícil de resistir: +2 na rolagem de ataque" }
];
function opcaoAprim(id) { return OPCOES_APRIMORAMENTO.filter(function (o) { return o.id === id; })[0] || null; }
function tiposAprimDisponiveis(j, g, s) {
  var ativos = (j.aprimoramentos || []).filter(function (a) { return a.grimorio === g.nome && a.feitico === s.nome && (a.status === "pendente" || a.status === "aprovado"); });
  if (ativos.length >= 2) return [];
  var categorias = ativos.map(function (a) { var o = opcaoAprim(a.tipo); return o && o.categoria; });
  return OPCOES_APRIMORAMENTO.filter(function (o) {
    return categorias.indexOf(o.categoria) === -1 && (o.id !== "barato" || (typeof s.custo === "number" && s.custo > 1));
  });
}
var aprimMsg = "";
function aprimoramentosJogadorHTML(j, g) {
  if (!j || nivelJog(j) < 2) return "";
  var pedidos = j.aprimoramentos || [];
  var h = '<section class="panel aprim-painel"><h2>Aprimorar um feitiço</h2><p>Você ganha uma escolha no nível 2 e outra no nível 4. O mestre aprova cada pedido. Um feitiço aceita até dois aprimoramentos de categorias diferentes.</p><p role="status" class="mdica">' + esc(aprimMsg) + '</p>';
  [2, 4].forEach(function (nivel) {
    if (nivelJog(j) < nivel) return;
    var registros = pedidos.filter(function (a) { return a.nivel === nivel; });
    var ativo = registros.filter(function (a) { return a.status === "pendente" || a.status === "aprovado"; })[0];
    h += '<div class="aprim-escolha"><h3>Escolha do nível ' + nivel + '</h3>';
    if (ativo) {
      var op = opcaoAprim(ativo.tipo);
      h += '<p><b>' + esc(ativo.feitico) + '</b> · ' + esc(op ? op.texto : ativo.tipo) + ' <span class="tag ' + (ativo.status === "aprovado" ? "buff" : "role") + '">' + (ativo.status === "aprovado" ? "Aprovado" : "Aguardando o mestre") + '</span></p>';
    } else {
      if (registros.some(function (a) { return a.status === "recusado"; })) h += '<p class="mdica">O pedido anterior foi recusado. Você pode escolher novamente.</p>';
      var spells = (g.spells || []).filter(function (s) { return tiposAprimDisponiveis(j, g, s).length; });
      if (!spells.length) h += '<p class="mdica">Nenhum feitiço liberado disponível para aprimorar.</p>';
      else {
        var opcoes = tiposAprimDisponiveis(j, g, spells[0]);
        h += '<div class="item-grade"><label>Feitiço<select class="sorteio-in" id="aprimFeitico' + nivel + '">' + spells.map(function (s) { return '<option value="' + esc(s.nome) + '">' + esc(s.nome) + '</option>'; }).join("") + '</select></label>' +
          '<label>Aprimoramento<select class="sorteio-in" id="aprimTipo' + nivel + '">' + opcoes.map(function (o) { return '<option value="' + o.id + '">' + esc(o.texto) + '</option>'; }).join("") + '</select></label></div>' +
          '<button type="button" class="primary" data-aprimpedir="' + nivel + '">Enviar para aprovação</button>';
      }
    }
    h += '</div>';
  });
  return h + '</section>';
}
function atualizarTiposAprim(nivel) {
  var escolha = document.getElementById("aprimFeitico" + nivel), tipos = document.getElementById("aprimTipo" + nivel), g = PUB.grimorio;
  if (!escolha || !tipos || !g || !PUB.jogador) return;
  var s = (g.spells || []).filter(function (x) { return x.nome === escolha.value; })[0];
  tipos.innerHTML = (s ? tiposAprimDisponiveis(PUB.jogador, g, s) : []).map(function (o) { return '<option value="' + o.id + '">' + esc(o.texto) + '</option>'; }).join("");
}
function pedirAprimoramentoJogador(b) {
  if (!b.dataset.aprimpedir || !PUB.jogador || !PUB.grimorio) return false;
  var nivel = parseInt(b.dataset.aprimpedir, 10);
  var feitico = (document.getElementById("aprimFeitico" + nivel) || {}).value;
  var tipo = (document.getElementById("aprimTipo" + nivel) || {}).value;
  if (!feitico || !tipo) return true;
  b.disabled = true;
  gravar("aprimoramento_pedir", { nivel: nivel, feitico: feitico, tipo: tipo }).then(function (r) {
    if (r && r.aprimoramentos) { PUB.jogador.aprimoramentos = r.aprimoramentos; aprimMsg = "Pedido enviado ao mestre."; renderizar(); }
    else { b.disabled = false; aprimMsg = "Não foi possível enviar. Confira o aviso no topo da página."; var aviso = document.querySelector(".aprim-painel [role=status]"); if (aviso) aviso.textContent = aprimMsg; }
  });
  return true;
}

function viewMeuGrimorio() {
  var g = PUB.grimorio;
  if (!g) {
    return '<div class="lock"><h1>Meu grimório</h1><p>Seu grimório ainda não foi revelado. Ele aparece aqui depois da cerimônia, com as magias que o mestre for liberando.</p></div>' + meuCaminhoHTML(PUB.jogador);
  }
  var h = "<h1>Meu grimório</h1>" +
    '<p class="lead">As magias aparecem aqui conforme você as desbloqueia. Passe o mouse (ou toque) sobre a descrição de um feitiço para ver os valores mínimo e máximo dos dados.</p>' + legenda();
  h += '<div class="cer-card">' + bookCard(g, true) + "</div>";
  if (!g.spells.length) h += '<div class="empty">Nenhuma magia liberada ainda.</div>';
  return h + aprimoramentosJogadorHTML(PUB.jogador, g) + meuCaminhoHTML(PUB.jogador);
}

/* ============================ PERFIL ============================ */

/* O Perfil só salva quando o jogador aperta um botão: um para as informações do personagem e outro para os atributos.
   Enquanto isso, o que ele digita ou toca fica num RASCUNHO (perfilRasc, bonusRasc), que sobrevive a trocar de aba. */
var perfilMsg = "", perfilRasc = null, bonusRasc = null, salvandoInfo = false, salvandoBonus = false, infoMsg = "", bonusMsg = "";
var ATRS = [["poder", "Poder"], ["destreza", "Destreza"], ["inteligencia", "Inteligência"]];
var NIVEL_MAX = 20;
/* Vida: 20 no nível 1, +4 por nível. Limite por atributo: 3, 3, 4, 4, 5 e depois +1 a cada 2 níveis. */
var VIDA_NIVEL = [], LIM_NIVEL = [];
for (var ni = 1; ni <= NIVEL_MAX; ni++) { VIDA_NIVEL.push(16 + 4 * ni); LIM_NIVEL.push(3 + Math.floor((ni - 1) / 2)); }
var atrRasc = { poder: 0, destreza: 0, inteligencia: 0 };
/* 1 de redução de dano para cada 2 pontos de Poder (arredonda para baixo). */
function reducaoDano(j) { return Math.max(0, Math.floor(atrTotal(j, "poder") / 2)); }
function nivelJog(j) { return Math.max(1, Math.min(NIVEL_MAX, parseInt(j.nivel, 10) || 1)); }
/* Mesma tabela de XP do D&D 5e. */
var XP_MARCOS = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
function xpBarHTML(j, titulo) {
  var n = nivelJog(j), xp = Math.max(0, parseInt(j.xp, 10) || 0), base = XP_MARCOS[n - 1], alvo = XP_MARCOS[n];
  var pct = n === NIVEL_MAX ? 100 : Math.max(0, Math.min(100, Math.round(100 * (xp - base) / (alvo - base))));
  var texto = n === NIVEL_MAX ? "Nível máximo" : "Faltam " + Math.max(0, alvo - xp) + " XP para o nível " + (n + 1);
  var log = (j.xpLog || []).slice(-5).reverse();
  return '<section class="panel xp-painel"><h2>' + esc(titulo || "Experiência") + '</h2><p><b>' + xp + ' XP</b> · nível ' + n + '</p>' +
    '<div class="xp-barra" role="progressbar" aria-label="Progresso de experiência" aria-valuemin="' + base + '" aria-valuemax="' + (alvo || Math.max(base + 1, xp)) + '" aria-valuenow="' + Math.max(base, Math.min(alvo || Math.max(base + 1, xp), xp)) + '"><span style="width:' + pct + '%"></span></div>' +
    '<p class="mdica">' + texto + '</p>' +
    (log.length ? '<details><summary>Últimos ganhos de XP</summary><ul>' + log.map(function (e) { return '<li>+' + (parseInt(e.quantidade, 10) || 0) + ' XP · ' + esc(String(e.em || "").slice(0, 10)) + (e.motivo ? ' · ' + esc(e.motivo) : "") + '</li>'; }).join("") + '</ul></details>' : "") + '</section>';
}
function atrBase(j, k) { return parseInt(j.atr && j.atr[k], 10) || 0; }
function atrBonus(j, k) { return parseInt(j.bonus && j.bonus[k], 10) || 0; }
function itensEquipEfetivos(lista) {
  var ativos = [], corpo = null, escudo = null;
  (lista || []).forEach(function (i) {
    if (!i.equip || (parseInt(i.qtd, 10) || 0) < 1) return;
    if (i.cat !== "armadura") { ativos.push(i); return; }
    var ehEscudo = /escudo|broquel/i.test(i.nome || ""), atual = ehEscudo ? escudo : corpo;
    if (!atual || (parseInt(i.def, 10) || 0) > (parseInt(atual.def, 10) || 0)) {
      if (ehEscudo) escudo = i; else corpo = i;
    }
  });
  if (corpo) ativos.push(corpo);
  if (escudo) ativos.push(escudo);
  return ativos;
}
function bonusEquipAtr(j, k) { return itensEquipEfetivos((j && j.inv) || []).reduce(function (s, i) { return s + (parseInt(i[k], 10) || 0); }, 0); }
function atrTotal(j, k) { return atrBase(j, k) + atrBonus(j, k) + bonusEquipAtr(j, k); }
/* Mana: 10, mais 1 a cada 2 pontos de Inteligência. */
function manaJog(j) { return 10 + Math.floor(atrTotal(j, "inteligencia") / 2); }
function sinal(n) { return (n >= 0 ? "+" : "") + n; }

/* Perícias do D&D. Aqui só existem 3 atributos: Força e Constituição = Poder, Destreza = Destreza, Inteligência, Sabedoria e Carisma = Inteligência.
   Teste de perícia: d20 + metade do atributo (arredondada para baixo) + bônus de proficiência. */
var PERICIAS = [
  ["acrobacia", "Acrobacia", "destreza"], ["adestrar", "Adestrar Animais", "inteligencia"], ["arcanismo", "Arcanismo", "inteligencia"],
  ["atletismo", "Atletismo", "poder"], ["atuacao", "Atuação", "inteligencia"], ["enganacao", "Enganação", "inteligencia"],
  ["furtividade", "Furtividade", "destreza"], ["historia", "História", "inteligencia"], ["intimidacao", "Intimidação", "inteligencia"],
  ["intuicao", "Intuição", "inteligencia"], ["investigacao", "Investigação", "inteligencia"], ["medicina", "Medicina", "inteligencia"],
  ["natureza", "Natureza", "inteligencia"], ["percepcao", "Percepção", "inteligencia"], ["persuasao", "Persuasão", "inteligencia"],
  ["prestidigitacao", "Prestidigitação", "destreza"], ["religiao", "Religião", "inteligencia"], ["sobrevivencia", "Sobrevivência", "inteligencia"]
];
var PER_ABR = { poder: "POD", destreza: "DES", inteligencia: "INT" };
/* Proficiência, como no D&D: o personagem é proficiente em algumas perícias e soma o bônus de proficiência nelas.
   Bônus: +2 nos níveis 1 e 2, +3 do nível 3 em diante. Perícias proficientes: 4 no nível 1, mais 1 a cada 2 níveis. */
function profBonus(j) { var n = nivelJog(j); return n <= 2 ? 2 : n <= 8 ? 3 : n <= 12 ? 4 : n <= 16 ? 5 : 6; }
function perOrcamento(j) { return 4 + Math.floor((nivelJog(j) - 1) / 2); }
function perProf(j, id) { return (parseInt(j.pericias && j.pericias[id], 10) || 0) > 0; }
/* A cada 2 pontos do atributo, 1 ponto na perícia. Total da perícia: metade do atributo + proficiência (se tiver). */
function perMetade(j, atr) { return Math.floor(atrTotal(j, atr) / 2); }
function perTotal(j, p) { return perMetade(j, p[2]) + perBonus(j, p[0]); }
function perBonus(j, id) { return perProf(j, id) ? profBonus(j) : 0; }
function perUsado(o) { return PERICIAS.reduce(function (s, p) { return s + ((parseInt(o[p[0]], 10) || 0) > 0 ? 1 : 0); }, 0); }
var perRasc = null, salvandoPer = false, perMsg = "";
function perCopia(j) { var o = {}; PERICIAS.forEach(function (p) { o[p[0]] = perProf(j, p[0]) ? 1 : 0; }); return o; }
function perSuja() {
  var j = PUB.jogador;
  return !!(j && perRasc && PERICIAS.some(function (p) { return perRasc[p[0]] !== (perProf(j, p[0]) ? 1 : 0); }));
}
function periciasHTML(j) {
  if (!j.atrTravado) return "";
  if (!perRasc) perRasc = perCopia(j);
  var orc = perOrcamento(j), usado = perUsado(perRasc), bp = profBonus(j), sujo = perSuja(), resta = orc - usado;
  var h = '<h2>Perícias</h2><section class="panel ficha"><p class="mdica">Teste de perícia: <b>d20 + metade do atributo</b> (arredondada para baixo: a cada 2 pontos do atributo, 1 na perícia), e mais o <b>bônus de proficiência (' + sinal(bp) + ")</b> se você for proficiente. A coluna Bônus mostra só o que a proficiência soma (zero se não for proficiente). Você é proficiente em <b>" + orc + " perícias</b> (4 no nível 1, mais 1 a cada 2 níveis). " +
    "Aqui só existem três atributos: Sabedoria e Carisma viram <b>Inteligência</b>, e Força e Constituição viram <b>Poder</b>. O mestre confere.</p>" +
    '<div class="per-lista">';
  PERICIAS.forEach(function (p) {
    var v = perRasc[p[0]], tot = v ? bp : 0;
    h += '<label class="per-linha' + (v ? " tem" : "") + '" style="--cor:var(--' + p[2] + ')"><input type="checkbox" class="per-chk" data-per="' + p[0] + '"' + (v ? " checked" : "") + (salvandoPer ? " disabled" : "") + '>' +
      '<span class="per-nome"><b>' + p[1] + '</b><span class="mdica">' + PER_ABR[p[2]] + (v ? " + proficiência" : "") + '</span></span>' +
      '<span class="per-tot"><span class="mdica">Bônus</span><b>' + sinal(tot) + "</b></span></label>";
  });
  return h + "</div>" +
    '<div class="atr-barra"><span class="atr-estado' + (sujo || resta < 0 ? " sujo" : "") + '" role="status">' +
    (salvandoPer ? "Salvando…" : (resta < 0 ? "Passou " + (-resta) + " do limite de " + orc : (sujo ? "Alterações não salvas. " : (perMsg ? perMsg + " " : "")) + "Restam " + resta + " de " + orc)) + "</span>" +
    '<button type="button" id="perfilDescartarPer"' + (sujo && !salvandoPer ? "" : " hidden") + ">Desfazer</button>" +
    '<button type="button" class="primary" id="perfilSalvarPer"' + (sujo && !salvandoPer ? "" : " disabled") + ">" + (salvandoPer ? "Salvando…" : "Salvar perícias") + "</button></div></section>";
}
function salvarPericias() {
  var j = PUB.jogador;
  if (!j || !perRasc || salvandoPer || !perSuja()) return;
  var copia = {}; PERICIAS.forEach(function (p) { copia[p[0]] = perRasc[p[0]] ? 1 : 0; });
  salvandoPer = true; perMsg = ""; renderizar();
  gravar("perfil_pericias", { pericias: copia }).then(function (r) {
    salvandoPer = false;
    if (r) { j.pericias = copia; perMsg = "Perícias salvas."; }
    else perMsg = "Não foi possível salvar. Veja o aviso no topo.";
    renderizar();
  });
}

function statCaixa(rot, v) { return '<div class="stat"><b>' + v + "</b>" + rot + "</div>"; }

/* Status do personagem: os números derivados seguem as regras (Defesa 10 + Destreza, redução de dano = Poder / 2,
   deslocamento 6 + 1 a cada 2 de Destreza, mana 10 + 1 a cada 2 de Inteligência, Vida pelo nível). */
/* O que cada atributo faz (resumo das Regras, que são públicas). */
var ATR_DESC = {
  poder: "Força e dano. Reduz o dano que você recebe.",
  destreza: "Mira, esquiva e mobilidade. Sobe a Defesa e o deslocamento.",
  inteligencia: "Cura, controle e percepção. Sobe a mana."
};
function atrIcone(k) { return ic(ATTR_ICON[k]); }

/* Caixas com os números derivados (Defesa, mana...). Enquanto o jogador distribui os pontos, mostram a PRÉVIA do que ele escolheu. */
function statsHTML(ref) {
  var n = nivelJog(ref), dex = atrTotal(ref, "destreza");
  return '<div class="stats">' + statCaixa("Nível", n) + statCaixa("Vida máx.", VIDA_NIVEL[n - 1]) + statCaixa("Mana", manaJog(ref)) + statCaixa("Proficiência", sinal(profBonus(ref))) +
    statCaixa("Defesa", 10 + dex) + statCaixa("Redução de dano", reducaoDano(ref)) + statCaixa("Deslocamento", 6 + Math.floor(dex / 2)) + "</div>";
}

function atrCabeca(a) {
  return '<div class="atr-topo"><span class="atr-ic" aria-hidden="true">' + atrIcone(a[0]) + "</span><div><h4>" + a[1] + '</h4><p class="mdica">' + ATR_DESC[a[0]] + "</p></div></div>";
}

/* Status do personagem. Os números seguem as regras (Defesa 10 + Destreza, redução de dano = Poder / 2, deslocamento 6 + 1 a cada 2 de
   Destreza, mana 10 + 1 a cada 2 de Inteligência, Vida pelo nível). Feito para o celular: cartões grandes, botões de toque
   confortáveis e a barra de salvar sempre à vista. */
function statusHTML(j) {
  var n = nivelJog(j);
  if (!j.atrTravado) {
    var usado = atrRasc.poder + atrRasc.destreza + atrRasc.inteligencia, resta = 5 - usado;
    return '<h2>Status</h2><section class="panel ficha">' + statsHTML({ nivel: j.nivel, atr: atrRasc, bonus: {} }) +
      '<p class="mdica">Os números acima são a <b>prévia</b> do que você escolher abaixo.</p>' +
      "<h3>Distribua os seus 5 pontos</h3>" +
      '<p class="mdica">Divida <b>5 pontos</b> entre os três atributos, no máximo <b>+3</b> em cada. Isso é o seu treino antes de receber o grimório. <b>Depois de salvar, não dá para mudar.</b></p>' +
      '<div class="atr-cards">' + ATRS.map(function (a) {
        var v = atrRasc[a[0]];
        return '<section class="atr-card" style="--cor:var(--' + a[0] + ')">' + atrCabeca(a) +
          '<div class="atr-passo"><button type="button" class="step-btn" data-atr-step="' + a[0] + '" data-d="-1" aria-label="Tirar um ponto de ' + a[1] + '"' + (v <= 0 ? " disabled" : "") + ">−</button>" +
          '<div class="atr-grande" aria-live="polite">' + sinal(v) + "</div>" +
          '<button type="button" class="step-btn" data-atr-step="' + a[0] + '" data-d="1" aria-label="Pôr um ponto em ' + a[1] + '"' + (v >= 3 || resta <= 0 ? " disabled" : "") + ">+</button></div>" +
          '<div class="atr-pips" aria-hidden="true">' + [1, 2, 3].map(function (i) { return '<span class="' + (i <= v ? "on" : "") + '"></span>'; }).join("") + "</div></section>";
      }).join("") + "</div>" +
      '<div class="atr-barra" role="status"><span class="atr-resta">' + (resta === 0 ? "Tudo distribuído" : "Restam <b>" + resta + "</b> de 5") + "</span>" +
      '<button type="button" class="primary" id="perfilSalvarAtr"' + (resta === 0 ? "" : " disabled") + ">Salvar atributos</button></div></section>";
  }
  var lim = LIM_NIVEL[n - 1], jr = extras({}, j), sujo = bonusSujo();
  jr.bonus = bonusRasc || j.bonus;
  var pontosRestantes = Math.max(0, n - 1 - ATRS.reduce(function (s, a) { return s + atrBonus(jr, a[0]); }, 0));
  return '<h2>Status</h2><section class="panel ficha">' + statsHTML(jr) + (sujo ? '<p class="mdica">Os números acima mostram a <b>prévia</b> do bônus, que ainda não foi salvo.</p>' : "") +
    '<div class="atr-titulo"><h3>Atributos</h3><details class="atr-ajuda"><summary aria-label="Informações sobre atributos" title="Informações sobre atributos">ⓘ</summary><p>A base é fixa após a criação. Você ganha 1 ponto de bônus por nível, até o limite de +' + lim + ' por atributo. Itens equipados entram no total. Depois de salvar, só o mestre pode corrigir pontos aplicados.</p></details></div>' +
    '<p class="mdica"><b>' + pontosRestantes + (pontosRestantes === 1 ? ' ponto disponível' : ' pontos disponíveis') + '</b> para distribuir pelos atributos neste nível.</p>' +
    '<div class="atr-cards">' + ATRS.map(function (a) {
      var tot = atrTotal(jr, a[0]), bonus = atrBonus(jr, a[0]);
      return '<section class="atr-card" style="--cor:var(--' + a[0] + ')">' + atrCabeca(a) +
        '<div class="atr-total"><span class="mdica">Total</span><div class="atr-grande">' + sinal(tot) + "</div></div>" +
        '<div class="atr-linhas"><div class="atr-base"><span class="mdica">Base (fixa)</span><b>' + sinal(atrBase(j, a[0])) + "</b></div>" +
        '<div class="atr-bonus"><span class="mdica">Bônus</span><div class="atr-passo pequeno">' +
        '<button type="button" class="step-btn" data-bonus-step="' + a[0] + '" data-d="-1" aria-label="Tirar um ponto ainda não salvo de ' + a[1] + '"' + (bonus <= atrBonus(j, a[0]) || salvandoBonus ? " disabled" : "") + ">−</button>" +
        '<b class="atr-valor" aria-live="polite">' + sinal(bonus) + "</b>" +
        '<button type="button" class="step-btn" data-bonus-step="' + a[0] + '" data-d="1" aria-label="Pôr um ponto de bônus em ' + a[1] + '"' + (bonus >= 10 || atrBase(j, a[0]) + bonus >= lim || pontosRestantes <= 0 || salvandoBonus ? " disabled" : "") + ">+</button></div></div></div>" +
        (atrBase(j, a[0]) + bonus > lim ? '<p class="atr-aviso">Bônus acima do limite de +' + lim + " do seu nível. O mestre confere.</p>" : "") + "</section>";
    }).join("") + "</div>" +
    '<div class="atr-barra"><span class="atr-estado' + (sujo ? " sujo" : "") + '" role="status">' + esc(salvandoBonus ? "Salvando…" : (sujo ? "Alterações não salvas" : (bonusMsg || "Tudo salvo"))) + "</span>" +
    '<button type="button" id="perfilDescartarBonus"' + (sujo && !salvandoBonus ? "" : " hidden") + ">Desfazer</button>" +
    '<button type="button" class="primary" id="perfilSalvarBonus"' + (sujo && !salvandoBonus ? "" : " disabled") + ">" + (salvandoBonus ? "Salvando…" : "Salvar atributos") + "</button></div></section>";
}

/* ============================ QUESTIONÁRIO DO GRIMÓRIO ============================ */

/* Só as PERGUNTAS ficam aqui. A tabela que liga as respostas aos grimórios está no arquivo do mestre: o jogador nunca a recebe. */
var QUESTOES = [
  { p: "Num combate, o que mais importa para você?", o: ["Derrubar os inimigos o mais rápido possível", "Segurar a linha e proteger quem está atrás", "Manter todo mundo de pé", "Decidir o que o inimigo consegue ou não fazer"] },
  { p: "Diante de um problema, você confia em…", o: ["Força e resistência", "Reflexos e precisão", "Cabeça e conhecimento"] },
  { p: "Qual cena chama mais a sua atenção?", o: ["Fogueira, trovão e luz do sol", "Uma forja ou um campo de batalha", "Floresta, chuva e mar", "Uma biblioteca à meia-noite"] },
  { p: "Numa luta, onde você fica?", o: ["Colado no inimigo", "A uma distância segura", "Sempre me movendo", "No meio do grupo, controlando o campo"] },
  { p: "Qual é o seu jeito de agir?", o: ["Tudo ou nada", "Planejo cada passo", "Cuido dos outros primeiro", "Me adapto na hora"] }
];
var qSel = [null, null, null, null, null], qMsg = "", qEnviando = false;
function qHTML(j) {
  if (!j || j.questionarioFeito) return "";
  var h = '<section class="panel questionario" id="qPainel"><h3>' + ic("estrela") + "Questionário do grimório</h3>" +
    "<p>Antes da cerimônia, responda com sinceridade, sem pensar no que seria mais forte: não existe resposta certa. O mestre usa o que você marcar para escolher o seu grimório. Você responde <b>uma vez</b>.</p>";
  QUESTOES.forEach(function (q, i) {
    h += '<fieldset class="pj-acesso"><legend>' + (i + 1) + ". " + esc(q.p) + "</legend><div class=\"q-ops\">";
    q.o.forEach(function (t, k) {
      var L = "ABCD".charAt(k), marcado = qSel[i] === L;
      h += '<label class="q-op' + (marcado ? " sel" : "") + '"><input type="radio" name="q' + i + '" data-q="' + i + '" value="' + L + '"' + (marcado ? " checked" : "") + "><span>" + esc(t) + "</span></label>";
    });
    h += "</div></fieldset>";
  });
  var prontas = qSel.every(function (x) { return x; });
  return h + '<p id="qMsg" role="status" class="mdica">' + esc(qMsg) + '</p><p><button type="button" class="primary" id="qEnviar"' + (prontas && !qEnviando ? "" : " disabled") + ">" + (qEnviando ? "Enviando…" : "Enviar respostas") + "</button></p></section>";
}
function qAtualizar() { var e = document.getElementById("qPainel"); if (e && PUB.jogador) e.outerHTML = qHTML(PUB.jogador); }
function qChange(el) {
  if (!el.dataset || el.dataset.q === undefined || !PUB.jogador || PUB.jogador.questionarioFeito) return false;
  qSel[parseInt(el.dataset.q, 10)] = el.value;
  qMsg = "";
  qAtualizar();
  return true;
}
function qClick(b) {
  if (b.id !== "qEnviar") return false;
  var j = PUB.jogador;
  if (!j || j.questionarioFeito || qEnviando || !qSel.every(function (x) { return x; })) return true;
  if (!window.confirm("Enviar as respostas? Você só responde uma vez.")) return true;
  qEnviando = true; qAtualizar();
  gravar("perfil_questionario", { respostas: qSel.slice() }).then(function (r) {
    qEnviando = false;
    if (r) { j.questionarioFeito = true; qMsg = ""; perfilMsg = "Respostas enviadas. O mestre vai usá-las na cerimônia do grimório."; renderizar(); }
    else { qMsg = "Não foi possível enviar. Veja o aviso no topo e tente de novo."; qAtualizar(); }
  });
  return true;
}

var CAMPOS_PERFIL = [["personagem", "Nome do personagem", 60], ["altura", "Altura", 20], ["descricao", "Descrição", 2000], ["sonho", "Sonho ou objetivo", 2000], ["medo", "Medo ou fraqueza", 2000]];

function viewPerfil() {
  var j = PUB.jogador;
  if (!j) {
    return "<h1>Perfil</h1>" + criarPersonagemHTML();
  }
  rascunhos();
  var url = j.img ? imgUrl(j.img) : "";
  var h = "<h1>Perfil</h1>" + '<p class="lead">Conte quem é o seu personagem. O que você muda só vale depois de apertar o botão <b>Salvar</b> de cada parte (atributos e informações), e o mestre vê tudo.</p>' +
    '<p id="perfilMsg" role="status" class="mdica">' + esc(perfilMsg) + "</p>" + qHTML(j) + xpBarHTML(j) + statusHTML(j) + periciasHTML(j) + "<h2>Personagem</h2>";
  h += '<div class="pj-form"><div class="pj-lado">' +
    (url ? '<img class="pj-avatar grande" src="' + url + '" alt="Retrato de ' + esc(j.personagem || "personagem") + '">' : '<span class="pj-avatar grande vazio" aria-hidden="true">' + ic("grupo") + "</span>") +
    '<p class="pj-botoes"><input type="file" accept="image/*" class="vh" id="perfilImg"><label class="btn" for="perfilImg">' + (url ? "Trocar retrato" : "Escolher retrato") + "</label>" +
    (url ? '<button type="button" id="perfilImgDel">Remover</button>' : "") + "</p></div>";
  h += '<div class="pj-campos">';
  if (j.nome) h += "<p><b>Jogador:</b> " + esc(j.nome) + "</p>";
  if (j.vila) h += "<p><b>Vilarejo:</b> " + esc(j.vila) + "</p>";
  CAMPOS_PERFIL.forEach(function (c) {
    var v = esc(perfilRasc[c[0]] || "");
    h += "<label>" + c[1] + (c[2] > 100
      ? '<textarea class="sorteio-in" rows="' + (c[0] === "descricao" ? 4 : 3) + '" maxlength="' + c[2] + '" data-pf="' + c[0] + '">' + v + "</textarea>"
      : '<input class="sorteio-in" type="text" maxlength="' + c[2] + '" data-pf="' + c[0] + '" value="' + v + '"' + (c[0] === "altura" ? ' placeholder="ex.: 1,72 m"' : "") + ">") + "</label>";
  });
  var suja = infoSuja();
  return h + '<p class="mdica">O nome do jogador, o vilarejo e o grimório são definidos pelo mestre. A foto é salva assim que você a escolhe.</p>' +
    '<div class="atr-barra info-barra"><span id="infoEstado" class="atr-estado' + (suja ? " sujo" : "") + '" role="status">' + esc(suja ? "Alterações não salvas" : (infoMsg || "Tudo salvo")) + "</span>" +
    '<button type="button" id="perfilDescartarInfo"' + (suja ? "" : " hidden") + ">Descartar</button>" +
    '<button type="button" class="primary" id="perfilSalvarInfo"' + (suja ? "" : " disabled") + ">Salvar informações</button></div></div></div>";
}

function rascunhos() {
  var j = PUB.jogador;
  if (!j) return;
  if (perfilRasc === null) { perfilRasc = {}; CAMPOS_PERFIL.forEach(function (c) { perfilRasc[c[0]] = j[c[0]] || ""; }); }
  if (bonusRasc === null) bonusRasc = { poder: atrBonus(j, "poder"), destreza: atrBonus(j, "destreza"), inteligencia: atrBonus(j, "inteligencia") };
}
function infoSuja() {
  var j = PUB.jogador;
  return !!(j && perfilRasc && CAMPOS_PERFIL.some(function (c) { return (perfilRasc[c[0]] || "") !== (j[c[0]] || ""); }));
}
function bonusSujo() {
  var j = PUB.jogador;
  return !!(j && bonusRasc && ATRS.some(function (a) { return bonusRasc[a[0]] !== atrBonus(j, a[0]); }));
}
function perfilSujo() { return infoSuja() || bonusSujo() || perSuja(); }

/* Estado do botão "Salvar informações" e do aviso ao lado dele, sem refazer a tela (para não tirar o foco de quem digita). */
function atualizarBarraInfo() {
  var bt = document.getElementById("perfilSalvarInfo"), ds = document.getElementById("perfilDescartarInfo"), es = document.getElementById("infoEstado");
  var suja = infoSuja();
  if (bt) { bt.disabled = !suja || salvandoInfo; bt.textContent = salvandoInfo ? "Salvando…" : "Salvar informações"; }
  if (ds) ds.hidden = !suja || salvandoInfo;
  if (es) { es.textContent = salvandoInfo ? "Salvando…" : (suja ? "Alterações não salvas" : (infoMsg || "Tudo salvo")); es.classList.toggle("sujo", suja); }
}

function editarPerfil(el) {
  if (!perfilRasc) return;
  perfilRasc[el.dataset.pf] = el.value;
  infoMsg = "";
  atualizarBarraInfo();
}

function salvarInfo() {
  var j = PUB.jogador;
  if (!j || !perfilRasc || salvandoInfo || !infoSuja()) return;
  var copia = {};
  CAMPOS_PERFIL.forEach(function (c) { copia[c[0]] = perfilRasc[c[0]] || ""; });
  salvandoInfo = true;
  atualizarBarraInfo();
  gravar("perfil_salvar", { campos: copia }).then(function (r) {
    salvandoInfo = false;
    if (r) { CAMPOS_PERFIL.forEach(function (c) { j[c[0]] = copia[c[0]]; }); infoMsg = "Informações salvas."; }
    else infoMsg = "Não foi possível salvar. Veja o aviso no topo e tente de novo.";
    atualizarBarraInfo();
  });
}

function descartarInfo() {
  var j = PUB.jogador;
  if (!j || !perfilRasc) return;
  CAMPOS_PERFIL.forEach(function (c) { perfilRasc[c[0]] = j[c[0]] || ""; });
  infoMsg = "";
  renderizar();
}

function salvarBonus() {
  var j = PUB.jogador;
  if (!j || !bonusRasc || salvandoBonus || !bonusSujo()) return;
  var copia = { poder: bonusRasc.poder, destreza: bonusRasc.destreza, inteligencia: bonusRasc.inteligencia };
  var gasto = copia.poder + copia.destreza + copia.inteligencia, lim = LIM_NIVEL[nivelJog(j) - 1];
  if (gasto > nivelJog(j) - 1 || ATRS.some(function (a) { return copia[a[0]] < atrBonus(j, a[0]) || atrBase(j, a[0]) + copia[a[0]] > lim; })) {
    bonusMsg = "Use apenas os pontos liberados. Pontos já salvos só podem ser corrigidos pelo mestre.";
    renderizar();
    return;
  }
  salvandoBonus = true;
  bonusMsg = "";
  renderizar();
  gravar("perfil_bonus", { bonus: copia }).then(function (r) {
    salvandoBonus = false;
    if (r) { j.bonus = copia; bonusMsg = "Atributos salvos."; }
    else bonusMsg = "Não foi possível salvar. Veja o aviso no topo e tente de novo.";
    renderizar();
  });
}

function descartarBonus() {
  var j = PUB.jogador;
  if (!j) return;
  bonusRasc = { poder: atrBonus(j, "poder"), destreza: atrBonus(j, "destreza"), inteligencia: atrBonus(j, "inteligencia") };
  bonusMsg = "";
  renderizar();
}

function enviarRetrato(input) {
  var f = input.files && input.files[0];
  if (!f) return;
  perfilMsg = "Enviando o retrato…";
  renderizar();
  reduzirImagem(f, 480, 200000, function (erro, url) {
    if (erro) { perfilMsg = erro; renderizar(); return; }
    gravar("perfil_img", { dados: url }).then(function (r) {
      perfilMsg = r ? "Retrato salvo." : "Não foi possível salvar o retrato. Tente de novo.";
      if (r) PUB.jogador.img = r.id;
      renderizar();
    });
  });
}

/* Reduz a imagem no navegador antes de enviar, para caber no banco sem pesar. */
function reduzirImagem(f, max, limite, pronto) {
  if (!f || !/^image\//.test(f.type)) { pronto("Escolha um arquivo de imagem."); return; }
  var r = new FileReader();
  r.onerror = function () { pronto("Não consegui ler esse arquivo."); };
  r.onload = function () {
    var im = new Image();
    im.onerror = function () { pronto("Não consegui abrir essa imagem."); };
    im.onload = function () {
      var esc2 = Math.min(1, max / Math.max(im.width, im.height));
      var c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(im.width * esc2));
      c.height = Math.max(1, Math.round(im.height * esc2));
      var x = c.getContext("2d");
      x.fillStyle = "#ffffff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(im, 0, 0, c.width, c.height);
      var q = 0.85, url = c.toDataURL("image/jpeg", q);
      while (url.length > limite && q > 0.4) { q -= 0.1; url = c.toDataURL("image/jpeg", q); }
      pronto(null, url);
    };
    im.src = r.result;
  };
  r.readAsDataURL(f);
}

/* ============================ TABULEIRO ============================ */

/* Animação: guarda onde cada token estava no último desenho. No desenho seguinte ele nasce na posição antiga e desliza
   (transição de CSS) até a nova. tabAnimFim adia redesenhos que cortariam a animação no meio. */
var posTokAnt = {}, posTokChave = "", tabAnimFim = 0, tabAdiado = null;
function agendarQuadro(fn) {
  if (window.requestAnimationFrame) window.requestAnimationFrame(function () { window.requestAnimationFrame(fn); });
  else setTimeout(fn, 20);
}

/* O movimento é só na horizontal e na vertical: cada passo reto custa 1 casa, então a distância é a SOMA das diferenças
   (andar 3 para a direita e 2 para cima custa 5). A diagonal não serve para andar. */
function distMov(x1, y1, x2, y2) { return Math.abs(x1 - x2) + Math.abs(y1 - y2); }

/* Casas que o token alcança, andando só na horizontal e na vertical, até o que resta de movimento. Todo token (inclusive
   o derrotado), menos armadilha, bloqueia: um não passa pelo outro. O custo é o tamanho do caminho livre mais curto. */
function celulasAlcance(tokens, t, resta, cols, rows) {
  /* Todo token, menos armadilha, bloqueia o caminho: o alcance contorna os tokens em vez de passar por eles. */
  var bloq = {}, vistos = {}, fila = [[t.x | 0, t.y | 0, 0]], out = [], passos = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  tokens.forEach(function (o) { if (o.id !== t.id && o.tipo !== "armadilha") bloq[(o.x | 0) + "," + (o.y | 0)] = true; });
  vistos[(t.x | 0) + "," + (t.y | 0)] = true;
  for (var i = 0; i < fila.length; i++) {
    var c = fila[i];
    if (c[2] >= resta) continue;
    for (var k = 0; k < passos.length; k++) {
      var nx = c[0] + passos[k][0], ny = c[1] + passos[k][1], ch = nx + "," + ny;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || vistos[ch] || bloq[ch]) continue;
      vistos[ch] = true;
      fila.push([nx, ny, c[2] + 1]);
      out.push({ x: nx, y: ny, d: c[2] + 1 });
    }
  }
  return out;
}

var COR_TOKEN = { jogador: "#2a6fc9", aliado: "#2e8b57", inimigo: "#c0392b", armadilha: "#d9700f" };
var tabGeo = null;

function colNome(i) {
  var s = "";
  for (i = i + 1; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
  return s;
}
function coordNome(x, y) { return colNome(x) + (y + 1); }
function iniciais(nome) {
  var p = String(nome || "?").trim().split(/\s+/);
  return ((p[0] || "?").charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : (p[0] || "").charAt(1))).toUpperCase();
}
function corToken(t) { return /^#[0-9a-fA-F]{6}$/.test(t.cor || "") ? t.cor : (COR_TOKEN[t.tipo] || COR_TOKEN.inimigo); }

function tabuleiroHTML(src, alt) {
  return '<div class="tab-box"><div class="tab"><img id="tabImg" src="' + src + '" alt="' + esc(alt) + '"><svg id="tabSvg" class="tab-svg" role="img" aria-label="Grid do mapa"></svg></div>' +
    '<div class="zoom-ctl"><button type="button" data-zoom="mais" aria-label="Aproximar o mapa">+</button><button type="button" data-zoom="menos" aria-label="Afastar o mapa">−</button>' +
    '<button type="button" data-zoom="reset" aria-label="Voltar ao tamanho original">Ajustar</button><button type="button" data-zoom="grade" aria-label="Mostrar ou ocultar as linhas e colunas do grid" aria-pressed="true">▦</button><button type="button" data-zoom="ini" aria-label="Mostrar ou ocultar a ordem de iniciativa" aria-pressed="false" title="Ordem de iniciativa">⚔</button><button type="button" data-zoom="dados" class="bt-dado" aria-label="Rolar dados" aria-pressed="false" title="Rolar dados" hidden>' + ic("dado") + '</button><button type="button" data-zoom="hist" aria-label="Histórico dos dados rolados" aria-pressed="false" title="Histórico dos dados">' + ic("relogio") + '</button><button type="button" class="som-abrir" aria-label="Abrir controle de som" aria-controls="somPainel">🔊</button><button type="button" data-zoom="cheia" aria-label="Tela cheia">⛶</button></div>' +
    '<aside class="ini-painel" id="iniPainel" aria-label="Ordem de iniciativa" hidden></aside><aside class="dados-painel" id="dadosPainel" aria-label="Rolar dados" hidden></aside><aside class="ini-painel hist-painel" id="histPainel" aria-label="Histórico dos dados" hidden></aside><div class="tok-card" id="tokCard" hidden></div>' +
    '<div class="tab-hud" id="tabHud" aria-live="polite"></div><div class="gire-dica">Gire o aparelho para o modo paisagem</div></div>';
}

function desenharTabuleiro(cfg) {
  var img = document.getElementById("tabImg"), svg = document.getElementById("tabSvg");
  if (!img || !svg) return null;
  if (!img.complete || !img.naturalWidth) {
    img.onload = function () { desenharTabuleiro(cfg); };
    img.onerror = function () { svg.outerHTML = '<p class="tab-erro">Não consegui carregar a imagem deste mapa.</p>'; };
    return null;
  }
  /* Em plena animação, o redesenho espera ela terminar (senão o token "pularia" para o fim). */
  if (Date.now() < tabAnimFim && tabGeo) {
    clearTimeout(tabAdiado);
    tabAdiado = setTimeout(function () { desenharTabuleiro(cfg); }, tabAnimFim - Date.now() + 30);
    return tabGeo;
  }
  var W = img.naturalWidth, H = img.naturalHeight;
  var cols = Math.max(1, Math.min(200, cfg.cols || 20));
  var rows = Math.max(1, Math.min(200, cfg.rows || Math.round(cols * H / W)));
  var cw = W / cols, ch = H / rows, menor = Math.min(cw, ch), d = "", h = "", i, j;
  for (i = 1; i < cols; i++) d += "M" + (i * cw).toFixed(1) + " 0V" + H;
  for (j = 1; j < rows; j++) d += "M0 " + (j * ch).toFixed(1) + "H" + W;
  h += '<path class="tab-linha" d="' + d + '"/>';
  var fs = Math.max(8, menor * 0.26);
  for (i = 0; i < cols; i++) h += '<text class="tab-coord" x="' + (i * cw + fs * 0.3).toFixed(1) + '" y="' + (fs * 1.05).toFixed(1) + '" font-size="' + fs.toFixed(1) + '">' + colNome(i) + "</text>";
  for (j = 1; j < rows; j++) h += '<text class="tab-coord" x="' + (fs * 0.3).toFixed(1) + '" y="' + (j * ch + fs * 1.05).toFixed(1) + '" font-size="' + fs.toFixed(1) + '">' + (j + 1) + "</text>";
  /* Casas azuis: onde o token selecionado pode ir. */
  var alc = typeof cfg.alcance === "function" ? cfg.alcance(cols, rows) : (cfg.alcance || []);
  alc.forEach(function (c) {
    h += '<rect class="alc' + (c.d > 3 ? " longe" : "") + '" data-ax="' + c.x + '" data-ay="' + c.y + '" data-ad="' + c.d + '" x="' + (c.x * cw).toFixed(1) + '" y="' + (c.y * ch).toFixed(1) + '" width="' + cw.toFixed(1) + '" height="' + ch.toFixed(1) + '" rx="' + (menor * 0.08).toFixed(1) + '"><title>' +
      coordNome(c.x, c.y) + ", " + c.d + (c.d === 1 ? " casa" : " casas") + (c.d > 3 ? " (longe)" : c.d > 1 ? " (perto)" : " (corpo a corpo)") + "</title></rect>";
  });
  var r = menor * 0.38;
  var chaveCena = img.src || "", novosPos = {}, deslizar = [], durMax = 0, idxTok = 0;
  if (posTokChave !== chaveCena) { posTokAnt = {}; posTokChave = chaveCena; zoomTab = { z: 1, tx: 0, ty: 0 }; }
  (cfg.tokens || []).forEach(function (t) {
    var x = Math.max(0, Math.min(cols - 1, t.x | 0)), y = Math.max(0, Math.min(rows - 1, t.y | 0));
    var cls = "token" + (t.oculto ? " oculto" : "") + (t.morto ? " morto" : "") + (cfg.atual === t.id ? " atual" : "") + (cfg.meu && t.id === cfg.meu ? " meu" : "") + (cfg.sel === t.id ? " sel" : "");
    var forma = t.tipo === "armadilha"
      ? '<polygon points="0,' + (-r * 1.15).toFixed(1) + " " + (r * 1.15).toFixed(1) + ",0 0," + (r * 1.15).toFixed(1) + " " + (-r * 1.15).toFixed(1) + ',0" fill="' + corToken(t) + '"/>'
      : '<circle r="' + r.toFixed(1) + '" fill="' + corToken(t) + '"/>';
    /* Seta sobre a borda do círculo, visível também por cima da seleção e da foto. */
    var seta = "", ang = { n: 0, l: 90, s: 180, o: 270 }[t.dir];
    if (ang !== undefined && t.tipo !== "armadilha") {
      seta = '<polygon class="dir" transform="rotate(' + ang + ')" points="0,' + (-r * 1.6).toFixed(1) + " " + (r * 0.5).toFixed(1) + "," + (-r * 0.92).toFixed(1) + " " + (-r * 0.5).toFixed(1) + "," + (-r * 0.92).toFixed(1) + '"/>';
    }
    var barra = "";
    if (cfg.mestre && t.vidaMax && t.tipo !== "armadilha") {
      var pc = Math.max(0, Math.min(1, (t.vida == null ? t.vidaMax : t.vida) / t.vidaMax)), bw = r * 1.8;
      barra = '<rect x="' + (-bw / 2).toFixed(1) + '" y="' + (r * 1.05).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (r * 0.22).toFixed(1) + '" fill="#000" fill-opacity=".6"/>' +
        '<rect x="' + (-bw / 2).toFixed(1) + '" y="' + (r * 1.05).toFixed(1) + '" width="' + (bw * pc).toFixed(1) + '" height="' + (r * 0.22).toFixed(1) + '" fill="' + (pc > 0.5 ? "#2e8b57" : pc > 0.25 ? "#d9a21f" : "#c0392b") + '"/>';
    }
    var px = (x + 0.5) * cw, py = (y + 0.5) * ch, ant = posTokAnt[t.id], estilo;
    var alvo = "translate(" + px.toFixed(1) + "px," + py.toFixed(1) + "px)";
    novosPos[t.id] = { px: px, py: py };
    if (ant && (Math.abs(ant.px - px) > 0.5 || Math.abs(ant.py - py) > 0.5)) {
      var dur = Math.min(0.9, 0.2 + 0.07 * Math.max(Math.abs(ant.px - px) / cw, Math.abs(ant.py - py) / ch));
      durMax = Math.max(durMax, dur);
      deslizar.push(t.id);
      estilo = "transform:translate(" + ant.px.toFixed(1) + "px," + ant.py.toFixed(1) + "px);transition-duration:" + dur.toFixed(2) + "s";
    } else {
      estilo = "transform:" + alvo + ";transition-duration:0s";
    }
    /* Foto do personagem no lugar das iniciais (as iniciais ficam por baixo, para o caso de a imagem não carregar). */
    var fotoSvg = "";
    var fotoUrl = t.foto ? API + "?a=img&amp;id=" + encodeURIComponent(t.foto) : (t.icone ? "image/bestiario/" + encodeURIComponent(t.icone) + ".jpg" : "");
    /* Arte do bestiário (só o mestre a recebe) por cima do ícone, que fica de reserva se o arquivo não existir. */
    var arteUrl = !t.foto && t.arte ? API + "?a=arte&amp;id=" + encodeURIComponent(t.arte) : "";
    if (fotoUrl && t.tipo !== "armadilha") {
      var cid = "cp" + (idxTok++);
      var imgAt = ' x="' + (-r).toFixed(1) + '" y="' + (-r).toFixed(1) + '" width="' + (r * 2).toFixed(1) + '" height="' + (r * 2).toFixed(1) + '" preserveAspectRatio="xMidYMid slice" clip-path="url(#' + cid + ')"/>';
      fotoSvg = '<clipPath id="' + cid + '"><circle r="' + r.toFixed(1) + '"/></clipPath>' +
        '<image href="' + fotoUrl + '"' + imgAt +
        (arteUrl ? '<image href="' + arteUrl + '"' + imgAt : "") +
        '<circle class="anel" r="' + r.toFixed(1) + '"/>';
    }
    /* O token selecionado ganha um halo que pulsa para fora: é a pista de que ele aguarda o destino. */
    var halo = cfg.sel === t.id ? '<circle class="halo" r="' + (r * 1.1).toFixed(1) + '"/>' : "";
    h += '<g class="' + cls + '" data-tok="' + esc(t.id) + '" data-alvo="' + alvo + '" style="' + estilo + '">' +
      "<title>" + esc(t.nome || "") + " (" + coordNome(x, y) + ")</title>" + halo + forma +
      '<text text-anchor="middle" dy=".35em" font-size="' + (r * 0.8).toFixed(1) + '">' + (t.tipo === "armadilha" ? "!" : esc(iniciais(t.nome))) + "</text>" + fotoSvg + barra + seta + "</g>";
  });
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.innerHTML = h;
  posTokAnt = novosPos;
  if (deslizar.length) {
    tabAnimFim = Date.now() + durMax * 1000;
    agendarQuadro(function () {
      var gs = svg.querySelectorAll ? svg.querySelectorAll(".token") : [];
      for (var k = 0; k < gs.length; k++) {
        if (deslizar.indexOf(gs[k].getAttribute("data-tok")) !== -1) gs[k].style.transform = gs[k].getAttribute("data-alvo");
      }
    });
  }
  tabGeo = { W: W, H: H, cols: cols, rows: rows, cw: cw, ch: ch };
  atualizarIni();
  var caixa = caixaTab();
  if (caixa) { if (caixa.style && caixa.style.setProperty) caixa.style.setProperty("--ar", (W / H).toFixed(4)); ligarZoom(caixa); aplicarZoom(false); }
  /* Roda a cada desenho, não só no primeiro: com a imagem já no cache o desenho é imediato, e é aqui que os
     controles (arrastar, clicar nas casas) são religados. */
  if (cfg.depois) cfg.depois();
  return tabGeo;
}

/* Casa do grid sob o ponteiro (mouse ou dedo). */
function celulaTab(svg, ev) {
  if (!tabGeo) return null;
  var rc = svg.getBoundingClientRect();
  if (!rc || !rc.width || !rc.height) return null;
  /* O retângulo já reflete o zoom e o deslocamento aplicados por CSS, então a conta vale com o mapa ampliado. */
  var x = (ev.clientX - rc.left) / rc.width * tabGeo.W, y = (ev.clientY - rc.top) / rc.height * tabGeo.H;
  return { x: Math.max(0, Math.min(tabGeo.cols - 1, Math.floor(x / tabGeo.cw))), y: Math.max(0, Math.min(tabGeo.rows - 1, Math.floor(y / tabGeo.ch))) };
}

/* ============================ DIREÇÃO NO DESTINO ============================ */

/* Ao escolher a casa de destino, abre um seletor ali perto: setas para deixar o token virado para esse lado, ou ✓ para
   ir direto (fica virado para o lado do caminho). O seletor é HTML (botões grandes para o dedo) e é reposicionado a cada redesenho. */
var destEsc = null;

function fecharSeletorDir() {
  destEsc = null;
  var el = document.getElementById("dirEsc");
  if (el && el.parentNode) el.parentNode.removeChild(el);
  var svg = document.getElementById("tabSvg"), r = svg && svg.querySelector ? svg.querySelector(".destCell") : null;
  if (r && r.parentNode) r.parentNode.removeChild(r);
}

function abrirSeletorDir(x, y, ok) {
  var velho = document.getElementById("dirEsc");
  if (velho && velho.parentNode) velho.parentNode.removeChild(velho);
  destEsc = { x: x, y: y, ok: ok };
  desenharSeletorDir();
}

/* d: "n" | "s" | "l" | "o", ou null para manter o lado do caminho. */
function escolherDir(d) {
  var f = destEsc && destEsc.ok;
  fecharSeletorDir();
  if (f) f(d || null);
}

function desenharSeletorDir() {
  var svg = document.getElementById("tabSvg"), el = document.getElementById("dirEsc");
  if (!destEsc || !svg || !tabGeo || !svg.getBoundingClientRect) { if (el) fecharSeletorDir(); return; }
  var r = svg.querySelector(".destCell");
  if (!r && document.createElementNS) {
    r = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    r.setAttribute("class", "destCell");
    svg.appendChild(r);
  }
  if (r) {
    r.setAttribute("x", destEsc.x * tabGeo.cw); r.setAttribute("y", destEsc.y * tabGeo.ch);
    r.setAttribute("width", tabGeo.cw); r.setAttribute("height", tabGeo.ch);
  }
  if (!el) {
    el = document.createElement("div");
    el.id = "dirEsc";
    el.className = "dir-esc";
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", "Para que lado o token fica virado em " + coordNome(destEsc.x, destEsc.y));
    el.innerHTML = '<span class="dir-esc-t">Virado para</span>' +
      ["n", "o", "ok", "l", "s"].map(function (d) {
        return d === "ok"
          ? '<button type="button" class="dir-ok" data-dirsel="" aria-label="Ir para ' + coordNome(destEsc.x, destEsc.y) + ' virado para o lado do caminho" title="Ir (fica virado para o lado do caminho)">✓</button>'
          : '<button type="button" class="dir-' + d + '" data-dirsel="' + d + '" aria-label="Ir virado para ' + NOME_DIR[d] + '" title="' + NOME_DIR[d] + '">' + ({ n: "↑", s: "↓", l: "→", o: "←" })[d] + "</button>";
      }).join("");
    el.onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-dirsel]") : null;
      if (b) { ev.stopPropagation(); escolherDir(b.getAttribute("data-dirsel")); }
    };
    document.body.appendChild(el);
    var ok = el.querySelector(".dir-ok");
    if (ok && ok.focus) { try { ok.focus({ preventScroll: true }); } catch (e) { /* sem foco: ignora */ } }
  }
  posicionarSeletorDir();
}

/* Centraliza o seletor na casa de destino, sem sair da janela. */
function posicionarSeletorDir() {
  var svg = document.getElementById("tabSvg"), el = document.getElementById("dirEsc");
  if (!destEsc || !svg || !el || !tabGeo) return;
  var rc = svg.getBoundingClientRect();
  if (!rc || !rc.width) return;
  var cx = rc.left + (destEsc.x + 0.5) * tabGeo.cw / tabGeo.W * rc.width, cy = rc.top + (destEsc.y + 0.5) * tabGeo.ch / tabGeo.H * rc.height;
  var w = el.offsetWidth || 150, h = el.offsetHeight || 170, m = 6;
  /* No celular o seletor fica sempre no canto inferior direito, fora do caminho do dedo. */
  if (window.matchMedia && window.matchMedia("(pointer: coarse), (max-width: 820px)").matches) {
    el.style.left = Math.max(m, window.innerWidth - w - 10) + "px";
    el.style.top = Math.max(m, window.innerHeight - h - 10) + "px";
    return;
  }
  /* O centro do seletor (✓) fica sobre a casa; o título ocupa a primeira linha, então a grade começa 22px abaixo do topo. */
  var left = Math.max(m, Math.min(window.innerWidth - w - m, cx - w / 2));
  var top = Math.max(m, Math.min(window.innerHeight - h - m, cy - h / 2 - 11));
  el.style.left = left + "px";
  el.style.top = top + "px";
}

document.addEventListener("keydown", function (e) {
  if (!destEsc) return;
  var mapa = { ArrowUp: "n", ArrowDown: "s", ArrowRight: "l", ArrowLeft: "o" };
  if (e.key === "Escape") { e.stopPropagation(); fecharSeletorDir(); return; }
  if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); escolherDir(null); return; }
  if (mapa[e.key]) { e.preventDefault(); e.stopPropagation(); escolherDir(mapa[e.key]); }
}, true);
window.addEventListener("resize", function () { posicionarSeletorDir(); });
document.addEventListener("scroll", function () { posicionarSeletorDir(); }, true);

/* ============================ ZOOM E TELA CHEIA ============================ */

/* Pinça com dois dedos para aproximar, e um dedo para mover o mapa ampliado. No computador: Ctrl + roda do mouse, arrastar
   e os botões + − Ajustar. O zoom é só visual (transform em CSS): o grid, os tokens e os cliques seguem a mesma conta. */
var zoomTab = { z: 1, tx: 0, ty: 0 };
var zoomGesto = false, zoomSuprimir = false;
var ZOOM_MAX = 6;

function caixaTab() { return document.querySelector ? document.querySelector(".tab-box") : null; }
function limiteZoom(z) { return Math.max(1, Math.min(ZOOM_MAX, z)); }
function origemTab(box) {
  var tab = box.querySelector(".tab"), r = box.getBoundingClientRect();
  return { x: r.left + (tab ? tab.offsetLeft : 0), y: r.top + (tab ? tab.offsetTop : 0) };
}

/* Mostrar/ocultar linhas e coordenadas do grid (só visual; as casas e os cliques seguem iguais). Lembrado no navegador. */
var gradeOculta = false;
try { gradeOculta = localStorage.getItem("grimoria_grade_oculta") === "1"; } catch (e) {}

/* Em tela cheia o HUD fica embaixo do mapa (não por cima): a largura do mapa desconta a altura dele. HUD vazio não reserva nada. */
function medirHud() {
  var box = caixaTab(), h = box && box.querySelector ? box.querySelector("#tabHud") : null;
  if (!box || !box.style || !box.style.setProperty) return;
  var alt = h && box.classList.contains("tc") && h.offsetHeight ? h.offsetHeight : 0;
  box.style.setProperty("--hud-h", alt + "px");
}

function aplicarZoom(suave) {
  var box = caixaTab(), tab = box && box.querySelector ? box.querySelector(".tab") : null;
  if (!box || !tab) return;
  medirHud();
  var z = zoomTab.z, w = tab.offsetWidth || box.clientWidth, h = tab.offsetHeight || box.clientHeight;
  zoomTab.tx = Math.min(0, Math.max(w * (1 - z), zoomTab.tx));
  zoomTab.ty = Math.min(0, Math.max(h * (1 - z), zoomTab.ty));
  tab.classList.toggle("suave", !!suave);
  tab.style.transform = z === 1 ? "" : "translate(" + zoomTab.tx.toFixed(1) + "px," + zoomTab.ty.toFixed(1) + "px) scale(" + z.toFixed(3) + ")";
  box.classList.toggle("zoom", z > 1);
  box.classList.toggle("sem-grade", gradeOculta);
  var bg = box.querySelector('[data-zoom="grade"]');
  if (bg) { bg.setAttribute("aria-pressed", gradeOculta ? "false" : "true"); bg.style.opacity = gradeOculta ? ".6" : ""; bg.title = gradeOculta ? "Mostrar grid" : "Ocultar grid"; }
  var bt = box.querySelector('[data-zoom="reset"]');
  if (bt) bt.textContent = z === 1 ? "Ajustar" : String(z.toFixed(1)).replace(".", ",") + "×";
}

/* Muda o zoom mantendo fixo o ponto do mapa que está sob (cx, cy), em coordenadas da tela. */
function zoomPara(novo, cx, cy, suave) {
  var box = caixaTab();
  if (!box) return;
  var o = origemTab(box), z0 = zoomTab.z;
  novo = limiteZoom(novo);
  var px = (cx - o.x - zoomTab.tx) / z0, py = (cy - o.y - zoomTab.ty) / z0;
  zoomTab.z = novo;
  zoomTab.tx = (cx - o.x) - px * novo;
  zoomTab.ty = (cy - o.y) - py * novo;
  aplicarZoom(suave);
}

function zoomBotao(k) {
  var box = caixaTab();
  if (!box) return;
  var r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (k === "mais") zoomPara(zoomTab.z * 1.5, cx, cy, true);
  else if (k === "menos") zoomPara(zoomTab.z / 1.5, cx, cy, true);
  else if (k === "reset") { zoomTab.z = 1; zoomTab.tx = 0; zoomTab.ty = 0; aplicarZoom(true); }
  else if (k === "grade") {
    gradeOculta = !gradeOculta;
    try { localStorage.setItem("grimoria_grade_oculta", gradeOculta ? "1" : "0"); } catch (e) {}
    aplicarZoom(false);
  }
  else if (k === "ini") alternarIni();
  else if (k === "dados") alternarDados();
  else if (k === "hist") alternarHist();
  else if (k === "cheia") { if (emTelaCheia(box)) sairTelaCheia(); else entrarTelaCheia(); }
}

function ligarZoom(box) {
  if (box.dataset && box.dataset.zoomLigado) return;
  if (box.dataset) box.dataset.zoomLigado = "1";
  var ptrs = {}, modo = null, ini = null, soltarTudo = false;
  function lista() { return Object.keys(ptrs).map(function (k) { return ptrs[k]; }); }
  function ignorar(ev) { return !!(ev.target && ev.target.closest && ev.target.closest(".zoom-ctl, .som-painel, .tab-hud, .ini-painel, .dados-painel, .hist-painel, .tok-card, .dado-ov.toque")); }
  box.addEventListener("pointerdown", function (ev) {
    if (ignorar(ev) || (ev.pointerType === "mouse" && ev.button !== 0)) return;
    zoomSuprimir = false;
    if (soltarTudo) return;
    ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY, token: !!(ev.target.closest && ev.target.closest(".token")) };
    var ps = lista();
    if (ps.length === 2) {
      var dx = ps[0].x - ps[1].x, dy = ps[0].y - ps[1].y;
      ini = { d: Math.max(1, Math.sqrt(dx * dx + dy * dy)), z: zoomTab.z, tx: zoomTab.tx, ty: zoomTab.ty, mx: (ps[0].x + ps[1].x) / 2, my: (ps[0].y + ps[1].y) / 2 };
      modo = "pinca"; zoomGesto = true; zoomSuprimir = true;
    } else if (ps.length === 1 && zoomTab.z > 1 && !ps[0].token) {
      modo = "toque"; ini = { x: ev.clientX, y: ev.clientY, tx: zoomTab.tx, ty: zoomTab.ty };
    }
  });
  box.addEventListener("pointermove", function (ev) {
    var p = ptrs[ev.pointerId];
    if (!p) return;
    p.x = ev.clientX; p.y = ev.clientY;
    if (modo === "pinca") {
      var ps = lista();
      if (ps.length < 2) return;
      var dx = ps[0].x - ps[1].x, dy = ps[0].y - ps[1].y, d = Math.sqrt(dx * dx + dy * dy);
      var mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2, o = origemTab(box), z = limiteZoom(ini.z * d / ini.d);
      var px = (ini.mx - o.x - ini.tx) / ini.z, py = (ini.my - o.y - ini.ty) / ini.z;
      zoomTab.z = z; zoomTab.tx = (mx - o.x) - px * z; zoomTab.ty = (my - o.y) - py * z;
      aplicarZoom(false);
    } else if (modo === "toque" || modo === "arrasta") {
      var ddx = ev.clientX - ini.x, ddy = ev.clientY - ini.y;
      if (modo === "toque") {
        if (Math.sqrt(ddx * ddx + ddy * ddy) < 6) return; /* ainda é um toque: não é arrasto */
        modo = "arrasta"; zoomGesto = true; zoomSuprimir = true;
        try { box.setPointerCapture(ev.pointerId); } catch (e) { /* sem captura: ignora */ }
      }
      zoomTab.tx = ini.tx + ddx; zoomTab.ty = ini.ty + ddy;
      aplicarZoom(false);
    }
  });
  function fim(ev) {
    delete ptrs[ev.pointerId];
    var n = Object.keys(ptrs).length;
    if (modo === "pinca" && n < 2) { modo = null; soltarTudo = true; } /* o dedo que sobrou não vira arrasto */
    if (n === 0) { modo = null; soltarTudo = false; setTimeout(function () { zoomGesto = false; }, 60); setTimeout(function () { zoomSuprimir = false; }, 400); }
  }
  box.addEventListener("pointerup", fim);
  box.addEventListener("pointercancel", fim);
  /* Depois de pinçar ou arrastar o mapa, o "clique" que o navegador gera não deve mover nem selecionar nada. */
  box.addEventListener("click", function (ev) {
    if (zoomSuprimir && !ignorar(ev)) { ev.stopPropagation(); ev.preventDefault(); zoomSuprimir = false; }
  }, true);
  box.addEventListener("wheel", function (ev) {
    if (!ev.ctrlKey) return; /* só Ctrl + roda (ou pinça do touchpad); a roda sozinha continua rolando a página */
    ev.preventDefault();
    zoomPara(zoomTab.z * Math.exp(-ev.deltaY * 0.01), ev.clientX, ev.clientY, false);
  }, { passive: false });
}

/* Tela cheia: usa a API do navegador; onde ela não existe (iPhone), cobre a janela inteira com CSS.
   Tenta travar em paisagem (só Android permite); nos demais aparece a dica para girar o aparelho. */
function emTelaCheia(box) { return !!(box && (document.fullscreenElement === box || box.classList.contains("cheia"))); }
function travarPaisagem() {
  try {
    var p = window.screen && screen.orientation && screen.orientation.lock ? screen.orientation.lock("landscape") : null;
    if (p && p.catch) p.catch(function () { /* o aparelho não deixa travar: fica a dica de girar */ });
  } catch (e) { /* sem suporte: ignora */ }
}
/* iPhone no Safari: o mapa só cobre a janela do navegador. Instalado na Tela de Início o site abre sem as barras; avisa uma vez. */
function dicaInstalarApp(box) {
  try {
    var instalado = window.navigator.standalone || (window.matchMedia && matchMedia("(display-mode: standalone)").matches);
    if (!/iPhone|iPod/.test(navigator.userAgent) || instalado || localStorage.getItem("grim_dica_app")) return;
    localStorage.setItem("grim_dica_app", "1");
  } catch (e) { return; }
  var d = document.createElement("div");
  d.className = "tab-dica-app";
  d.setAttribute("role", "status");
  d.innerHTML = '<span>Para tela cheia de verdade no iPhone: toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>, e abra o Grimória pelo ícone.</span><button type="button" aria-label="Fechar o aviso">✕</button>';
  d.querySelector("button").onclick = function () { if (d.parentNode) d.parentNode.removeChild(d); };
  box.appendChild(d);
  setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 12000);
}
function pseudoCheia(box) {
  box.classList.add("cheia", "tc");
  dicaInstalarApp(box);
  document.body.classList.add("sem-rolagem");
  travarPaisagem();
  zoomTab = { z: 1, tx: 0, ty: 0 };
  aplicarZoom(false);
  atualizarHud();
  somPainelAtualizar();
}
function entrarTelaCheia() {
  var box = caixaTab();
  if (!box) return;
  var req = box.requestFullscreen || box.webkitRequestFullscreen, r = null;
  if (req) { try { r = req.call(box); } catch (e) { r = null; } }
  if (r && r.then) {
    r.then(function () { box.classList.add("tc"); travarPaisagem(); zoomTab = { z: 1, tx: 0, ty: 0 }; aplicarZoom(false); atualizarHud(); somPainelAtualizar(); }, function () { pseudoCheia(box); });
  } else pseudoCheia(box);
}
function sairTelaCheia() {
  var box = caixaTab();
  if (!box) return;
  if (document.fullscreenElement && document.exitFullscreen) { try { document.exitFullscreen(); } catch (e) { /* ignora */ } }
  box.classList.remove("cheia", "tc");
  document.body.classList.remove("sem-rolagem");
  try { if (window.screen && screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) { /* ignora */ }
  zoomTab = { z: 1, tx: 0, ty: 0 };
  aplicarZoom(false);
  somPainelAtualizar();
}
document.addEventListener("fullscreenchange", function () {
  var box = caixaTab();
  if (box && !document.fullscreenElement && !box.classList.contains("cheia")) { box.classList.remove("tc"); zoomTab = { z: 1, tx: 0, ty: 0 }; }
  aplicarZoom(false);
  somPainelAtualizar();
});
window.addEventListener("resize", function () { aplicarZoom(false); });

/* Barra dentro da tela cheia (o card de combate fica fora do mapa e não aparece): turno atual e o botão principal. */
function atualizarHud() {
  var h = document.getElementById("tabHud");
  if (!h) return;
  h.innerHTML = MESTRE ? MESTRE.hudHTML() : hudJogador();
  medirHud();
}
function hudJogador() {
  var a = acaoPub, cb = a && a.combate, h = "";
  if (cb && cb.fase === "turnos") {
    var t = meuTok(), atual = (cb.ordem.filter(function (o) { return o.id === cb.atual; })[0] || {}).nome;
    h += "<span>Rodada " + cb.rodada + " · " + (cb.minhaVez ? "<b>sua vez!</b>" + (t ? " restam " + Math.max(0, (t.desl || 6) - (t.gasto || 0)) + " casas" : "") : (atual ? "turno de " + esc(atual) : "…")) + "</span>";
    if (cb.minhaVez) h += '<button type="button" class="primary" id="fimTurno">Encerrar turno</button>';
    if (cb.minhaVez && efeitosVezHTML()) h += '<span class="ef-vez">' + efeitosVezHTML() + "</span>";
  } else if (cb && cb.fase === "ini") {
    h += "<span>Iniciativa: " + (cb.euPreciso ? "role no painel (saia da tela cheia)" : "aguardando os outros") + "</span>";
  }
  if (acaoMsg) h += '<span class="' + (acaoMsgErro ? "erro" : "") + '">' + esc(acaoMsg) + "</span>";
  if (meuTok()) h += '<span class="hud-btns">' + virarBotoesHTML() + '<button type="button" data-ficha="' + esc(acaoPub.eu) + '">Ver ficha</button></span>';
  return h;
}

function listaTokensHTML(tokens, meu) {
  if (!tokens.length) return "";
  return '<ul class="tok-lista">' + tokens.map(function (t) {
    var turnos = acaoPub && acaoPub.combate && acaoPub.combate.fase === "turnos";
    var mov = turnos && meu && t.id === meu && t.desl ? ", deslocamento " + t.desl + ", restam " + Math.max(0, t.desl - (t.gasto || 0)) : "";
    return '<li><span class="tok-cor" style="background:' + corToken(t) + '"></span>' + esc(t.nome || "Sem nome") + (t.tipo === "armadilha" ? " (armadilha)" : "") + " <small>" + coordNome(t.x | 0, t.y | 0) + (meu && t.id === meu ? ", você" : "") + mov + "</small></li>";
  }).join("") + "</ul>";
}

/* ============================ INICIATIVA, FICHA DO TOKEN, DIREÇÃO E EFEITOS ============================ */

/* Painel da ordem de iniciativa (botão ⚔) e card do token clicado: ficam DENTRO do .tab-box, então aparecem em tela cheia.
   Jogador e mestre usam o mesmo desenho; cada um monta o próprio modelo (o do jogador só tem o que acaoPublica() manda). */
var iniAberto = false, cardTok = null;
try { iniAberto = localStorage.getItem("grimoria_ini_aberta") === "1"; } catch (e) { /* sem armazenamento: começa fechado */ }
var NOME_DIR = { n: "Norte", s: "Sul", l: "Leste", o: "Oeste" };
var NOME_TIPO = { jogador: "Jogador", aliado: "Aliado", inimigo: "Inimigo" };

function slugEstado(e) { return String(e || "").toLowerCase().replace(/[^a-z]+/g, ""); }
function turnosTxt(n) { return n + (n === 1 ? " turno" : " turnos"); }
/* Chips dos efeitos: nome + turnos que restam; um aviso quando exige resistência. */
function chipsEfeitosHTML(ef) {
  return (ef || []).map(function (e) {
    var t = e.turnos != null ? " · " + turnosTxt(e.turnos) : "";
    return '<span class="ef ef-' + (e.tipo === "buff" ? "buff" : "debuff") + (e.aviso ? " aviso" : "") + '" title="' + esc((e.tipo === "buff" ? "Benefício" : "Prejuízo") + (e.teste ? ": exige teste de resistência" : "")) + '">' +
      esc(e.nome) + t + (e.teste ? " ⚠" : "") + "</span>";
  }).join("");
}
function efeitosVezHTML() {
  var t = meuTok();
  if (!t || !(t.efeitos || []).length) return "";
  return "<b>Seus efeitos:</b> " + t.efeitos.map(function (e) {
    return esc(e.nome) + (e.turnos != null ? " (" + turnosTxt(e.turnos) + ")" : "") + (e.teste ? " — role resistência" : "");
  }).join(" · ");
}
/* Botões de direção (N S L O). Quem os clica vira o próprio token: não custa movimento. */
function virarBotoesHTML(atual) {
  var seta = { n: "↑", s: "↓", l: "→", o: "←" };
  return '<span class="virar" role="group" aria-label="Virar o token">' + ["o", "n", "s", "l"].map(function (d) {
    return '<button type="button" data-virar="' + d + '" aria-label="Virar para ' + NOME_DIR[d] + '" title="' + NOME_DIR[d] + '" aria-pressed="' + (atual === d ? "true" : "false") + '">' + seta[d] + "</button>";
  }).join("") + "</span>";
}

function alternarIni() {
  iniAberto = !iniAberto;
  if (iniAberto) histAberto = false; /* os dois painéis ficam no mesmo canto */
  try { localStorage.setItem("grimoria_ini_aberta", iniAberto ? "1" : "0"); } catch (e) { /* sem armazenamento: vale só nesta tela */ }
  atualizarIni();
}

function iniPainelHTML(m) {
  var h = '<div class="ini-cab"><b>' + ic("espada") + "Iniciativa</b>" + (m && m.rodada ? "<span>Rodada " + m.rodada + "</span>" : "") + "</div>";
  if (!m) return h + '<p class="mdica">Nenhum combate em andamento.</p>';
  if (m.fase === "ini") {
    return h + "<p>Rolando a iniciativa…</p>" + (m.pend.length ? '<p class="mdica">Faltam: ' + m.pend.map(esc).join(", ") + ".</p>" : '<p class="mdica">Todos já definiram. Aguardando o mestre.</p>');
  }
  return h + '<ol class="ini-lista">' + m.linhas.map(function (l) {
    return '<li class="' + (l.atual ? "atual" : "") + (l.eu ? " eu" : "") + (l.morto ? " morto" : "") + '"><span class="tok-cor" style="background:' + esc(l.cor) + '"></span>' +
      '<span class="ini-nome">' + esc(l.nome) + (l.eu ? " <small>(você)</small>" : "") + (l.atual ? " ◀" : "") + "</span>" +
      (l.v != null ? '<span class="ini-v" title="Iniciativa">' + esc(String(l.v)) + "</span>" : "") +
      (l.vida ? '<span class="ini-vida est-' + slugEstado(l.estado || "num") + '">' + esc(l.vida) + "</span>" : "") +
      (l.efeitos && l.efeitos.length ? '<span class="ini-ef">' + chipsEfeitosHTML(l.efeitos) + "</span>" : "") + "</li>";
  }).join("") + "</ol>";
}

/* Chamado a cada desenho e a cada ciclo do polling. Só mexe no DOM se o conteúdo mudou (compara o JSON). */
function atualizarIni() {
  var box = caixaTab();
  if (!box || !box.querySelector) return;
  var p = box.querySelector("#iniPainel"), b = box.querySelector('[data-zoom="ini"]');
  if (b) b.setAttribute("aria-pressed", iniAberto ? "true" : "false");
  if (p) {
    if (!iniAberto || histAberto) p.hidden = true;
    else {
      var m = MESTRE ? MESTRE.modeloIni() : modeloIniJogador(), j = JSON.stringify(m);
      if (p.getAttribute("data-j") !== j) {
        var rol = p.scrollTop;
        p.innerHTML = iniPainelHTML(m);
        p.setAttribute("data-j", j);
        p.scrollTop = rol;
      }
      p.hidden = false;
    }
  }
  atualizarCardTok();
  atualizarDados();
}

/* Ficha do próprio personagem num modal, sem sair da aba Ação: status, perícias marcadas e as habilidades do grimório. */
var fichaAba = "status", fichaFoco = null;
function fichaConteudoHTML() {
  var j = PUB.jogador;
  if (!j) return '<p class="mdica">Crie o seu personagem na aba Perfil para ter uma ficha.</p>';
  if (fichaAba === "pericias") {
    var tem = PERICIAS.filter(function (p) { return perProf(j, p[0]); });
    return '<p class="mdica">Teste: d20 + o total da perícia. O total é a metade do atributo (2 pontos = 1) mais a proficiência (' + sinal(profBonus(j)) + "). Você é proficiente em " + tem.length + " de " + perOrcamento(j) + ".</p>" +
      (tem.length ? '<ul class="ficha-per">' + tem.map(function (p) {
        return '<li style="--cor:var(--' + p[2] + ')"><span><b>' + esc(p[1]) + '</b> <small>' + PER_ABR[p[2]] + " + proficiência</small></span><b>" + sinal(perTotal(j, p)) + "</b></li>";
      }).join("") + "</ul>" : '<p class="mdica">Nenhuma perícia marcada. Marque no Perfil.</p>');
  }
  if (fichaAba === "grimorio") {
    var g = PUB.grimorio;
    if (!g) return '<p class="mdica">O seu grimório ainda não foi revelado.</p>';
    return '<div class="cer-card">' + bookCard(g, true) + "</div>" + (g.spells.length ? "" : '<p class="mdica">Nenhuma magia liberada ainda.</p>');
  }
  return statsHTML(j) + '<h3>Atributos</h3><div class="stats">' + ATRS.map(function (a) {
    return statCaixa(a[1], sinal(atrTotal(j, a[0])));
  }).join("") + "</div>";
}
function renderFicha() {
  var m = document.getElementById("fichaModal"), j = PUB.jogador;
  if (!m) {
    m = document.createElement("div");
    m.id = "fichaModal";
    m.className = "ficha-modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", "Ficha do personagem");
    m.addEventListener("click", function (ev) {
      var b = ev.target.closest ? ev.target.closest("[data-ficha-aba], [data-ficha-fechar]") : null;
      if (ev.target === m || (b && b.hasAttribute("data-ficha-fechar"))) { fecharFicha(); return; }
      if (b) { fichaAba = b.getAttribute("data-ficha-aba"); renderFicha(); }
    });
    var cx = caixaTab();
    (cx && emTelaCheia(cx) ? cx : document.body).appendChild(m);
  }
  var abas = [["status", "Status"], ["pericias", "Perícias"], ["grimorio", "Grimório"]];
  m.innerHTML = '<div class="ficha-caixa"><div class="ficha-cab"><h2>' + esc((j && (j.personagem || j.nome)) || "Ficha") + (j ? " <small>nível " + nivelJog(j) + "</small>" : "") + '</h2><button type="button" class="ficha-x" data-ficha-fechar aria-label="Fechar a ficha">✕</button></div>' +
    '<div class="ficha-abas" role="tablist">' + abas.map(function (a) {
      return '<button type="button" role="tab" data-ficha-aba="' + a[0] + '" aria-selected="' + (fichaAba === a[0]) + '">' + a[1] + "</button>";
    }).join("") + '</div><div class="ficha-corpo">' + fichaConteudoHTML() + "</div></div>";
  var foco = m.querySelector('[aria-selected="true"]');
  if (foco) foco.focus({ preventScroll: true });
}
function abrirFicha() { fichaAba = "status"; fichaFoco = document.activeElement; renderFicha(); }
function fecharFicha() {
  var m = document.getElementById("fichaModal");
  if (m && m.parentNode) m.parentNode.removeChild(m);
  if (fichaFoco && fichaFoco.focus) { try { fichaFoco.focus({ preventScroll: true }); } catch (e) { /* o botão pode ter sumido */ } }
  fichaFoco = null;
}
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && document.getElementById("fichaModal")) fecharFicha(); });

/* Card do token de outro (ou do próprio, pelo "Ver ficha"): imagem, tipo, casa, estado de vida em palavras e efeitos. */
function cardTokHTML(t) {
  var eu = acaoPub && t.id === acaoPub.eu, img;
  if (t.foto) img = '<img class="tc-img" src="' + API + "?a=img&amp;id=" + encodeURIComponent(t.foto) + '" alt="' + esc(t.nome || "") + '">';
  else if (t.arte) img = '<img class="tc-img" src="' + API + "?a=arte&amp;id=" + encodeURIComponent(t.arte) + '" onerror="' + (t.icone ? "this.onerror=null;this.src='image/bestiario/" + esc(t.icone) + ".jpg'" : "this.remove()") + '" alt="' + esc(t.nome || "") + '">';
  else if (t.icone) img = '<img class="tc-img" src="image/bestiario/' + esc(t.icone) + '.jpg" alt="' + esc(t.nome || "") + '">';
  else img = '<div class="tc-ini" style="background:' + esc(corToken(t)) + '">' + esc(iniciais(t.nome)) + "</div>";
  var estado = t.morto ? "Caído" : (t.estado || ""), vida = "";
  if (eu && acaoPub.minhaVida) vida = "Vida " + acaoPub.minhaVida.vida + "/" + acaoPub.minhaVida.vidaMax;
  else if (estado) vida = estado;
  return '<button type="button" class="tc-x" data-cardfechar aria-label="Fechar">✕</button><div class="tc-fig">' + img + "</div>" +
    '<div class="tc-info"><b class="tc-nome">' + esc(t.nome || "Sem nome") + "</b>" +
    "<small>" + esc(NOME_TIPO[t.tipo] || "") + (eu ? " · você" : "") + " · " + coordNome(t.x | 0, t.y | 0) + (t.dir ? " · virado para " + NOME_DIR[t.dir] : "") + "</small>" +
    (vida ? '<span class="ini-vida est-' + slugEstado(eu && acaoPub.minhaVida ? "num" : estado) + '">' + esc(vida) + "</span>" : "") +
    ((t.efeitos || []).length ? '<span class="ini-ef">' + chipsEfeitosHTML(t.efeitos) + "</span>" : "") +
    (eu ? virarBotoesHTML(t.dir) + equipadosCombateHTML() : "") + "</div>";
}
function atualizarCardTok() {
  var box = caixaTab(), c = box && box.querySelector ? box.querySelector("#tokCard") : null;
  if (!c) return;
  var t = null;
  if (cardTok && acaoPub) (acaoPub.tokens || []).forEach(function (o) { if (o.id === cardTok && o.tipo !== "armadilha") t = o; });
  if (!t) { cardTok = null; c.hidden = true; c.classList.remove("alheio"); c.removeAttribute("data-j"); return; }
  var j = JSON.stringify([t, acaoPub.eu === t.id ? acaoPub.minhaVida : null, acaoPub.eu === t.id ? acaoPub.equipados : null]);
  if (c.getAttribute("data-j") !== j) { c.innerHTML = cardTokHTML(t); c.setAttribute("data-j", j); }
  c.classList.toggle("alheio", acaoPub.eu !== t.id);
  c.hidden = false;
}
function abrirCardTok(id) { cardTok = id; atualizarCardTok(); var c = document.querySelector("#tokCard.alheio .tc-x"); if (c && window.matchMedia && window.matchMedia("(max-width: 900px)").matches) c.focus({ preventScroll: true }); }
function fecharCardTok() { cardTok = null; atualizarCardTok(); }
document.addEventListener("keydown", function (e) { if (e.key === "Escape" && cardTok) fecharCardTok(); });
/* Imagem que não carregou (a CSP não permite onerror inline; o erro não borbulha, então escuta na captura). */
document.addEventListener("error", function (e) {
  var im = e.target;
  if (im && im.tagName === "IMG" && im.classList.contains("tc-img") && im.parentNode) {
    var d = document.createElement("div");
    d.className = "tc-ini";
    d.textContent = "?";
    im.parentNode.replaceChild(d, im);
  }
}, true);

/* ============================ ROLADOR DE DADOS ============================ */

/* Os dados são desenhados aqui (SVG próprio, sem imagens externas). O resultado vem sempre do servidor (campo.rolagem);
   o número que "troca rápido" durante a animação é só visual. As cores só entram no desenho depois de passar pelo regex. */
var DADOS = [4, 6, 8, 10, 12, 20];
var DADO_ROL_MS = 1200, DADO_FICA_MS = 8000, DADO_IDADE_MAX = 8;
var histAberto = false, dadoHist = [];
var dadosAberto = false, dadosMsg = "", dadosOcup = false, dadoPodeAnt = null, dadoIdade = 0, dadoTimer = null, dadoClicavel = false;
var dadoSt = { n: -1, ativo: false };

function corHexOu(c, padrao) { return typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c) ? c.toLowerCase() : padrao; }
function hexRGB(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
function misturar(h, alvo, t) {
  var a = hexRGB(h), b = hexRGB(alvo);
  return "#" + [0, 1, 2].map(function (i) { return ("0" + Math.round(a[i] + (b[i] - a[i]) * t).toString(16)).slice(-2); }).join("");
}
function lumHex(h) {
  var c = hexRGB(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contrasteHex(a, b) { var x = lumHex(a), y = lumHex(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }

/* Formas em viewBox 100x100: contorno (saida), faces [pontos, tom] e onde fica o número [x, y, tamanho].
   Tons: c = claro, b = base, m = médio, e = escuro. */
var DADO_FORMAS = (function () {
  function pt(r, ang) { var a = ang * Math.PI / 180; return [50 + r * Math.cos(a), 50 + r * Math.sin(a)]; }
  function pts(l) { return l.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" "); }
  var f = {};
  f[4] = { saida: "50,5 95,86 5,86", faces: [["50,5 5,86 50,62", "e"], ["50,5 95,86 50,62", "m"], ["5,86 95,86 50,62", "c"]], num: [50, 80, 20] };
  f[6] = { saida: "8,8 92,8 92,92 8,92", faces: [["8,8 92,8 80,20 20,20", "c"], ["8,8 20,20 20,80 8,92", "m"], ["92,8 92,92 80,80 80,20", "e"], ["8,92 92,92 80,80 20,80", "e"], ["20,20 80,20 80,80 20,80", "b"]], num: [50, 63, 40] };
  f[8] = { saida: "50,4 92,27 92,73 50,96 8,73 8,27", faces: [["50,4 92,27 50,22", "c"], ["50,4 50,22 8,27", "m"], ["92,27 92,73 78,70", "e"], ["92,27 78,70 50,22", "m"], ["92,73 50,96 78,70", "e"], ["50,96 22,70 78,70", "m"], ["50,96 8,73 22,70", "m"], ["8,73 8,27 22,70", "m"], ["8,27 50,22 22,70", "m"], ["50,22 78,70 22,70", "b"]], num: [50, 63, 24] };
  f[10] = { saida: "50,4 94,46 50,96 6,46", faces: [["50,4 6,46 22,46 50,16", "c"], ["50,4 94,46 78,46 50,16", "m"], ["6,46 50,96 50,88 22,46", "m"], ["94,46 50,96 50,88 78,46", "e"], ["50,16 78,46 50,88 22,46", "b"]], num: [50, 58, 26] };
  var o = [], p = [], k, i;
  for (i = 0; i < 10; i++) o.push(pt(46, -90 + 36 * i));
  for (k = 0; k < 5; k++) p.push(pt(24, -90 + 72 * k));
  var tons12 = ["c", "m", "e", "e", "m"], fc12 = [];
  for (k = 0; k < 5; k++) fc12.push([pts([p[k], o[2 * k], o[2 * k + 1], o[(2 * k + 2) % 10], p[(k + 1) % 5]]), tons12[k]]);
  fc12.push([pts(p), "b"]);
  f[12] = { saida: pts(o), faces: fc12, num: [50, 58, 24] };
  var O = [], I = [];
  for (i = 0; i < 6; i++) O.push(pt(46, -90 + 60 * i));
  for (k = 0; k < 3; k++) I.push(pt(28, -90 + 120 * k));
  var tri = [[[O[0], O[1], I[0]], "c"], [[O[5], O[0], I[0]], "c"], [[O[1], O[2], I[1]], "m"], [[O[1], I[0], I[1]], "c"], [[O[2], O[3], I[1]], "e"], [[O[3], I[1], I[2]], "e"],
    [[O[3], O[4], I[2]], "e"], [[O[4], O[5], I[2]], "m"], [[O[5], I[0], I[2]], "m"], [[I[0], I[1], I[2]], "b"]];
  f[20] = { saida: pts(O), faces: tri.map(function (t) { return [pts(t[0]), t[1]]; }), num: [50, 57, 20] };
  return f;
})();

/* SVG do dado. est = {cor, num, img}; texto = só números ou "d20"; idc = sufixo do id do recorte (único na tela). */
function dadoSVG(lados, est, texto, idc) {
  var f = DADO_FORMAS[lados];
  if (!f) return "";
  est = est || {};
  var cor = corHexOu(est.cor, "#2a6fc9"), num = corHexOu(est.num, "#ffffff");
  var tons = { c: misturar(cor, "#ffffff", 0.32), b: cor, m: misturar(cor, "#000000", 0.16), e: misturar(cor, "#000000", 0.36) };
  var borda = misturar(cor, "#000000", 0.55);
  var contorno = lumHex(num) > 0.5 ? misturar(cor, "#000000", 0.7) : misturar(cor, "#ffffff", 0.8);
  var foto = /^\d{1,9}$/.test(String(est.img || "")) ? String(parseInt(est.img, 10)) : "";
  var h = '<svg class="dado-svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false">';
  if (foto) {
    /* A foto vira textura da silhueta (centralizada, cobrindo tudo); o sombreado das faces fica por cima, translúcido. */
    h += '<defs><clipPath id="dc' + idc + '"><polygon points="' + f.saida + '"/></clipPath></defs><g clip-path="url(#dc' + idc + ')">' +
      '<rect width="100" height="100" fill="' + cor + '"/><image href="' + API + "?a=img&amp;id=" + foto + '" x="0" y="0" width="100" height="100" preserveAspectRatio="xMidYMid slice"/>';
    f.faces.forEach(function (fc) { h += '<polygon points="' + fc[0] + '" fill="' + tons[fc[1]] + '" fill-opacity="' + (fc[1] === "b" ? "0.12" : "0.4") + '"/>'; });
    h += '</g><polygon points="' + f.saida + '" fill="none" stroke="' + borda + '" stroke-width="2.4" stroke-linejoin="round"/>';
    f.faces.forEach(function (fc) { h += '<polygon points="' + fc[0] + '" fill="none" stroke="' + borda + '" stroke-opacity=".55" stroke-width="1" stroke-linejoin="round"/>'; });
  } else {
    h += '<polygon points="' + f.saida + '" fill="' + cor + '" stroke="' + borda + '" stroke-width="3" stroke-linejoin="round"/>';
    f.faces.forEach(function (fc) { h += '<polygon points="' + fc[0] + '" fill="' + tons[fc[1]] + '" stroke="' + borda + '" stroke-width="1.2" stroke-linejoin="round"/>'; });
  }
  if (texto !== "" && texto != null) {
    var s = String(texto).replace(/[^0-9d]/g, ""), tam = f.num[2] * (s.length > 2 ? 0.74 : 1);
    h += '<text class="dado-num" x="' + f.num[0] + '" y="' + f.num[1] + '" text-anchor="middle" font-size="' + tam.toFixed(1) + '" font-weight="800" fill="' + num + '" stroke="' + contorno +
      '" stroke-width="' + (foto ? 3.4 : 2) + '" paint-order="stroke" stroke-linejoin="round">' + s + "</text>";
  }
  return h + "</svg>";
}

/* Modelo do jogador: o que o servidor mandou em acaoPublica (rolagem visível e euRolo). */
function estiloDadoJogador(t) {
  var d = (PUB.jogador && PUB.jogador.dado) || {};
  return { cor: corHexOu(d.cor, t ? corToken(t) : "#2a6fc9"), num: corHexOu(d.num, "#ffffff"), img: d.img || null };
}
function modeloDadosJogador() {
  var a = acaoPub, t = meuTok();
  if (!a || !a.ativo || a.modo === "foto") return { rolagem: null, pode: false };
  return { rolagem: a.rolagem || null, idade: dadoIdade, pode: !!a.euRolo && !!t, tok: t ? t.id : null, nome: t ? t.nome || "" : "", estilo: estiloDadoJogador(t) };
}

function alternarDados() { dadosAberto = !dadosAberto; dadosMsg = ""; atualizarDados(); }

/* Contagem por tipo de dado e resumo ("2d6 + d20"). */
function dadoCont(l) { var c = {}; (l || []).forEach(function (d) { c[d] = (c[d] || 0) + 1; }); return c; }
function dadosResumo(l) {
  var c = dadoCont(l);
  return DADOS.filter(function (d) { return c[d]; }).map(function (d) { return (c[d] > 1 ? c[d] : "") + "d" + d; }).join(" + ");
}
function dadosSel(r, tok) { return r && r.estado === "escolhido" && (tok == null || r.tok === tok) ? r.dados || [] : []; }

/* Um dado da grade: clicar acrescenta mais um do mesmo (como no Google); o "−" tira um. marca: "sel" (escolhido), "ult" (último rolado). */
function dadoCelHTML(d, est, qtd, marca, pode, idc) {
  var tag = pode ? 'button type="button" data-dado="' + d + '"' : "span", fim = pode ? "button" : "span";
  var h = '<div class="dado-cel"><' + tag + ' class="dado-op' + (marca ? " " + marca : "") + '" aria-label="' + (pode ? "Acrescentar d" : "d") + d + (qtd ? ", quantidade " + qtd : "") + '">' +
    (qtd ? '<i class="dado-qtd">×' + qtd + "</i>" : "") + dadoSVG(d, est, String(d), idc + d) + "<span>d" + d + "</span></" + fim + ">";
  if (pode && marca === "sel" && qtd) h += '<button type="button" class="dado-menos" data-dado-menos="' + d + '" aria-label="Tirar um d' + d + '">−</button>';
  return h + "</div>";
}

function dadosPainelHTML(m) {
  var sel = dadosSel(m.rolagem, m.tok), cs = dadoCont(sel);
  /* O botão Rolar fica logo no alto: em mapa pequeno (celular) o painel rola e o botão continua à vista. */
  var h = '<div class="dados-cab"><b>' + ic("dado") + 'Dados</b><button type="button" class="dados-x" data-dados-fechar aria-label="Fechar o painel de dados">✕</button></div>' +
    '<p class="dados-quem">' + esc(m.nome || "") + '</p><div class="dados-acoes2"><button type="button" class="primary dados-rolar" data-dados-rolar' + (sel.length && !dadosOcup ? "" : " disabled") + ">Rolar" + (sel.length ? " " + esc(dadosResumo(sel)) : "") + "</button>" +
    (sel.length ? '<button type="button" class="dados-limpar" data-dados-limpar>Limpar</button>' : "") + '</div><div class="dados-grade">';
  DADOS.forEach(function (d) { h += dadoCelHTML(d, m.estilo, cs[d] || 0, cs[d] ? "sel" : "", true, "p"); });
  return h + "</div>" + (dadosMsg ? '<p class="dados-msg" role="status">' + esc(dadosMsg) + "</p>" : "");
}

/* Texto da última rolagem: "rolou 2d6 + d20: 3 + 5 + 17 = 25" (com um dado só: "rolou d20: 17"). */
function rolagemTextoHTML(r) {
  var nome = "<b>" + esc(r.nome || "Alguém") + "</b>", l = r.dados || [], vs = (r.vs || []).map(function (x) { return esc(String(x)); });
  if (r.estado === "escolhido") return nome + " escolheu <b>" + esc(dadosResumo(l)) + "</b>.";
  if (l.length === 1) return nome + " rolou d" + l[0] + ": <b>" + esc(String(r.v)) + "</b>";
  return nome + " rolou " + esc(dadosResumo(l)) + ": " + vs.join(" + ") + " = <b>" + esc(String(r.v)) + "</b>";
}

/* Seção fixa "Dados" ao lado do mapa (aba Ação): mostra os 6 dados, o que foi escolhido (com a quantidade) e o último resultado. Quem pode rolar também clica aqui. */
function dadosLadoHTML(m) {
  var r = m.rolagem, pode = !!m.pode, sel = dadosSel(r), est = (r && r.estilo) || m.estilo || {};
  var cs = dadoCont(sel), ult = r && r.estado === "rolado" ? dadoCont(r.dados) : {};
  var h = '<section class="panel dados-lado"><h3>' + ic("dado") + "Dados</h3><div class=\"dados-grade\">";
  DADOS.forEach(function (d) { h += dadoCelHTML(d, est, cs[d] || ult[d] || 0, cs[d] ? "sel" : ult[d] ? "ult" : "", pode, "l"); });
  h += "</div>";
  if (r && r.dados && r.dados.length) h += '<p class="dados-status">' + rolagemTextoHTML(r) + "</p>";
  else h += '<p class="mdica">' + (pode ? "Toque num dado para escolher. Toque de novo para somar outro igual." : "Nenhum dado escolhido.") + "</p>";
  if (pode) {
    h += '<p class="dados-acoes"><button type="button" class="primary dados-rolar" data-dados-rolar' + (sel.length && !dadosOcup ? "" : " disabled") + ">Rolar" + (sel.length ? " " + esc(dadosResumo(sel)) : "") + "</button>" +
      (sel.length ? '<button type="button" data-dados-limpar>Limpar</button>' : "") + "</p>" + (dadosMsg ? '<p class="tok-aviso">' + esc(dadosMsg) + "</p>" : "");
  }
  return h + "</section>";
}

/* Chamado a cada desenho do mapa e depois de cada operação. Atualiza o botão, o painel e o dado no meio do mapa. */
function alternarHist() {
  histAberto = !histAberto;
  if (histAberto) { iniAberto = false; try { localStorage.setItem("grimoria_ini_aberta", "0"); } catch (e) { /* vale só nesta tela */ } }
  atualizarIni();
}

function haTexto(s) { s = Math.max(0, s | 0); return s < 45 ? "agora" : s < 3600 ? "há " + Math.max(1, Math.round(s / 60)) + " min" : "há " + Math.floor(s / 3600) + " h"; }

/* Histórico (mais novo primeiro). O servidor já tirou o que este espectador não pode ver. */
function histPainelHTML(lista) {
  var h = '<div class="ini-cab"><b>' + ic("relogio") + "Histórico dos dados</b></div>";
  if (!lista.length) return h + '<p class="mdica">Ninguém rolou dados ainda.</p>';
  return h + '<ol class="hist-lista">' + lista.map(function (x) {
    var l = x.dados || [], vs = (x.vs || []).map(function (v) { return esc(String(v)); });
    return '<li><span class="hist-nome">' + esc(x.nome || "Alguém") + (x.tipo === "mestre" && x.priv ? " <small>(só você)</small>" : "") + '</span><span class="hist-ha">' + haTexto(x.ha) + "</span>" +
      '<span class="hist-dados">' + esc(dadosResumo(l)) + (l.length > 1 ? " <small>" + vs.join(" + ") + "</small>" : "") + '</span><span class="hist-res"><b>' + esc(String(x.v)) + "</b></span></li>";
  }).join("") + "</ol>";
}

function atualizarHist() {
  var box = caixaTab();
  if (!box || !box.querySelector) return;
  var b = box.querySelector('[data-zoom="hist"]'), p = box.querySelector("#histPainel");
  if (b) b.setAttribute("aria-pressed", histAberto ? "true" : "false");
  if (!p) return;
  if (!histAberto) { p.hidden = true; return; }
  var h = histPainelHTML(MESTRE ? MESTRE.historico() : dadoHist);
  if (p.getAttribute("data-j") !== h) { var rol = p.scrollTop; p.innerHTML = h; p.setAttribute("data-j", h); p.scrollTop = rol; }
  p.hidden = false;
}

function atualizarDados() {
  atualizarHist();
  var m = MESTRE ? MESTRE.modeloDados() : modeloDadosJogador();
  dadoReceber(m.rolagem, m.idade);
  var lado = document.getElementById("dadosLado");
  if (lado) { var hl = dadosLadoHTML(m); if (lado.getAttribute("data-j") !== hl) { lado.innerHTML = hl; lado.setAttribute("data-j", hl); } }
  var box = caixaTab();
  if (!box || !box.querySelector) return;
  var pode = !!m.pode;
  if (!pode) dadosAberto = false;
  var b = box.querySelector('[data-zoom="dados"]'), p = box.querySelector("#dadosPainel");
  if (b) {
    b.hidden = !pode;
    b.setAttribute("aria-pressed", dadosAberto ? "true" : "false");
    /* Acabou de ganhar a permissão: destaque breve no botão. */
    if (pode && dadoPodeAnt === false) {
      b.classList.add("destaque");
      setTimeout(function () { b.classList.remove("destaque"); }, 3200);
    }
  }
  dadoPodeAnt = pode;
  /* Com dados escolhidos por mim (ou pelo mestre, se sou eu quem rola), tocar no dado do meio equivale a "Rolar". */
  dadoClicavel = pode && dadosSel(m.rolagem, m.tok).length > 0;
  if (p) {
    if (!pode || !dadosAberto) p.hidden = true;
    else {
      var h = dadosPainelHTML(m);
      if (p.getAttribute("data-j") !== h) { p.innerHTML = h; p.setAttribute("data-j", h); }
      p.hidden = false;
    }
  }
  dadoTick();
}

/* Detecta rolagem nova pelo n. Uma rolagem de mais de ~8 s (ao recarregar a página) não anima: fica só no registro. */
function dadoReceber(r, idade) {
  if (!r || !r.dados || !r.dados.length) { dadoSt.ativo = false; return; }
  if (r.n === dadoSt.n) return;
  idade = idade || 0;
  var eraEsc = dadoSt.ativo && dadoSt.estado === "escolhido", rolado = r.estado === "rolado";
  var dados = r.dados.filter(function (d) { return !!DADO_FORMAS[d]; });
  if (!dados.length || (rolado && idade > DADO_IDADE_MAX) || (!rolado && idade > 60)) { dadoSt = { n: r.n, ativo: false }; return; }
  if (idade <= DADO_IDADE_MAX) {
    if (rolado && idade < DADO_ROL_MS / 1000) somDado("rolar", Math.min(3, dados.length));
    else if (!rolado) somDado("escolher", 1);
  }
  /* Trocar a seleção (mais um dado, menos um) não repete a entrada animada. */
  dadoSt = { n: r.n, ativo: true, estado: rolado ? "rolado" : "escolhido", dados: dados, vs: r.vs || [], v: r.v, nome: r.nome || "", estilo: r.estilo || {}, ini: Date.now() - idade * 1000, prox: 0, quieto: !rolado && (idade > DADO_IDADE_MAX || eraEsc) };
}

function semMovimento() { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } }
function dadoRemoverOv() { var ov = document.getElementById("dadoOv"); if (ov && ov.parentNode) ov.parentNode.removeChild(ov); }
function dadoParar() { dadoSt.ativo = false; dadoRemoverOv(); if (dadoTimer) { clearInterval(dadoTimer); dadoTimer = null; } }

/* Redesenha os dados do meio do mapa a partir das variáveis (não depende do redesenho completo da view). */
function dadoTick() {
  var st = dadoSt, box = caixaTab();
  if (!st.ativo) { dadoParar(); return; }
  if (!dadoTimer) dadoTimer = setInterval(dadoTick, 60);
  if (!box || !box.querySelector) return;
  var ov = box.querySelector("#dadoOv"), agora = Date.now(), dec = agora - st.ini, reduz = semMovimento();
  if ((st.estado === "rolado" && dec > DADO_ROL_MS + DADO_FICA_MS) || (st.estado === "escolhido" && dec > 60000)) { dadoParar(); return; }
  var fase = st.estado === "rolado" ? (dec < DADO_ROL_MS && !reduz ? "rol" : "pronto") : "esc";
  if (ov && ov.getAttribute("data-n") !== String(st.n)) { dadoRemoverOv(); ov = null; }
  var qtd = st.dados.length;
  if (!ov) {
    var tam = qtd === 1 ? 150 : qtd <= 2 ? 120 : qtd <= 4 ? 96 : qtd <= 6 ? 80 : 64;
    ov = document.createElement("div");
    ov.id = "dadoOv";
    ov.setAttribute("data-n", String(st.n));
    ov.setAttribute("aria-hidden", "true");
    ov.style.setProperty("--tam", tam + "px");
    ov.innerHTML = '<div class="dado-fila">' + st.dados.map(function (l, i) {
      return '<div class="dado-un" data-l="' + l + '"><div class="dado-quica"><div class="dado-gira"><div class="dado-fig">' +
        dadoSVG(l, st.estilo, st.estado === "rolado" ? String(st.vs[i] != null ? st.vs[i] : st.v) : "d" + l, "ov" + i) + "</div></div></div></div>";
    }).join("") + '</div><div class="dado-nome"><span class="dn-t"></span><span class="dn-dica" hidden> · toque para rolar</span></div><div class="dado-total" hidden></div>';
    ov.querySelector(".dn-t").textContent = (st.nome || "Dado") + " · " + dadosResumo(st.dados);
    ov.style.setProperty("--atraso", (-Math.max(0, dec)) + "ms");
    box.appendChild(ov);
    ov.setAttribute("data-fase", "");
  }
  /* Toque só na fase "escolhido", para quem pode rolar, e não enquanto uma operação está em andamento. */
  var toque = dadoClicavel && fase === "esc" && !dadosOcup, fila = ov.querySelector(".dado-fila"), dica = ov.querySelector(".dn-dica");
  if (ov.classList.contains("toque") !== toque) {
    ov.classList.toggle("toque", toque);
    ov.setAttribute("aria-hidden", toque ? "false" : "true");
    if (toque) { fila.setAttribute("role", "button"); fila.setAttribute("tabindex", "0"); fila.setAttribute("aria-label", "Rolar " + dadosResumo(st.dados)); }
    else { fila.removeAttribute("role"); fila.removeAttribute("tabindex"); fila.removeAttribute("aria-label"); }
    if (dica) dica.hidden = !toque;
  }
  var antes = ov.getAttribute("data-fase"), uns = ov.querySelectorAll(".dado-un");
  if (antes !== fase) {
    if (fase === "pronto" && st.estado === "rolado" && !st.somPousou && Date.now() - st.ini < DADO_IDADE_MAX * 1000) {
      st.somPousou = true;
      somDado("pousar", Math.min(4, qtd));
      if (st.dados.some(function (d, i) { return d === 20 && st.vs[i] === 20; })) somDado("critico", 1, 250);
      else if (st.dados.some(function (d, i) { return d === 20 && st.vs[i] === 1; })) somDado("falha", 1, 250);
    }
    var cls = "dado-ov " + fase;
    if (fase === "esc" && st.quieto) cls += " quieto";
    if (fase === "pronto" && (antes === "rol" || (antes === "" && dec - DADO_ROL_MS < 400))) cls += " pop";
    ov.className = cls + (ov.getAttribute("aria-hidden") === "false" && fase === "esc" ? " toque" : "");
    ov.setAttribute("data-fase", fase);
    if (fase === "pronto") {
      Array.prototype.forEach.call(uns, function (u, i) {
        var l = st.dados[i], v = st.vs[i] != null ? st.vs[i] : st.v, nm = u.querySelector(".dado-num");
        if (nm) nm.textContent = String(v);
        if (l === 20 && v === 20) u.classList.add("crit");
        if (l === 20 && v === 1) u.classList.add("falha");
      });
      var tt = ov.querySelector(".dado-total");
      if (tt && qtd > 1) { tt.textContent = "Total " + st.v; tt.hidden = false; }
    }
  }
  if (fase === "rol" && agora >= st.prox) {
    Array.prototype.forEach.call(uns, function (u, i) {
      var nm2 = u.querySelector(".dado-num");
      if (nm2) nm2.textContent = String(1 + Math.floor(Math.random() * st.dados[i])); /* só visual: nunca é o resultado */
    });
    var fr = Math.min(1, dec / DADO_ROL_MS);
    st.prox = agora + 50 + 230 * fr * fr;
  }
  if (st.estado === "rolado" && dec > DADO_ROL_MS + DADO_FICA_MS - 500) ov.classList.add("some");
}

/* Tocar no dado do meio do mapa rola (o brilho dá a entender que é um botão). Também por teclado: Enter ou Espaço. */
document.addEventListener("click", function (e) {
  if (e.target && e.target.closest && e.target.closest("#dadoOv.toque .dado-fila")) rolarDado();
});
document.addEventListener("keydown", function (e) {
  if ((e.key === "Enter" || e.key === " ") && e.target && e.target.closest && e.target.closest("#dadoOv.toque .dado-fila")) { e.preventDefault(); rolarDado(); }
});

/* Escolher o dado e rolar: o servidor confere tudo (quem pode, qual dado, o resultado). */
var dadoFila = [];
function dadoOp(op, dados, aoOk) {
  /* Cliques rápidos nos dados esperam a vez (o servidor aplica um de cada vez). */
  if (dadosOcup) { if (op === "escolher_dado" && dadoFila.length < 12) dadoFila.push([op, dados, aoOk]); return; }
  dadosOcup = true;
  dadosMsg = "";
  var p;
  if (MESTRE) p = campoOp(op, dados).then(function (r) { if (!r) dadosMsg = "Não foi possível agora. Tente de novo."; else if (aoOk) aoOk(); });
  else p = api("campo_op", extras({ op: op }, dados || {})).then(function () { if (aoOk) aoOk(); }, function (e) { dadosMsg = e.message; });
  p.then(function () { return MESTRE ? null : buscarAcaoAgora(true); }).then(function () {
    dadosOcup = false;
    if (dadosMsg) dadoFila = [];
    var prox = dadoFila.shift();
    atualizarDados();
    if (prox) dadoOp(prox[0], prox[1], prox[2]);
  });
}
/* delta: 1 acrescenta um dado, -1 tira um. */
function escolherDado(d, delta) { if (DADOS.indexOf(d) !== -1) dadoOp("escolher_dado", { dado: d, delta: delta || 1 }); }
/* O painel fecha sozinho quando a rolagem começa (depois de o servidor aceitar). */
function rolarDado() { dadoOp("rolar", null, function () { dadosAberto = false; }); }

function modeloIniJogador() {
  var a = acaoPub, cb = a && a.combate;
  if (!cb) return null;
  if (cb.fase === "ini") return { fase: "ini", rodada: cb.rodada, pend: cb.pendentes || [] };
  var porId = {};
  (a.tokens || []).forEach(function (t) { porId[t.id] = t; });
  return {
    fase: "turnos", rodada: cb.rodada, linhas: cb.ordem.map(function (o) {
      var t = porId[o.id] || {}, eu = o.id === a.eu, vida = eu && a.minhaVida ? a.minhaVida.vida + "/" + a.minhaVida.vidaMax : (o.morto ? "Caído" : t.estado || "");
      return { nome: o.nome, cor: corToken(t), v: o.v, atual: o.id === cb.atual, eu: eu, morto: !!o.morto, vida: vida, estado: eu && a.minhaVida ? "" : (o.morto ? "Caído" : t.estado || ""), efeitos: t.efeitos || [] };
    })
  };
}

function virarJogador(dir) {
  var t = meuTok();
  if (!t || t.dir === dir) return;
  t.dir = dir;
  desenharAcaoJogador();
  api("campo_op", { op: "virar", dir: dir }).then(function () {}, function (e) { mostrarAcaoMsg(e.message, true); }).then(function () { return buscarAcaoAgora(true); });
}

/* ============================ AÇÃO (JOGADOR) ============================ */

var acaoPub = null, acaoJson = "", acaoTimer = null, acaoGer = 0, acaoRodando = false, acaoMsg = "", acaoMsgErro = true, movendoJog = false, selJog = false;

function meuTok() {
  var r = null;
  if (acaoPub && acaoPub.eu) (acaoPub.tokens || []).forEach(function (t) { if (t.id === acaoPub.eu) r = t; });
  return r;
}

/* O que o jogador pode fazer agora. O servidor confere de novo: isto só evita cliques inúteis. */
function podeMover() {
  var a = acaoPub, t = meuTok();
  if (!a || !a.ativo || !t || t.morto) return false;
  var cb = a.combate;
  if (cb && cb.fase === "ini") return false;
  if (cb && cb.fase === "turnos") return !!cb.minhaVez && (t.desl || 6) - (t.gasto || 0) > 0;
  return a.livre !== false;
}

/* Direção do próprio token e atalho para a ficha: aparecem no card de combate e no HUD. */
function meuControlesHTML() {
  var t = meuTok();
  return t ? '<div class="controls meu-ctl"><span class="mdica">Virado para:</span> ' + virarBotoesHTML(t.dir) + '<button type="button" data-ficha="' + esc(t.id) + '">Ver ficha</button></div>' : "";
}

function equipadosCombateHTML() {
  var lista = (acaoPub && acaoPub.equipados) || [], efetivos = itensEquipEfetivos(lista);
  return '<div class="combate-equip"><h4>Itens equipados agora</h4>' +
    (lista.length ? '<ul>' + lista.map(function (i) {
      var conta = efetivos.indexOf(i) !== -1;
      return '<li' + (conta ? '' : ' class="ignorado"') + '><b>' + esc(i.nome || "Item") + '</b>' + (conta ? '' : ' <small>Não soma: outra armadura ou escudo foi escolhido.</small>') + (i.efeito ? ' <small>' + esc(i.efeito) + '</small>' : "") +
        '<span class="meta">' + modsTags(i) + '</span></li>';
    }).join("") + '</ul>' : '<p class="mdica">Nenhum item equipado. Marque os itens no Inventário.</p>') + '</div>';
}

function acaoCombateHTML() {
  var a = acaoPub, cb = a.combate;
  if (!cb) return '<p class="mdica">' + (a.livre === false ? "O mestre travou o movimento por enquanto." : (a.eu ? "Clique no seu token e depois numa casa azul para se mover." : "Seu personagem ainda não está no mapa.")) + "</p>" + meuControlesHTML();
  var h = '<section class="panel cmb"><h3>' + ic("espada") + "Combate</h3>";
  if (cb.fase === "ini") {
    h += "<p>Hora de rolar a <b>iniciativa</b> (d20 + Destreza).</p>";
    if (cb.euPreciso) {
      h += '<div class="controls"><button type="button" class="primary" id="iniRolar">Rolar d20 + Destreza</button></div>' +
        '<div class="controls"><label class="tok-num">Rolou o dado físico? Valor total <input class="sorteio-in num" type="number" min="-20" max="80" id="iniValor"></label><button type="button" id="iniDigitar">Usar este valor</button></div>';
    } else if (cb.euIni != null) {
      h += "<p>Sua iniciativa: <b>" + cb.euIni + "</b>.</p>";
    }
    h += "<p class=\"mdica\">" + (cb.pendentes.length ? "Aguardando: " + cb.pendentes.map(esc).join(", ") + "." : "Todos os jogadores já rolaram. O mestre vai começar os turnos.") + "</p>" + equipadosCombateHTML() + meuControlesHTML() + "</section>";
    return h;
  }
  h += "<p><b>Rodada " + cb.rodada + "</b></p>";
  h += '<ol class="cmb-ordem">' + cb.ordem.map(function (o) {
    return '<li class="' + (o.id === cb.atual ? "atual" : "") + (o.morto ? " morto" : "") + (o.id === a.eu ? " eu" : "") + '">' + esc(o.nome) + (o.v != null ? " <small>" + o.v + "</small>" : "") + (o.id === cb.atual ? " ◀" : "") + "</li>";
  }).join("") + "</ol>";
  var t = meuTok();
  if (cb.minhaVez) {
    h += '<p class="vez"><b>É a sua vez!</b>' + (t ? " Você ainda pode andar " + Math.max(0, (t.desl || 6) - (t.gasto || 0)) + " casas (de " + (t.desl || 6) + ")." : "") + "</p>" +
      (efeitosVezHTML() ? '<p class="ef-vez">' + efeitosVezHTML() + "</p>" : "") +
      '<div class="controls"><button type="button" class="primary" id="fimTurno">Encerrar turno</button></div>';
  } else {
    h += '<p class="mdica">' + (cb.atual ? "Turno de " + esc((cb.ordem.filter(function (o) { return o.id === cb.atual; })[0] || {}).nome || "alguém") + "." : (cb.atualOculto ? "Algo se move nas sombras…" : "")) + "</p>";
  }
  return h + equipadosCombateHTML() + meuControlesHTML() + "</section>";
}

function acaoLogHTML() {
  var ev = (acaoPub && acaoPub.eventos) || [];
  return ev.length ? '<ul class="tok-log">' + ev.slice().reverse().map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul>" : "";
}

function viewAcaoJogador() {
  var a = acaoPub;
  if (!a) return "<h1>Ação</h1><p class=\"mdica\">Carregando…</p>";
  if (!a.ativo) return '<div class="lock"><h1>Ação</h1><p>Nenhum mapa ativo agora. Quando o mestre abrir uma cena, ela aparece aqui e se atualiza sozinha.</p></div>';
  if (a.modo === "foto") {
    var u = API + "?a=cena_img&v=" + encodeURIComponent(a.img);
    return "<h1>" + esc(a.titulo || "Cena atual") + '</h1><figure class="foto-cena"><a href="' + u + '" target="_blank" rel="noopener"><img src="' + u + '" alt="' + esc(a.titulo || "Cenário") + '"></a></figure>' +
      (a.resumo ? '<p class="resumo lead">' + esc(a.resumo) + "</p>" : "");
  }
  return "<h1>" + esc(a.titulo || "Cena atual") + "</h1>" + (a.resumo ? '<p class="resumo">' + esc(a.resumo) + "</p>" : "") + '<p class="mdica">Cada casa tem 1,5 m. O movimento é só na horizontal e na vertical (sem diagonal). O mapa se atualiza sozinho enquanto esta aba estiver aberta.</p>' +
    '<p id="acaoMsg" role="status" class="mdica' + (acaoMsgErro ? " tok-aviso" : "") + '">' + esc(acaoMsg) + "</p>" +
    '<div class="acao-mapa"><div>' + tabuleiroHTML(API + "?a=cena_img&v=" + encodeURIComponent(a.img), a.titulo || "Mapa da cena") + '</div><aside class="acao-lado"><div id="dadosLado"></div><div id="acaoCombate">' + acaoCombateHTML() + "</div></aside></div>" +
    listaTokensHTML(a.tokens || [], a.eu) + '<div id="acaoLog">' + acaoLogHTML() + "</div>";
}

function mostrarAcaoMsg(txt, erro) {
  acaoMsg = txt; acaoMsgErro = !!erro;
  var m = document.getElementById("acaoMsg");
  if (m) { m.textContent = txt; m.classList.toggle("tok-aviso", !!erro); }
  atualizarHud();
}

/* Casas azuis do próprio token: o que resta de deslocamento no turno; fora de combate, o deslocamento por movimento. */
function alcanceJogador(cols, rows) {
  var t = meuTok();
  if (!selJog || !t || !podeMover()) return [];
  var cb = acaoPub.combate, resta = cb && cb.fase === "turnos" ? Math.max(0, (t.desl || 6) - (t.gasto || 0)) : (t.desl || 6);
  return celulasAlcance(acaoPub.tokens, t, resta, cols, rows);
}

function desenharAcaoJogador() {
  if (!acaoPub || !acaoPub.ativo || acaoPub.modo === "foto") return;
  var cb = acaoPub.combate;
  if (selJog && !podeMover()) selJog = false;
  desenharTabuleiro({ cols: acaoPub.cols, rows: acaoPub.rows, tokens: acaoPub.tokens, meu: acaoPub.eu, atual: cb ? cb.atual : null, sel: selJog ? acaoPub.eu : null, alcance: alcanceJogador, depois: ligarCliqueJog });
}

/* Mover = clicar no próprio token (aparecem as casas azuis) e depois clicar numa casa azul. Não precisa arrastar. */
function ligarCliqueJog() {
  var svg = document.getElementById("tabSvg");
  if (!svg || !tabGeo) return;
  if (!meuTok() || !podeMover()) selJog = false;
  if (!selJog) fecharSeletorDir(); else desenharSeletorDir();
  svg.onclick = function (ev) {
    if (movendoJog) return;
    var alvo = ev.target.closest ? ev.target.closest(".alc") : null;
    if (alvo) {
      var ax = parseInt(alvo.getAttribute("data-ax"), 10), ay = parseInt(alvo.getAttribute("data-ay"), 10), ad = parseInt(alvo.getAttribute("data-ad"), 10);
      abrirSeletorDir(ax, ay, function (d) { moverJogadorPara(ax, ay, ad, d); });
      mostrarAcaoMsg("Escolha para que lado o token fica virado em " + coordNome(ax, ay) + ", ou ✓ para ir direto.", false);
      return;
    }
    fecharSeletorDir();
    var g = ev.target.closest ? ev.target.closest(".token") : null;
    var t = meuTok(), id = g ? g.dataset.tok : null;
    /* Token de outro: abre (ou fecha, se já estava aberto) o card com a imagem dele. Não mexe na seleção para mover. */
    if (id && (!t || id !== acaoPub.eu)) {
      var o = (acaoPub.tokens || []).filter(function (x) { return x.id === id; })[0];
      if (o && o.tipo !== "armadilha") { if (cardTok === id) fecharCardTok(); else abrirCardTok(id); }
      return;
    }
    /* O próprio token continua como antes: seleciona para mover. Se não pode mover agora, abre a ficha dele. */
    if (id && !podeMover()) { if (cardTok === id) fecharCardTok(); else abrirCardTok(id); return; }
    fecharCardTok();
    if (!t || !podeMover()) return;
    selJog = !!(id && !selJog);
    if (selJog) {
      var cb = acaoPub.combate, resta = cb && cb.fase === "turnos" ? Math.max(0, (t.desl || 6) - (t.gasto || 0)) : (t.desl || 6);
      mostrarAcaoMsg("Escolha uma casa azul para se mover (até " + resta + (resta === 1 ? " casa" : " casas") + ").", false);
    } else mostrarAcaoMsg("", false);
    desenharAcaoJogador();
  };
}

/* O token já desliza na hora (otimista). Se o servidor recusar, ele volta e o motivo aparece. */
function moverJogadorPara(x, y, custo, dir) {
  var t = meuTok();
  if (!t) return;
  /* O custo vem da casa azul clicada (caminho livre mais curto, contornando tokens); sem ele, usa a distância reta. */
  var casas = custo > 0 ? custo : distMov(x, y, t.x, t.y), cb = acaoPub.combate, turnos = !!(cb && cb.fase === "turnos");
  var antes = { x: t.x, y: t.y, gasto: t.gasto, dir: t.dir };
  t.x = x; t.y = y;
  if (dir) t.dir = dir;
  if (turnos) t.gasto = (t.gasto || 0) + casas;
  selJog = false; movendoJog = true;
  mostrarAcaoMsg("Movendo para " + coordNome(x, y) + "…", false);
  desenharAcaoJogador();
  var corpo = { op: "mover", x: x, y: y };
  if (dir) corpo.dir = dir;
  api("campo_op", corpo).then(function () {
    mostrarAcaoMsg(coordNome(antes.x, antes.y) + " → " + coordNome(x, y) + ", " + casas + (casas === 1 ? " casa." : " casas.") + (turnos ? " Restam " + Math.max(0, (t.desl || 6) - (t.gasto || 0)) + "." : ""), false);
  }, function (e) {
    t.x = antes.x; t.y = antes.y; t.gasto = antes.gasto; t.dir = antes.dir;
    mostrarAcaoMsg(e.message, true);
    desenharAcaoJogador();
  }).then(function () { movendoJog = false; return buscarAcaoAgora(true); });
}

function acaoAtualizarUI(trocouTela) {
  if (trocouTela) { renderizar(); return; }
  var c = document.getElementById("acaoCombate");
  var f = document.activeElement;
  if (c && !(f && c.contains(f) && /^(INPUT|TEXTAREA)$/.test(f.tagName))) c.innerHTML = acaoCombateHTML();
  var l = document.querySelector(".tok-lista"), lista = listaTokensHTML(acaoPub.tokens || [], acaoPub.eu);
  if (l) l.outerHTML = lista || '<ul class="tok-lista"></ul>';
  var g = document.getElementById("acaoLog");
  if (g) g.innerHTML = acaoLogHTML();
  var m = document.getElementById("acaoMsg");
  if (m && !movendoJog) { m.textContent = acaoMsg; m.classList.toggle("tok-aviso", acaoMsgErro); }
  desenharAcaoJogador();
  atualizarHud();
}

function pararAcao() { clearTimeout(acaoTimer); acaoTimer = null; acaoRodando = false; acaoGer++; }
function iniciarAcao() { if (!acaoRodando) { acaoRodando = true; buscarAcao(++acaoGer); } }

/* Busca a cena. Em combate, a cada 2 s; fora dele, a cada 4 s. Só redesenha quando algo mudou. */
function buscarAcaoAgora(forcar) {
  return api("acao").then(function (a) {
    /* A idade da rolagem muda a cada consulta: guarda à parte para não redesenhar o mapa à toa. */
    dadoHist = a.hist || [];
    delete a.hist; /* o "há quanto tempo" muda a cada consulta: não deve forçar o redesenho do mapa */
    dadoIdade = a.rolagem ? a.rolagem.idade || 0 : 0;
    if (a.rolagem) delete a.rolagem.idade;
    var j = JSON.stringify(a);
    if (j === acaoJson) { if (forcar) acaoAtualizarUI(false); return; }
    var troc = !acaoPub || acaoPub.ativo !== a.ativo || acaoPub.modo !== a.modo || acaoPub.img !== a.img || acaoPub.titulo !== a.titulo;
    acaoJson = j;
    acaoPub = a;
    acaoAtualizarUI(troc);
  }, function () { /* sem conexão: tenta de novo no próximo ciclo */ });
}
function buscarAcao(ger) {
  if (ger !== acaoGer || MESTRE || !USUARIO || rotaAtual() !== "acao") return;
  var depois = function () { if (ger === acaoGer) acaoTimer = setTimeout(function () { buscarAcao(ger); }, acaoPub && (acaoPub.combate || acaoPub.euRolo || acaoPub.rolagem) ? 2000 : 4000); };
  if (document.hidden || movendoJog) { depois(); return; }
  buscarAcaoAgora().then(depois);
}

function acaoOpJogador(op, dados) {
  return api("campo_op", extras({ op: op }, dados || {})).then(function () { acaoMsg = ""; return buscarAcaoAgora(true); }, function (e) { acaoMsg = e.message; return buscarAcaoAgora(true); });
}

/* ============================ CONTA ============================ */

var API = "api.php";
var USUARIO = null, EST = {}, PUB = {}, IMAGENS = [], CONTAS = [], MESTRE = null;
var app = document.getElementById("app");
var mestreAberto = false;
var modoConta = "entrar", contaMsg = "";

function souMestre() { return !!USUARIO && USUARIO.papel === "mestre"; }
function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function opcoes(lista, atual, valorIdx) {
  return lista.map(function (o, i) {
    var v = valorIdx ? i : (typeof o === "string" ? o : o[0]);
    var t = typeof o === "string" ? o : o[0];
    return '<option value="' + esc(v) + '"' + (String(v) === String(atual) ? " selected" : "") + ">" + esc(t) + "</option>";
  }).join("");
}

function api(acao, dados, query) {
  var op = { credentials: "same-origin", headers: { "X-Grimoria": "1" } };
  if (dados !== undefined) { op.method = "POST"; op.headers["Content-Type"] = "application/json"; op.body = JSON.stringify(dados); }
  return fetch(API + "?a=" + encodeURIComponent(acao) + (query || ""), op).then(function (r) {
    return r.text().then(function (t) {
      var j = null;
      try { j = JSON.parse(t); } catch (x) { j = null; }
      if (j === null) {
        /* Não veio JSON: mostra o começo da resposta (aviso do PHP, página de erro da hospedagem...). */
        var e1 = new Error("O servidor respondeu algo inesperado (HTTP " + r.status + "): " + t.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 300));
        e1.status = r.status;
        throw e1;
      }
      if (!r.ok) { var e = new Error(j.erro || "Falha na conexão (" + r.status + ")."); e.status = r.status; throw e; }
      return j;
    });
  });
}

/* Gravações em andamento ficam visíveis no topo da página. */
var pendentes = 0, timers = {};
function statusSalvo(txt, cls) {
  var s = document.getElementById("salvo");
  if (s) { s.textContent = txt; s.className = "salvo " + cls; }
}
function gravar(acao, dados) {
  pendentes++;
  statusSalvo("Salvando…", "salvando");
  return api(acao, dados).then(function (r) {
    pendentes--;
    if (!pendentes) statusSalvo("Salvo", "ok");
    return r;
  }, function (e) {
    pendentes--;
    statusSalvo(e.status === 401 ? "Sessão expirada: entre de novo" : "Não salvou: " + e.message, "falha");
    return null;
  });
}
function adiar(chave, fn, ms) {
  clearTimeout(timers[chave]);
  timers[chave] = setTimeout(function () { delete timers[chave]; fn(); }, ms || 700);
}
window.addEventListener("beforeunload", function (e) {
  if (pendentes || invEmAberto || (typeof jogEmAberto !== "undefined" && jogEmAberto) || Object.keys(timers).length || perfilSujo()) { e.preventDefault(); e.returnValue = ""; }
});

function viewConta() {
  var reg = modoConta === "registrar";
  return '<div class="conta"><h1>' + (reg ? "Criar conta" : "Entrar") + "</h1>" +
    '<p class="lead">' + (reg ? "Crie sua conta. Depois, o mestre liga ela ao seu personagem." : "Entre para ver as regras, o seu grimório e o mapa da campanha.") + "</p>" +
    '<form id="formConta" class="panel" novalidate>' +
    (reg ? '<label class="pj-obs-l">Seu nome<input class="sorteio-in" name="nome" autocomplete="name" maxlength="80" required></label>' : "") +
    '<label class="pj-obs-l">E-mail<input class="sorteio-in" type="email" name="email" autocomplete="email" maxlength="190" required></label>' +
    '<label class="pj-obs-l">Senha' + (reg ? " (pelo menos 8 caracteres)" : "") + '<input class="sorteio-in" type="password" name="senha" autocomplete="' + (reg ? "new-password" : "current-password") + '" required></label>' +
    '<p id="contaMsg" role="alert" class="conta-msg">' + esc(contaMsg) + "</p>" +
    '<button type="submit" class="primary" id="contaEnviar">' + (reg ? "Criar conta" : "Entrar") + "</button></form>" +
    "<p>" + (reg ? 'Já tem conta? <button type="button" class="link" id="irEntrar">Entrar</button>'
      : 'Primeira vez aqui? <button type="button" class="link" id="irRegistrar">Criar conta</button>') + "</p></div>";
}

function enviarConta(form) {
  var d = { email: form.email.value.trim(), senha: form.senha.value };
  if (form.nome) d.nome = form.nome.value.trim();
  var msg = document.getElementById("contaMsg"), bt = document.getElementById("contaEnviar");
  if (!d.email || !d.senha || (form.nome && !d.nome)) { msg.textContent = "Preencha todos os campos."; return; }
  bt.disabled = true;
  msg.textContent = "";
  api(modoConta === "registrar" ? "registrar" : "entrar", d).then(function () {
    contaMsg = "";
    carregar(true);
  }, function (e) {
    bt.disabled = false;
    msg.textContent = e.message;
  });
}

function montarTopo() {
  var c = document.getElementById("conta");
  if (!c) return;
  c.innerHTML = USUARIO ? '<span class="conta-nome" title="' + esc(USUARIO.email) + '">' + esc(USUARIO.nome) + (souMestre() ? " (mestre)" : "") + '</span><button type="button" id="sairBtn">Sair</button>' : "";
  document.getElementById("somBtn").hidden = !USUARIO;
  somPainelAtualizar();
}

function carregarScript(src) {
  return new Promise(function (ok, falha) {
    var s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = function () { falha(new Error("Não consegui carregar o conteúdo do mestre.")); };
    document.body.appendChild(s);
  });
}

function carregar(aposLogin) {
  app.innerHTML = '<p class="mdica">Carregando…</p>';
  api("inicio").then(function (d) {
    USUARIO = d.usuario;
    somIniciar();
    if (!USUARIO) {
      if (aposLogin) contaMsg = "A conta foi aceita, mas o servidor não manteve a sessão. Provável causa: a pasta de sessões do PHP na hospedagem não é gravável.";
      renderizar();
      return;
    }
    IMAGENS = d.imagens || [];
    if (USUARIO.papel === "mestre") {
      EST = d.estado || {};
      CONTAS = d.usuarios || [];
      return (MESTRE ? Promise.resolve() : carregarScript(API + "?a=mestre.js")).then(function () {
        MESTRE.iniciar(d);
        renderizar();
      });
    }
    PUB = { jogador: d.jogador, grimorio: d.grimorio, locais: d.locais || [], vilaBonus: d.vilaBonus || "" };
    perfilRasc = null; bonusRasc = null; perRasc = null; perMsg = ""; infoMsg = ""; bonusMsg = ""; kitSel = {}; kitMsg = ""; qSel = [null, null, null, null, null]; qMsg = "";
    renderizar();
  }).catch(function (e) {
    app.innerHTML = '<div class="lock"><h1>Sem conexão</h1><p>' + esc(e.message) + '</p><p><button type="button" class="primary" id="tentarDeNovo">Tentar de novo</button></p></div>';
  });
}

/* Atualiza XP e nível na ficha aberta quando o mestre concede experiência. */
function atualizarXpJogador() {
  if (!USUARIO || USUARIO.papel === "mestre" || !PUB.jogador || document.hidden) return;
  api("xp_status").then(function (d) {
    var j = PUB.jogador;
    if (!j || d.id !== j.id || (parseInt(j.xp, 10) || 0) === d.xp && nivelJog(j) === d.nivel) return;
    j.xp = d.xp; j.nivel = d.nivel; j.xpLog = d.xpLog;
    if (!perfilSujo() && ["inicio", "perfil", "niveis"].indexOf(rotaAtual()) !== -1) renderizar();
  }, function () { /* sem conexão: tenta no próximo ciclo */ });
}
setInterval(atualizarXpJogador, 15000);

/* ============================ INVENTÁRIO ============================ */

/* A mesma lista serve ao jogador (aba Inventário) e ao mestre (aba Itens). O jogador mexe só no próprio inventário; o mestre, no de
   qualquer um. Cada alteração vai ao servidor como uma operação pequena (inv_op): assim os dois podem editar ao mesmo tempo. */
var CATS_ITEM = [["arma", "Arma"], ["armadura", "Armadura e escudo"], ["aventura", "Equipamento"], ["ferramenta", "Ferramenta"], ["consumivel", "Consumível"], ["magico", "Item mágico"], ["tesouro", "Tesouro"], ["outro", "Outro"]];
var RECEITAS_INGREDIENTES = {
  "bc-presa-lobo": "3 presas: amuleto de passo de lobo (+1 de deslocamento), com um artesão de Pedra Velha.",
  "bc-pena-corvo": "Penas para fabricar flechas leves de mana com um flecheiro.",
  "bc-pele-lobo": "Manto de viagem quente, costurado por um curtidor.",
  "bc-palha-mana": "Cataplasma simples ou componente de poção com um curandeiro do Vale.",
  "bc-couro-javali": "Armadura de couro reforçada com um artesão do Vale.",
  "bc-presa-javali": "Punhal de presa ou ponta de lança de mana, feitos por um ferreiro do Vale.",
  "bc-coracao-devorador": "Tônico raro do Vale, preparado por um curandeiro experiente.",
  "bc-carapaca": "2 carapaças: escudo de caranguejo (Defesa +1), feito no porto.",
  "bc-escama-serpente": "Amuleto das marés, trabalhado por um artesão do porto.",
  "bc-seda-aranha": "Corda leve resistente ou armadilha de fios.",
  "bc-pelo-sombrio": "4 tufos: Manto Cinzento, costurado por um alfaiate da Floresta.",
  "bc-galhada": "Cajado ritual ou talismã dos caçadores da Floresta.",
  "bc-cristal-fragmento": "3 fragmentos: Pedra de Mana, com o ferreiro de Pedra Velha.",
  "bc-nucleo-guardiao": "Foco rúnico ou chave para estudar as Ruínas Antigas.",
  "Minério bruto (vale 5 po)": "Lingote de metal ou reforço para armas, preparado por um ferreiro."
};
function receitaIngrediente(it) { return RECEITAS_INGREDIENTES[typeof it === "string" ? it : ((it && (it.ref || it.id)) || "")] || ""; }
var RARID_ITEM = ["comum", "incomum", "raro", "lendário"];
function catNome(c) { var r = "Outro"; CATS_ITEM.forEach(function (x) { if (x[0] === c) r = x[1]; }); return r; }

/* Preços em cobre (1 ouro = 100 cobres; 1 prata = 10 cobres) e pesos em kg (as tabelas do 5e são em libras: 1 lb = 0,45 kg). */
function ouro(n) { return Math.round(n * 100); }
function prata(n) { return Math.round(n * 10); }
function lb(n) { return Math.round(n * 0.45 * 100) / 100; }
function ib(id, cat, nome, efeito, peso, valor, desc, x) {
  return extras({ id: "dnd-" + id, origem: "dnd", cat: cat, nome: nome, efeito: efeito || "", peso: peso || 0, valor: valor || 0, raridade: "comum", desc: desc || "", fase: "", mestre: "", sinergia: [] }, x);
}
var ADAPT_ARM = " Adaptação do 5e: aqui a Defesa é 10 + Destreza, então a armadura soma um bônus fixo. O mestre pode ajustar.";
/* Equipamento básico do D&D 5e (SRD), em português e adaptado ao sistema da campanha. */
var ITENS_BASE = [
  ib("adaga", "arma", "Adaga", "Dano 1d4 perfurante · leve, arremesso", lb(1), ouro(2)),
  ib("bordao", "arma", "Bordão", "Dano 1d6 contundente · versátil (1d8)", lb(4), prata(2)),
  ib("clava", "arma", "Clava", "Dano 1d4 contundente · leve", lb(2), prata(1)),
  ib("lanca", "arma", "Lança", "Dano 1d6 perfurante · arremesso, versátil", lb(3), ouro(1)),
  ib("machadinha", "arma", "Machadinha", "Dano 1d6 cortante · leve, arremesso", lb(2), ouro(5)),
  ib("maca", "arma", "Maça", "Dano 1d6 contundente", lb(4), ouro(5)),
  ib("arco-curto", "arma", "Arco curto", "Dano 1d6 perfurante · à distância", lb(2), ouro(25)),
  ib("besta-leve", "arma", "Besta leve", "Dano 1d8 perfurante · à distância, recarga", lb(5), ouro(25)),
  ib("funda", "arma", "Funda", "Dano 1d4 contundente · à distância", 0, prata(1)),
  ib("dardo", "arma", "Dardo", "Dano 1d4 perfurante · arremesso", lb(0.25), 5),
  ib("espada-curta", "arma", "Espada curta", "Dano 1d6 perfurante · leve, acuidade", lb(2), ouro(10)),
  ib("espada-longa", "arma", "Espada longa", "Dano 1d8 cortante · versátil (1d10)", lb(3), ouro(15)),
  ib("montante", "arma", "Montante", "Dano 2d6 cortante · pesada, duas mãos", lb(6), ouro(50)),
  ib("cimitarra", "arma", "Cimitarra", "Dano 1d6 cortante · leve, acuidade", lb(3), ouro(25)),
  ib("rapieira", "arma", "Rapieira", "Dano 1d8 perfurante · acuidade", lb(2), ouro(25)),
  ib("machado-grande", "arma", "Machado grande", "Dano 1d12 cortante · pesada, duas mãos", lb(7), ouro(30)),
  ib("machado-batalha", "arma", "Machado de batalha", "Dano 1d8 cortante · versátil (1d10)", lb(4), ouro(10)),
  ib("martelo-guerra", "arma", "Martelo de guerra", "Dano 1d8 contundente · versátil (1d10)", lb(2), ouro(15)),
  ib("macaestrela", "arma", "Maça estrela", "Dano 1d8 perfurante", lb(4), ouro(15)),
  ib("alabarda", "arma", "Alabarda", "Dano 1d10 cortante · pesada, alcance", lb(6), ouro(20)),
  ib("arco-longo", "arma", "Arco longo", "Dano 1d8 perfurante · à distância, pesada", lb(2), ouro(50)),
  ib("besta-pesada", "arma", "Besta pesada", "Dano 1d10 perfurante · à distância, pesada", lb(18), ouro(50)),
  ib("flechas", "arma", "Flechas (20)", "Munição para arco", lb(1), ouro(1)),
  ib("virotes", "arma", "Virotes (20)", "Munição para besta", lb(1.5), ouro(1)),
  ib("acolchoada", "armadura", "Armadura acolchoada", "Defesa +1 (leve)", lb(8), ouro(5), "Tecido grosso e acolchoado." + ADAPT_ARM, { def: 1 }),
  ib("couro", "armadura", "Armadura de couro", "Defesa +1 (leve)", lb(10), ouro(10), "Couro curtido e endurecido." + ADAPT_ARM, { def: 1 }),
  ib("couro-batido", "armadura", "Couro batido", "Defesa +1 (leve)", lb(13), ouro(45), "Couro reforçado com rebites." + ADAPT_ARM, { def: 1 }),
  ib("gibao-peles", "armadura", "Gibão de peles", "Defesa +2 (média)", lb(12), ouro(10), "Peles e couro grosso." + ADAPT_ARM, { def: 2 }),
  ib("camisa-malha", "armadura", "Camisa de malha", "Defesa +2 (média)", lb(20), ouro(50), "Anéis de metal sob a roupa." + ADAPT_ARM, { def: 2 }),
  ib("peitoral", "armadura", "Peitoral", "Defesa +2 (média)", lb(20), ouro(400), "Placa de metal só no tronco." + ADAPT_ARM, { def: 2 }),
  ib("cota-malha", "armadura", "Cota de malha", "Defesa +3 (pesada) · atrapalha o movimento", lb(55), ouro(75), "Malha completa. Pesada e barulhenta." + ADAPT_ARM, { def: 3, desl: -1 }),
  ib("placas", "armadura", "Armadura de placas", "Defesa +3 (pesada) · atrapalha o movimento", lb(65), ouro(1500), "Placas de aço articuladas." + ADAPT_ARM, { def: 3, desl: -1 }),
  ib("escudo", "armadura", "Escudo", "Defesa +1", lb(6), ouro(10), "Segurado numa das mãos." + ADAPT_ARM, { def: 1 }),
  ib("escudo-madeira", "armadura", "Escudo de madeira simples", "Defesa +1", lb(6), ouro(10), "Tábuas de madeira unidas e reforçadas, seguras numa das mãos." + ADAPT_ARM, { def: 1 }),
  ib("mochila", "aventura", "Mochila", "Carrega pequenos itens", lb(5), ouro(2)),
  ib("saco-dormir", "aventura", "Saco de dormir", "", lb(7), ouro(1)),
  ib("corda", "aventura", "Corda de cânhamo (15 m)", "Aguenta uma pessoa; rompe com Poder 17", lb(10), ouro(1)),
  ib("tocha", "aventura", "Tocha", "Luz por 1 hora (6 m) · 1 de dano de fogo se usada como arma", lb(1), 1),
  ib("racao", "aventura", "Ração (1 dia)", "Comida seca para um dia", lb(2), prata(5)),
  ib("cantil", "aventura", "Cantil", "Guarda 2 litros de líquido", lb(5), ouro(2)),
  ib("pederneira", "aventura", "Pederneira e isqueiro", "Acende fogo", lb(1), prata(5)),
  ib("lanterna", "aventura", "Lanterna coberta", "Luz por 6 horas com 1 frasco de óleo", lb(2), ouro(5)),
  ib("oleo", "aventura", "Frasco de óleo", "Alimenta lanterna; arremessado e aceso causa 1d4 de fogo", lb(1), prata(1)),
  ib("barraca", "aventura", "Barraca (2 pessoas)", "", lb(20), ouro(2)),
  ib("pe-cabra", "aventura", "Pé de cabra", "Vantagem para forçar portas e baús", lb(5), ouro(2)),
  ib("martelo", "aventura", "Martelo", "", lb(3), ouro(1)),
  ib("pitoes", "aventura", "Pitão de ferro", "", lb(0.25), 5),
  ib("corrente", "aventura", "Corrente (3 m)", "", lb(10), ouro(5)),
  ib("espelho", "aventura", "Espelho de aço", "", lb(0.5), ouro(5)),
  ib("cadeado", "aventura", "Cadeado", "Dificuldade 15 para arrombar", lb(1), ouro(10)),
  ib("algemas", "aventura", "Algemas", "Poder 20 para romper", lb(6), ouro(2)),
  ib("aljava", "aventura", "Aljava", "Guarda 20 flechas ou virotes", lb(1), ouro(1)),
  ib("cobertor", "aventura", "Cobertor", "", lb(3), prata(5)),
  ib("bolsa", "aventura", "Algibeira", "Guarda moedas e pequenos itens", lb(1), prata(5)),
  ib("frasco", "aventura", "Frasco de vidro", "", lb(0.5), ouro(1)),
  ib("vela", "aventura", "Vela", "Luz fraca por 1 hora", 0, 1),
  ib("giz", "aventura", "Giz", "", 0, 1),
  ib("pergaminho", "aventura", "Pergaminho (folha)", "", 0, prata(1)),
  ib("tinta", "aventura", "Tinta e pena", "", 0, ouro(10)),
  ib("lupa", "aventura", "Lupa", "Vantagem para examinar detalhes", 0, ouro(100)),
  ib("kit-curandeiro", "ferramenta", "Kit de curandeiro", "Estabiliza um aliado caído sem teste", lb(3), ouro(5), "", { usosMax: 10 }),
  ib("ferramentas-ladrao", "ferramenta", "Ferramentas de ladrão", "Arrombar fechaduras e desarmar armadilhas", lb(1), ouro(25)),
  ib("kit-herbalismo", "ferramenta", "Kit de herbalismo", "Reconhecer plantas e preparar ervas", lb(3), ouro(5)),
  ib("ferramentas-ferreiro", "ferramenta", "Ferramentas de ferreiro", "Forjar e consertar metal", lb(8), ouro(20)),
  ib("kit-disfarce", "ferramenta", "Kit de disfarce", "", lb(3), ouro(25)),
  ib("kit-veneno", "ferramenta", "Kit de venenos", "Preparar e aplicar venenos", lb(2), ouro(50)),
  ib("ferramentas-navegador", "ferramenta", "Ferramentas de navegador", "", lb(2), ouro(25)),
  ib("utensilios-cozinha", "ferramenta", "Utensílios de cozinha", "", lb(8), ouro(1)),
  ib("alaude", "ferramenta", "Alaúde", "Instrumento musical", lb(2), ouro(35)),
  ib("dados", "ferramenta", "Jogo de dados", "", 0, prata(1)),
  ib("baralho", "ferramenta", "Baralho", "", 0, prata(5)),
  ib("pocao-cura", "consumivel", "Poção de cura", "Cura 2d4 + 2 de vida", lb(0.5), ouro(50), "Líquido vermelho que brilha levemente."),
  ib("antitoxina", "consumivel", "Antitoxina", "Vantagem contra veneno por 1 hora", 0, ouro(50)),
  ib("agua-benta", "consumivel", "Água benta", "Arremessada: 2d6 radiante contra mortos-vivos", lb(1), ouro(25)),
  ib("fogo-alquimico", "consumivel", "Fogo alquímico", "Arremessado: 1d4 de fogo por turno até apagar", lb(1), ouro(50)),
  ib("acido", "consumivel", "Frasco de ácido", "Arremessado: 2d6 de dano ácido", lb(1), ouro(25)),
  ib("abrolhos", "consumivel", "Abrolhos (saco)", "Cobrem 1,5 m: quem passa perde deslocamento e sofre 1 de dano", lb(2), ouro(1))
];
function itemBase(id) { var r = null; ITENS_BASE.forEach(function (i) { if (i.id === id) r = i; }); return r; }

function valorTxt(c) {
  c = parseInt(c, 10) || 0;
  if (!c) return "sem valor";
  if (c % 100 === 0) return c / 100 + " po";
  if (c % 10 === 0) return c / 10 + " pp";
  return c + " pc";
}
function pesoTxt(p) { p = Number(p) || 0; return (Math.round(p * 100) / 100).toString().replace(".", ",") + " kg"; }
/* Efeitos de um item enquanto equipado. */
function modsItem(i) { return { def: parseInt(i.def, 10) || 0, desl: parseInt(i.desl, 10) || 0, mana: parseInt(i.mana, 10) || 0, poder: parseInt(i.poder, 10) || 0, destreza: parseInt(i.destreza, 10) || 0, inteligencia: parseInt(i.inteligencia, 10) || 0 }; }
function modsTags(i) {
  var m = modsItem(i), h = "";
  [["def", "Defesa"], ["desl", "Deslocamento"], ["mana", "Mana"], ["poder", "Poder"], ["destreza", "Destreza"], ["inteligencia", "Inteligência"]].forEach(function (c) {
    if (m[c[0]]) h += '<span class="tag ' + (m[c[0]] > 0 ? "buff" : "pena") + '">' + (m[c[0]] > 0 ? "▲ " : "▼ ") + c[1] + " " + sinal(m[c[0]]) + "</span>";
  });
  return h;
}
function pesoItemTxt(i) {
  var q = parseInt(i.qtd, 10) || 0, p = Number(i.peso) || 0;
  return p ? pesoTxt(p) + (q > 1 ? " cada · " + pesoTxt(p * q) + " no total" : "") : "sem peso";
}
/* Números do personagem com o que está equipado e a carga. Sobrecarga (sugerida): -1 de deslocamento a cada 5 kg acima da capacidade. */
function invStats(d) {
  var dex = d ? atrTotal(d, "destreza") : 0;
  var s = { defBase: 10 + dex, deslBase: 6 + Math.floor(dex / 2), manaBase: d ? manaJog(d) : 10, def: 0, desl: 0, mana: 0, peso: invPeso(d), cap: invCapacidade(d), pen: 0, fontes: [] };
  /* Só vale UMA armadura de corpo e UM escudo (o de maior Defesa). O resto equipado não soma, para não empilhar proteção. */
  var corpo = null, escudo = null, ignorados = [];
  invLista(d).forEach(function (i) {
    if (!i.equip) return;
    var m = modsItem(i);
    if (i.cat === "armadura") {
      var ehEscudo = /escudo|broquel/i.test(i.nome || "");
      var atual = ehEscudo ? escudo : corpo;
      if (!atual) { if (ehEscudo) escudo = i; else corpo = i; }
      else if (m.def > modsItem(atual).def) { ignorados.push(atual.nome); if (ehEscudo) escudo = i; else corpo = i; }
      else ignorados.push(i.nome);
      return;
    }
    if (m.def || m.desl || m.mana || m.poder || m.destreza || m.inteligencia) { s.def += m.def; s.desl += m.desl; s.mana += m.mana; s.fontes.push(i.nome); }
  });
  [corpo, escudo].forEach(function (i) {
    if (!i) return;
    var m = modsItem(i);
    s.def += m.def; s.desl += m.desl; s.mana += m.mana;
    if (m.def || m.desl || m.mana || m.poder || m.destreza || m.inteligencia) s.fontes.push(i.nome);
  });
  s.ignorados = ignorados;
  if (s.peso > s.cap) s.pen = Math.ceil((s.peso - s.cap) / 5);
  s.defTotal = s.defBase + s.def;
  s.deslTotal = Math.max(0, s.deslBase + s.desl - s.pen);
  s.manaTotal = s.manaBase + s.mana;
  return s;
}
function grimCurto(n) { return String(n || "").replace(/^Grimório (de |do |da |das |dos )?/, ""); }
function invDono() { return MESTRE ? (typeof achaJog === "function" ? achaJog(invJogId) : null) : PUB.jogador; }
function invLista(d) { return ((d && d.inv) || []).filter(function (i) { return (parseInt(i.qtd, 10) || 0) > 0; }); }
function invAchar(id) { var r = null; invLista(invDono()).forEach(function (i) { if (i.id === id) r = i; }); return r; }
function invPeso(d) { var t = 0; invLista(d).forEach(function (i) { t += (Number(i.peso) || 0) * (parseInt(i.qtd, 10) || 0); }); return t; }
function invCapacidade(d) { return 20 + 5 * Math.max(0, d ? atrTotal(d, "poder") : 0); }
var invFilas = {}, invVersao = 0, invEmAberto = 0;
function invOp(op, dados) {
  var corpo = extras({ op: op }, dados || {});
  if (MESTRE) corpo.jogador = invJogId;
  invVersao++;
  invEmAberto++;
  var chave = corpo.jogador || (PUB.jogador && PUB.jogador.id) || "jogador";
  /* Mantém as respostas na ordem dos cliques, para uma resposta antiga não esconder um item recém-alterado. */
  var proximo = (invFilas[chave] || Promise.resolve()).then(function () { return gravar("inv_op", corpo); });
  invFilas[chave] = proximo.then(function () {}, function () {});
  return proximo.then(function (r) { invEmAberto--; return r; }, function (e) { invEmAberto--; throw e; });
}

var invJogId = null, invCat = "todas", invQ = "", invAbertos = {}, invMsg = "";
function invUsosMax(it) { return Math.max(0, it.usosMax == null ? (/^(dnd|kit)-kit-curandeiro$/.test(it.ref || "") ? 10 : 0) : parseInt(it.usosMax, 10) || 0); }
function invUsos(it) { var cap = invUsosMax(it) * (parseInt(it.qtd, 10) || 0); return Math.max(0, Math.min(cap, it.usos == null ? cap : parseInt(it.usos, 10) || 0)); }

function campoItem(rot, ifld, id, v, tipo, extra) {
  return "<label>" + rot + '<input class="sorteio-in" type="' + tipo + '" data-ifld="' + ifld + '" data-iid="' + id + '" value="' + esc(v) + '"' + (extra || "") + "></label>";
}

/* Ícones dos itens: imagens do WoW (as mesmas da Wowhead), guardadas em image/itens/. A tabela liga o id do item (campo ref) ao arquivo;
   itens criados à mão usam o ícone da categoria. */
var ICONES_ITEM = {
  "dnd-adaga": "inv_weapon_shortblade_05",
  "dnd-bordao": "inv_staff_08",
  "dnd-clava": "inv_mace_01",
  "dnd-lanca": "inv_spear_05",
  "dnd-machadinha": "inv_axe_02",
  "dnd-maca": "inv_mace_02",
  "dnd-arco-curto": "inv_weapon_bow_02",
  "dnd-besta-leve": "inv_weapon_crossbow_04",
  "dnd-funda": "inv_weapon_rifle_01",
  "dnd-dardo": "inv_throwingknife_02",
  "dnd-espada-curta": "inv_sword_04",
  "dnd-espada-longa": "inv_sword_01",
  "dnd-montante": "inv_sword_27",
  "dnd-cimitarra": "inv_sword_36",
  "dnd-rapieira": "inv_sword_15",
  "dnd-machado-grande": "inv_axe_09",
  "dnd-machado-batalha": "inv_axe_06",
  "dnd-martelo-guerra": "inv_hammer_05",
  "dnd-macaestrela": "inv_mace_15",
  "dnd-alabarda": "inv_weapon_halberd_04",
  "dnd-arco-longo": "inv_weapon_bow_08",
  "dnd-besta-pesada": "inv_weapon_crossbow_01",
  "dnd-flechas": "inv_ammo_arrow_02",
  "dnd-virotes": "inv_ammo_arrow_01",
  "dnd-acolchoada": "inv_chest_cloth_04",
  "dnd-couro": "inv_chest_leather_01",
  "dnd-couro-batido": "inv_chest_leather_05",
  "dnd-gibao-peles": "inv_chest_leather_09",
  "dnd-camisa-malha": "inv_chest_chain_04",
  "dnd-peitoral": "inv_chest_plate04",
  "dnd-cota-malha": "inv_chest_chain_13",
  "dnd-placas": "inv_chest_plate16",
  "dnd-escudo": "inv_shield_04",
  "dnd-escudo-madeira": "inv_shield_04",
  "dnd-mochila": "inv_misc_bag_10",
  "dnd-saco-dormir": "inv_misc_bag_19",
  "dnd-corda": "inv_misc_rope_01",
  "dnd-tocha": "inv_torch_thrown",
  "dnd-racao": "inv_misc_food_33",
  "dnd-cantil": "inv_drink_05",
  "dnd-pederneira": "inv_stone_sharpeningstone_01",
  "dnd-lanterna": "inv_misc_lantern_01",
  "dnd-oleo": "inv_potion_05",
  "dnd-barraca": "inv_misc_bag_11",
  "dnd-pe-cabra": "inv_misc_wrench_01",
  "dnd-martelo": "inv_hammer_20",
  "dnd-pitoes": "inv_ingot_iron",
  "dnd-corrente": "inv_belt_18",
  "dnd-espelho": "inv_misc_orb_03",
  "dnd-cadeado": "inv_misc_key_03",
  "dnd-algemas": "inv_misc_ahnqirajtrinket_05",
  "dnd-aljava": "inv_misc_quiver_08",
  "dnd-cobertor": "inv_fabric_linen_01",
  "dnd-bolsa": "inv_misc_bag_07",
  "dnd-frasco": "inv_potion_01",
  "dnd-vela": "inv_misc_candle_01",
  "dnd-giz": "inv_misc_stonetablet_01",
  "dnd-pergaminho": "inv_scroll_03",
  "dnd-tinta": "inv_inscription_inkblack01",
  "dnd-lupa": "inv_misc_spyglass_02",
  "dnd-kit-curandeiro": "inv_misc_bandage_15",
  "dnd-ferramentas-ladrao": "inv_misc_key_08",
  "dnd-kit-herbalismo": "inv_misc_herb_01",
  "dnd-ferramentas-ferreiro": "inv_hammer_04",
  "dnd-kit-disfarce": "inv_helmet_15",
  "dnd-kit-veneno": "inv_misc_herb_16",
  "dnd-ferramentas-navegador": "inv_misc_map_01",
  "dnd-utensilios-cozinha": "inv_misc_cauldron_fire",
  "dnd-alaude": "inv_misc_horn_01",
  "dnd-dados": "inv_misc_dice_01",
  "dnd-baralho": "inv_misc_book_01",
  "dnd-pocao-cura": "inv_potion_51",
  "dnd-antitoxina": "inv_potion_19",
  "dnd-agua-benta": "inv_potion_97",
  "dnd-fogo-alquimico": "inv_potion_17",
  "dnd-acido": "inv_potion_24",
  "dnd-abrolhos": "inv_misc_ammo_gunpowder_01",
  "bc-pedra-mana": "inv_misc_gem_sapphire_02",
  "bc-elixir-mana": "inv_potion_76",
  "bc-erva-curativa": "inv_misc_herb_07",
  "bc-tonico-forca": "inv_potion_50",
  "bc-antidoto-folha-azul": "inv_potion_20",
  "bc-frasco-nevoa": "inv_potion_37",
  "bc-anel-reserva": "inv_jewelry_ring_05",
  "bc-luva-conducao": "inv_gauntlets_04",
  "bc-espada-condutora": "inv_sword_62",
  "bc-botas-leves": "inv_boots_cloth_05",
  "bc-manto-cinzento": "inv_misc_cape_07",
  "bc-escudo-cristal": "inv_shield_09",
  "bc-cinto-grimorio": "inv_belt_03",
  "bc-vassoura": "inv_misc_bag_cenarionherbbag",
  "bc-bolsa-sem-fundo": "inv_misc_bag_enchantedmageweave",
  "bc-algema-anulante": "inv_misc_enggizmos_27",
  "bc-pedra-comunicacao": "inv_misc_gem_pearl_03",
  "bc-pingente-purificador": "inv_jewelry_necklace_07",
  "bc-pagina-grimorio": "inv_misc_book_09",
  "bc-presa-lobo": "inv_misc_monsterfang_01",
  "bc-presa-javali": "inv_misc_monsterfang_01",
  "bc-pena-corvo": "inv_feather_08",
  "bc-pele-lobo": "inv_misc_pelt_wolf_01",
  "bc-palha-mana": "inv_misc_herb_10",
  "bc-couro-javali": "inv_misc_pelt_boar_ruin_01",
  "bc-coracao-devorador": "inv_misc_organ_11",
  "bc-carapaca": "inv_misc_shell_01",
  "bc-escama-serpente": "inv_misc_monsterscales_05",
  "bc-seda-aranha": "inv_fabric_silk_01",
  "bc-pelo-sombrio": "inv_misc_pelt_bear_03",
  "bc-galhada": "inv_misc_horn_02",
  "bc-cristal-fragmento": "inv_misc_gem_crystal_02",
  "bc-nucleo-guardiao": "inv_misc_gem_diamond_01",
  "bc-emblema-vila": "inv_misc_token_argentdawn3"
};
var ICONE_CAT = { arma: "inv_sword_01", armadura: "inv_chest_plate04", aventura: "inv_misc_bag_10", ferramenta: "inv_hammer_20", consumivel: "inv_potion_51", magico: "inv_misc_gem_pearl_03", tesouro: "inv_misc_gem_diamond_01", outro: "inv_misc_questionmark" };
function iconeItem(it) {
  var f = iconeArq(it);
  return '<img class="item-ico" src="image/itens/' + f + '.jpg" alt="" width="40" height="40" loading="lazy">';
}
function iconeArq(it) { return ICONES_ITEM[it.ref] || ICONES_ITEM[it.id] || ICONE_CAT[it.cat] || ICONE_CAT.outro; }

function itemHTML(it, mestre, dono) {
  var id = it.id, aberto = !!invAbertos[id], q = parseInt(it.qtd, 10) || 0;
  var usosMax = invUsosMax(it), usos = invUsos(it), capUsos = usosMax * q;
  var tags = '<span class="tag role">' + esc(catNome(it.cat)) + "</span>";
  if (it.raridade && it.raridade !== "comum") tags += '<span class="tag leg">' + esc(it.raridade) + "</span>";
  var h = '<article class="item' + (it.equip ? " equip" : "") + '" data-iid="' + id + '"><div class="item-topo">' +
    '<label class="item-eq" title="Marcar como equipado/em uso"><input type="checkbox" data-ieq="' + id + '"' + (it.equip ? " checked" : "") + '><span class="vh">Equipado</span><span aria-hidden="true">' + ic("escudo") + "</span></label>" +
    iconeItem(it) + '<button type="button" class="item-nome" data-itog="' + id + '" aria-expanded="' + aberto + '"><b>' + esc(it.nome) + "</b>" + (it.efeito ? "<small>" + esc(it.efeito) + "</small>" : "") + "</button>" +
    '<span class="item-qtd"><button type="button" data-iqtd="' + id + '" data-d="-1" aria-label="Diminuir quantidade">−</button><b id="q-' + id + '">' + q + '</b><button type="button" data-iqtd="' + id + '" data-d="1" aria-label="Aumentar quantidade">+</button></span></div>';
  if (usosMax) h += '<div class="item-usos"><span><b>' + usos + ' de ' + capUsos + ' usos</b> restantes</span><span class="item-usos-barra" role="meter" aria-label="Usos restantes de ' + esc(it.nome) + '" aria-valuemin="0" aria-valuemax="' + capUsos + '" aria-valuenow="' + usos + '"><span style="width:' + (capUsos ? Math.round(100 * usos / capUsos) : 0) + '%"></span></span><button type="button" class="primary" data-iusoabrir="' + id + '"' + (usos ? "" : " disabled") + '>Usar 1</button></div>' +
    '<div class="item-uso-form" id="iuso-' + id + '" hidden><label>Onde usou? <span class="mdica">Obrigatório</span><textarea class="sorteio-in" rows="2" maxlength="300" minlength="3" placeholder="Ex.: na clareira, para estabilizar a Ana"></textarea></label><div class="controls"><button type="button" class="primary" data-iusoconfirmar="' + id + '">Confirmar uso</button><button type="button" data-iusocancelar="' + id + '">Cancelar</button></div></div>';
  tags += '<span class="tag role">' + ic("mochila") + pesoItemTxt(it) + "</span>" + modsTags(it);
  h += '<div class="meta item-tags" id="it-tags-' + id + '">' + tags + "</div>";
  if (receitaIngrediente(it)) h += '<p class="item-receita"><b>Ingrediente · pode criar:</b> ' + esc(receitaIngrediente(it)) + '</p>';
  if (it.motivo) h += '<p class="mdica item-motivo"><b>Motivo:</b> ' + esc(it.motivo) + "</p>";
  if (mestre && it.mestre) h += '<p class="item-segredo">' + ic("cadeado") + "<span><b>Só mestre:</b> " + esc(it.mestre) + "</span></p>";
  if (mestre) {
    var alertas = invAlertasItem(it, dono);
    alertas.forEach(function (a) { h += '<p class="item-alerta ' + a[0] + '">' + ic(a[0] === "ok" ? "certo" : "alerta") + "<span>" + esc(a[1]) + "</span></p>"; });
  }
  h += '<div class="item-corpo" id="ic-' + id + '"' + (aberto ? "" : " hidden") + ">" +
    '<div class="item-grade">' +
    campoItem("Nome", "nome", id, it.nome, "text", ' maxlength="80"') +
    '<label>Categoria<select class="sorteio-in" data-ifld="cat" data-iid="' + id + '">' + CATS_ITEM.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] === it.cat ? " selected" : "") + ">" + c[1] + "</option>"; }).join("") + "</select></label>" +
    campoItem("Peso (kg, cada)", "peso", id, it.peso || 0, "number", ' min="0" step="0.05"') +
    campoItem("Valor (ouro, cada)", "valor", id, (it.valor || 0) / 100, "number", ' min="0" step="0.01"') +
    campoItem("Defesa (equipado)", "def", id, it.def || 0, "number", ' min="-10" max="10"') +
    campoItem("Deslocamento (equipado)", "desl", id, it.desl || 0, "number", ' min="-10" max="10"') +
    campoItem("Mana máxima (equipado)", "mana", id, it.mana || 0, "number", ' min="-10" max="10"') +
    (mestre ? campoItem("Poder (equipado)", "poder", id, it.poder || 0, "number", ' min="-10" max="10"') +
    campoItem("Destreza (equipado)", "destreza", id, it.destreza || 0, "number", ' min="-10" max="10"') +
    campoItem("Inteligência (equipado)", "inteligencia", id, it.inteligencia || 0, "number", ' min="-10" max="10"') : "") +
    (mestre ? campoItem("Usos por unidade (0 = sem controle)", "usosMax", id, usosMax, "number", ' min="0" max="999"') + (usosMax ? campoItem("Usos restantes", "usos", id, usos, "number", ' min="0" max="' + capUsos + '"') : "") : "") +
    "</div>" +
    campoItem("Efeito ou dano (resumo)", "efeito", id, it.efeito || "", "text", ' maxlength="200"') +
    '<label>Descrição<textarea class="sorteio-in" rows="3" maxlength="1500" data-ifld="desc" data-iid="' + id + '">' + esc(it.desc || "") + "</textarea></label>" +
    '<label>' + (mestre ? "Nota do jogador" : "Minhas anotações sobre este item") + '<textarea class="sorteio-in" rows="2" maxlength="1000" data-ifld="nota" data-iid="' + id + '">' + esc(it.nota || "") + "</textarea></label>";
  if (mestre) {
    h += '<fieldset class="pj-acesso item-mestre"><legend>' + ic("cadeado") + "Só o mestre vê</legend>" +
      '<label>Descrição secreta (por exemplo: forte quando usado com tal magia)<textarea class="sorteio-in" rows="3" maxlength="2000" data-ifld="mestre" data-iid="' + id + '">' + esc(it.mestre || "") + "</textarea></label>" +
      campoItem("Grimórios com sinergia (separe por vírgula)", "sinergia", id, (it.sinergia || []).join(", "), "text", ' list="listaGrim"') +
      '<label>Fase da campanha em que faz sentido aparecer<select class="sorteio-in" data-ifld="fase" data-iid="' + id + '"><option value="">Qualquer fase</option>' + opcoes(FASES, it.fase || "", false) + "</select></label></fieldset>";
  } else if (it.desc) {
    /* a descrição já aparece no campo acima */
  }
  if (usosMax && (it.usosLog || []).length) h += '<details class="item-usos-log"><summary>Histórico de usos (' + it.usosLog.length + ')</summary><ul>' + it.usosLog.slice(-20).reverse().map(function (e) { return '<li><b>' + esc(String(e.em || "").slice(0, 10)) + '</b> · ' + esc(e.por || "") + ': ' + esc(e.comentario || "") + ' <small>(' + (parseInt(e.restantes, 10) || 0) + ' restantes)</small></li>'; }).join("") + '</ul></details>';
  return h + '<p><button type="button" data-idel="' + id + '">Remover do inventário</button></p></div></article>';
}

/* Conferências do mestre para um item na mão de um jogador. Devolve [["ok"|"aviso", texto]]. */
function invAlertasItem(it, dono) {
  var out = [];
  if (!dono) return out;
  if (dono.grim && (it.sinergia || []).indexOf(grimCurto(dono.grim)) !== -1) out.push(["ok", "Sinergia: combina com o Grimório de " + grimCurto(dono.grim) + " deste jogador."]);
  if (typeof FASES !== "undefined" && it.fase && EST.progresso) {
    var a = FASES.indexOf(it.fase), b = FASES.indexOf(EST.progresso);
    if (a > b && b !== -1) out.push(["aviso", "Adiantado: pensado para " + it.fase + " e a campanha está em " + EST.progresso + "."]);
  }
  return out;
}

function invResumoHTML(d, mestre) {
  var st = invStats(d), n = invLista(d).length, m = d.moedas || {};
  var pct = Math.min(100, Math.round(st.peso / st.cap * 100)), sobre = st.peso > st.cap;
  var h = '<section class="panel inv-resumo" id="invResumo"><h3>' + ic("mochila") + "Resumo</h3>" +
    '<div class="carga"><div class="carga-topo"><span><b>Carga atual:</b> <span class="' + (sobre ? "inv-sobre" : "") + '">' + pesoTxt(st.peso) + "</span> de " + pesoTxt(st.cap) + " <small>(capacidade: 20 kg + 5 kg por ponto de Poder)</small></span><span>" + n + (n === 1 ? " item" : " itens") + "</span></div>" +
    '<div class="carga-barra" role="img" aria-label="Carga ' + pct + ' por cento da capacidade"><span class="' + (sobre ? "sobre" : (pct >= 80 ? "quase" : "")) + '" style="width:' + pct + '%"></span></div></div>' +
    (st.ignorados.length ? '<p class="item-alerta aviso">' + ic("alerta") + "<span>Só conta uma armadura e um escudo. Não estão somando: " + esc(st.ignorados.join(", ")) + ".</span></p>" : "") +
    (sobre ? '<p class="item-alerta aviso">' + ic("alerta") + "<span>Sobrecarregado: " + pesoTxt(st.peso - st.cap) + " acima da capacidade. Regra sugerida: −" + st.pen + " de deslocamento (−1 a cada 5 kg acima). O mestre decide.</span></p>" : "") +
    '<h4 class="inv-sub">Equipado agora</h4><div class="stats inv-stats">' +
    statEquip("Defesa", st.defTotal, st.def, "") + statEquip("Deslocamento", st.deslTotal, st.desl - st.pen, " casas") + statEquip("Mana máxima", st.manaTotal, st.mana, "") + "</div>" +
    '<p class="mdica">' + (st.fontes.length ? "Efeitos vindos de: " + esc(st.fontes.join(", ")) + "." : "Nenhum item equipado altera os seus números. Marque o escudo ao lado de um item para equipá-lo.") + " A base usa a sua ficha (Defesa 10 + Destreza, deslocamento 6 + 1 a cada 2 de Destreza).</p>" +
    '<div class="inv-moedas"><label>Ouro<input class="sorteio-in num" type="number" min="0" data-imoeda="po" value="' + (m.po || 0) + '"></label>' +
    '<label>Prata<input class="sorteio-in num" type="number" min="0" data-imoeda="pp" value="' + (m.pp || 0) + '"></label>' +
    '<label>Cobre<input class="sorteio-in num" type="number" min="0" data-imoeda="pc" value="' + (m.pc || 0) + '"></label></div>' + moedasLogHTML(d) + '</section>';
  return h;
}
/* Só o mestre recebe este histórico: quem mexeu nas moedas, quanto e por quê. */
function moedasLogHTML(d) {
  var l = (MESTRE && d && d.moedasLog) || [];
  if (!l.length) return "";
  return '<details class="mdica"><summary>Histórico de moedas (' + l.length + ')</summary><ul>' + l.slice(-10).reverse().map(function (e) {
    return "<li>" + esc(String(e.em || "").slice(0, 10)) + " · " + esc(e.por) + ": " + e.de + " → " + e.para + " pc" + (e.motivo ? " · " + esc(e.motivo) : "") + "</li>";
  }).join("") + "</ul></details>";
}
function statEquip(rot, total, delta, un) {
  return '<div class="stat"><b>' + total + (un || "") + '</b>' + rot + (delta ? ' <small class="' + (delta > 0 ? "buff-txt" : "pena-txt") + '">' + (delta > 0 ? "▲ " : "▼ ") + sinal(delta) + "</small>" : "") + "</div>";
}

function invListaHTML(d, mestre) {
  var q = invQ.trim().toLowerCase();
  var lista = invLista(d).filter(function (i) {
    if (invCat !== "todas" && i.cat !== invCat) return false;
    return !q || (i.nome + " " + (i.efeito || "") + " " + (i.desc || "")).toLowerCase().indexOf(q) !== -1;
  });
  if (!invLista(d).length) return '<div class="empty">Inventário vazio. Adicione um item abaixo.</div>';
  if (!lista.length) return '<div class="empty">Nenhum item com esse filtro.</div>';
  /* Equipados primeiro; dentro de cada grupo, a ordem em que foram adicionados. */
  lista = lista.map(function (i, k) { return [i, k]; }).sort(function (a, b) { return (b[0].equip ? 1 : 0) - (a[0].equip ? 1 : 0) || a[1] - b[1]; }).map(function (p) { return p[0]; });
  return '<div class="item-lista">' + lista.map(function (i) { return itemHTML(i, mestre, d); }).join("") + "</div>";
}

function invFiltroHTML() {
  return '<div class="controls"><input type="search" id="invBusca" placeholder="Buscar no inventário" aria-label="Buscar no inventário" value="' + esc(invQ) + '">' +
    '<div class="chips" id="invCats">' + [["todas", "Todas"]].concat(CATS_ITEM).map(function (c) {
      return '<button type="button" class="chip" data-invcat="' + c[0] + '" aria-pressed="' + (invCat === c[0]) + '">' + c[1] + "</button>";
    }).join("") + "</div></div>";
}

/* Lista de itens que o jogador está montando antes de confirmar: [{id, qtd}]. */
var invCarrinho = [];
function invCarrinhoTotal() { var t = 0; invCarrinho.forEach(function (c) { var b = itemBase(c.id); if (b) t += (Number(b.valor) || 0) * c.qtd; }); return t; }
function invCarrinhoHTML() {
  if (!invCarrinho.length) return '<p class="mdica">A lista está vazia. Escolha um item, a quantidade e toque em "Pôr na lista".</p>';
  return '<ul class="inv-cart">' + invCarrinho.map(function (c, k) {
    var b = itemBase(c.id) || { nome: c.id, valor: 0 };
    return "<li><span><b>" + esc(b.nome) + "</b> ×" + c.qtd + " <small>" + valorTxt((Number(b.valor) || 0) * c.qtd) + '</small></span><button type="button" data-icart="' + k + '" aria-label="Tirar ' + esc(b.nome) + ' da lista">Tirar</button></li>';
  }).join("") + '</ul><p class="mdica"><b>Total:</b> ' + valorTxt(invCarrinhoTotal()) + "</p>";
}
function invCarrinhoRedesenhar() { var e = document.getElementById("invCart"); if (e) e.innerHTML = invCarrinhoHTML(); }

/* Formulários para adicionar: do equipamento básico (jogador e mestre), do catálogo do mestre e item manual (os dois só do mestre). */
function invAdicionarHTML(mestre) {
  var h = "<h2>Adicionar item</h2>";
  var grupos = CATS_ITEM.map(function (c) {
    var l = ITENS_BASE.filter(function (i) { return i.cat === c[0]; });
    return l.length ? '<optgroup label="' + c[1] + '">' + l.map(function (i) { return '<option value="' + i.id + '">' + esc(i.nome) + "</option>"; }).join("") + "</optgroup>" : "";
  }).join("");
  h += '<section class="panel"><h3>' + ic("prancheta") + "Equipamento básico (D&amp;D 5e)</h3>" +
    '<div class="inv-add"><label>Item<select class="sorteio-in" id="invBase">' + grupos + '</select></label>' +
    '<label>Quantidade<input class="sorteio-in num" type="number" min="1" max="999" value="1" id="invBaseQtd"></label>' +
    '<button type="button" id="invAddLista">Pôr na lista</button></div>' +
    '<div id="invCart">' + invCarrinhoHTML() + "</div>" +
    '<label>Motivo ' + (mestre ? "(opcional)" : "(obrigatório)") + '<textarea class="sorteio-in" rows="2" maxlength="300" id="invMotivo" placeholder="Por que o personagem pega estes itens? Ex.: comprou na feira do vilarejo"></textarea></label>' +
    '<label class="chk"><input type="checkbox" id="invDescontar"> Descontar o valor total das minhas moedas (opcional)</label>' +
    '<p><button type="button" class="primary" id="invConfirmar">Adicionar todos ao inventário</button></p></section>';
  if (mestre) {
    var cat = EST.itens || [];
    h += '<section class="panel"><h3>' + ic("estrela") + "Do seu catálogo (com as notas secretas)</h3>" +
      (cat.length ? '<div class="inv-add"><label>Item<select class="sorteio-in" id="invCatSel">' + cat.map(function (i) { return '<option value="' + esc(i.id) + '">' + esc(i.nome) + "</option>"; }).join("") + "</select></label>" +
        '<label>Quantidade<input class="sorteio-in num" type="number" min="1" max="999" value="1" id="invCatQtd"></label><button type="button" class="primary" id="invAddCat">Adicionar</button></div>'
        : '<p class="mdica">O catálogo está vazio. Abra a aba Catálogo e carregue os itens padrão.</p>') + "</section>";
  }
  if (mestre) {
  h += '<section class="panel"><h3>' + ic("etiqueta") + "Criar item manualmente</h3>" +
      '<div class="item-grade"><label>Nome<input class="sorteio-in" id="invNNome" type="text" maxlength="80"></label>' +
      '<label>Categoria<select class="sorteio-in" id="invNCat">' + CATS_ITEM.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("") + "</select></label>" +
      '<label>Quantidade<input class="sorteio-in num" id="invNQtd" type="number" min="1" max="9999" value="1"></label>' +
      '<label>Usos por unidade (0 = sem controle)<input class="sorteio-in num" id="invNUsos" type="number" min="0" max="999" value="0"></label>' +
      '<label>Peso (kg, cada)<input class="sorteio-in num" id="invNPeso" type="number" min="0" step="0.05" value="0"></label>' +
      '<label>Valor (ouro, cada)<input class="sorteio-in num" id="invNValor" type="number" min="0" step="0.01" value="0"></label></div>' +
      '<div class="item-grade"><label>Defesa (equipado)<input class="sorteio-in num" id="invNDef" type="number" min="-10" max="10" value="0"></label>' +
      '<label>Poder (equipado)<input class="sorteio-in num" id="invNPoder" type="number" min="-10" max="10" value="0"></label>' +
      '<label>Destreza (equipado)<input class="sorteio-in num" id="invNDestreza" type="number" min="-10" max="10" value="0"></label>' +
      '<label>Inteligência (equipado)<input class="sorteio-in num" id="invNInteligencia" type="number" min="-10" max="10" value="0"></label></div>' +
      '<label>Efeito ou dano (resumo)<input class="sorteio-in" id="invNEfeito" type="text" maxlength="200"></label>' +
      '<label>Descrição<textarea class="sorteio-in" rows="3" id="invNDesc" maxlength="1500"></textarea></label>' +
      '<p><button type="button" class="primary" id="invAddNovo">Criar e adicionar</button></p></section>';
  }
  return h;
}

function invCorpoHTML(d, mestre) {
  return invResumoHTML(d, mestre) + '<p id="invMsg" role="status" class="mdica">' + esc(invMsg) + "</p>" + invFiltroHTML() +
    '<div id="invLista">' + invListaHTML(d, mestre) + "</div>" + invAdicionarHTML(mestre);
}

/* ----- Kit inicial: o jogador monta o próprio kit uma vez, logo depois de criar o personagem. A lista vem do servidor (PUB.jogador.kit). ----- */
var kitSel = {}, kitMsg = "", kitSalvando = false;
function kitContagem(g) { var n = 0; g.itens.forEach(function (i) { if (kitSel[i.id]) n++; }); return n; }
function kitPronto(j) { return j.kit.grupos.every(function (g) { var n = kitContagem(g); return n >= g.min && n <= g.max; }); }
function kitItemTxt(i) {
  var q = i.qtd || 1, p = (Number(i.peso) || 0) * q;
  return "<b>" + esc(i.nome) + (q > 1 ? " ×" + q : "") + "</b>" + (i.efeito ? "<small>" + esc(i.efeito) + "</small>" : "") +
    '<small class="kit-peso">' + (p ? pesoTxt(p) : "sem peso") + "</small>" + (modsTags(i) ? '<span class="meta">' + modsTags(i) + "</span>" : "");
}
function kitCarga(j) {
  var t = 0;
  j.kit.fixos.forEach(function (i) { t += (Number(i.peso) || 0) * (i.qtd || 1); });
  j.kit.grupos.forEach(function (g) { g.itens.forEach(function (i) { if (kitSel[i.id]) t += (Number(i.peso) || 0) * (i.qtd || 1); }); });
  return t;
}
function kitHTML(j) {
  if (!j || !j.kit) return "";
  var k = j.kit;
  var h = '<section class="panel kit" id="kitPainel"><h3>' + ic("estrela") + "Escolha o seu kit inicial</h3>" +
    '<p>Você só escolhe <b>uma vez</b>. Os itens fixos já vêm, e o resto é por sua conta, dentro do limite de cada grupo. Depois, você muda tudo no inventário.</p>' +
    '<p class="mdica"><b>Já vem com:</b> ' + k.fixos.map(function (i) { return esc(i.nome) + (i.qtd > 1 ? " ×" + i.qtd : ""); }).join(", ") + " e " + k.moedas.po + " po.</p>";
  k.grupos.forEach(function (g) {
    var n = kitContagem(g);
    h += '<fieldset class="pj-acesso"><legend>' + esc(g.nome) + " <span class=\"kit-cont" + (n >= g.min && n <= g.max ? " ok" : "") + '">' + n + " de " + g.max + (g.min ? " (obrigatório)" : "") + "</span></legend><div class=\"kit-grade\">";
    g.itens.forEach(function (i) {
      var marcado = !!kitSel[i.id], cheio = !marcado && n >= g.max;
      h += '<label class="kit-op' + (marcado ? " sel" : "") + (cheio ? " cheio" : "") + '"><input type="checkbox" data-kit="' + i.id + '" data-kitg="' + g.id + '"' + (marcado ? " checked" : "") + (cheio ? " disabled" : "") + "><span>" + kitItemTxt(i) + "</span></label>";
    });
    h += "</div></fieldset>";
  });
  var kc = kitCarga(j), kcap = invCapacidade(j);
  h += '<p class="kit-carga' + (kc > kcap ? " inv-sobre" : "") + '"><b>Carga do kit:</b> ' + pesoTxt(kc) + " de " + pesoTxt(kcap) + " de capacidade" + (kc > kcap ? ". Acima do limite: você perde " + Math.ceil((kc - kcap) / 5) + " de deslocamento (−1 a cada 5 kg acima)." : ".") + "</p>";
  return h + '<p id="kitMsg" role="status" class="mdica">' + esc(kitMsg) + '</p><p><button type="button" class="primary" id="kitConfirmar"' + (kitPronto(j) && !kitSalvando ? "" : " disabled") + ">" + (kitSalvando ? "Salvando…" : "Confirmar kit") + "</button></p></section>";
}
function kitAtualizar() { var e = document.getElementById("kitPainel"); if (e && PUB.jogador) e.outerHTML = kitHTML(PUB.jogador); }
function kitChange(el) {
  if (!el.dataset || !el.dataset.kit || !PUB.jogador || !PUB.jogador.kit) return false;
  kitSel[el.dataset.kit] = el.checked;
  kitMsg = "";
  kitAtualizar();
  return true;
}
function kitClick(b) {
  if (b.id !== "kitConfirmar") return false;
  var j = PUB.jogador;
  if (!j || !j.kit || kitSalvando || !kitPronto(j)) return true;
  var escolhas = Object.keys(kitSel).filter(function (id) { return kitSel[id]; });
  var kcx = kitCarga(j), kcapx = invCapacidade(j);
  var avisoKit = kcx > kcapx ? "\n\nAtenção: esse kit passa da sua capacidade (" + pesoTxt(kcx) + " de " + pesoTxt(kcapx) + "). Você perde " + Math.ceil((kcx - kcapx) / 5) + " de deslocamento." : "";
  if (!window.confirm("Confirmar este kit? Você só escolhe uma vez." + avisoKit)) return true;
  kitSalvando = true; kitAtualizar();
  gravar("perfil_kit", { escolhas: escolhas }).then(function (r) {
    kitSalvando = false;
    if (r) { j.inv = r.inv; j.moedas = r.moedas; j.kitFeito = true; j.kit = null; kitMsg = ""; invMsg = "Kit inicial entregue. Bom jogo!"; renderizar(); }
    else { kitMsg = "Não foi possível salvar o kit. Veja o aviso no topo."; kitAtualizar(); }
  });
  return true;
}

function viewInventario() {
  var j = PUB.jogador;
  if (!j) return "<h1>Inventário</h1>" + criarPersonagemHTML();
  return "<h1>Inventário</h1>" + kitHTML(j) + '<p class="lead">Tudo o que o seu personagem carrega. Você edita à vontade, e o mestre vê e também pode mexer. Marque o escudo ao lado do item para destacar o que está equipado.</p>' + invCorpoHTML(j, false);
}

function invRedesenharLista() {
  var d = invDono(), el = document.getElementById("invLista"), r = document.getElementById("invResumo");
  if (el) el.innerHTML = invListaHTML(d, !!MESTRE);
  if (r) r.outerHTML = invResumoHTML(d, !!MESTRE);
}
function invAtualizarTags(it) {
  var t = document.getElementById("it-tags-" + it.id);
  if (!t) return;
  var tags = '<span class="tag role">' + esc(catNome(it.cat)) + "</span>";
  if (it.raridade && it.raridade !== "comum") tags += '<span class="tag leg">' + esc(it.raridade) + "</span>";
  t.innerHTML = tags + '<span class="tag role">' + ic("mochila") + pesoItemTxt(it) + "</span>" + modsTags(it);
}
function invAtualizarResumo() {
  var r = document.getElementById("invResumo");
  if (r) r.outerHTML = invResumoHTML(invDono(), !!MESTRE);
}
function invMsgSet(t) { invMsg = t; var m = document.getElementById("invMsg"); if (m) m.textContent = t; }

function invAplicar(r) {
  var d = MESTRE && r && r.jogador && typeof achaJog === "function" ? achaJog(r.jogador) : invDono();
  if (r && d) { d.inv = r.inv; d.moedas = r.moedas; if (r.moedasLog) d.moedasLog = r.moedasLog; }
  return !!r;
}

function invAdicionar(item, nomeMsg) {
  /* Mestre dando item: a conferência de carga e o "entregar mesmo assim" ficam no arquivo do mestre; o servidor também confere. */
  if (MESTRE && typeof cabeNaCarga === "function" && !cabeNaCarga(invDono(), { nome: item.nome, peso: (Number(item.peso) || 0) * (parseInt(item.qtd, 10) || 1) })) { invMsgSet("Entrega cancelada: o jogador não aguenta o peso."); return; }
  invOp("add", { item: item }).then(function (r) {
    if (invAplicar(r)) { invMsg = nomeMsg + " adicionado."; renderizar(); } else invMsgSet("Não foi possível adicionar. Veja o aviso no topo.");
  });
}
function invDeTemplate(t, qtd, mestre) {
  var item = { nome: t.nome, cat: t.cat, efeito: t.efeito || "", desc: t.desc || "", peso: t.peso || 0, valor: t.valor || 0, raridade: t.raridade || "comum", ref: String(t.id || "").slice(0, 40), qtd: qtd, def: t.def || 0, desl: t.desl || 0, mana: t.mana || 0, poder: t.poder || 0, destreza: t.destreza || 0, inteligencia: t.inteligencia || 0 };
  if (mestre) { item.mestre = t.mestre || ""; item.sinergia = t.sinergia || []; item.fase = t.fase || ""; if (t.usosMax) item.usosMax = t.usosMax; }
  return item;
}
function num(id, dflt) { var e = document.getElementById(id); var v = e ? parseFloat(String(e.value).replace(",", ".")) : NaN; return isNaN(v) ? dflt : v; }

/* Cliques do inventário. Devolve true se tratou o clique. */
function invClick(b) {
  if (kitClick(b)) return true;
  var d = b.dataset;
  if (d.iusoabrir || d.iusocancelar) {
    var painel = document.getElementById("iuso-" + (d.iusoabrir || d.iusocancelar));
    if (painel) { painel.hidden = !!d.iusocancelar; if (!painel.hidden) { var campoUso = painel.querySelector("textarea"); if (campoUso) campoUso.focus(); } }
    return true;
  }
  if (d.iusoconfirmar) {
    var itemUso = invAchar(d.iusoconfirmar), formUso = document.getElementById("iuso-" + d.iusoconfirmar), campoUso = formUso && formUso.querySelector("textarea");
    var comentarioUso = campoUso ? campoUso.value.trim() : "";
    if (!itemUso || !campoUso) return true;
    if (comentarioUso.length < 3) { campoUso.setCustomValidity("Descreva brevemente onde usou o item."); campoUso.reportValidity(); campoUso.setCustomValidity(""); return true; }
    b.disabled = true;
    invOp("usar", { id: itemUso.id, comentario: comentarioUso }).then(function (r) {
      if (invAplicar(r)) { invMsgSet("Uso de " + itemUso.nome + " registrado."); invRedesenharLista(); }
      else { b.disabled = false; invMsgSet("Não foi possível registrar o uso. Confira o aviso no topo."); }
    });
    return true;
  }
  if (d.itog) {
    var corpo = document.getElementById("ic-" + d.itog), abrir = corpo ? corpo.hidden : false;
    if (corpo) corpo.hidden = !abrir;
    invAbertos[d.itog] = abrir;
    b.setAttribute("aria-expanded", String(abrir));
    return true;
  }
  if (d.iqtd) {
    var it = invAchar(d.iqtd);
    if (!it) return true;
    var q = Math.max(0, Math.min(9999, (parseInt(it.qtd, 10) || 0) + parseInt(d.d, 10)));
    if (q === (parseInt(it.qtd, 10) || 0)) return true;
    if (q === 0) {
      if (!window.confirm("Remover " + it.nome + " do inventário? Para gastar um uso, toque em ‘Usar 1’.")) return true;
      /* Acabou: o item sai do inventário (o servidor também remove quando a quantidade chega a 0). */
      invOp("set", { id: it.id, campos: { qtd: 0 } }).then(function (r) {
        if (invAplicar(r)) { invMsg = it.nome + ": acabou, saiu do inventário."; renderizar(); }
        else invMsgSet("Não foi possível atualizar a quantidade. Veja o aviso no topo.");
      });
      return true;
    }
    var antes = parseInt(it.qtd, 10) || 0, motivoQ = "";
    if (!MESTRE && q > antes) {
      /* Ganhar mais de um item pede um motivo (o mestre vê). */
      motivoQ = (window.prompt("Por que você ganhou mais " + it.nome + "? (obrigatório)") || "").trim();
      if (motivoQ.length < 3) { invMsgSet("Para aumentar a quantidade, escreva o motivo."); return true; }
    }
    function mostrarQtd(v) { it.qtd = v; var qe = document.getElementById("q-" + d.iqtd); if (qe) qe.textContent = v; invAtualizarResumo(); invAtualizarTags(it); }
    mostrarQtd(q);
    invOp("set", { id: it.id, campos: { qtd: q }, motivo: motivoQ }).then(function (r) { if (!r) mostrarQtd(antes); });
    return true;
  }
  if (d.idel) {
    var del = invAchar(d.idel);
    if (!del) return true;
    if (!window.confirm("Remover " + del.nome + " do inventário?")) return true;
    invOp("del", { id: d.idel }).then(function (r) { if (invAplicar(r)) { invMsg = del.nome + " removido."; renderizar(); } });
    return true;
  }
  if (d.invcat) { invCat = d.invcat; document.querySelectorAll("#invCats .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c.dataset.invcat === invCat)); }); invRedesenharLista(); return true; }
  if (b.id === "invAddLista") {
    var t = itemBase((document.getElementById("invBase") || {}).value), qn = Math.max(1, Math.min(999, Math.round(num("invBaseQtd", 1))));
    if (!t) return true;
    var ja = null;
    invCarrinho.forEach(function (c) { if (c.id === t.id) ja = c; });
    if (ja) ja.qtd = Math.min(999, ja.qtd + qn); else invCarrinho.push({ id: t.id, qtd: qn });
    invCarrinhoRedesenhar();
    return true;
  }
  if (d.icart !== undefined) { invCarrinho.splice(parseInt(d.icart, 10), 1); invCarrinhoRedesenhar(); return true; }
  if (b.id === "invConfirmar") {
    if (!invCarrinho.length) { invMsgSet("A lista está vazia."); return true; }
    var motivo = ((document.getElementById("invMotivo") || {}).value || "").trim();
    if (!MESTRE && motivo.length < 3) { invMsgSet("Escreva o motivo de pegar esses itens."); return true; }
    var desc = !!(document.getElementById("invDescontar") || {}).checked, n = invCarrinho.length;
    var itens = invCarrinho.map(function (c) { return invDeTemplate(itemBase(c.id), c.qtd, false); });
    var pesoLote = 0; itens.forEach(function (i) { pesoLote += (Number(i.peso) || 0) * (parseInt(i.qtd, 10) || 1); });
    var dono = invDono();
    if (MESTRE && typeof cabeNaCarga === "function" && !cabeNaCarga(dono, { nome: "esses itens", peso: pesoLote })) { invMsgSet("Entrega cancelada."); return true; }
    if (!MESTRE && invPeso(dono) + pesoLote > invCapacidade(dono) && !window.confirm("Com esses itens você fica com " + pesoTxt(invPeso(dono) + pesoLote) + " de " + pesoTxt(invCapacidade(dono)) + " e perde " + Math.ceil((invPeso(dono) + pesoLote - invCapacidade(dono)) / 5) + " de deslocamento. Pegar mesmo assim?")) return true;
    invOp("add_lote", { itens: itens, motivo: motivo, descontar: desc }).then(function (r) {
      if (invAplicar(r)) { invCarrinho = []; invMsg = n + (n > 1 ? " itens adicionados." : " item adicionado.") + (desc ? " Valor descontado das moedas." : ""); renderizar(); }
      else invMsgSet("Não foi possível adicionar. Veja o aviso no topo.");
    });
    return true;
  }
  if (b.id === "invAddCat" && MESTRE) {
    var id = (document.getElementById("invCatSel") || {}).value, tc = null;
    (EST.itens || []).forEach(function (i) { if (i.id === id) tc = i; });
    if (tc) invAdicionar(invDeTemplate(tc, Math.max(1, Math.min(999, Math.round(num("invCatQtd", 1)))), true), tc.nome);
    return true;
  }
  if (b.id === "invAddNovo" && MESTRE) {
    var nome = ((document.getElementById("invNNome") || {}).value || "").trim();
    if (!nome) { invMsgSet("Dê um nome ao item."); return true; }
    invAdicionar({ nome: nome, cat: (document.getElementById("invNCat") || {}).value, qtd: Math.max(1, Math.round(num("invNQtd", 1))), usosMax: Math.max(0, Math.round(num("invNUsos", 0))), peso: Math.max(0, num("invNPeso", 0)),
      def: num("invNDef", 0), poder: num("invNPoder", 0), destreza: num("invNDestreza", 0), inteligencia: num("invNInteligencia", 0),
      valor: Math.max(0, Math.round(num("invNValor", 0) * 100)), efeito: (document.getElementById("invNEfeito") || {}).value || "", desc: (document.getElementById("invNDesc") || {}).value || "" }, nome);
    return true;
  }
  return false;
}

/* Mudanças em campos do inventário (ao sair do campo). */
function invChange(el) {
  if (kitChange(el)) return true;
  var d = el.dataset || {};
  if (d.ieq !== undefined && d.ieq !== "") {
    var it = invAchar(d.ieq);
    if (!it) return true;
    it.equip = el.checked;
    invOp("set", { id: it.id, campos: { equip: el.checked } });
    invAtualizarResumo();
    var card = el.closest(".item");
    if (card) card.classList.toggle("equip", el.checked);
    return true;
  }
  if (d.imoeda) {
    var dono = invDono();
    if (!dono) return true;
    var m = extras({ po: 0, pp: 0, pc: 0 }, dono.moedas || {});
    var velha = extras({ po: 0, pp: 0, pc: 0 }, dono.moedas || {});
    m[d.imoeda] = Math.max(0, Math.min(999999999, parseInt(el.value, 10) || 0));
    var motivoM = "";
    if (!MESTRE && m.po * 100 + m.pp * 10 + m.pc > velha.po * 100 + velha.pp * 10 + velha.pc) {
      /* Ganhar dinheiro pede um motivo (gastar não). */
      motivoM = (window.prompt("Por que você ganhou esse dinheiro? (obrigatório)") || "").trim();
      if (motivoM.length < 3) { el.value = velha[d.imoeda]; invMsgSet("Para ganhar dinheiro, escreva o motivo."); return true; }
    }
    dono.moedas = m;
    invOp("moedas", { moedas: m, motivo: motivoM }).then(function (r) { if (!r) { dono.moedas = velha; el.value = velha[d.imoeda]; } else if (r.moedasLog) dono.moedasLog = r.moedasLog; });
    return true;
  }
  if (d.ifld) {
    var item = invAchar(d.iid);
    if (!item) return true;
    var campo = d.ifld, v = el.value, envio;
    if (campo === "usosMax" || campo === "usos") {
      if (!MESTRE) return true;
      v = Math.max(0, parseInt(v, 10) || 0);
      var ajuste = {}; ajuste[campo] = v;
      invOp("set", { id: item.id, campos: ajuste }).then(function (r) {
        if (invAplicar(r)) invRedesenharLista(); else invMsgSet("Não foi possível atualizar os usos.");
      });
      return true;
    }
    if (campo === "peso") { v = Math.max(0, Number(v) || 0); }
    else if (campo === "valor") { v = Math.max(0, Math.round((Number(v) || 0) * 100)); }
    else if (["def", "desl", "mana", "poder", "destreza", "inteligencia"].indexOf(campo) !== -1) { v = Math.max(-10, Math.min(10, parseInt(v, 10) || 0)); el.value = v; }
    else if (campo === "nome" && !String(v).trim()) { el.value = item.nome; return true; }
    else if (campo === "sinergia") { v = String(v).split(",").map(function (x) { return x.trim(); }).filter(Boolean); }
    item[campo] = v;
    envio = v;
    invOp("set", { id: item.id, campos: (function () { var o = {}; o[campo] = envio; return o; })() });
    if (campo === "nome") { var nb = document.querySelector('.item[data-iid="' + item.id + '"] .item-nome b'); if (nb) nb.textContent = v; }
    if (["peso", "def", "desl", "mana", "poder", "destreza", "inteligencia", "cat"].indexOf(campo) !== -1) { invAtualizarResumo(); invAtualizarTags(item); }
    if (campo === "cat" || campo === "efeito" || campo === "mestre" || campo === "sinergia" || campo === "fase") { /* atualiza o cabeçalho na próxima vez que a lista for desenhada */ }
    return true;
  }
  return false;
}

function invInput(el) {
  if (el.id === "invBusca") { invQ = el.value; var l = document.getElementById("invLista"); if (l) l.innerHTML = invListaHTML(invDono(), !!MESTRE); return true; }
  return false;
}

/* ============================ MEUS DADOS (JOGADOR) ============================ */

/* Aparência dos seus dados: cor do dado, cor dos números e uma foto opcional. Vale para todos que veem você rolar. */
var DADO_CORES = ["#2a6fc9", "#b3261e", "#2e8b57", "#7a3fa0", "#e8d23a", "#e07b1f", "#222222", "#f2f2f2"];
var DADO_NUMS = ["#ffffff", "#1a1a1a", "#f2c14e", "#ffd9d0", "#c8f0d8"];
var dadoRasc = null, dadoMsgView = "", dadoTesteTimer = null;

function dadoSalvo() {
  var d = (PUB.jogador && PUB.jogador.dado) || {};
  return { cor: corHexOu(d.cor, "#2a6fc9"), num: corHexOu(d.num, "#ffffff"), img: d.img || null };
}
function dadoRascunho() { if (!dadoRasc) dadoRasc = dadoSalvo(); return dadoRasc; }
function dadoAvisoHTML(r) {
  var c = contrasteHex(r.cor, r.num);
  return c < 3 ? "Contraste baixo (" + c.toFixed(1).replace(".", ",") + ":1, o ideal é 3:1 ou mais): o número pode ficar difícil de ler. Troque uma das cores." : "";
}
function dadoPreviaHTML(r) {
  return DADOS.map(function (d) {
    return '<figure class="dado-prev"><div class="dado-fig">' + dadoSVG(d, r, String(d), "m" + d) + "</div><figcaption>d" + d + "</figcaption></figure>";
  }).join("");
}
function viewMeusDados() {
  var j = PUB.jogador;
  if (!j) return "<h1>Meus dados</h1>" + '<p class="mdica">Crie o seu personagem na aba Perfil para personalizar os dados.</p>';
  var r = dadoRascunho(), salvo = dadoSalvo();
  function amostras(lista, atual, attr, rot) {
    return lista.map(function (c) {
      return '<button type="button" class="amostra' + (atual === c ? " sel" : "") + '" ' + attr + '="' + c + '" style="background:' + c + '" aria-label="' + rot + " " + c + '" aria-pressed="' + (atual === c) + '"></button>';
    }).join("");
  }
  return "<h1>Meus dados</h1>" + '<p class="lead">Escolha a aparência dos dados que você rola na aba Ação. Todos que veem você rolar enxergam esta aparência.</p>' +
    '<p id="dadoMsg" role="status" class="mdica">' + esc(dadoMsgView) + "</p>" +
    '<div class="dado-prevs" id="dadoPrevs">' + dadoPreviaHTML(r) + "</div>" +
    '<p class="pj-botoes"><button type="button" id="dadoTeste">Rolar de teste</button><span class="mdica">O teste roda só no seu navegador: ninguém vê e não vai para o registro.</span></p>' +
    '<div class="dado-cfg"><div><h2>Cor do dado</h2><div class="amostras" id="dadoCores">' + amostras(DADO_CORES, r.cor, "data-dcor", "Cor do dado") + '</div><label class="dado-livre">Outra cor <input type="color" id="dadoCor" value="' + r.cor + '"></label></div>' +
    '<div><h2>Cor dos números</h2><div class="amostras" id="dadoNums">' + amostras(DADO_NUMS, r.num, "data-dnum", "Cor dos números") + '</div><label class="dado-livre">Outra cor <input type="color" id="dadoNum" value="' + r.num + '"></label></div></div>' +
    '<p id="dadoAviso" class="tok-aviso" role="status">' + esc(dadoAvisoHTML(r)) + "</p>" +
    '<h2>Foto (opcional)</h2><p class="mdica">A foto vira a textura do dado (JPG, PNG, WebP ou GIF, reduzida para no máximo 512 px e ~150 KB). O número fica por cima, com contorno.</p>' +
    '<p class="pj-botoes"><input type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="vh" id="dadoImg"><label class="btn" for="dadoImg">' + (r.img ? "Trocar foto" : "Escolher foto") + "</label>" +
    (r.img ? '<button type="button" id="dadoImgDel">Remover foto</button>' : "") + "</p>" +
    '<p class="pj-botoes"><button type="button" class="primary" id="dadoSalvar">Salvar aparência</button><button type="button" id="dadoPadrao">Voltar ao padrão</button></p>';
}

/* Prévia ao vivo: refaz só os dados e o aviso (sem redesenhar a tela, para o seletor de cor não perder o foco). */
function dadoAtualizarPrevia() {
  var r = dadoRascunho(), p = document.getElementById("dadoPrevs"), a = document.getElementById("dadoAviso");
  if (p) p.innerHTML = dadoPreviaHTML(r);
  if (a) a.textContent = dadoAvisoHTML(r);
  ["dadoCores", "dadoNums"].forEach(function (id) {
    var box = document.getElementById(id);
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) {
      var on = (b.getAttribute("data-dcor") || b.getAttribute("data-dnum")) === (id === "dadoCores" ? r.cor : r.num);
      b.classList.toggle("sel", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
  var c1 = document.getElementById("dadoCor"), c2 = document.getElementById("dadoNum");
  if (c1 && c1.value !== r.cor) c1.value = r.cor;
  if (c2 && c2.value !== r.num) c2.value = r.num;
}

/* "Rolar de teste": gira e troca os números só aqui no navegador (não chama o servidor e não gera evento). */
function dadoRolarTeste() {
  var figs = document.querySelectorAll("#dadoPrevs .dado-prev"), t0 = Date.now(), reduz = semMovimento();
  if (dadoTesteTimer) clearInterval(dadoTesteTimer);
  var alvo = [];
  Array.prototype.forEach.call(figs, function (f, i) { alvo.push(1 + Math.floor(Math.random() * DADOS[i])); if (!reduz) f.classList.add("rolando"); });
  dadoTesteTimer = setInterval(function () {
    var dec = Date.now() - t0, fim = dec >= DADO_ROL_MS;
    Array.prototype.forEach.call(figs, function (f, i) {
      var n = f.querySelector(".dado-num");
      if (n) n.textContent = String(fim ? alvo[i] : 1 + Math.floor(Math.random() * DADOS[i]));
      if (fim) f.classList.remove("rolando");
    });
    if (fim) { clearInterval(dadoTesteTimer); dadoTesteTimer = null; }
  }, 90);
}

function enviarFotoDado(input) {
  var f = input.files && input.files[0];
  if (!f) return;
  dadoMsgView = "Enviando a foto…";
  renderizar();
  reduzirImagem(f, 512, 150000, function (erro, url) {
    if (erro) { dadoMsgView = erro; renderizar(); return; }
    gravar("perfil_dado_img", { dados: url }).then(function (r) {
      if (r) {
        var d = dadoSalvo();
        PUB.jogador.dado = { cor: d.cor, num: d.num, img: r.id };
        dadoRascunho().img = r.id;
      }
      dadoMsgView = r ? "Foto salva." : "Não foi possível salvar a foto. Tente de novo.";
      renderizar();
    });
  });
}

function cliqueMeusDados(b) {
  if (b.dataset.dcor) { dadoRascunho().cor = corHexOu(b.dataset.dcor, "#2a6fc9"); dadoAtualizarPrevia(); return true; }
  if (b.dataset.dnum) { dadoRascunho().num = corHexOu(b.dataset.dnum, "#ffffff"); dadoAtualizarPrevia(); return true; }
  if (b.id === "dadoTeste") { dadoRolarTeste(); return true; }
  if (b.id === "dadoPadrao") { var r = dadoRascunho(); r.cor = "#2a6fc9"; r.num = "#ffffff"; dadoAtualizarPrevia(); return true; }
  if (b.id === "dadoSalvar" && PUB.jogador) {
    var d = dadoRascunho();
    gravar("perfil_dado", { cor: d.cor, num: d.num }).then(function (r) {
      if (r) PUB.jogador.dado = { cor: d.cor, num: d.num, img: d.img || null };
      dadoMsgView = r ? "Aparência salva." : "Não foi possível salvar. Tente de novo.";
      var m = document.getElementById("dadoMsg");
      if (m) m.textContent = dadoMsgView;
    });
    return true;
  }
  if (b.id === "dadoImgDel" && PUB.jogador) {
    gravar("perfil_dado_img_remover", {}).then(function (r) {
      if (r) { var d = dadoSalvo(); PUB.jogador.dado = { cor: d.cor, num: d.num, img: null }; dadoRascunho().img = null; dadoMsgView = "Foto removida."; renderizar(); }
    });
    return true;
  }
  return false;
}

/* ============================ ROTEAMENTO ============================ */

var VIEWS = [
  ["inicio", "Início", "casa"], ["perfil", "Perfil", "grupo"], ["meu-grimorio", "Meu grimório", "livro"], ["inventario", "Inventário", "mochila"], ["meus-dados", "Meus dados", "dado"], ["acao", "Ação", "espada"], ["regras", "Regras", "prancheta"], ["niveis", "Níveis", "cima"],
  ["vilarejos", "Vilarejos", "pino"], ["mapa", "Mapa", "bussola"]
];
var VIEWFN = {
  "inicio": viewInicioJogador, "perfil": viewPerfil, "meu-grimorio": viewMeuGrimorio, "inventario": viewInventario, "meus-dados": viewMeusDados, "acao": viewAcaoJogador, "regras": viewRegras, "niveis": viewNiveis, "vilarejos": viewVilarejos, "mapa": viewMapa
};
function listaViews() { return MESTRE ? MESTRE.views : VIEWS; }

function rotaAtual() {
  var r = (location.hash || "").replace(/^#/, "");
  return listaViews().some(function (v) { return v[0] === r; }) ? r : "inicio";
}

/* Menu em grupos. Cada item é o id de uma aba, ou um grupo ({ g: nome, i: ids }) que abre uma lista. */
var NAV_JOGADOR = ["inicio", "perfil", "meu-grimorio", "inventario", "meus-dados", "acao", { g: "Guia", i: ["regras", "niveis", "vilarejos", "mapa"] }];
function navAtual() { return MESTRE ? MESTRE.nav : NAV_JOGADOR; }
function viewInfo(id) { var r = null; listaViews().forEach(function (v) { if (v[0] === id) r = v; }); return r; }
function linkNav(id, atual) {
  var v = viewInfo(id);
  var aviso = id === "perfil" && !MESTRE && perfilSujo() ? ' <span class="pt" title="Alterações não salvas no Perfil" aria-label="Alterações não salvas">●</span>' : "";
  return v ? '<a href="#' + id + '"' + (id === atual ? ' aria-current="page"' : "") + ">" + ic(v[2]) + v[1] + aviso + contadorNav(id) + "</a>" : "";
}
/* Contador de pendências no menu (só o mestre tem: MESTRE.pendencias(id) devolve quantas coisas aguardam por ele). */
function pendNav(id) { return MESTRE && MESTRE.pendencias ? MESTRE.pendencias(id) : 0; }
function contadorNav(id) {
  var n = pendNav(id);
  return n ? ' <span class="cont-nav" title="' + n + ' aguardando sua aprovação" aria-label="' + n + ' aguardando aprovação">' + n + "</span>" : "";
}

function fecharMenus(tudo) {
  document.querySelectorAll("#nav .submenu").forEach(function (m) { m.hidden = true; });
  document.querySelectorAll("#nav .grupo-btn").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
  if (tudo) {
    var h = document.querySelector("header.top"), mb = document.getElementById("menuBtn");
    if (h) h.classList.remove("menu-aberto");
    if (mb) mb.setAttribute("aria-expanded", "false");
  }
}

function montarNav(atual) {
  document.getElementById("nav").innerHTML = USUARIO ? navAtual().map(function (n, k) {
    if (typeof n === "string") return "<li>" + linkNav(n, atual) + "</li>";
    return '<li class="grupo' + (n.i.indexOf(atual) !== -1 ? " ativo" : "") + '"><button type="button" class="grupo-btn" aria-haspopup="true" aria-expanded="false" data-grupo="' + k + '">' + n.g + (function () { var s = 0; n.i.forEach(function (id) { s += pendNav(id); }); return s ? ' <span class="cont-nav" aria-label="' + s + ' aguardando aprovação">' + s + "</span>" : ""; })() + ' <span aria-hidden="true">▾</span></button>' +
      '<ul class="submenu" hidden>' + n.i.map(function (id) { return "<li>" + linkNav(id, atual) + "</li>"; }).join("") + "</ul></li>";
  }).join("") : "";
  document.getElementById("menuBtn").hidden = !USUARIO;
  fecharMenus(true);
}

/* Com a imersão ou o combate ativos, a aba Ação usa a largura toda e o card de combate desce para baixo do mapa. */
function imersivoAtivo() {
  if (!USUARIO || rotaAtual() !== "acao") return false;
  if (MESTRE) return !!(acaoEst().ativo || CAMPO.combate);
  return !!(acaoPub && acaoPub.ativo);
}
function marcarImersivo() { app.classList.toggle("imersivo", imersivoAtivo()); }

function renderizar() {
  montarTopo();
  if (!USUARIO) {
    marcarImersivo();
    montarNav("");
    app.innerHTML = viewConta();
    document.title = (modoConta === "registrar" ? "Criar conta" : "Entrar") + " | Grimório do Mestre";
    return;
  }
  var r = rotaAtual();
  montarNav(r);
  if (MESTRE) MESTRE.antes(r);
  app.innerHTML = VIEWFN[r]();
  if (MESTRE) MESTRE.depois(r);
  if (r === "mapa") desenharMapa();
  marcarImersivo();
  if (r === "acao" && !MESTRE) { desenharAcaoJogador(); iniciarAcao(); }
  if (r !== "acao" && acaoRodando) pararAcao();
  document.title = (listaViews().filter(function (v) { return v[0] === r; })[0][1]) + " | Grimório do Mestre";
}

window.addEventListener("hashchange", function () { renderizar(); window.scrollTo(0, 0); });

/* ============================ EVENTOS ============================ */

app.addEventListener("change", function (e) {
  if (qChange(e.target)) return;
  if (invChange(e.target)) return;
  if (MESTRE) { MESTRE.change(e.target); return; }
  if (/^aprimFeitico\d+$/.test(e.target.id || "")) { atualizarTiposAprim(e.target.id.slice(12)); return; }
  if (e.target.id === "perfilImg") enviarRetrato(e.target);
  else if (e.target.id === "dadoImg") enviarFotoDado(e.target);
  else if (e.target.dataset && e.target.dataset.pf) editarPerfil(e.target);
  else if (e.target.dataset && e.target.dataset.per && PUB.jogador && PUB.jogador.atrTravado && !salvandoPer) {
    if (!perRasc) perRasc = perCopia(PUB.jogador);
    perRasc[e.target.dataset.per] = e.target.checked ? 1 : 0;
    perMsg = "";
    renderizar();
  }
});

app.addEventListener("input", function (e) {
  if (invInput(e.target)) return;
  if (MESTRE) { MESTRE.input(e.target); return; }
  if (e.target.id === "dadoCor" || e.target.id === "dadoNum") {
    /* Só passa se for #rrggbb (o seletor de cor do navegador já garante, mas confere). */
    var rd = dadoRascunho(), v = corHexOu(e.target.value, null);
    if (v) { if (e.target.id === "dadoCor") rd.cor = v; else rd.num = v; dadoAtualizarPrevia(); }
    return;
  }
  if (e.target.dataset && e.target.dataset.pf) editarPerfil(e.target);
});

app.addEventListener("submit", function (e) {
  if (e.target.id === "formConta") { e.preventDefault(); enviarConta(e.target); }
});

app.addEventListener("click", function (e) {
  var mk = e.target.closest ? e.target.closest(".marker") : null;
  if (mk && mk.dataset && mk.dataset.id) { selecionarLocal(mk.dataset.id); return; }
  var b = e.target.closest("button");
  if (!b) return;
  if (qClick(b)) return;
  if (invClick(b)) return;
  if (b.dataset.aprimpedir && !MESTRE && pedirAprimoramentoJogador(b)) return;
  if (b.id === "irEntrar" || b.id === "irRegistrar") { modoConta = b.id === "irRegistrar" ? "registrar" : "entrar"; contaMsg = ""; renderizar(); return; }
  if (b.id === "tentarDeNovo") { carregar(); return; }
  if (!MESTRE && cliqueMeusDados(b)) return;
  if (b.dataset.zoom) { zoomBotao(b.dataset.zoom); return; }
  if (b.dataset.dadoMenos) { escolherDado(parseInt(b.dataset.dadoMenos, 10), -1); return; }
  if (b.dataset.dado) { escolherDado(parseInt(b.dataset.dado, 10)); return; }
  if (b.hasAttribute("data-dados-limpar")) { dadoOp("escolher_dado", { delta: 0 }); return; }
  if (b.hasAttribute("data-dados-rolar")) { rolarDado(); return; }
  if (b.hasAttribute("data-dados-fechar")) { dadosAberto = false; atualizarDados(); return; }
  if (b.dataset.virar && !MESTRE) { virarJogador(b.dataset.virar); return; }
  if (b.dataset.ficha !== undefined && !MESTRE) { if (acaoPub && b.dataset.ficha === acaoPub.eu) abrirFicha(); else abrirCardTok(b.dataset.ficha); return; }
  if (b.hasAttribute("data-cardfechar")) { fecharCardTok(); return; }
  if (b.id === "iniRolar") { b.disabled = true; acaoOpJogador("ini", { rolar: true }); return; }
  if (b.id === "iniDigitar") {
    var vi = parseInt((document.getElementById("iniValor") || {}).value, 10);
    if (isNaN(vi)) { acaoMsg = "Digite o valor total da sua iniciativa (d20 + Destreza)."; acaoAtualizarUI(false); return; }
    b.disabled = true;
    acaoOpJogador("ini", { valor: vi });
    return;
  }
  if (b.id === "fimTurno") { b.disabled = true; acaoOpJogador("fim_turno"); return; }
  if (b.dataset.atrStep && PUB.jogador && !PUB.jogador.atrTravado) {
    var k = b.dataset.atrStep, d = parseInt(b.dataset.d, 10), soma = atrRasc.poder + atrRasc.destreza + atrRasc.inteligencia;
    var novo = atrRasc[k] + d;
    if (novo >= 0 && novo <= 3 && soma + d <= 5) atrRasc[k] = novo;
    renderizar();
    return;
  }
  if (b.id === "perfilSalvarPer") { salvarPericias(); return; }
  if (b.id === "perfilDescartarPer") { perRasc = PUB.jogador ? perCopia(PUB.jogador) : null; perMsg = ""; renderizar(); return; }
  if (b.dataset.bonusStep && PUB.jogador && PUB.jogador.atrTravado && !salvandoBonus) {
    /* O toque muda só o rascunho (a tela atualiza na hora). Nada é enviado até apertar "Salvar atributos". */
    rascunhos();
    var chaveBonus = b.dataset.bonusStep, minimo = atrBonus(PUB.jogador, chaveBonus);
    bonusRasc[chaveBonus] = Math.max(minimo, Math.min(10, bonusRasc[chaveBonus] + parseInt(b.dataset.d, 10)));
    bonusMsg = "";
    renderizar();
    return;
  }
  if (b.id === "criarPersonagem") { criarPersonagem(); return; }
  if (b.id === "perfilSalvarBonus") { salvarBonus(); return; }
  if (b.id === "perfilDescartarBonus") { descartarBonus(); return; }
  if (b.id === "perfilSalvarInfo") { salvarInfo(); return; }
  if (b.id === "perfilDescartarInfo") { descartarInfo(); return; }
  if (b.id === "perfilSalvarAtr" && PUB.jogador && !PUB.jogador.atrTravado) {
    var copia = { poder: atrRasc.poder, destreza: atrRasc.destreza, inteligencia: atrRasc.inteligencia };
    if (copia.poder + copia.destreza + copia.inteligencia !== 5) return;
    if (!window.confirm("Salvar estes atributos?\n\nPoder " + sinal(copia.poder) + ", Destreza " + sinal(copia.destreza) + ", Inteligência " + sinal(copia.inteligencia) + "\n\nDepois de salvar, a base fica travada e só o mestre pode mudar.")) return;
    b.disabled = true;
    gravar("perfil_atributos", { atr: copia }).then(function (r) {
      if (r) { PUB.jogador.atr = copia; PUB.jogador.atrTravado = true; perfilMsg = "Atributos salvos. A base agora está travada."; }
      else perfilMsg = "Não foi possível salvar os atributos. Veja o aviso no topo da página.";
      renderizar();
    });
    return;
  }
  if (b.id === "perfilImgDel" && PUB.jogador) {
    gravar("perfil_img_remover", {}).then(function (r) { if (r) { PUB.jogador.img = null; perfilMsg = "Retrato removido."; renderizar(); } });
    return;
  }
  if (MESTRE && MESTRE.click(b)) return;
  if (b.dataset.mtipo) {
    filtroMapa = b.dataset.mtipo;
    document.querySelectorAll("#fMapa .chip").forEach(function (c) { c.setAttribute("aria-pressed", String(c.dataset.mtipo === filtroMapa)); });
    desenharMapa();
  }
});

app.addEventListener("keydown", function (e) {
  if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("marker")) {
    e.preventDefault();
    selecionarLocal(e.target.dataset.id);
  }
});

document.getElementById("nav").addEventListener("click", function (e) {
  var b = e.target.closest ? e.target.closest(".grupo-btn") : null;
  if (b) {
    var abrir = b.getAttribute("aria-expanded") !== "true";
    fecharMenus();
    if (abrir) { b.setAttribute("aria-expanded", "true"); if (b.nextElementSibling) b.nextElementSibling.hidden = false; }
    return;
  }
  if (e.target.closest && e.target.closest("a")) fecharMenus(true);
});
document.getElementById("menuBtn").addEventListener("click", function () {
  var h = document.querySelector("header.top");
  if (!h) return;
  var aberto = h.classList.toggle("menu-aberto");
  document.getElementById("menuBtn").setAttribute("aria-expanded", String(aberto));
});
document.addEventListener("click", function (e) {
  if (!e.target.closest || !e.target.closest("#nav, #menuBtn")) fecharMenus();
});
document.addEventListener("keydown", function (e) { if (e.key === "Escape") fecharMenus(); });

document.getElementById("conta").addEventListener("click", function (e) {
  if (!e.target.closest || !e.target.closest("#sairBtn")) return;
  api("sair", {}).then(function () { location.hash = ""; location.reload(); }, function () { location.reload(); });
});

document.getElementById("themeBtn").addEventListener("click", function () {
  var root = document.documentElement;
  var escuro = root.getAttribute("data-theme") === "dark" ||
    (!root.getAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);
  root.setAttribute("data-theme", escuro ? "light" : "dark");
});

/* ============================ SOM DA SESSÃO ============================ */
var somV = -1, somEstado = null, somRelogio = 0, somMedida = Infinity, somTimer = null;
var somLiberado = false, somErro = "", somAberto = false, somEfeitoN = -1;
var somPares = {}, somDadosPool = {}, somDadosIndice = {};
var somPainelEl = null;
var somLocal = { mudo: false, mus: 60, amb: 60, fx: 80 };
function somLerLocal() {
  try {
    somLocal.mudo = localStorage.getItem("grimoria_som_mudo") === "1";
    [["mus", 60], ["amb", 60], ["fx", 80]].forEach(function (p) {
      var n = Number(localStorage.getItem("grimoria_som_" + p[0]));
      if (localStorage.getItem("grimoria_som_" + p[0]) !== null && Number.isFinite(n)) somLocal[p[0]] = Math.max(0, Math.min(100, n));
    });
  } catch (e) { /* armazenamento opcional */ }
}
function somGuardarLocal(k, v) {
  somLocal[k] = v;
  try { localStorage.setItem("grimoria_som_" + (k === "mudo" ? "mudo" : k), k === "mudo" ? (v ? "1" : "0") : String(v)); } catch (e) { /* opcional */ }
  somVolumeAplicar();
  if (k === "mudo") somPainelAtualizar();
}
/* iPhone: audio.volume é somente leitura. Lá o áudio passa por um GainNode (Web Audio), que aceita volume de verdade. */
var somCtx = null, somGanhoModo = null;
function somLigarGanho(a) {
  if (somGanhoModo === null) {
    var AC = window.AudioContext || window.webkitAudioContext, t = new Audio();
    try { t.volume = 0.5; } catch (e) { /* ignora */ }
    /* No iPhone/iPad o teste do volume num áudio vazio engana; por isso a plataforma decide (iPad novo se apresenta como Mac com toque). */
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    somGanhoModo = !!AC && (ios || Math.abs(t.volume - 0.5) > 0.01);
  }
  if (!somGanhoModo) return;
  try {
    if (!somCtx) somCtx = new (window.AudioContext || window.webkitAudioContext)();
    var src = somCtx.createMediaElementSource(a), g = somCtx.createGain();
    src.connect(g); g.connect(somCtx.destination); a._gain = g; somCtxEstado();
  } catch (e) { a._gain = null; }
}
function somVol(a, v) { if (a._gain) a._gain.gain.value = v; else a.volume = v; }
function somVolAtual(a) { return a._gain ? a._gain.gain.value : Number(a.volume); }
function somCtxEstado() { if (somCtx && !somCtx._obs) { somCtx._obs = true; somCtx.onstatechange = function () { somPainelAtualizar(); }; } }
function somRetomarCtx() { somCtxEstado(); if (somCtx && somCtx.state !== "running") { try { somCtx.resume(); } catch (e) { /* ignora */ } } }
['pointerdown', 'touchend', 'click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, somRetomarCtx, { passive: true }); });
function somAudio(src) {
  var a = src ? new Audio(src) : new Audio(); a.preload = "auto"; somLigarGanho(a);
  a.onerror = function () { somErro = "Um arquivo de som não carregou."; somPainelAtualizar(); };
  return a;
}
function somTocarAudio(a) { var p = a.play(); if (p && p.catch) p.catch(function () {
  if (a.error) { somErro = "Um arquivo de som não carregou."; a.pause(); }
  else somLiberado = false;
  somPainelAtualizar();
}); }
function somRampa(a, destino, dur, fim) {
  if (!a) return;
  clearInterval(a._somRampa);
  var inicio = somVolAtual(a), t0 = Date.now();
  a._somRampa = setInterval(function () {
    var f = Math.min(1, (Date.now() - t0) / dur);
    var v = Math.max(0, Math.min(1, inicio + (destino - inicio) * f));
    try { somVol(a, v); if (a._gain) a.muted = false; else if (Math.abs(a.volume - v) > .02) a.muted = destino === 0; else a.muted = false; }
    catch (e) { a.muted = destino === 0; }
    if (f >= 1) { clearInterval(a._somRampa); a._somRampa = null; if (fim) fim(); }
  }, 50);
}
function somVolume(camada) {
  var k = camada === "musica" ? "mus" : "amb", t = somEstado && somEstado[camada];
  return somLocal.mudo ? 0 : (somLocal[k] / 100) * ((t && t.vol != null ? t.vol : 70) / 100);
}
function somVolumeAplicar() {
  ["musica", "ambiente"].forEach(function (c) {
    var p = somPares[c]; if (!p) return;
    p.audios.forEach(function (a, i) { if (i === p.ativo && !a.paused) somRampa(a, somVolume(c), 300); });
  });
}
function somPosicao(t) {
  if (!t || !t.dur) return 0;
  if (t.estado === "pausado") return (t.pos_pausa_ms || 0) / 1000;
  if (t.loop === false) return Math.max(0, Math.min(t.dur, (Date.now() + somRelogio - t.inicio_ms) / 1000));
  return (((Date.now() + somRelogio - t.inicio_ms) / 1000) % t.dur + t.dur) % t.dur;
}
function somPar(c) {
  if (somPares[c]) return somPares[c];
  var p = { id: null, arquivo: null, estado: null, ativo: 0, audios: [somAudio(""), somAudio("")], ultimaCorrecao: 0, cruzando: false };
  somPares[c] = p; return p;
}
function somParar(c) {
  var p = somPar(c);
  p.audios.forEach(function (a) { somRampa(a, 0, 1500, function () { a.pause(); }); });
  p.id = null; p.arquivo = null; p.estado = null; p.cruzando = false;
}
function somAplicarCamada(c) {
  var t = somEstado && somEstado[c], p = somPar(c);
  if (!t || !t.id) { if (p.id) somParar(c); return; }
  if (!somLiberado) return;
  var alvo = somVolume(c), a = p.audios[p.ativo];
  if (p.id !== t.id || p.arquivo !== t.arquivo) {
    p.audios.forEach(function (old) { somRampa(old, 0, 1500, function () { old.pause(); }); });
    p.ativo = 1 - p.ativo; a = p.audios[p.ativo];
    a.src = t.arquivo; a.loop = t.dur < 6 && t.loop !== false; a.currentTime = Math.max(0, Math.min(t.dur - 0.05, somPosicao(t)));
    somVol(a, 0); p.id = t.id; p.arquivo = t.arquivo; p.cruzando = false;
    if (t.estado === "tocando" && !(t.loop === false && somPosicao(t) >= t.dur - 0.05)) { somTocarAudio(a); somRampa(a, alvo, 1500); }
  } else if (p.estado !== t.estado) {
    if (t.estado === "pausado") p.audios.forEach(function (x) { somRampa(x, 0, 400, function () { x.pause(); }); });
    else if (!(t.loop === false && somPosicao(t) >= t.dur - 0.05)) { a.currentTime = Math.min(somPosicao(t), t.dur - 0.05); somVol(a, 0); somTocarAudio(a); somRampa(a, alvo, 400); }
  } else if (t.estado === "tocando" && t.loop !== false && !a.paused && Date.now() - p.ultimaCorrecao > 30000) {
    var esperado = somPosicao(t), dif = Math.abs(a.currentTime - esperado);
    if (Math.min(dif, t.dur - dif) > 1.5) { somRampa(a, 0, 250, function () { a.currentTime = esperado; somRampa(a, alvo, 250); }); p.ultimaCorrecao = Date.now(); }
  }
  p.estado = t.estado;
}
function somLoopar(c) {
  var p = somPares[c], t = somEstado && somEstado[c];
  if (!p || !t || t.estado !== "tocando" || t.loop === false || !somLiberado || t.dur < 6 || p.cruzando) return;
  var a = p.audios[p.ativo], resto = t.dur - a.currentTime;
  if (a.paused) {
    if (!a.error) { a.currentTime = somPosicao(t); somTocarAudio(a); somRampa(a, somVolume(c), 300); }
    return;
  }
  if (resto > 1.8 || resto < 0) return;
  var outro = p.audios[1 - p.ativo]; p.cruzando = true;
  outro.src = t.arquivo; outro.currentTime = 0; somVol(outro, 0);
  somTocarAudio(outro); somRampa(a, 0, Math.max(100, resto * 1000), function () { a.pause(); });
  somRampa(outro, somVolume(c), Math.max(100, resto * 1000), function () { p.ativo = 1 - p.ativo; p.cruzando = false; });
}
function somEfeito(src, vol) {
  if (!somLiberado || somLocal.mudo || !somLocal.fx || !src) return;
  var a = somAudio(src); somVol(a, Math.min(1, vol * somLocal.fx / 100)); somTocarAudio(a);
}
function somAplicar(s) {
  somEstado = s;
  somAplicarCamada("musica"); somAplicarCamada("ambiente");
  if (s.efeito && s.efeito.n !== somEfeitoN) {
    if (Math.abs(Date.now() + somRelogio - s.efeito.t_ms) < 5000) somEfeito(s.efeito.arquivo, (s.efeito_vol == null ? 80 : s.efeito_vol) / 100);
    somEfeitoN = s.efeito.n;
  }
  somPainelAtualizar();
  if (MESTRE && typeof somAtualizarView === "function") somAtualizarView();
}
function somSondar() {
  if (!USUARIO) return;
  clearTimeout(somTimer);
  var t0 = Date.now();
  api("som", undefined, somV >= 0 ? "&v=" + somV : "").then(function (r) {
    var rtt = Date.now() - t0;
    if (rtt <= somMedida + 100) { somMedida = Math.min(somMedida, rtt); somRelogio = r.agora_ms - (t0 + rtt / 2); }
    if (!r.igual) { somV = r.v; somAplicar(r); }
  }, function () { somErro = "Sem conexão com o som. Tentando novamente."; somPainelAtualizar(); }).then(function () {
    somTimer = setTimeout(somSondar, document.hidden ? 15000 : 4000);
  });
}
function somDesbloquear() {
  if (!USUARIO || somLiberado) return;
  var a = somAudio("sons/silencio.mp3"); somVol(a, 0);
  var p = a.play();
  if (p && p.then) p.then(function () { somLiberado = true; somErro = ""; if (somEstado) somAplicar(somEstado); somSondar(); }, function () { somPainelAtualizar(); });
}
function somIcone() {
  var tocando = somEstado && ["musica", "ambiente"].some(function (c) { return somEstado[c] && somEstado[c].estado === "tocando"; });
  return somLocal.mudo ? "🔇" : !somLiberado && tocando ? "🔈" : "🔊";
}
function somPainelAtualizar() {
  var b = document.getElementById("somBtn"), p = document.getElementById("somPainel") || somPainelEl;
  if (p) somPainelEl = p; /* a view do mapa pode ser redesenhada com o painel dentro: a referência o recupera */
  /* Em tela cheia só o que está dentro da caixa do mapa aparece (e recebe toques): leva o painel para lá. */
  if (p) {
    var cx = caixaTab();
    if (cx && emTelaCheia(cx)) { if (p.parentNode !== cx) cx.appendChild(p); p.classList.add("em-cheia"); }
    else { if (p.parentNode !== document.body) document.body.insertBefore(p, document.getElementById("app")); p.classList.remove("em-cheia"); }
  }
  if (b) { b.textContent = somIcone(); b.setAttribute("aria-label", "Controle de som: " + (somLocal.mudo ? "mudo" : !somLiberado ? "aguardando toque" : "ligado")); }
  var dica = document.getElementById("somDica");
  if (dica) dica.hidden = !USUARIO || somLiberado || somLocal.mudo || !(somEstado && ["musica", "ambiente"].some(function (c) { return somEstado[c] && somEstado[c].estado === "tocando"; }));
  document.querySelectorAll(".som-abrir").forEach(function (x) { x.textContent = somIcone(); });
  if (p) {
    p.hidden = !somAberto || !USUARIO;
    p.innerHTML = '<label><input type="checkbox" id="somMudo"' + (somLocal.mudo ? " checked" : "") + '> Mudo</label>' +
      [["mus", "Música"], ["amb", "Ambiente"], ["fx", "Efeitos e dados"]].map(function (x) { return '<label>' + x[1] + ' <output>' + somLocal[x[0]] + '%</output><input type="range" min="0" max="100" data-somlocal="' + x[0] + '" value="' + somLocal[x[0]] + '"></label>'; }).join("") +
      (!somLiberado && somEstado && (somEstado.musica || somEstado.ambiente) ? '<p>Toque para ligar o som.</p>' : "") + '<p class="som-diag">Áudio: ' + (somGanhoModo ? 'Web Audio (' + (somCtx ? somCtx.state : 'sem contexto') + ')' : 'direto') + ' · build som6</p>' + (somErro ? '<p role="status">' + esc(somErro) + '</p>' : "");
  }
}
function somIniciar() {
  if (!USUARIO) { clearTimeout(somTimer); somV = -1; somEstado = null; somPainelAtualizar(); return; }
  if (somV >= 0) return;
  somLerLocal(); somPainelAtualizar(); somSondar();
}
function somDado(tipo, qtd, atraso) {
  if (!somLiberado || somLocal.mudo || !somLocal.fx) return;
  var arquivos = { escolher: ["d01", "d06"], rolar: ["d02", "d07", "d08"], pousar: ["d03", "d09", "d10"], critico: ["d04"], falha: ["d05"] }[tipo];
  if (!arquivos) return;
  if (!somDadosPool[tipo]) somDadosPool[tipo] = [0, 1, 2, 3].map(function (i) { return somAudio("sons/dado/" + arquivos[i % arquivos.length] + ".mp3?v=mesa3"); });
  qtd = Math.min(qtd || 1, tipo === "pousar" ? 4 : 3);
  for (var i = 0; i < qtd; i++) (function (j) {
    setTimeout(function () {
      if (!somLiberado || somLocal.mudo) return;
      var k = somDadosIndice[tipo] = ((somDadosIndice[tipo] || 0) + 1) % 4, a = somDadosPool[tipo][k];
      a.pause(); a.currentTime = 0; somVol(a, somLocal.fx / 100);
      a.playbackRate = tipo === "rolar" ? 0.95 + Math.random() * 0.1 : 1;
      somTocarAudio(a);
    }, (atraso || 0) + j * (tipo === "rolar" ? 80 : 50));
  })(i);
}
document.addEventListener("pointerdown", somDesbloquear, { passive: true });
document.addEventListener("keydown", somDesbloquear);
document.addEventListener("visibilitychange", function () { if (USUARIO && !document.hidden) somSondar(); });
setInterval(function () { somLoopar("musica"); somLoopar("ambiente"); }, 250);
document.addEventListener("click", function (e) {
  if (e.target.closest && e.target.closest("#somBtn, .som-abrir")) { somAberto = !somAberto; somPainelAtualizar(); }
  else if (somAberto && !e.target.closest("#somPainel")) { somAberto = false; somPainelAtualizar(); }
});
document.addEventListener("input", function (e) { if (e.target.dataset && e.target.dataset.somlocal) {
  var k = e.target.dataset.somlocal; somGuardarLocal(k, Number(e.target.value));
  var o = e.target.parentNode.querySelector("output"); if (o) o.textContent = e.target.value + "%";
} });
document.addEventListener("change", function (e) { if (e.target.id === "somMudo") somGuardarLocal("mudo", e.target.checked); });

carregar();
