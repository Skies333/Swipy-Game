/*
 * Regras de cada modo. Um jogo tem sempre a mesma forma:
 *   carta            a carta que está na mesa
 *   segue(direcao)   passa à seguinte ('esquerda' ou 'direita')
 *   recua()          volta à anterior, nos modos que deixam
 * A carta é um objeto simples; quem a desenha é o app.js.
 */

class JogoDeCartas {
  constructor(jogadores) {
    this.jogadores = baralha(jogadores);
    this.vez = 0;
    this.montes = {};
    this.historico = [];
    this.carta = this.cria();
  }
  monte(nome) {
    this.montes[nome] ??= new Monte(CARTAS[nome]);
    return this.montes[nome].tira();
  }
  proximoJogador(lista = this.jogadores) {
    return lista[this.vez++ % lista.length];
  }
  segue(direcao) {
    this.historico.push(this.carta);
    this.carta = this.cria(direcao);
  }
  recua() {
    if (this.historico.length) this.carta = this.historico.pop();
  }
}

/* Fábricas de cartas, usadas pelos modos e pelo Mix. */
const fabrica = {
  nunca: (j) => ({ figura: 'drinking', cor: 'roxo', texto: j.monte('nunca') }),
  beber: (j) => ({ titulo: 'Quem bebe', figura: 'drinking', cor: 'rosa', texto: j.monte('beber') }),
  pergunta: (j, quem = j.proximoJogador()) => ({ figura: 'challenges', cor: 'roxo', quem, texto: j.monte('perguntas') }),
  desafio: (j, quem) => ({ figura: 'challenges', cor: 'rosa', quem, texto: j.monte('desafios') }),
  provavel(j, pesos = { Normal: 70, Medio: 10, Picante: 20 }) {
    const nivel = comPeso(pesos);
    return { figura: 'mostlikely', cor: { Normal: 'indigo', Medio: 'roxo', Picante: 'rosa' }[nivel], texto: j.monte('provavel' + nivel) };
  },
  redflag: (j) => ({ figura: 'redflags', cor: 'indigo', texto: j.monte('redFlags'), esquerda: 'Nem pensar', direita: 'Na boa' }),
  prefere(j, pessoal = 0.4, eu = aoAcaso(j.jogadores)) {
    const par = aoAcaso(j.jogadores.filter((x) => x.genero !== eu.genero));
    return par && Math.random() < pessoal
      ? { figura: 'prefere', cor: 'rosa', dupla: [eu, par], texto: preenche(j.monte('preferesPessoal'), eu, par) }
      : { figura: 'prefere', cor: 'dupla', opcoes: j.monte('preferes') };
  },
  picante(j, eu = j.proximoJogador()) {
    const par = aoAcaso(j.jogadores.filter((x) => x.genero !== eu.genero));
    return { figura: 'espiga', cor: 'rosa', dupla: [eu, par], texto: preenche(j.monte(eu.genero === 'H' ? 'picanteParaEle' : 'picanteParaEla'), eu, par) };
  },
  /* Mini-jogo em grupo: a carta chama 2 a 4 jogadores (às vezes a mesa toda) e dá-lhes um tempo. */
  minijogo(j, nivel = 3) {
    j.montes.mini ??= new Monte(CARTAS.minijogos);
    let carta = j.montes.mini.tira();
    for (let i = 0; i < 40 && carta[2] > nivel; i++) carta = j.montes.mini.tira();
    const [texto, tempo] = carta;
    const todos = j.jogadores.length <= 3 || Math.random() < 0.25;
    const equipa = todos ? [...j.jogadores] : baralha(j.jogadores).slice(0, 2 + Math.floor(Math.random() * Math.min(3, j.jogadores.length - 2)));
    return { tipo: 'minijogo', titulo: 'Mini-jogo', figura: 'mix', texto, tempo, equipa, fase: 'pronto' };
  },
  roleta: (j) => ({ tipo: 'roleta', titulo: 'Roleta', figura: 'mix', texto: j.monte('roleta'), volta: 0, escolhido: null }),
  ranking(j, quem = aoAcaso(j.jogadores)) {
    const candidatos = baralha(j.jogadores.filter((x) => x.genero !== quem.genero)).slice(0, 3);
    return { tipo: 'ranking', figura: 'ranking', cor: 'noite', quem, candidatos, escolhas: {} };
  },
};

const simples = (criar) => class extends JogoDeCartas { cria() { return criar(this); } };

