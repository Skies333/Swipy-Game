/*
 * Party: vários telemóveis na mesma mesa.
 * Um telemóvel é o anfitrião: corre o jogo e manda o estado aos outros.
 * Os convidados desenham o que recebem e pedem as jogadas ao anfitrião.
 * A ligação passa pelo Supabase Realtime (canais e presença, sem base de dados).
 * Com ?local no endereço usa um BroadcastChannel, para testar com vários separadores.
 */

const SUPABASE = {
  url: 'https://ekxeswbknayegclcrkqy.supabase.co',
  chave: 'sb_publishable_88Keu4AVX31qmuEUFxGH4w_awYj_D2O',
};

const carregaScript = (() => {
  const feitos = {};
  return (src) => (feitos[src] ??= new Promise((ok, falha) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => { delete feitos[src]; falha(new Error('sem rede')); };
    document.head.append(s);
  }));
})();

/* ---------- Ligações ---------- */

/* Cada ligação dá: envia(msg), sai(), e chama aoReceber(msg) e aoMudarPresenca(lista). */
async function ligaSupabase(codigo, eu, aoReceber, aoMudarPresenca) {
  await carregaScript('js/vendor/supabase.js?v=1');
  const cliente = (ligaSupabase.cliente ??= window.supabase.createClient(SUPABASE.url, SUPABASE.chave));
  const canal = cliente.channel('swipy-' + codigo, { config: { broadcast: { self: false }, presence: { key: eu.id } } });
  canal.on('broadcast', { event: 'msg' }, ({ payload }) => aoReceber(payload));
  canal.on('presence', { event: 'sync' }, () => aoMudarPresenca(Object.values(canal.presenceState()).map((l) => l[0])));
  await new Promise((ok, falha) => {
    const limite = setTimeout(() => falha(new Error('sem resposta')), 12000);
    canal.subscribe((estadoCanal) => {
      if (estadoCanal === 'SUBSCRIBED') { clearTimeout(limite); ok(); }
      if (estadoCanal === 'CHANNEL_ERROR' || estadoCanal === 'TIMED_OUT') { clearTimeout(limite); falha(new Error(estadoCanal)); }
    });
  });
  return {
    envia: (msg) => canal.send({ type: 'broadcast', event: 'msg', payload: msg }),
    presenca: (dados) => canal.track(dados),
    sai: () => cliente.removeChannel(canal),
  };
}

async function ligaLocal(codigo, eu, aoReceber, aoMudarPresenca) {
  const canal = new BroadcastChannel('swipy-' + codigo);
  const vistos = new Map();
  let meus = null;
  const avisa = () => aoMudarPresenca([...vistos.values()].filter((v) => Date.now() - v.t < 5000).map((v) => v.dados));
  canal.onmessage = ({ data }) => {
    if (data.ping) { vistos.set(data.id, { t: Date.now(), dados: data.dados }); avisa(); }
    else if (data.adeus) { vistos.delete(data.id); avisa(); }
    else aoReceber(data);
  };
  const bate = () => { if (meus) { vistos.set(eu.id, { t: Date.now(), dados: meus }); canal.postMessage({ ping: 1, id: eu.id, dados: meus }); avisa(); } };
  const relogio = setInterval(bate, 1500);
  return {
    envia: (msg) => canal.postMessage(msg),
    presenca: (dados) => { meus = dados; bate(); },
    sai: () => { clearInterval(relogio); canal.postMessage({ adeus: 1, id: eu.id }); canal.close(); },
  };
}

/* ---------- Estado da party ---------- */

