/*
 * Regras de cada modo. Um jogo tem sempre a mesma forma:
 *   carta            a carta que está na mesa
 *   segue(direcao)   passa à seguinte ('esquerda' ou 'direita')
 *   recua()          volta à anterior, nos modos que deixam
 * A carta é um objeto simples; quem a desenha é o app.js.
 */

class JogoDeCartas {
  constructor(jogadores, party) {
    this.party = party;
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
/* Tira de um monte uma carta [texto, nível] que não passe do nível atual. */
const tiraNivel = (j, nome, nivel) => {
  j.montes[nome] ??= new Monte(CARTAS[nome]);
  let carta = j.montes[nome].tira();
  for (let i = 0; i < 60 && (carta[1] ?? 1) > nivel; i++) carta = j.montes[nome].tira();
  return carta;
};

const fabrica = {
  nunca: (j) => ({ figura: 'drinking', cor: 'roxo', texto: j.monte('nunca') }),
  beber: (j) => ({ titulo: 'Quem bebe', figura: 'beber', cor: 'rosa', texto: j.monte('beber') }),
  pergunta: (j, quem = j.proximoJogador()) => ({ figura: 'challenges', cor: 'roxo', quem, texto: j.monte('perguntas') }),
  desafio: (j, quem) => ({ figura: 'challenges', cor: 'rosa', quem, texto: j.monte('desafios') }),
  provavel(j, pesos = { Normal: 70, Medio: 10, Picante: 20 }) {
    const nivel = comPeso(pesos);
    return { figura: 'mostlikely', cor: { Normal: 'indigo', Medio: 'roxo', Picante: 'rosa' }[nivel], texto: j.monte('provavel' + nivel) };
  },
  redflag: (j) => ({ figura: 'redflags', cor: 'indigo', texto: j.monte('redFlags') }),
  prefere(j, pessoal = 0.4, eu = aoAcaso(j.jogadores)) {
    // Se houve match no Swipy, a carta pessoal junta o par
    const par = j.parDe?.(eu) ?? aoAcaso(j.jogadores.filter((x) => x.genero !== eu.genero));
    return par && Math.random() < pessoal
      ? { figura: 'prefere', cor: 'rosa', dupla: [eu, par], texto: preenche(j.monte('preferesPessoal'), eu, par) }
      : { figura: 'prefere', cor: 'dupla', opcoes: j.monte('preferes') };
  },
  picante(j, eu = j.proximoJogador()) {
    const par = j.parDe?.(eu) ?? aoAcaso(j.jogadores.filter((x) => x.genero !== eu.genero));
    return { figura: 'espiga', cor: 'rosa', dupla: [eu, par], texto: preenche(j.monte(eu.genero === 'H' ? 'picanteParaEle' : 'picanteParaEla'), eu, par) };
  },
  /* Mini-jogo em grupo: a carta chama 2 a 4 jogadores (às vezes a mesa toda) e dá-lhes um tempo. */
  minijogo(j, nivel = 3) {
    j.montes.mini ??= new Monte(CARTAS.minijogos);
    let carta = j.montes.mini.tira();
    for (let i = 0; i < 40 && carta[2] > nivel; i++) carta = j.montes.mini.tira();
    let [texto, tempo, , comLetra] = carta;
    // Com letra fica mais difícil: só valem respostas começadas por ela, e pedem-se 3
    const letra = comLetra ? aoAcaso([...'ABCDFGLMPRST']) : null;
    if (letra) texto = `${texto.replace(/^Digam \d+/, 'Digam 3')} a começar pela letra ${letra}`;
    const todos = j.jogadores.length <= 3 || Math.random() < 0.25;
    let equipa = todos ? baralha(j.jogadores) : baralha(j.jogadores).slice(0, 2 + Math.floor(Math.random() * Math.min(3, j.jogadores.length - 2)));
    // Com match no Swipy, às vezes a equipa é um par (com mais alguém ou não)
    if (!todos && j.casais?.length && Math.random() < 0.3) {
      const { ela, ele } = aoAcaso(j.casais);
      equipa = baralha([ela, ele, ...baralha(j.jogadores.filter((x) => x !== ela && x !== ele)).slice(0, Math.floor(Math.random() * 2))]);
    }
    return { tipo: 'minijogo', titulo: 'Mini-jogo', figura: 'mix', texto, tempo, equipa, letra, fase: 'pronto' };
  },
  /* Cartas especiais do Mix */
  duelo(j, nivel) {
    const [texto] = tiraNivel(j, 'duelos', nivel);
    const [a, b] = baralha(j.jogadores);
    return { tipo: 'duelo', titulo: 'Duelo', figura: 'challenges', texto, duo: [a, b] };
  },
  regra(j, nivel, quem) {
    const [texto] = tiraNivel(j, 'regras', nivel);
    return { tipo: 'regra', titulo: 'Nova regra', figura: 'redflags', texto: texto.replaceAll('{eu}', () => quem.nome) };
  },
  votacao(j, nivel) {
    let [texto, , oposto] = tiraNivel(j, 'votacoes', nivel);
    // Perguntas de atração só saem se houver homens e mulheres na mesa
    for (let i = 0; i < 30 && oposto && homemEMulher(j.jogadores); i++) [texto, , oposto] = tiraNivel(j, 'votacoes', nivel);
    return { tipo: 'votacao', titulo: 'Votação secreta', figura: 'matchme', texto, oposto: !!oposto, fase: 'pronto' };
  },
  poder(j, dono) {
    const [nome, descricao, efeito] = j.monte('poderes');
    return { tipo: 'poder', titulo: 'Poder', figura: 'ranking', dono, nome, descricao, efeito };
  },
  dourada(j, nivel, quem) {
    const [texto] = tiraNivel(j, 'douradas', nivel);
    return { titulo: 'Carta dourada', figura: 'mix', cor: 'ouro', dourada: true, quem, texto: texto.replaceAll('{eu}', () => quem.nome) };
  },
  ronda(j, nivel) {
    j.montes.rondas ??= new Monte(CARTAS.rondas);
    let ronda = j.montes.rondas.tira();
    for (let i = 0; i < 40 && ronda.nivel > nivel; i++) ronda = j.montes.rondas.tira();
    return { tipo: 'ronda', titulo: 'Ronda temática', figura: 'challenges', ronda };
  },
  /* Jogo do balão: equipas de 2, uma roleta decide a ordem, 1 minuto cada, ganha quem rebentar mais */
  /* Avalia de 0 a 10: a nota vai para alguém do sexo oposto (ou outra pessoa, se não houver) */
  nota(j, nivel, eu = aoAcaso(j.jogadores)) {
    const outros = j.jogadores.filter((x) => x !== eu);
    const par = j.parDe?.(eu) && Math.random() < 0.4 ? j.parDe(eu) : aoAcaso(outros.filter((x) => x.genero !== eu.genero)) ?? aoAcaso(outros);
    const monte = nivel >= 2 && Math.random() < 0.55 ? 'notasAtrevidas' : 'notas';
    return { figura: 'challenges', cor: 'indigo', titulo: 'De 0 a 10', dupla: [eu, par], texto: preenche(j.monte(monte), eu, par) };
  },
  /* A hora da verdade: um suspeito ao acaso; cada um dos outros faz-lhe uma pergunta, à vez */
  verdade(j) {
    const suspeito = aoAcaso(j.jogadores);
    return { tipo: 'verdade', titulo: 'A hora da verdade', figura: 'verdade', suspeito, ordem: baralha(j.jogadores.filter((x) => x !== suspeito)), feitas: 0 };
  },
  /* Coin flip: dois jogadores, uma moeda com uma cara de cada lado e um desafio para quem sair */
  moeda(j) {
    const [a, b] = baralha(j.jogadores).slice(0, 2);
    return { tipo: 'moeda', titulo: 'Coin flip', figura: 'moeda', lados: [a, b], texto: j.monte('desafios'), fase: 'pronto' };
  },
  /* Euro Minas: 9 casas, 1 mina. A mina fica no mesmo sítio a ronda toda. */
  euro(j) {
    const quem = aoAcaso(j.jogadores);
    const par = j.parDe?.(quem) ?? aoAcaso(j.jogadores.filter((x) => x.genero !== quem.genero)) ?? aoAcaso(j.jogadores.filter((x) => x !== quem));
    return { tipo: 'euro', titulo: 'Euro Minas', figura: 'mix', quem, par, mina: Math.floor(Math.random() * 9), abertas: [], fase: 'jogar' };
  },
  /* Batata quente: um tema e uma letra; a batata passa de mão em mão até rebentar */
  batata(j, nivel) {
    const [tema] = tiraNivel(j, 'batatas', nivel);
    return { tipo: 'batata', titulo: 'Batata quente', figura: 'mix', tema, letra: aoAcaso([...'ABCDFGLMPRST']), ordem: baralha(j.jogadores), com: 0, fase: 'pronto' };
  },
  /* Ronda do match no Swipy: votação secreta; os pares ficam até ao fim do jogo */
  matchRonda: () => ({ tipo: 'matchAnuncio', titulo: 'Ronda do match', figura: 'matchme' }),
  /* Ronda anónima no Swipy: todos escrevem e as cartas aparecem misturadas no jogo */
  anonimo: () => ({ tipo: 'anonimoAnuncio', titulo: 'Ronda anónima', figura: 'desafioverdade' }),
  balao: () => ({ tipo: 'balao', titulo: 'Jogo do balão', figura: 'mix', fase: 'anuncio', equipas: [], atual: null, contagem: 0 }),
  roleta: (j) => ({ tipo: 'roleta', titulo: 'Roleta', figura: 'mix', texto: j.monte('roleta'), volta: 0, escolhido: null }),
  ranking(j, quem = aoAcaso(j.jogadores)) {
    let candidatos = baralha(j.jogadores.filter((x) => x.genero !== quem.genero)).slice(0, 3);
    // Com match no Swipy, o par entra muitas vezes nas escolhas (mas não sempre)
    const par = j.parDe?.(quem);
    if (par && !candidatos.includes(par) && Math.random() < 0.6) candidatos = baralha([par, ...candidatos.slice(0, 2)]);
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
    // Ronda temática em curso: as 5 cartas seguintes são todas do tema
    if (this.ronda) {
      const r = this.ronda;
      r.feitas++;
      r.monte ??= new Monte(r.cartas);
      if (r.feitas >= 5) this.ronda = null;
      return { titulo: `${r.nome.replace(/^Ronda (d[aeo]s? )?/, '').replace(/^./, (l) => l.toUpperCase())} ${r.feitas}/5`, figura: 'challenges', cor: r.feitas % 2 ? 'indigo' : 'roxo', quem: this.proximoJogador(), texto: r.monte.tira() };
    }
    // Cartas especiais, cada uma com o seu intervalo mínimo (em cartas) desde a última
    const recentes = [this.carta, ...this.historico.slice(-30).reverse()];
    const saiu = (teste, k) => recentes.slice(0, k).some((c) => c && teste(c));
    const tipoE = (t) => (c) => c.tipo === t;
    if (!saiu(tipoE('roleta'), 8)) pesos.roleta = 0.5;
    if (!saiu(tipoE('minijogo'), 4)) pesos.minijogo = 0.7;
    if (!saiu(tipoE('duelo'), 3)) pesos.duelo = 0.5;
    if (!this.regra && !saiu(tipoE('regra'), 12)) pesos.regra = 0.35;
    if (!saiu(tipoE('votacao'), 12)) pesos.votacao = 0.25;
    if ((this.poderes?.length ?? 0) < 4 && !saiu(tipoE('poder'), 8)) pesos.poder = 0.3;
    if (!saiu((c) => c.dourada, 30)) pesos.dourada = 0.07;
    if (this.contadas > 6 && !saiu(tipoE('ronda'), 20)) pesos.ronda = 0.2;
    // Jogo do balão: só com 4 ou mais jogadores, para haver pelo menos 2 equipas
    if (this.jogadores.length >= 4 && this.contadas > 5 && !saiu(tipoE('balao'), 25)) pesos.balao = 0.12;
    if (this.jogadores.length >= 3 && !saiu(tipoE('batata'), 10)) pesos.batata = 0.3;
    if (this.jogadores.length >= 2 && this.contadas > 4 && !saiu(tipoE('euro'), 20)) pesos.euro = 0.15;
    if (this.jogadores.length >= 2 && this.nivelAtual >= 2 && !saiu(tipoE('moeda'), 35)) pesos.moeda = 0.08;
    if (this.jogadores.length >= 2 && this.contadas > 3 && !saiu(tipoE('verdade'), 18)) pesos.verdade = 0.15;
    if (this.jogadores.length >= 2) pesos.nota = 0.45;
    if (this.nivelAtual >= 2 && !homemEMulher(this.jogadores) && !this.casais?.length && this.contadas > 10 && !saiu(tipoE('matchAnuncio'), 40)) pesos.match = 0.1;
    // Depois do match: desafios de casal para os pares que se formaram
    if (this.casais?.length && this.nivelAtual >= 2) pesos.casal = 0.6;
    if (this.jogadores.length >= 3 && this.contadas > 8 && !this.anonimas?.length && !saiu(tipoE('anonimoAnuncio'), 40)) pesos.anonimo = 0.12;
    // Cartas que a mesa escreveu na ronda anónima: vão saindo pelo meio, ao acaso
    if (this.anonimas?.length && !estado.jogosDesligados?.has('anonimo') && !saiu((c) => c.anonima, 1) && Math.random() < 0.45) {
      return { ...this.anonimas.pop(), figura: 'desafioverdade', titulo: 'Anónimo', anonima: true };
    }
    // Jogos que a mesa tirou nas definições do Swipy
    const desligados = estado.jogosDesligados ?? new Set();
    const ligados = Object.fromEntries(Object.entries(pesos).filter(([t]) => !desligados.has(t === 'casal' ? 'match' : t)));
    const tipo = comPeso(Object.keys(ligados).length ? ligados : pesos);
    const nivel = this.nivelAtual;
    if (tipo === 'roleta') return fabrica.roleta(this);
    if (tipo === 'balao') return fabrica.balao(this);
    if (tipo === 'batata') return fabrica.batata(this, nivel);
    if (tipo === 'euro') return fabrica.euro(this);
    if (tipo === 'moeda') return fabrica.moeda(this);
    if (tipo === 'verdade') return fabrica.verdade(this);
    if (tipo === 'match') return fabrica.matchRonda(this);
    if (tipo === 'casal') {
      // Às vezes sai um par que não deu match, com cartas mais leves: assim ninguém percebe quem deu
      const elas = this.jogadores.filter((x) => x.genero === 'M'), eles = this.jogadores.filter((x) => x.genero === 'H');
      const semMatch = elas.flatMap((ela) => eles.filter((ele) => !this.casais.some((p) => p.ela === ela && p.ele === ele)).map((ele) => ({ ela, ele })));
      const disfarce = semMatch.length && Math.random() < 0.35;
      const { ela, ele } = aoAcaso(disfarce ? semMatch : this.casais);
      const texto = (disfarce || Math.random() < 0.25 ? this.monte('matchBasico') : this.monte('match')).replaceAll('{ela}', () => ela.nome).replaceAll('{ele}', () => ele.nome);
      return { titulo: 'Match me', figura: 'matchme', cor: 'claro', dupla: [ela, ele], texto };
    }
    if (tipo === 'anonimo') return fabrica.anonimo(this);
    if (tipo === 'minijogo') return fabrica.minijogo(this, nivel);
    if (tipo === 'duelo') return fabrica.duelo(this, nivel);
    if (tipo === 'votacao') return fabrica.votacao(this, nivel);
    if (tipo === 'ronda') return fabrica.ronda(this, nivel);
    const quem = this.proximoJogador();
    if (tipo === 'regra') return fabrica.regra(this, nivel, quem);
    if (tipo === 'poder') return fabrica.poder(this, quem);
    if (tipo === 'dourada') return fabrica.dourada(this, nivel, quem);
    const carta = {
      provavel: () => fabrica.provavel(this, n.provavel),
      prefere: () => fabrica.prefere(this, n.pessoal, quem),
      pergunta: () => fabrica.pergunta(this, quem),
      picante: () => fabrica.picante(this, quem),
      ranking: () => fabrica.ranking(this, quem),
      nota: () => fabrica.nota(this, nivel, quem),
    }[tipo]?.() ?? fabrica[tipo](this);
    // Eu nunca, Quem bebe, Quem é mais provável e Red flags são para a mesa toda, sem vez de ninguém
    if (['nunca', 'beber', 'provavel', 'redflag'].includes(tipo)) return carta;
    return carta.quem ? carta : { ...carta, quem };
  }
  /* Ao passar uma carta: ativa regras, guarda poderes e começa rondas. */
  segue(direcao) {
    const c = this.carta;
    if (c?.tipo === 'regra' && !c.aplicada) { c.aplicada = true; this.regra = { texto: c.texto, faltam: 10 }; }
    else if (this.regra && --this.regra.faltam <= 0) { this.regraAcabou = this.regra.texto; this.regra = null; }
    if (c?.tipo === 'ronda' && !c.comecada) { c.comecada = true; this.ronda = { ...c.ronda, feitas: 0 }; }
    if (c?.tipo === 'anonimoAnuncio') { this.historico.push(c); return this.comecaAnonimo(); }
    if (c?.tipo === 'matchAnuncio') { this.historico.push(c); return this.comecaMatch(); }
    super.segue(direcao);
  }
  /* Ronda anónima: cada um escreve em segredo (sem party, o telemóvel passa de mão em mão) */
  comecaAnonimo() {
    this.anon = { indice: 0, escritas: [], ordem: [...this.jogadores] };
    this.carta = this.party
      ? { tipo: 'escritaParty', titulo: 'Ronda anónima', figura: 'desafioverdade', feitos: [] }
      : this.passaAnonimo();
  }
  passaAnonimo() {
    return { tipo: 'passa', titulo: 'Ronda anónima', figura: 'desafioverdade', quem: this.anon.ordem[this.anon.indice], nota: 'Ninguém vai saber o que escreveste.' };
  }
  pronto() {
    const quem = this.carta.quem;
    if (this.anon) this.carta = { tipo: 'escrita', titulo: 'Ronda anónima', figura: 'desafioverdade', quem, feitos: this.anon.indice, total: this.anon.ordem.length };
    else this.carta = { tipo: 'voto', titulo: 'Ronda do match', quem, candidatos: this.jogadores.filter((j) => j.genero !== quem.genero), votos: this.matchVotos[quem.id] };
  }
  /* Ronda do match: o voto é secreto; sem party o telemóvel passa por todos */
  comecaMatch() {
    this.matchVotos = Object.fromEntries(this.jogadores.map((j) => [j.id, new Set()]));
    this.match = { indice: 0 };
    this.carta = this.party
      ? { tipo: 'votoParty', titulo: 'Ronda do match', figura: 'matchme', votos: this.matchVotos, feitos: [] }
      : this.passaMatch();
  }
  passaMatch() {
    return { tipo: 'passa', titulo: 'Ronda do match', figura: 'matchme', quem: this.jogadores[this.match.indice], nota: 'O voto é secreto. Só tu podes ver.' };
  }
  vota(id) {
    const votos = this.carta.votos;
    votos.has(id) ? votos.delete(id) : votos.add(id);
  }
  confirma() {
    if (++this.match.indice < this.jogadores.length) this.carta = this.passaMatch();
    else this.fechaMatch();
  }
  fechaMatch() {
    const [elas, eles] = ['M', 'H'].map((g) => this.jogadores.filter((j) => j.genero === g));
    this.casais = elas.flatMap((ela) =>
      eles.filter((ele) => this.matchVotos[ela.id].has(ele.id) && this.matchVotos[ele.id].has(ela.id)).map((ele) => ({ ela, ele })));
    this.match = null;
    this.carta = { tipo: 'casais', titulo: 'Ronda do match', figura: 'matchme', casais: this.casais };
  }
  /* "Votar outra vez" quando ninguém fez par */
  reinicia() { if (this.carta?.tipo === 'casais') this.comecaMatch(); }
  /* O par de alguém (se deu match); com mais de um match, escolhe um ao acaso */
  parDe(eu) {
    const meus = (this.casais ?? []).filter(({ ela, ele }) => ela === eu || ele === eu);
    if (!meus.length) return null;
    const { ela, ele } = aoAcaso(meus);
    return ela === eu ? ele : ela;
  }
  envia(desafio, verdade) {
    const autor = this.carta.quem?.id;
    this.anon.escritas.push({ nome: 'Desafio ou pergunta', cor: 'rosa', texto: desafio, autor }, { nome: 'Verdade', cor: 'indigo', texto: verdade, autor });
    if (++this.anon.indice < this.anon.ordem.length) this.carta = this.passaAnonimo();
    else this.terminaAnonimo();
  }
  enviaParty(de, desafio, verdade) {
    if (this.carta.feitos.includes(de)) return;
    this.anon.escritas.push({ nome: 'Desafio ou pergunta', cor: 'rosa', texto: desafio, autor: de }, { nome: 'Verdade', cor: 'indigo', texto: verdade, autor: de });
    this.carta.feitos.push(de);
  }
  fechaParty() { this.anon ? this.terminaAnonimo() : this.fechaMatch(); }
  terminaAnonimo() {
    // O autor fica de fora das cartas; a ordem evita duas da mesma pessoa seguidas
    this.anonimas = baralhaSemSeguidas(this.anon.escritas).map(({ autor, ...carta }) => carta);
    this.anon = null;
    this.carta = this.cria();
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
  /* Na party cada um vota no seu telemóvel, todos ao mesmo tempo. */
  constructor(jogadores, party) {
    this.jogadores = [...jogadores];
    this.party = party;
    this.reinicia();
  }
  reinicia() {
    this.votos = Object.fromEntries(this.jogadores.map((j) => [j.id, new Set()]));
    this.indice = 0;
    this.monte = new Monte(CARTAS.match);
    this.casais = [];
    this.volta = 0;
    this.ordem = null;
    if (this.party) this.carta = { tipo: 'votoParty', figura: 'matchme', votos: this.votos, feitos: [] };
    else this.passa();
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
    this.fechaParty();
  }
  fechaParty() {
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

/* Baralha as escritas ao acaso, sem duas cartas da mesma pessoa seguidas (quando é possível).
   Tenta várias ordens aleatórias; com muita gente acerta logo à primeira. */
function baralhaSemSeguidas(lista) {
  let melhor = baralha(lista), repetidas = Infinity;
  for (let i = 0; i < 300; i++) {
    const ordem = baralha(lista);
    const n = ordem.filter((c, k) => k && c.autor === ordem[k - 1].autor).length;
    if (n < repetidas) [melhor, repetidas] = [ordem, n];
    if (!n) break;
  }
  return melhor;
}

class Anonimo {
  constructor(jogadores, party) {
    this.jogadores = [...jogadores];
    this.party = party;
    this.reinicia();
  }
  reinicia() {
    this.indice = 0;
    this.escritas = [];
    if (this.party) this.carta = { tipo: 'escritaParty', figura: 'desafioverdade', feitos: [] };
    else this.passa();
  }
  /* Na party: cada um escreve no seu telemóvel; as escritas ficam só no anfitrião. */
  enviaParty(de, desafio, verdade) {
    if (this.carta.feitos.includes(de)) return;
    this.escritas.push({ nome: 'Desafio ou pergunta', cor: 'rosa', texto: desafio, autor: de }, { nome: 'Verdade', cor: 'indigo', texto: verdade, autor: de });
    this.carta.feitos.push(de);
  }
  fechaParty() {
    this.escritas = baralhaSemSeguidas(this.escritas);
    this.segue();
  }
  passa() { this.carta = { tipo: 'passa', figura: 'desafioverdade', quem: this.jogadores[this.indice], nota: 'Ninguém vai saber o que escreveste.' }; }
  pronto() { this.carta = { tipo: 'escrita', quem: this.carta.quem, feitos: this.indice, total: this.jogadores.length }; }
  envia(desafio, verdade) {
    const autor = this.carta.quem?.id;
    this.escritas.push({ nome: 'Desafio ou pergunta', cor: 'rosa', texto: desafio, autor }, { nome: 'Verdade', cor: 'indigo', texto: verdade, autor });
    if (++this.indice < this.jogadores.length) return this.passa();
    this.escritas = baralhaSemSeguidas(this.escritas);
    this.segue();
  }
  segue() {
    const carta = this.escritas.pop();
    // O autor fica só no anfitrião: nunca vai para a carta
    const { autor, ...visivel } = carta ?? {};
    this.carta = carta
      ? { ...visivel, figura: 'desafioverdade', faltam: this.escritas.length }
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
  balao: simples(() => fabrica.balao()),
  matchme: MatchMe,
  desafioverdade: Anonimo,
};