class PerguntasDesafios extends JogoDeCartas {
  cria(direcao) {
    const antes = this.carta;
    if (direcao === 'esquerda' && antes.esquerda === 'Desafio') {
      return { ...fabrica.desafio(this, antes.quem), esquerda: 'Passo', direita: 'Feito' };
    }
    return { ...fabrica.pergunta(this), esquerda: 'Desafio', direita: 'Respondi' };
  }
}

/* Nível de picante do Mix, escolhido antes de começar:
   1 leve (sem perguntas íntimas), 2 atrevido, 3 picante (tudo). */
const NIVEIS_MIX = {
  1: { nome: 'Leve', texto: 'Para começar a noite ou com gente nova. Nada de perguntas íntimas.',
    pesos: { beber: 1, nunca: 1.2, provavel: 1, prefere: 1, redflag: 1 }, provavel: { Normal: 1 }, pessoal: 0 },
  2: { nome: 'Atrevido', texto: 'Perguntas mais ousadas e algumas escolhas entre jogadores, mas sem o Picante.',
    pesos: { beber: 1, nunca: 1, pergunta: 1, provavel: 1, prefere: 1, redflag: 0.8 }, provavel: { Normal: 70, Medio: 30 }, pessoal: 0.3, ranking: 0.35 },
  3: { nome: 'Picante', texto: 'Vale tudo: perguntas íntimas entre jogadores e F*ck, marry, kiss.',
    pesos: { beber: 0.8, nunca: 0.8, pergunta: 1, provavel: 1, prefere: 1, redflag: 0.6 }, provavel: { Normal: 30, Medio: 30, Picante: 40 }, pessoal: 0.6, ranking: 0.6, picante: 1.2 },
};

/* Mix: cada carta tem a vez de um jogador. Se "a noite aquece" estiver ligada,
   sobe um nível a cada 15 cartas, até ao Picante. */
class Mix extends JogoDeCartas {
  cria() {
    this.contadas = (this.contadas ?? -1) + 1;
    const antes = this.nivelAtual;
    const base = NIVEIS_MIX[estado.nivelMix] ? estado.nivelMix : 2;
    this.nivelAtual = estado.aquece ? Math.min(3, base + Math.floor(this.contadas / 15)) : base;
    if (antes && this.nivelAtual > antes) this.subiu = true;
    const n = NIVEIS_MIX[this.nivelAtual];
    const pesos = { ...n.pesos };
    if (!homemEMulher(this.jogadores)) {
      if (n.picante) pesos.picante = n.picante;
      if (n.ranking) pesos.ranking = n.ranking;
    }
    // Roleta: rara, e nunca antes de passarem 8 cartas desde a última
    const recentes = [this.carta, ...this.historico.slice(-7)];
    if (!recentes.some((c) => c?.tipo === 'roleta')) pesos.roleta = 0.5;
    if (!recentes.slice(0, 4).some((c) => c?.tipo === 'minijogo')) pesos.minijogo = 0.8;
    const tipo = comPeso(pesos);
    if (tipo === 'roleta') return fabrica.roleta(this);
    if (tipo === 'minijogo') return fabrica.minijogo(this, this.nivelAtual);
    const quem = this.proximoJogador();
    const carta = {
      provavel: () => fabrica.provavel(this, n.provavel),
      prefere: () => fabrica.prefere(this, n.pessoal, quem),
      pergunta: () => fabrica.pergunta(this, quem),
      picante: () => fabrica.picante(this, quem),
      ranking: () => fabrica.ranking(this, quem),
    }[tipo]?.() ?? fabrica[tipo](this);
    return carta.quem ? carta : { ...carta, quem };
  }
}

class Minas {
  constructor(jogadores) {
    this.jogadores = baralha(jogadores);
    this.reinicia();
  }
  reinicia() {
    const casas = baralha([...Array(10).fill(true), ...Array(15).fill(false)]);
    this.carta = { tipo: 'minas', casas: casas.map((bomba) => ({ bomba, aberta: false })) };
    this.vez = 0;
  }
  get quem() { return this.jogadores[this.vez % this.jogadores.length]; }
  get bombas() { return this.carta.casas.filter((c) => c.bomba && !c.aberta).length; }
  get acabou() { return this.bombas === 0; }
  /* Devolve a casa e quem a abriu, ou null se já estava aberta. */
  abre(i) {
    const casa = this.carta.casas[i];
    if (casa.aberta || this.acabou) return null;
    const quem = this.quem;
    casa.aberta = true;
    this.vez++;
    return { bomba: casa.bomba, quem };
  }
}