const party = {
  ativa: null, // { codigo, eu, anfitriao, anfitriaoId, ligacao, online:Set, ultimo }
  /* As fotos vão à parte, só quando mudam; o estado leva apenas "tem foto" */
  fotos: {},
  pedidas: new Set(),
  versao: 0,
  /* Cada carta tem um número: assim um convidado não passa uma carta que já mudou */
  ids: new WeakMap(),
  contador: 0,
  idDa(carta) {
    if (!carta) return 0;
    if (!this.ids.has(carta)) this.ids.set(carta, ++this.contador);
    return this.ids.get(carta);
  },

  get anfitriao() { return !!this.ativa?.anfitriao; },
  get convidado() { return !!this.ativa && !this.ativa.anfitriao; },
  get eu() { return this.ativa?.eu; },

  /* O jogador deste telemóvel, guardado para a próxima vez */
  guardado() {
    try { return JSON.parse(localStorage.getItem('swipy-eu')) || null; } catch { return null; }
  },
  grava(eu) { try { localStorage.setItem('swipy-eu', JSON.stringify(eu)); } catch { /* sem armazenamento */ } },
  ultimoCodigo() { try { return localStorage.getItem('swipy-party') || ''; } catch { return ''; } },

  novoCodigo: () => Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join(''),

  async liga(codigo, eu, anfitriao) {
    const local = new URLSearchParams(location.search).has('local');
    const ativa = { codigo, eu, anfitriao, anfitriaoId: anfitriao ? eu.id : null, online: new Set([eu.id]), presentes: [], desde: Date.now(), ultimo: null };
    ativa.ligacao = await (local ? ligaLocal : ligaSupabase)(codigo, eu,
      (msg) => this.recebe(msg), (lista) => this.presenca(lista));
    this.ativa = ativa;
    if (fotoValida(eu.foto)) this.fotos[eu.id] = eu.foto;
    this.grava(eu);
    try { localStorage.setItem('swipy-party', codigo); } catch { /* sem armazenamento */ }
    await ativa.ligacao.presenca({ id: eu.id, anfitriao, desde: ativa.desde });
    return ativa;
  },

  async cria(eu) {
    const codigo = this.novoCodigo();
    await this.liga(codigo, eu, true);
    estado.jogadoresAntes ??= estado.jogadores;
    estado.pontosAntes ??= estado.pontos;
    estado.reiAntes ??= estado.rei;
    estado.pontos = {};
    estado.rei = null;
    estado.jogadores = [eu];
    estado.jogo = null;
    this.difunde();
  },

  /* Entra e espera que o anfitrião responda com o estado da mesa. */
  async entra(codigo, eu) {
    await this.liga(codigo, eu, false);
    estado.pontosAntes ??= estado.pontos;
    estado.penalizacaoAntes ??= estado.penalizacao;
    return new Promise((ok, falha) => {
      let tentativas = 0;
      const pede = () => {
        if (this.ativa?.expulso) { clearInterval(relogio); this.sai(true); return falha(new Error('expulso')); }
        if (this.ativa?.ultimo) {
          clearInterval(relogio);
          if (fotoValida(eu.foto)) this.ativa.ligacao.envia({ tipo: 'foto', id: eu.id, foto: eu.foto });
          return ok();
        }
        if (++tentativas > 8) { clearInterval(relogio); this.sai(true); return falha(new Error('sem anfitrião')); }
        this.ativa?.ligacao.envia({ tipo: 'entra', eu: { ...eu, foto: undefined } });
      };
      const relogio = setInterval(pede, 900);
      pede();
    });
  },

  sai(semAviso) {
    const a = this.ativa;
    if (!a) return;
    if (!semAviso) a.ligacao.envia({ tipo: a.anfitriao ? 'acabou' : 'sai', de: a.eu.id });
    setTimeout(() => a.ligacao.sai(), 300);
    this.ativa = null;
    try { localStorage.removeItem('swipy-party'); } catch { /* sem armazenamento */ }
    estado.jogadores = estado.jogadoresAntes ?? guardado.le();
    estado.jogadoresAntes = null;
    estado.pontos = estado.pontosAntes ?? estado.pontos;
    estado.penalizacao = estado.penalizacaoAntes ?? estado.penalizacao;
    if (estado.reiAntes !== undefined) estado.rei = estado.reiAntes;
    estado.pontosAntes = estado.penalizacaoAntes = estado.reiAntes = undefined;
    estado.jogo = null;
  },

  /* ---------- Presença ---------- */

  presenca(lista) {
    const a = this.ativa;
    if (!a) return;
    a.presentes = lista;
    const antes = [...a.online].sort().join();
    a.online = new Set(lista.map((p) => p.id));
    a.online.add(a.eu.id);
    const igual = [...a.online].sort().join() === antes;
    if (a.anfitriao) {
      if (igual) return;
      this.verificaVotos();
      if (atual === 'party' || atual === 'jogo') mostra(atual);
      this.difunde();
      return;
    }
    // O anfitrião desapareceu: passa para quem está na party há mais tempo
    const anfitriao = lista.find((p) => p.anfitriao);
    if (anfitriao) { clearTimeout(a.semAnfitriao); a.semAnfitriao = null; }
    else if (a.ultimo && !a.semAnfitriao) {
      a.semAnfitriao = setTimeout(() => {
        if (this.ativa) this.ativa.semAnfitriao = null;
        const vivos = this.ativa?.presentes ?? [];
        if (!this.ativa || vivos.some((p) => p.anfitriao)) return;
        const proximo = [...vivos].sort((x, y) => x.desde - y.desde || (x.id < y.id ? -1 : 1))[0];
        if (proximo?.id === this.ativa.eu.id) this.tornaAnfitriao();
      }, 6000);
    }
    if (atual === 'party' && !igual) mostra('party');
  },

  tornaAnfitriao() {
    const a = this.ativa;
    a.anfitriao = true;
    a.anfitriaoId = a.eu.id;
    estado.jogadores = (a.ultimo?.jogadores ?? [a.eu]).filter((j) => a.online.has(j.id));
    if (!estado.jogadores.some((j) => j.id === a.eu.id)) estado.jogadores.unshift(a.eu);
    estado.jogo = null;
    estado.modo = null;
    a.ligacao.presenca({ id: a.eu.id, anfitriao: true, desde: a.desde });
    vai('party');
    mostra('party');
    avisa('O anfitrião saiu. Agora és tu o anfitrião', true);
  },

  /* ---------- Mensagens ---------- */

  recebe(msg) {
    const a = this.ativa;
    if (!a) return;
    if (msg.tipo === 'foto') return this.recebeFoto(msg);
    if (msg.tipo === 'pedeFoto') {
      if (a.anfitriao && this.fotos[msg.id]) a.ligacao.envia({ tipo: 'foto', id: msg.id, foto: this.fotos[msg.id] });
      return;
    }
    if (a.anfitriao) {
      if (msg.tipo === 'entra') return this.junta(msg.eu);
      if (msg.tipo === 'sai') return this.tira(msg.de);
      if (msg.tipo === 'acao') return this.executa(msg);
      if (msg.tipo === 'estado' && msg.anfitriaoId !== a.eu.id && msg.desde < a.desde) {
        // Dois anfitriões ao mesmo tempo: fica o mais antigo
        a.anfitriao = false;
        a.ligacao.presenca({ id: a.eu.id, anfitriao: false, desde: a.desde });
      } else return;
    }
    if (msg.tipo === 'estado') return a.expulso || !msg.jogadores.some((j) => j.id === a.eu.id) && !a.ultimo ? undefined : this.aplica(msg);
    if (msg.tipo === 'aviso') return avisa(msg.texto, msg.forte, true);
    if (msg.tipo === 'bebe') return mostraBebe(msg.ids.map((id) => estado.jogadores.find((j) => j.id === id)).filter(Boolean), msg.golos, msg.motivo);
    if (msg.tipo === 'expulso' && msg.id === a.eu.id) {
      if (!a.ultimo) { a.expulso = true; return; }
      this.sai(true);
      folha.close();
      vai('jogadores');
      mostra('jogadores');
      return avisa('O anfitrião tirou-te da party', true);
    }
    if (msg.tipo === 'acabou') {
      this.sai(true);
      vai('jogadores');
      avisa('O anfitrião acabou a party', true);
    }
  },

  junta(eu) {
    if (!eu?.id || !eu.nome || !AVATARES[eu.genero]) return;
    if (this.ativa.expulsos?.has(eu.id)) return this.ativa.ligacao.envia({ tipo: 'expulso', id: eu.id });
    const ja = estado.jogadores.find((j) => j.id === eu.id);
    if (ja) Object.assign(ja, { nome: eu.nome, genero: eu.genero, avatar: eu.avatar });
    else {
      let nome = String(eu.nome).slice(0, 16);
      while (estado.jogadores.some((j) => j.nome.toLowerCase() === nome.toLowerCase())) nome += ' ' + nome[0];
      estado.jogadores.push({ id: eu.id, nome, genero: eu.genero, avatar: eu.avatar, foto: this.fotos[eu.id] });
      // Quem chega recebe as fotos de quem já está na mesa
      setTimeout(() => {
        for (const j of estado.jogadores) if (j.id !== eu.id && fotoValida(j.foto)) this.ativa?.ligacao.envia({ tipo: 'foto', id: j.id, foto: j.foto });
      }, 300);
    }
    this.ativa.online.add(eu.id);
    if (atual === 'party' || atual === 'jogos' || ja && atual === 'jogo') mostra(atual);
    this.difunde();
  },

  /* O anfitrião tira alguém da party; não volta a entrar com este código */
  expulsa(id) {
    const a = this.ativa;
    if (!a?.anfitriao || id === a.eu.id) return;
    (a.expulsos ??= new Set()).add(id);
    a.ligacao.envia({ tipo: 'expulso', id });
    const nome = estado.jogadores.find((j) => j.id === id)?.nome;
    estado.jogadores = estado.jogadores.filter((j) => j.id !== id);
    const jogo = estado.jogo;
    if (jogo?.jogadores) jogo.jogadores = jogo.jogadores.filter((j) => j.id !== id);
    a.online.delete(id);
    if (jogo && estado.jogadores.length < 2) { estado.jogo = null; vai('party'); }
    if (atual === 'party' || atual === 'jogos') mostra(atual);
    this.difunde();
    if (nome) avisa(`${nome} foi expulso da party`);
  },

  /* Foto que chega de outro telemóvel (null: voltou ao avatar) */
  recebeFoto({ id, foto }) {
    if (foto !== null && !fotoValida(foto)) return;
    if (foto) this.fotos[id] = foto; else delete this.fotos[id];
    this.pedidas.delete(id);
    const j = estado.jogadores.find((x) => x.id === id);
    if (j) j.foto = foto || undefined;
    if (this.anfitriao) this.difunde();
    if (atual === 'party' || atual === 'jogo' || atual === 'jogos') mostra(atual);
  },

  /* A própria foto, tirada no ecrã da party */
  mudaFoto(foto) {
    const a = this.ativa;
    if (!a) return;
    a.eu = { ...a.eu, foto: foto || undefined };
    this.grava(a.eu);
    euForm.foto = a.eu.foto;
    if (foto) this.fotos[a.eu.id] = foto; else delete this.fotos[a.eu.id];
    const meu = estado.jogadores.find((j) => j.id === a.eu.id);
    if (meu) meu.foto = foto || undefined;
    a.ligacao.envia({ tipo: 'foto', id: a.eu.id, foto: foto || null });
    if (a.anfitriao) this.difunde();
    if (atual === 'party') mostra('party');
  },

  /* Mudar o próprio avatar dentro da party (tira a foto, se houver) */
  mudaAvatar(avatar) {
    const a = this.ativa;
    if (!a || !AVATARES[a.eu.genero].includes(avatar)) return;
    if (a.eu.foto) this.mudaFoto(null);
    a.eu = { ...a.eu, avatar };
    this.grava(a.eu);
    const meu = estado.jogadores.find((j) => j.id === a.eu.id);
    if (meu) meu.avatar = avatar;
    if (a.anfitriao) this.difunde();
    else a.ligacao.envia({ tipo: 'entra', eu: a.eu });
    if (atual === 'party') mostra('party');
  },

  tira(id) {
    if (id === this.ativa.eu.id) return;
    // A meio de um jogo fica na mesa, só aparece desligado
    if (!estado.jogo) estado.jogadores = estado.jogadores.filter((j) => j.id !== id);
    this.ativa.online.delete(id);
    if (atual === 'party' || atual === 'jogos') mostra(atual);
    this.difunde();
  },

  /* ---------- Anfitrião: mandar o estado ---------- */

  difunde() {
    if (!this.anfitriao || this.agendado) return;
    this.agendado = true;
    setTimeout(() => {
      this.agendado = false;
      const a = this.ativa;
      if (!a?.anfitriao) return;
      const j = estado.jogo;
      this.versao++;
      a.ligacao.envia(JSON.parse(JSON.stringify({
        tipo: 'estado',
        anfitriaoId: a.eu.id,
        desde: a.desde,
        versao: this.versao,
        cartaId: this.idDa(j?.carta),
        agora: Date.now(),
        ecra: atual === 'jogo' && j ? 'jogo' : 'party',
        modo: estado.modo?.id ?? null,
        online: [...a.online],
        jogadores: estado.jogadores,
        pontos: estado.pontos,
        penalizacao: estado.penalizacao,
        pontosBalao: estado.pontosBalao,
        jogo: j && {
          carta: j.carta,
          jogadores: j.jogadores,
          quem: j.quem ?? null,
          bombas: j.bombas,
          acabou: j.acabou,
          regra: j.regra ?? null,
          poderes: j.poderes ?? [],
          nivelAtual: j.nivelAtual,
        },
      }, (k, v) => (k === 'foto' ? (v ? 1 : undefined) : v instanceof Set ? { __set: [...v] } : v instanceof Monte ? undefined : v))));
    }, 20);
  },

  /* Uma jogada de um convidado, feita no telemóvel do anfitrião */
  executa(msg) {
    if (!acoesRemotas.has(msg.acao) || !estado.jogo && msg.acao !== 'nada') return;
    if (avancos.has(msg.acao) && msg.cartaId !== this.idDa(estado.jogo?.carta)) return this.difunde();
    if (!podeFazer(msg.acao, msg.de, msg.dados ?? {})) return this.difunde();
    const el = { dataset: msg.dados ?? {}, disabled: false, setAttribute() {}, focus() {} };
    jogadaDe = msg.de;
    try { acoes[msg.acao](el); } finally { jogadaDe = null; }
    this.difunde();
  },

  /* ---------- Convidado: desenhar o que chega ---------- */

  aplica(msg) {
    const a = this.ativa;
    const antes = a.ultimo;
    a.ultimo = msg;
    a.anfitriaoId = msg.anfitriaoId;
    a.online = new Set(msg.online);
    a.desvio = Date.now() - msg.agora;
    for (const j of msg.jogadores) {
      if (j.foto !== 1) { delete j.foto; continue; }
      j.foto = this.fotos[j.id];
      if (!j.foto && !this.pedidas.has(j.id)) { this.pedidas.add(j.id); a.ligacao.envia({ tipo: 'pedeFoto', id: j.id }); }
    }
    const mapa = Object.fromEntries(msg.jogadores.map((j) => [j.id, j]));
    const hidrata = (v) => {
      if (Array.isArray(v)) return v.map(hidrata);
      if (!v || typeof v !== 'object') return v;
      if (v.__set) return new Set(v.__set);
      if (v.id && mapa[v.id] && 'genero' in v && 'nome' in v) return mapa[v.id];
      for (const k in v) v[k] = hidrata(v[k]);
      return v;
    };
    estado.jogadores = msg.jogadores;
    estado.pontos = msg.pontos ?? {};
    estado.penalizacao = msg.penalizacao ?? estado.penalizacao;
    estado.pontosBalao = msg.pontosBalao ?? estado.pontosBalao;
    estado.modo = msg.modo ? modo(msg.modo) : null;
    estado.jogo = msg.jogo && { ...hidrata(msg.jogo), historico: [], segue() {}, recua() {} };
    const pontosMudaram = JSON.stringify([antes?.pontos, antes?.penalizacao]) !== JSON.stringify([msg.pontos, msg.penalizacao]);
    clearTimeout(a.espera);
    const cartaNova = antes?.cartaId !== msg.cartaId;
    // O convidado só vê o jogo se estiver no ecrã do jogo ou da party
    if (msg.ecra === 'jogo' && estado.jogo) {
      if (atual === 'jogo' || atual === 'party' && antes?.ecra !== 'jogo') {
        const entrou = atual !== 'jogo';
        mostraSemHistoria('jogo', cartaNova && !entrou ? 'entra' : '');
        if (cartaNova && !entrou) som.carta(estado.modo.id);
        if (entrou) som.inicio(estado.modo.id);
      }
    } else if (atual === 'jogo' || atual === 'party' || atual === 'jogos') mostraSemHistoria('party');
    if (pontosMudaram && folha.open && folha.querySelector('.ranking')) atualizaRanking();
  },

  /* Pede ao anfitrião uma jogada. */
  pede(acao, dados) {
    const a = this.ativa;
    a.ligacao.envia({ tipo: 'acao', acao, dados, de: a.eu.id, cartaId: a.ultimo?.cartaId });
    // Se o anfitrião não responder, volta a desenhar a carta como estava
    clearTimeout(a.espera);
    a.espera = setTimeout(() => { if (this.ativa && atual === 'jogo') mostraSemHistoria('jogo'); }, 2500);
  },

  /* ---------- Votos em cada telemóvel ---------- */

  faltam(feitos, lista = estado.jogadores) {
    const online = this.ativa?.online ?? new Set();
    return lista.filter((j) => online.has(j.id) && !feitos.includes(j.id));
  },

  verificaVotos() {
    const j = estado.jogo, c = j?.carta;
    if (!c || !this.anfitriao) return;
    const fecha = () => { acoes.fechaVotos(); };
    if (c.tipo === 'votoParty' && c.feitos.length && !this.faltam(c.feitos, j.jogadores).length) fecha();
    if (c.tipo === 'escritaParty' && c.feitos.length && !this.faltam(c.feitos, j.jogadores).length) fecha();
    if (c.tipo === 'votacao' && c.fase === 'votoParty' && c.votaram.length && !this.faltam(c.votaram).length) fecha();
  },
};

/* Quem fez a jogada que está a correr (null: este telemóvel) */
let jogadaDe = null;
const quemJoga = () => jogadaDe ?? party.eu?.id;

/* Jogadas que um convidado pode pedir, e as que passam a carta */
const acoesRemotas = new Set(['verdadeFeita', 'moedaLanca', 'euroAbre', 'euroPara', 'batataComeca', 'batataPassa', 'balaoEquipas', 'balaoGira', 'balaoComeca', 'balaoAcaba', 'balaoConta', 'balaoGuarda', 'direita', 'esquerda', 'ranking', 'mina', 'girar', 'iniciaMini', 'ganhou', 'perdeu',
  'usarPoder', 'votoParty', 'confirmaParty', 'enviaParty', 'votaPartyEm', 'votaComeca', 'duelo', 'fechaVotos', 'reinicia']);
const avancos = new Set(['direita', 'esquerda', 'ganhou', 'perdeu', 'duelo', 'reinicia']);

/* O que cada jogador pode fazer no seu telemóvel. O anfitrião pode tudo. */
function podeFazer(acao, id, dados = {}) {
  const a = party.ativa;
  if (!a) return true;
  const anfitriao = id === a.anfitriaoId;
  const j = estado.jogo, c = j?.carta;
  if (!c) return anfitriao;
  const donos = donosDa(acao, c, j, dados);
  if (donos === 'todos') return true;
  if (!donos?.filter(Boolean).length) return anfitriao; // carta sem dono: quem a passa é o anfitrião
  if (donos.some((x) => x?.id === id)) return true;
  // O anfitrião não mexe nas cartas dos outros; só desbloqueia se o dono estiver desligado
  return anfitriao && !donos.some((x) => x && a.online.has(x.id));
}