class MatchMe {
  constructor(jogadores) {
    this.jogadores = jogadores;
    this.reinicia();
  }
  reinicia() {
    this.votos = Object.fromEntries(this.jogadores.map((j) => [j.id, new Set()]));
    this.indice = 0;
    this.monte = new Monte(CARTAS.match);
    this.casais = [];
    this.volta = 0;
    this.ordem = null;
    this.passa();
  }
  passa() { this.carta = { tipo: 'passa', figura: 'matchme', quem: this.jogadores[this.indice], nota: 'O voto é secreto. Só tu podes ver.' }; }
  pronto() {
    const quem = this.carta.quem;
    this.carta = { tipo: 'voto', quem, candidatos: this.jogadores.filter((j) => j.genero !== quem.genero), votos: this.votos[quem.id] };
  }
  vota(id) {
    const votos = this.carta.votos;
    votos.has(id) ? votos.delete(id) : votos.add(id);
  }
  confirma() {
    if (++this.indice < this.jogadores.length) return this.passa();
    const [elas, eles] = ['M', 'H'].map((g) => this.jogadores.filter((j) => j.genero === g));
    this.casais = elas.flatMap((ela) =>
      eles.filter((ele) => this.votos[ela.id].has(ele.id) && this.votos[ele.id].has(ela.id)).map((ele) => ({ ela, ele })));
    this.carta = { tipo: 'casais', figura: 'matchme', casais: this.casais };
  }
  /* Depois dos votos joga toda a gente, à vez.
     Quem deu match também recebe cartas picantes com o seu par; os outros só perguntas normais. */
  segue() {
    if (!this.ordem) { this.ordem = baralha(this.jogadores); this.montes = {}; }
    const quem = this.ordem[this.volta++ % this.ordem.length];
    const pares = this.casais.filter(({ ela, ele }) => ela === quem || ele === quem);
    const tira = (nome) => (this.montes[nome] ??= new Monte(CARTAS[nome])).tira();
    const tipo = pares.length ? comPeso({ normal: 35, desafio: 40, picante: 25 }) : 'normal';
    if (tipo === 'normal') {
      this.carta = { figura: 'challenges', cor: 'roxo', quem, texto: tira('perguntas') };
      return;
    }
    const { ela, ele } = aoAcaso(pares);
    const par = quem === ela ? ele : ela;
    this.carta = tipo === 'desafio'
      ? { figura: 'matchme', cor: 'claro', dupla: [ela, ele], texto: this.monte.tira().replaceAll('{ela}', () => ela.nome).replaceAll('{ele}', () => ele.nome) }
      : { figura: 'espiga', cor: 'rosa', dupla: [quem, par], texto: preenche(tira(quem.genero === 'H' ? 'picanteParaEle' : 'picanteParaEla'), quem, par) };
  }
}

class Anonimo {
  constructor(jogadores) {
    this.jogadores = jogadores;
    this.reinicia();
  }
  reinicia() {
    this.indice = 0;
    this.escritas = [];
    this.passa();
  }
  passa() { this.carta = { tipo: 'passa', figura: 'desafioverdade', quem: this.jogadores[this.indice], nota: 'Ninguém vai saber o que escreveste.' }; }
  pronto() { this.carta = { tipo: 'escrita', quem: this.carta.quem, feitos: this.indice, total: this.jogadores.length }; }
  envia(desafio, verdade) {
    this.escritas.push({ nome: 'Desafio ou pergunta', cor: 'rosa', texto: desafio }, { nome: 'Verdade', cor: 'indigo', texto: verdade });
    if (++this.indice < this.jogadores.length) return this.passa();
    this.escritas = baralha(this.escritas);
    this.segue();
  }
  segue() {
    const carta = this.escritas.pop();
    this.carta = carta
      ? { ...carta, figura: 'desafioverdade', faltam: this.escritas.length }
      : { tipo: 'fim', figura: 'desafioverdade' };
  }
}

const JOGOS = {
  mix: Mix,
  drinking: simples((j) => fabrica[Math.random() < 0.6 ? 'nunca' : 'beber'](j)),
  challenges: PerguntasDesafios,
  mostlikely: simples(fabrica.provavel),
  redflags: simples(fabrica.redflag),
  prefere: simples(fabrica.prefere),
  espiga: simples(fabrica.picante),
  ranking: simples(fabrica.ranking),
  mines: Minas,
  matchme: MatchMe,
  desafioverdade: Anonimo,
};