/* De quem é cada jogada: uma lista de jogadores, 'todos', ou null (sem dono) */
function donosDa(acao, c, j, dados) {
  switch (acao) {
    case 'direita': case 'esquerda':
      if (c.tipo === 'ranking') return [c.quem];
      if (c.tipo === 'poder') return [c.dono];
      if (c.tipo === 'rei') return [c.rei];
      if (c.tipo) return null;
      return c.quem ? [c.quem] : c.dupla ?? null;
    case 'ranking': return [c.quem];
    case 'mina': return [j.quem];
    case 'girar': return 'todos';
    case 'verdadeFeita': return c.tipo === 'verdade' ? [c.ordem[c.feitas], c.suspeito].filter(Boolean) : null;
    case 'moedaLanca': return c.tipo === 'moeda' ? c.lados : null;
    case 'euroAbre': case 'euroPara': return c.tipo === 'euro' ? [c.quem] : null;
    case 'batataPassa': return c.tipo === 'batata' ? [c.ordem[c.com]] : null;
    case 'iniciaMini': case 'ganhou': case 'perdeu': return c.equipa ?? null;
    case 'usarPoder': return [j.poderes?.[+dados.i]?.dono];
    case 'votoParty': case 'confirmaParty': case 'enviaParty': case 'votaPartyEm': return 'todos';
    // Jogo do balão: a equipa que está a jogar controla o tempo e o resultado
    case 'balaoComeca': case 'balaoAcaba': case 'balaoConta': case 'balaoGuarda': return c.tipo === 'balao' ? c.equipas[c.atual]?.membros ?? null : null;
    default: return null;
  }
}
