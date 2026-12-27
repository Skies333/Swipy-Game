/* Ecrãs, toques e arrastar. As regras dos jogos estão no jogos.js. */

/* No iPhone, a janela da app instalada pode terminar antes do limite físico.
   Medir só o fundo, sem deslocar os controlos quando o teclado abre. */
if (navigator.standalone === true) {
  const raiz = document.documentElement;
  raiz.classList.add('app-ios');
  function medeFundo() {
    // O Safari pode manter as dimensões de screen na orientação vertical.
    const largura = window.innerWidth;
    const rodado = Math.abs(largura - screen.height) < Math.abs(largura - screen.width);
    const altura = rodado ? screen.width : screen.height;
    const larguraEcra = rodado ? screen.height : screen.width;
    const inteira = Math.abs(largura - larguraEcra) <= 2 && Math.abs(altura - window.innerHeight) <= 100;
    raiz.style.setProperty('--altura-ios', inteira ? altura + 'px' : '100lvh');
  }
  medeFundo();
  window.addEventListener('pageshow', medeFundo);
  window.addEventListener('resize', medeFundo);
  window.addEventListener('orientationchange', () => requestAnimationFrame(medeFundo));
}

const estado = {
  jogadores: guardado.le(),
  maior: false,
  modo: null,
  aquece: true, // a noite aquece sempre: sobe um nível a cada 15 cartas
  nivelMix: (() => { try { return +localStorage.getItem('swipy-nivel-mix') || 2; } catch { return 2; } })(),
  jogo: null,
  /* Quem lidera sozinho o ranking: quando muda, sai a carta "O rei manda" */
  rei: (() => { try { return localStorage.getItem('swipy-rei'); } catch { return null; } })(),
  reiPendente: null,
  /* Ranking dos desafios: pontos por jogador (id: número). Não tem nada a ver com bebidas. */
  pontos: (() => { try { localStorage.removeItem('swipy-golos'); return JSON.parse(localStorage.getItem('swipy-pontos')) || {}; } catch { return {}; } })(),
  /* Pontos perdidos por quem passa um desafio (configurável no ranking) */
  /* Pontos que cada vencedor do jogo do balão recebe (configurável no ranking) */
  pontosBalao: (() => { try { return +localStorage.getItem('swipy-pontos-balao') || 20; } catch { return 20; } })(),
  // Jogos que não saem no Swipy (por omissão saem todos)
  jogosDesligados: (() => { try { return new Set(JSON.parse(localStorage.getItem('swipy-jogos-desligados')) || []); } catch { return new Set(); } })(),
  penalizacao: (() => { try { localStorage.removeItem('swipy-penalizacao'); return +localStorage.getItem('swipy-penalizacao-golos') || 2; } catch { return 2; } })(),
};
const ecra = $('#ecra');
const folha = $('#folha');

const img = (nome, classe, texto = '') => `<img class="${classe}" src="img/${nome}.webp?v=${nome === 'mix' ? 28 : nome === 'ronda' ? 8 : 7}" alt="${texto}" draggable="false">`;
const logotipo = `<span class="logo">${img('logo', 'letras', 'Swipy')}</span>`;
const calor = (n) => `<span class="calor" role="img" aria-label="Nível ${n} de 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'aceso' : ''}">${icone('chama')}</i>`).join('')}</span>`;
const retrato = (j, classe = '') => fotoValida(j.foto)
  ? `<img class="retrato foto ${classe}" data-genero="${j.genero}" src="${j.foto}" alt="" draggable="false">`
  : `<img class="retrato ${classe}" data-genero="${j.genero}" src="img/avatares/${j.avatar}.webp?v=7" alt="" draggable="false">`;
const CAMARA = '<svg class="icone-camara" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 015.5 6H8l1.6-2h4.8L16 6h2.5A2.5 2.5 0 0121 8.5v9a2.5 2.5 0 01-2.5 2.5h-13A2.5 2.5 0 013 17.5z"/><circle cx="12" cy="12.5" r="3.6"/></svg>';
/* Botões para tirar ou tirar fora a foto, nas folhas de avatares. id 'eu' é este telemóvel na party. */
const opcoesFoto = (j, id) => `
  <div class="foto-opcoes">
    <label class="botao quente tirar-foto">${CAMARA}${j.foto ? 'Tirar outra foto' : 'Tirar foto'}
      <input type="file" accept="image/*" capture="user" data-foto="${id}" class="escondido"></label>
    ${j.foto ? `<button class="botao escuro" data-acao="tiraFoto" data-id="${id}">Remover a foto</button>` : ''}
  </div>
  <p class="nota centro foto-ou">ou escolhe um avatar</p>`;
/* O jogador que se está a juntar: género escolhido e o avatar que vai receber. */
const novo = { genero: null, avatar: null };
/* Cara ainda por escolher: uma silhueta, até haver género */
const SILHUETA = `<span class="previa vazia" aria-hidden="true">${icone('pessoa')}</span>`;
/* alvo: 'novo' (quem se está a juntar) ou 'euform' (este telemóvel, antes de entrar na party) */
const previaDe = (j, alvo) => j.genero
  ? `<button type="button" class="previa" data-acao="folhaAvatar" data-alvo="${alvo}" aria-label="Escolher o avatar ou tirar uma foto">${retrato(j)}</button>`
  : SILHUETA;
const previa = () => previaDe(novo, 'novo');
/* F*ck, marry, kiss: cada escolha com a sua cor e o seu desenho */
const ESCOLHAS = [['Ficava'], ['Casava'], ['Beijava']];
const ICONE_FMK = {
  Ficava: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 1.5-4 2-6 1.5.5 2 1.5 2.5 2.5C12 8 12.5 5 12 2z"/></svg>',
  Casava: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 2h6l2 3-5 4-5-4z"/><path fill="none" stroke="currentColor" stroke-width="2.6" d="M12 9.5a6 6 0 110 12 6 6 0 010-12z"/></svg>',
  Beijava: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12c3-5 6-6 8-4.5L12 9l2-1.5c2-1.5 5-.5 8 4.5-3 4.5-6.5 6-10 6s-7-1.5-10-6zm4.5 0c2.5 1 8.5 1 11 0-2.5-.4-8.5-.4-11 0z"/></svg>',
};
const nomes = (lista) => limpa(lista.length > 1 ? `${lista.slice(0, -1).map((j) => j.nome).join(', ')} e ${lista.at(-1).nome}` : lista[0].nome);
/* Quem começa num mini-jogo ou num duelo */
const comeca = (j) => `<p class="vez com-retrato comeca">${retrato(j)}Começa ${artigo(j, 'a', 'o')} ${limpa(j.nome)}</p>`;
const vez = (j, minha = party.ativa && j.id === party.eu.id) => `<p class="vez com-retrato${minha ? ' minha' : ''}">${retrato(j)}${limpa(j.nome)}${minha ? '<small>a tua vez</small>' : ''}</p>`;
/* Party: quem é este telemóvel, e os dados do formulário para criar ou entrar */
const euJogador = () => estado.jogadores.find((j) => j.id === party.eu?.id) ?? party.eu;
const euForm = party.guardado() ?? { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nome: '', genero: null, avatar: null };
let codigoPendente = null;

/* ---------- Ecrãs ---------- */

const ecras = {
  inicio: () => `
    <section class="inicio">
      <header>${logotipo}</header>
      <div class="palco">
        ${img('mascote', 'mascote', 'Carta de jogar com chifres e cauda de diabo')}
        <p class="autocolante um">então, quem começa?</p>
        <p class="autocolante dois">tu não, de certeza</p>
      </div>
      <div class="convite">
        <h1>Uma carta.<br><em>Zero vergonha.</em></h1>
        <p>Perguntas, desafios e segredos para uma noite com amigos. Há conteúdo íntimo, por isso é só para maiores de 18.</p>
        <button class="botao cheio" data-acao="entra">Tenho +18 anos, jogar</button>
        <nav aria-label="Redes sociais">
          <a href="https://www.instagram.com/swipy_pt/" target="_blank" rel="noopener">Instagram</a>
          <a href="https://www.tiktok.com/@swipy.game" target="_blank" rel="noopener">TikTok</a>
        </nav>
      </div>
    </section>`,

  jogadores() {
    const lista = estado.jogadores;
    const falta = 2 - lista.length;
    return `
    <section class="pagina estreita">
      <header class="topo entre"><button class="redondo" data-acao="vai" data-para="inicio" aria-label="Voltar ao início">${icone('voltar')}</button>
        ${lista.length ? `<button class="nova-mesa" data-acao="novaMesa"><span aria-hidden="true">${icone('mais')}</span>Nova mesa</button>` : ''}</header>
      <h1>Quem está<br><em>na mesa?</em></h1>
      <button class="party-entrada" data-acao="vai" data-para="party">
        <span class="party-telemoveis" aria-hidden="true"><i></i><i></i></span>
        <span><b>Cada um no seu telemóvel</b><small>Cria uma party ou entra com um código</small></span></button>
      <form class="novo" id="novo" autocomplete="off">
        <div class="novo-linha">
          ${previa()}
          <div class="campo"><input id="nome" maxlength="16" placeholder="${novo.genero ? 'Nome do jogador' : 'Escolhe o género'}" aria-label="Nome do jogador" enterkeyhint="done"></div>
          <button type="submit" class="juntar" data-acao="junta" aria-label="Juntar à mesa">${icone('mais')}</button>
        </div>
        <div class="generos" role="radiogroup" aria-label="Género">${[['M', 'Mulher', 'm3'], ['H', 'Homem', 'h1']].map(([g, nome, a]) => `
          <button type="button" role="radio" data-acao="genero" data-genero="${g}" aria-checked="${novo.genero === g}">
            ${retrato({ genero: g, avatar: a })}${nome}</button>`).join('')}</div>
      </form>
      ${lista.length ? `<ul class="jogadores">${lista.map((j) => `
        <li data-jogador="${limpa(j.id)}"><button class="troca" data-acao="avatares" data-id="${j.id}" aria-label="Mudar o avatar de ${limpa(j.nome)}">${retrato(j)}</button><b>${limpa(j.nome)}</b>
          <button class="redondo pequeno" data-acao="tira" data-id="${j.id}" aria-label="Tirar ${limpa(j.nome)}">${icone('fechar')}</button></li>`).join('')}</ul>
        <p class="nota">Toca na cara para mudar o avatar ou tirar uma foto.</p>`
      : `<p class="nota">Escolhe Mulher ou Homem, escreve o nome e toca em +. Toca na cara para escolher o avatar ou tirar uma foto.</p>`}
      <footer class="rodape"><button class="botao cheio" data-acao="vai" data-para="jogos" ${falta > 0 ? 'disabled' : ''}>${
        falta > 0 ? (falta === 2 ? 'Faltam 2 jogadores' : 'Falta 1 jogador') : `Continuar com ${lista.length}`}</button></footer>
    </section>`;
  },

  jogos: () => `
    <section class="pagina">
      <header class="topo entre">
        <button class="marca" data-acao="vai" data-para="inicio" aria-label="Swipy, ir para o início">${logotipo}</button>
        <button class="grupo" data-acao="vai" data-para="${party.ativa ? 'party' : 'jogadores'}" aria-label="Mudar jogadores, ${estado.jogadores.length} na mesa">${estado.jogadores.slice(0, 4).map((j) => retrato(j)).join('')}${estado.jogadores.length > 4 ? `<span class="mais">+${estado.jogadores.length - 4}</span>` : ''}</button>
      </header>
      <h1>O que vai ser<br><em>esta noite?</em></h1>
      <ul class="modos">${MODOS.map((m) => {
        const falta = m.requisito?.(estado.jogadores);
        return `<li><button class="modo" data-modo="${m.id}" data-acao="abre" ${falta ? 'data-fechado' : ''}>
          ${img(m.id, 'figura')}<span class="modo-texto"><b>${m.nome}</b><small>${falta ?? m.frase}</small>${calor(m.calor)}</span></button></li>`;
      }).join('')}</ul>
      <p class="nota centro">Ninguém é obrigado a nada. Passem as cartas que quiserem, e água também conta como golo.</p>
    </section>`,

  jogo: () => `<section class="mesa">${desenhaCarta(estado.jogo.carta)}</section>`,

  party() {
    const a = party.ativa;
    if (!a) {
      const e = euForm;
      return `
    <section class="pagina estreita party">
      <header class="topo entre"><button class="redondo" data-acao="vai" data-para="jogadores" aria-label="Voltar">${icone('voltar')}</button></header>
      <h1>Cada um no<br><em>seu telemóvel</em></h1>
      <p class="party-lead">Todos veem a mesma carta ao mesmo tempo. Votos e segredos ficam no telemóvel de cada um.</p>
      <form class="novo" id="eu-form" autocomplete="off">
        <div class="novo-linha">
          ${previaDe(e, 'euform')}
          <div class="campo"><input id="eu-nome" maxlength="16" placeholder="${e.genero ? 'O teu nome' : 'Escolhe o género'}" aria-label="O teu nome" value="${limpa(e.nome ?? '')}" enterkeyhint="done"></div>
        </div>
        <div class="generos" role="radiogroup" aria-label="Género">${[['M', 'Mulher', 'm3'], ['H', 'Homem', 'h1']].map(([g, nome, av]) => `
          <button type="button" role="radio" data-acao="generoEu" data-genero="${g}" aria-checked="${e.genero === g}">
            ${retrato({ genero: g, avatar: av })}${nome}</button>`).join('')}</div>
      </form>
      <button class="botao cheio" data-acao="criaParty">Criar party</button>
      <p class="party-ou"><span>ou entra numa que já existe</span></p>
      <form class="party-entrar" id="entrar-form" autocomplete="off">
        <div class="campo codigo"><input id="codigo" maxlength="4" placeholder="Código" aria-label="Código da party" autocapitalize="characters" spellcheck="false" enterkeyhint="go" value="${limpa(codigoPendente ?? party.ultimoCodigo())}"></div>
        <button type="submit" class="botao escuro" data-acao="entraParty">Entrar</button>
      </form>
    </section>`;
    }
    const lista = estado.jogadores;
    const emJogo = a.anfitriao ? !!estado.jogo : a.ultimo?.ecra === 'jogo';
    return `
    <section class="pagina estreita party">
      <header class="topo entre">
        <button class="redondo" data-acao="saiParty" aria-label="Sair da party">${icone('fechar')}</button>
      </header>
      <div class="party-cartao">
        <p>Código da party</p>
        <button class="party-codigo" data-acao="partilhaParty" aria-label="Partilhar o código ${a.codigo}">${a.codigo.split('').map((l) => `<span>${l}</span>`).join('')}</button>
        <div class="party-qr" aria-hidden="true">${qrDaParty()}</div>
        <button class="botao quente partilhar" data-acao="partilhaParty">${PARTILHAR}Partilhar a party</button>
      </div>
      <h2 class="party-titulo">Na mesa <small>${lista.length}</small></h2>
      <ul class="jogadores">${lista.map((j) => {
        const ligado = a.online.has(j.id);
        return `
        <li data-jogador="${limpa(j.id)}"${ligado ? '' : ' class="desligado"'}>${j.id === a.eu.id
            ? `<button class="troca" data-acao="avatarParty" aria-label="Mudar o teu avatar">${retrato(j)}</button>` : retrato(j)}
          <b>${limpa(j.nome)}${j.id === a.eu.id ? ' <small>(tu)</small>' : ''}</b>
          ${j.id === a.anfitriaoId ? `<span class="party-coroa" role="img" aria-label="Anfitrião">${COROA}</span>` : ligado ? '' : '<span class="party-estado">Desligado</span>'}
          ${a.anfitriao && j.id !== a.eu.id ? `<button class="redondo pequeno" data-acao="expulsaParty" data-id="${j.id}" aria-label="Expulsar ${limpa(j.nome)}">${icone('fechar')}</button>` : ''}</li>`;
      }).join('')}</ul>
      <footer class="rodape">${a.anfitriao
        ? `${estado.jogo ? '<button class="botao escuro" data-acao="vai" data-para="jogo">Voltar ao jogo</button>' : ''}
           <button class="botao cheio" data-acao="vai" data-para="jogos" ${lista.length < 2 ? 'disabled' : ''}>${lista.length < 2 ? 'À espera de mais jogadores' : estado.jogo ? 'Mudar de modo' : 'Escolher o modo'}</button>`
        : emJogo ? '<button class="botao cheio" data-acao="voltaJogo">Voltar ao jogo</button>'
        : '<p class="nota centro party-espera">À espera que o anfitrião escolha o modo…</p>'}</footer>
    </section>`;
  },
};

const COROA = '<svg class="coroa" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 3.5L12 4l4.5 7.5L21 8l-2 11H5z" fill="#ffc843" stroke="#c98a00" stroke-width="1.2" stroke-linejoin="round"/><circle cx="3" cy="7.5" r="1.6" fill="#ffc843"/><circle cx="12" cy="3.5" r="1.6" fill="#ffc843"/><circle cx="21" cy="7.5" r="1.6" fill="#ffc843"/></svg>';
const PARTILHAR = '<svg class="icone-partilhar" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg>';

/* Código QR do convite: a biblioteca só carrega quando é precisa */
function linkDaParty() {
  return `${location.origin}${location.pathname}${new URLSearchParams(location.search).has('local') ? '?local' : ''}#entrar-${party.ativa.codigo}`;
}
function qrDaParty() {
  if (!window.qrcode) {
    carregaScript('js/vendor/qrcode.js?v=1').then(() => { if (atual === 'party' && party.ativa) mostra('party'); }).catch(() => {});
    return '';
  }
  const qr = qrcode(0, 'M');
  qr.addData(linkDaParty());
  qr.make();
  return qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}

/* ---------- Cartas ---------- */

const tamanho = (texto) => (texto.length < 45 ? 'g' : texto.length < 95 ? 'm' : 'p');

const brasasBatata = `<div class="batata-brasas" aria-hidden="true">${Array.from({ length: 36 }, (_, i) =>
  `<i style="--angulo:${i * 137.5}deg;--comprimento:${8 + i * 7 % 25}px;--distancia:${17 + i * 13 % 21}vmin;--atraso:-${i * 113 % 1800}ms"></i>`
).join('')}</div>`;

const cartas = {
  texto: (c) => `
      ${c.esquerda ? `<span class="selo esquerda" aria-hidden="true">${c.esquerda}</span><span class="selo direita" aria-hidden="true">${c.direita}</span>` : ''}
      ${img(c.dourada ? 'dourada' : c.figura, c.dourada ? 'figura dourada' : 'figura')}
      <div class="carta-corpo">
        ${c.quem ? vez(c.quem) : c.nome ? `<p class="vez">${limpa(c.nome)}</p>` : ''}
        ${c.dupla ? `<p class="dupla">${c.dupla.map((j) => retrato(j)).join('')}</p>` : ''}
        ${c.opcoes
          ? `<p class="opcoes"><span data-t="${tamanho(c.opcoes[0])}">${limpa(c.opcoes[0])}</span><i>ou</i><span data-t="${tamanho(c.opcoes[1])}">${limpa(c.opcoes[1])}</span></p>`
          : `<p class="texto" data-t="${tamanho(c.texto)}">${limpa(c.texto)}</p>`}
      </div>`,

  ranking: (c) => {
    const feitas = c.candidatos.filter((j) => Object.values(c.escolhas).includes(j.id)).length;
    const pronto = feitas === Math.min(3, c.candidatos.length);
    return `
      ${vez(c.quem)}
      <h2 class="fmk-titulo">Ficava, casava ou beijava?</h2>
      <ul class="fmk" style="--n:${c.candidatos.length}">${c.candidatos.map((j) => {
        const minha = ESCOLHAS.find(([a]) => c.escolhas[a] === j.id)?.[0];
        return `
        <li class="pessoa" ${minha ? `data-escolha="${minha}"` : ''}>
          <span class="pessoa-cara">${retrato(j)}${minha ? `<i class="selo-fmk" aria-hidden="true">${ICONE_FMK[minha]}</i>` : ''}</span>
          <b>${limpa(j.nome)}</b>
          ${ESCOLHAS.map(([a]) => `<button class="escolha" data-acao="ranking" data-id="${j.id}" data-escolha="${a}" aria-pressed="${c.escolhas[a] === j.id}" ${c.escolhas[a] && c.escolhas[a] !== j.id ? 'data-usada' : ''} aria-label="${a} ${limpa(j.nome)}">${ICONE_FMK[a]}${a}</button>`).join('')}
        </li>`;
      }).join('')}</ul>
      <p class="fmk-estado" role="status">${pronto ? 'Feito! Agora defende as escolhas.' : `${feitas} de ${Math.min(3, c.candidatos.length)} escolhidas`}</p>`;
  },

  minas: (c) => `
      ${estado.jogo.acabou ? '<p class="vez">Acabaram as bombas</p>' : vez(estado.jogo.quem)}
      <h2>${{ 0: 'Sobreviveram todos', 1: 'Falta 1 bomba' }[estado.jogo.bombas] ?? `Faltam ${estado.jogo.bombas} bombas`}</h2>
      <div class="campo-minas">${c.casas.map((casa, i) => `
        <button data-acao="mina" data-i="${i}" ${casa.aberta ? `data-aberta="${casa.bomba ? 'bomba' : 'salvo'}"` : ''} aria-label="Casa ${i + 1}${casa.aberta ? (casa.bomba ? ', bomba' : ', salvo') : ''}">${
          casa.aberta ? (casa.bomba ? img('mines', '') : icone('certo')) : ''}</button>`).join('')}</div>`,

  passa: (c) => `
      ${retrato(c.quem, 'enorme')}
      <h2>Passa o telemóvel ${artigo(c.quem, 'à', 'ao')} ${limpa(c.quem.nome)}</h2>
      <p>${c.nota}</p>`,

  voto: (c) => `
      ${vez(c.quem)}
      <h2>Com quem fazias par?</h2>
      <p class="mini-regra">Escolhe pelo menos uma pessoa. Podes escolher várias.</p>
      <ul class="lista">${c.candidatos.map((j) => `
        <li><button class="candidato linha" data-acao="voto" data-id="${j.id}" aria-pressed="${c.votos.has(j.id)}">${retrato(j)}<b>${limpa(j.nome)}</b>${icone('coracao')}</button></li>`).join('')}</ul>`,

  casais: (c) => `
      ${img(c.figura, 'figura')}
      <h2>${c.casais.length ? (c.casais.length === 1 ? 'Formou-se um par!' : `Formaram-se ${c.casais.length} pares!`) : 'Nenhum par'}</h2>
      ${c.casais.length
        ? (estado.modo.id === 'mix' ? '<p>Quem foi fica em segredo. Até ao fim do jogo, as cartas a dois vão juntar cada par.</p>' : '<p>Quem foi fica em segredo. Agora joga toda a gente, e quem fez par vai receber umas cartas mais picantes.</p>')
        : '<p>Ninguém votou em quem votou em si. Bebam todos e votem outra vez, ou continuem só com perguntas.</p>'}`,

  escrita: (c) => ecraAnonimo(c.quem, c.desafio ? 2 : 1, c.rascunho, `${c.feitos} de ${c.total} já escreveram`),

  roleta: (c) => roleta.desenha(c),

  duelo: (c) => `
      <p class="duelo">${retrato(c.duo[0])}<i>VS</i>${retrato(c.duo[1])}</p>
      <p class="mini-quem">${limpa(c.duo[0].nome)} contra ${limpa(c.duo[1].nome)}</p>
      ${comeca(c.duo[0])}
      <p class="texto" data-t="${tamanho(c.texto)}">${limpa(c.texto)}</p>
      <p class="mini-regra">A mesa é o árbitro. Quem ganhar leva ${PONTOS.duelo} pontos; quem perder bebe 2 golos.</p>`,

  regra: (c) => `
      ${img('regra', 'figura especial')}
      <p class="etiqueta-carta">Nova regra para as próximas 10 cartas</p>
      <p class="texto" data-t="${tamanho(c.texto)}">${limpa(c.texto)}</p>`,

  balao(c) {
    const equipa = (e, i, extra = '') => `
      <li class="balao-equipa ${extra}" data-i="${i}" ${e.baloes != null ? 'data-jogou' : ''}>
        <span class="balao-caras">${e.membros.map((j) => retrato(j)).join('')}</span>
        <span class="balao-nomes"><small>Equipa ${i + 1}</small><b>${nomes(e.membros)}</b></span>
        ${e.baloes != null ? `<span class="balao-n">${c.modo === 'posicoes' ? `${e.baloes}<small>${e.baloes === 1 ? 'posição' : 'posições'}</small>` : `${BALAO}${e.baloes}`}</span>` : extra.includes('fora') ? '' : '<span class="balao-estado">Por jogar</span>'}
      </li>`;
    const atual = c.equipas[c.atual];
    const podeContar = !party.convidado || podeFazer('balaoConta', party.eu.id);
    switch (c.fase) {
      case 'anuncio': return `
      ${img('balao', 'figura especial')}
      <p class="etiqueta-carta">Jogo de equipas</p>
      <h2 class="balao-titulo">É hora do jogo do balão!</h2>
      <p>Equipas de 2, sorteadas. Cada equipa tem 1 minuto. Ganha ${estado.pontosBalao} pontos cada um quem fizer mais.</p>
      <div class="balao-modos">
        <p><b>Sem balões</b>Fazer o máximo de posições diferentes, à vossa escolha.</p>
        <p><b>Com balões</b>Rebentar o máximo de balões, sem usar as mãos.</p>
      </div>`;
      case 'formacao': return `
      <div class="balao-pares">
        <h2>A formar equipas</h2>
        <div class="par-anel" aria-hidden="true">
          ${c.equipas.flatMap(e => e.membros).map(j => `<span class="par-voo" hidden>${retrato(j)}</span>`).join('')}
        </div>
        <div class="par-legendas" aria-live="polite">
          ${c.equipas.map((e, i) => `<div class="par-nomes" hidden><small>Equipa ${i + 1} de ${c.equipas.length}</small><strong>${nomes(e.membros)}</strong></div>`).join('')}
        </div>
      </div>`;
      case 'equipas': return `
      ${img('balao', 'balao-topo')}
      <h2>${c.equipas.some((e) => e.baloes != null) ? 'Resultados até agora' : 'As equipas'}</h2>
      <ul class="balao-lista">${c.equipas.map((e, i) => equipa(e, i)).join('')}</ul>
      <p class="mini-regra">A roleta escolhe quem joga. Cada equipa joga uma vez.</p>`;
      case 'sorteio': {
        // A mesma roda da Roleta, com uma equipa em cada fatia
        const s = c.sorteio, passo = 360 / s.lista.length;
        const saiu = s.parou ? c.equipas[s.lista[s.alvo]] : null;
        return `
      <p class="roleta-regra">${s.desempate ? 'Desempate! Quem ganha?' : 'Que equipa joga a seguir?'}</p>
      <div class="aro" aria-hidden="true">
        <div class="disco" style="--passo:${passo}deg;--diametro:${Math.min(16, 110 / s.lista.length)}%;transform:rotate(${s.parou ? s.graus % 360 : 0}deg)">
          ${s.lista.map((i, k) => `<div class="raio" style="--angulo:${passo * k}deg"><span class="raio-equipa">${c.equipas[i].membros.map((j) => retrato(j)).join('')}</span></div>`).join('')}
        </div>
        <div class="centro-roleta">${saiu ? `<span class="centro-equipa">${saiu.membros.map((j) => retrato(j)).join('')}</span>` : img('roleta', 'premio figura')}</div>
      </div>
      <h2 class="roleta-nome" role="status" aria-live="polite">${saiu ? nomes(saiu.membros) : 'A girar…'}</h2>`;
      }
      case 'escolhida': case 'a contar': return `
      <p class="dupla grande">${atual.membros.map((j) => retrato(j)).join('')}</p>
      <h2>Joga ${nomes(atual.membros)}</h2>
      <div class="mini-tempo" data-fase="${c.fase === 'a contar' ? 'a contar' : 'pronto'}" style="--p:${c.fase === 'a contar' ? (c.restante / 60) * 100 : 100}">
        <b id="tempo">${c.fase === 'a contar' ? c.restante : 60}</b>${c.fase === 'a contar' ? '' : '<small>segundos</small>'}</div>
      <p class="mini-regra">${c.modo === 'posicoes' ? 'Façam o máximo de posições diferentes até o tempo acabar.' : 'Sem mãos!'}</p>`;
      case 'registo': return `
      <p class="dupla grande">${atual.membros.map((j) => retrato(j)).join('')}</p>
      <h2>${c.modo === 'posicoes' ? 'Quantas posições fizeram?' : 'Quantos balões rebentaram?'}</h2>
      <p class="mini-quem">${nomes(atual.membros)}</p>
      <div class="balao-contador">
        ${podeContar ? `<button class="redondo grande" data-acao="balaoConta" data-d="-1" aria-label="Menos um balão">${icone('menos')}</button>` : ''}
        <output aria-live="polite">${c.contagem}</output>
        ${podeContar ? `<button class="redondo grande" data-acao="balaoConta" data-d="1" aria-label="Mais um balão">${icone('mais')}</button>` : ''}
      </div>`;
      case 'desempate': return `
      <h2>Empate com ${c.equipas[c.empatadas[0]].baloes} ${c.modo === 'posicoes' ? 'posições' : 'balões'}!</h2>
      <ul class="balao-lista">${c.empatadas.map((i) => equipa(c.equipas[i], i)).join('')}</ul>
      <p class="mini-regra">Regra do desempate: a roleta escolhe a equipa vencedora.</p>`;
      case 'fim': {
        const ordem = c.equipas.map((e, i) => i).sort((a, b) => (b === c.vencedora) - (a === c.vencedora) || c.equipas[b].baloes - c.equipas[a].baloes);
        const venc = c.equipas[c.vencedora];
        return `
      <div class="rei-retrato balao-vencedores">${COROA}<p class="dupla grande">${venc.membros.map((j) => retrato(j)).join('')}</p></div>
      <h2 class="rei-titulo">Ganharam ${nomes(venc.membros)}!</h2>
      <p>${c.empatadas ? `Empate com ${venc.baloes} ${c.modo === 'posicoes' ? 'posições' : 'balões'}, decidido na roleta. ` : ''}+${estado.pontosBalao} pontos para cada um.</p>
      <ul class="balao-lista classificacao">${ordem.map((i, k) => equipa(c.equipas[i], i, k === 0 ? 'ganhou' : '')).join('')}</ul>`;
      }
    }
    return '';
  },
  verdade(c) {
    const quem = c.ordem[c.feitas];
    const s = c.suspeito;
    return `
      <div class="verdade-cena">
        <div class="verdade-foto">
          <div class="verdade-suspeito">
            ${retrato(s, 'enorme')}
            ${img('verdade', 'figura especial verdade-lupa')}
            <span class="verdade-selo">${artigo(s, 'Suspeita', 'Suspeito')}</span>
          </div>
        </div>
        <h2 class="verdade-nome">${limpa(s.nome)}</h2>
        <p>Todos fazem uma pergunta à vez. <br>${artigo(s, 'Ela', 'Ele')} tem de dizer a verdade.</p>
      </div>
      <div class="verdade-folha">
        ${quem ? `<p class="verdade-agora" aria-live="polite">${retrato(quem)}<span><b>${limpa(quem.nome)}</b> faz a ${c.feitas + 1}.ª pergunta</span></p>` : ''}
        <ol class="verdade-rol" aria-label="Ordem das perguntas">${c.ordem.map((j, i) => `
          <li data-estado="${i < c.feitas ? 'feita' : i === c.feitas ? 'agora' : 'falta'}">${limpa(j.nome)}<span class="escondido">${i < c.feitas ? ', já perguntou' : i === c.feitas ? ', a perguntar' : ', falta'}</span></li>`).join('')}
        </ol>
      </div>`;
  },

  moeda(c) {
    const [a, b] = c.lados;
    const saiu = c.fase === 'saiu';
    const lado = (j, i) => `<div class="moeda-jogador${saiu ? (c.escolhido === j ? ' escolhido' : ' fora') : ''}">${retrato(j)}<b>${limpa(j.nome)}</b></div>`;
    return `
      <div class="moeda-duelo">${lado(a, 0)}<span class="moeda-vs">ou</span>${lado(b, 1)}</div>
      <div class="moeda-palco" aria-hidden="true">
        ${c.fase === 'pronto' ? img('moeda', 'figura especial moeda-mascote') : `<div class="moeda-salto"><div class="moeda" style="transform:rotateX(${saiu ? c.graus : 0}deg)">
          <div class="moeda-face">${retrato(a)}</div><div class="moeda-face verso">${retrato(b)}</div>
        </div></div>`}
        <span class="moeda-sombra"></span>
      </div>
      <p class="moeda-estado" role="status" aria-live="polite">${saiu ? `Saiu ${artigo(c.escolhido, 'a', 'o')} <b>${limpa(c.escolhido.nome)}</b>!` : c.fase === 'a rodar' ? 'A moeda está no ar…' : 'Quem sair faz o desafio'}</p>
      <div class="moeda-desafio${saiu ? ' revelado' : ''}"><small>${saiu ? `${limpa(c.escolhido.nome)}, o desafio é teu` : 'O desafio'}</small><p>${limpa(c.texto)}</p></div>`;
  },

  euro(c) {
    const ganhos = c.abertas.length * PONTOS_EURO;
    const fim = c.fase !== 'jogar';
    const titulo = c.fase === 'rebentou' ? `Boom! ${limpa(c.quem.nome)} encontrou a mina`
      : c.fase === 'ganhou' ? `${limpa(c.quem.nome)} leva ${ganhos} pontos!`
      : c.abertas.length ? `${ganhos} pontos em jogo` : 'Bem-vindo ao Euro Minas!';
    return `
      ${c.fase === 'jogar' ? vez(c.quem) : ''}
      <h2 class="euro-titulo">${titulo}</h2>
      <div class="euro-tabuleiro" data-fase="${c.fase}">${Array.from({ length: 9 }, (_, i) => {
        const aberta = c.abertas.includes(i), mina = i === c.mina;
        const mostra = aberta || (c.fase === 'rebentou' && mina) || (fim && mina);
        const estadoCasa = mostra ? (mina ? 'mina' : 'premio') : '';
        return `<button data-acao="euroAbre" data-i="${i}" ${estadoCasa ? `data-aberta="${estadoCasa}"` : ''} ${fim || aberta ? 'disabled' : ''} aria-label="Casa ${i + 1}${estadoCasa === 'mina' ? ', mina' : estadoCasa ? ', 100 pontos' : ''}">${
          estadoCasa === 'mina' ? img('mines', '') : estadoCasa ? '<b>+100</b>' : '<span>?</span>'}</button>`;
      }).join('')}</div>
      ${c.fase === 'jogar'
        ? `<p class="mini-regra">${c.abertas.length ? `Paras e ficas com ${ganhos}, ou arriscas mais uma?` : 'Há 1 mina e 8 prémios de 100 pontos. Escolhe até 3 casas, uma de cada vez. Se apanhares a mina, perdes tudo.'}</p>`
        : c.fase === 'rebentou'
          ? `<div class="euro-castigo"><small>Castigo</small><p>${limpa(c.castigo)}</p></div>`
          : `<p class="mini-regra">Os pontos já estão no ranking.</p>`}`;
  },

  batata(c) {
    const com = c.ordem[c.com];
    if (c.fase === 'pronto') return `
      <div class="vulcao-palco" aria-hidden="true">
        <i></i><i></i><i></i><i></i><i></i><i></i>
        ${img('batata', 'figura especial')}
      </div>
      <div class="vulcao-info">
        <div class="vulcao-desafio">
          <div><small>Tema</small><h2>${limpa(c.tema)}</h2></div>
          <div class="vulcao-letra"><small>Letra</small><b>${limpa(c.letra)}</b></div>
        </div>
        <p>Diz uma resposta que comece por <strong>${limpa(c.letra)}</strong> e passa a batata. Não vale repetir! Quem a tiver quando rebentar bebe <strong>2 golos</strong>.</p>
        ${comeca(com)}
      </div>`;
    // A arder: a cara de quem tem a batata em grande, o nome e o tempo que falta
    if (c.fase === 'a arder') {
      const r = Math.max(0, Math.ceil((c.fim - Date.now()) / 1000));
      return `
      <div class="batata-dono">${retrato(com, 'enorme')}${img('batata', 'batata-mini arde')}</div>
      <h2 class="batata-nome">${limpa(com.nome)}</h2>
      <div class="mini-tempo batata-fogo" data-fase="a contar" style="--p:${(r / c.tempo) * 100}">
        <b id="tempo">${r}</b>
        ${'<i aria-hidden="true"></i>'.repeat(12)}
        ${img('faisca', 'faisca')}
      </div>
      <p class="batata-tema pequeno">${limpa(c.tema)} · <b>${c.letra}</b></p>`;
    }
    return `
      <div class="rebentou">${retrato(c.perdeu, 'enorme')}</div>
      <div class="batata-legenda">
        <h2>Rebentou na mão ${artigo(c.perdeu, 'da', 'do')} ${limpa(c.perdeu.nome)}!</h2>
        <p>Bebe 2 golos.</p>
      </div>`;
  },
  matchAnuncio: (c) => `
      ${img('matchme', 'figura especial')}
      <p class="etiqueta-carta">Ronda do match</p>
      <h2>Quem faz par com quem?</h2>
      <p>Cada um vota em segredo com quem fazia par. Os pares que derem match ficam juntos até ao fim do jogo: as cartas a dois vão juntá-los.</p>
      <p class="mini-regra">Ninguém fica a saber quem votou em quem.</p>`,
  anonimoAnuncio: (c) => `
      ${img('desafioverdade', 'figura especial')}
      <p class="etiqueta-carta">Ronda anónima</p>
      <h2>Toda a gente escreve em segredo</h2>
      <p>Cada um escreve um desafio ou uma pergunta e uma verdade sobre alguém da mesa.</p>
      <p class="mini-regra">Depois as cartas vão aparecendo misturadas no jogo, sem dizer quem as escreveu.</p>`,
  rei: (c) => `
      <div class="rei-retrato">${COROA}${retrato(c.rei, 'enorme')}</div>
      <p class="etiqueta-carta">Novo líder com ${c.pontos} pontos</p>
      <h2 class="rei-titulo">${limpa(c.rei.nome)} é ${artigo(c.rei, 'a nova rainha', 'o novo rei')}!</h2>
      <p class="rei-ordem">${artigo(c.rei, 'A rainha', 'O rei')} manda: dita uma ordem e a mesa toda tem de a cumprir.</p>
      <p class="rei-castigo">Quem não cumprir bebe 3 golos.</p>`,
  poder: (c) => `
      ${retrato(c.dono, 'enorme')}
      <p class="etiqueta-carta">${limpa(c.dono.nome)} ganhou um poder</p>
      <h2 class="poder-nome">${c.nome}</h2>
      <p>${c.descricao}.</p>
      <p class="mini-regra">Usa-se já, antes de passar à próxima carta.</p>`,

  ronda: (c) => `
      ${img('ronda', 'figura especial')}
      <p class="etiqueta-carta">Ronda temática</p>
      <h2 class="poder-nome">${c.ronda.nome}</h2>
      <p>As próximas 5 cartas são todas sobre isto, à vez de cada um.</p>`,

  votacao(c) {
    if (c.fase === 'pronto') return `
      ${img('votacao', 'figura especial')}
      <p class="etiqueta-carta">Votação secreta</p>
      <p class="texto" data-t="${tamanho(c.texto)}">${limpa(c.texto)}</p>
      <p class="mini-regra">O telemóvel passa por todos e toda a gente tem de votar. No fim, o mais votado bebe 2 golos.</p>`;
    if (c.fase === 'votoParty') {
      const eu = euJogador();
      const faltam = party.faltam(c.votaram);
      if (c.votaram.includes(eu.id)) return `
      ${retrato(eu, 'enorme')}
      <h2>Voto guardado</h2>
      <p>${faltam.length ? `À espera de ${nomes(faltam)}.` : 'A contar os votos…'}</p>`;
      return `
      ${vez(eu, false)}
      <h2>${limpa(c.texto)}</h2>
      <p class="mini-regra">${c.oposto ? `Só podes votar ${eu.genero === 'H' ? 'numa mulher' : 'num homem'}. ` : ''}O voto é secreto e obrigatório.</p>
      <ul class="lista">${estado.jogadores.filter((j) => j.id !== eu.id && (!c.oposto || j.genero !== eu.genero)).map((j) => `
        <li><button class="candidato linha" data-acao="votaPartyEm" data-id="${j.id}">${retrato(j)}<b>${limpa(j.nome)}</b></button></li>`).join('')}</ul>`;
    }
    const quem = c.ordem?.[c.i];
    if (c.fase === 'passa') return `
      ${retrato(quem, 'enorme')}
      <h2>Passa o telemóvel ${artigo(quem, 'à', 'ao')} ${limpa(quem.nome)}</h2>
      <p>${limpa(c.texto)}</p>`;
    if (c.fase === 'voto') return `
      ${vez(quem)}
      <h2>${limpa(c.texto)}</h2>
      <p class="mini-regra">${c.oposto ? `Só podes votar ${quem.genero === 'H' ? 'numa mulher' : 'num homem'}. ` : ''}O voto é obrigatório.</p>
      <ul class="lista">${estado.jogadores.filter((j) => j !== quem && (!c.oposto || j.genero !== quem.genero)).map((j) => `
        <li><button class="candidato linha" data-acao="votaEm" data-id="${j.id}">${retrato(j)}<b>${limpa(j.nome)}</b></button></li>`).join('')}</ul>`;
    const max = Math.max(...Object.values(c.votos));
    const mais = estado.jogadores.filter((j) => c.votos[j.id] === max);
    // Resultado: quem ganhou em grande, e por baixo os votos de cada um
    const votados = estado.jogadores.filter((j) => c.votos[j.id]).sort((a, b) => c.votos[b.id] - c.votos[a.id]);
    return `
      <p class="voto-pergunta">${limpa(c.texto)}</p>
      <div class="voto-vencedor${mais.length > 1 ? ' empate' : ''}">${COROA}<span class="voto-caras">${mais.map((j) => retrato(j, 'enorme')).join('')}</span></div>
      <h2 class="voto-nome">${mais.length > 1 ? `Empate: ${nomes(mais)}` : limpa(mais[0].nome)}</h2>
      <div class="voto-chips">
        <span>${max} ${max === 1 ? 'voto' : 'votos'}</span>
        <span class="ouro">+${PONTOS.votado} pontos</span>
        <span>${mais.length > 1 ? 'Bebem' : 'Bebe'} 2 golos</span>
      </div>
      ${votados.length > 1 ? `<ul class="voto-contagem">${votados.map((j) => `
        <li style="--p:${(c.votos[j.id] / max) * 100}%">${retrato(j)}<b>${limpa(j.nome)}</b><span class="barra"><i></i></span><span class="voto-n">${c.votos[j.id]}</span></li>`).join('')}</ul>` : ''}`;
  },

  minijogo: (c) => `
      <p class="dupla grande">${c.equipa.map((j) => retrato(j)).join('')}</p>
      <p class="mini-quem">${c.equipa.length === estado.jogadores.length ? 'Joga a mesa toda' : nomes(c.equipa)}</p>
      ${comeca(c.equipa[0])}
      <p class="texto mini-texto" data-t="${tamanho(c.texto)}">${limpa(c.texto)}</p>
      <div class="mini-tempo" data-fase="${c.fase}" style="--p:${c.fase === 'a contar' ? (c.restante / c.tempo) * 100 : c.fase === 'pronto' ? 100 : 0}">
        <b id="tempo">${c.fase === 'tempo' ? 'Tempo!' : c.fase === 'a contar' ? c.restante : c.tempo}</b>${c.fase === 'pronto' ? '<small>segundos</small>' : ''}</div>
      <p class="mini-regra">À vez, sem repetir. Se falharem, bebem 2 golos cada.</p>`,

  /* Party: Match me com cada um a votar no seu telemóvel */
  votoParty(c) {
    const eu = euJogador(), jogo = estado.jogo.jogadores;
    if (!jogo.some((j) => j.id === eu.id)) return `${img(c.figura, 'figura')}<h2>Votação a decorrer</h2><p>Entraste depois de começar. Jogas a partir da próxima ronda.</p>`;
    const faltam = party.faltam(c.feitos, jogo);
    if (c.feitos.includes(eu.id)) return `
      ${retrato(eu, 'enorme')}
      <h2>Voto guardado</h2>
      <p>${faltam.length ? `À espera de ${nomes(faltam)}.` : 'A contar os votos…'}</p>`;
    return `
      ${vez(eu, false)}
      <h2>Com quem fazias par?</h2>
      <ul class="lista">${jogo.filter((j) => j.genero !== eu.genero).map((j) => `
        <li><button class="candidato linha" data-acao="votoParty" data-id="${j.id}" aria-pressed="${!!c.votos[eu.id]?.has(j.id)}">${retrato(j)}<b>${limpa(j.nome)}</b>${icone('coracao')}</button></li>`).join('')}</ul>
      <p class="mini-regra">O voto é secreto e obrigatório: escolhe pelo menos uma pessoa.</p>`;
  },

  /* Party: Anónimo com cada um a escrever no seu telemóvel */
  escritaParty(c) {
    const eu = euJogador(), jogo = estado.jogo.jogadores;
    const faltam = party.faltam(c.feitos, jogo);
    if (!jogo.some((j) => j.id === eu.id)) return `${img(c.figura, 'figura')}<h2>A escrever</h2><p>Entraste depois de começar. Espera pelas cartas.</p>`;
    if (c.feitos.includes(eu.id)) return `
      ${retrato(eu, 'enorme')}
      <h2>Enviado em segredo</h2>
      <p>${faltam.length ? `À espera de ${nomes(faltam)}.` : 'A baralhar as cartas…'}</p>`;
    const meu = rascunhoAnon.chave === chaveCarta() ? rascunhoAnon : {};
    return ecraAnonimo(eu, meu.desafio ? 2 : 1, meu.rascunho, `${c.feitos.length} de ${jogo.length} já escreveram`);
  },

  fim: (c) => `
      ${img(c.figura, 'figura')}
      <h2>Acabaram as cartas</h2>
      <p>Quem escreveu o quê fica por descobrir.</p>`,
};

const botaoVoto = (n, acao) => `<button class="botao cheio" data-acao="${acao}" ${n ? '' : 'disabled'}>${n ? 'Confirmar voto' : 'Escolhe pelo menos uma pessoa'}</button>`;
const CLASSES = {
  texto: '', ranking: 'painel', minas: 'painel minas', voto: 'painel', escrita: 'painel',
  votoParty: 'painel', escritaParty: 'painel anon-painel', escrita: 'painel anon-painel',
  passa: 'painel centrada', duelo: 'painel centrada', regra: 'painel centrada', poder: 'painel centrada', matchAnuncio: 'painel centrada', batata: 'painel centrada batata', anonimoAnuncio: 'painel centrada', balao: 'painel centrada balao', rei: 'painel centrada rei', ronda: 'painel centrada', votacao: 'painel centrada votacao', minijogo: 'painel centrada minijogo', roleta: 'painel centrada roleta', casais: 'painel centrada', fim: 'painel centrada', moeda: 'painel centrada moeda-carta', verdade: 'painel centrada verdade', euro: 'painel centrada euro',
};

/* No Mix, o título diz de que modo é a carta que saiu. */
const tituloDa = (c) => (c.tipo === 'rei' ? artigo(c.rei, 'A rainha manda', 'O rei manda') : estado.modo.id === 'mix' ? c.titulo ?? modo(c.figura).nome : estado.modo.nome);

/* ---------- Ranking de pontos ---------- */
/* Ganha-se a completar desafios e a participar nos jogos. Passar um desafio custa pontos
   (50 por cada golo da penalização) e mesmo assim bebe-se. Os pontos nunca ficam negativos. */
/* Só estes dão pontos */
const PONTOS = { desafio: 10, duelo: 10, picante: 20, votado: 10 };
const PONTOS_POR_GOLO = 50;
const TROFEU = '<svg class="trofeu" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v5a5 5 0 01-10 0z" fill="#ffc843" stroke="#c98a00" stroke-width="1.2"/><path d="M7 5H4v1.5A3.5 3.5 0 007.4 10M17 5h3v1.5a3.5 3.5 0 01-3.4 3.5" fill="none" stroke="#ffc843" stroke-width="1.8"/><path d="M10.5 13h3l.5 4h-4z" fill="#ffc843"/><rect x="7.5" y="17" width="9" height="3.5" rx="1" fill="#ffc843" stroke="#c98a00" stroke-width="1.2"/></svg>';
const pontosDe = (j) => estado.pontos[j.id] ?? 0;
const comSinal = (n) => String(n);
/* Ordem do ranking: mais pontos primeiro; empates pela ordem da mesa */
const ordemRanking = () => estado.jogadores.map((j, i) => [j, i]).sort(([a, i], [b, k]) => pontosDe(b) - pontosDe(a) || i - k).map(([j]) => j);
const lugarDe = (j) => 1 + estado.jogadores.filter((x) => pontosDe(x) > pontosDe(j)).length;
function guardaPontos() {
  if (party.ativa) return;
  try {
    localStorage.setItem('swipy-pontos', JSON.stringify(estado.pontos));
    localStorage.setItem('swipy-penalizacao-golos', estado.penalizacao);
    localStorage.setItem('swipy-pontos-balao', estado.pontosBalao);
    if (estado.rei) localStorage.setItem('swipy-rei', estado.rei); else localStorage.removeItem('swipy-rei');
  } catch { /* sem armazenamento */ }
}
/* Dá (ou tira) pontos a vários jogadores de uma vez e atualiza o ranking */
function daPontos(jogadores, n) {
  const ids = jogadores.filter(Boolean).map((j) => j.id).filter((id) => estado.jogadores.some((j) => j.id === id));
  if (!ids.length || !n) return;
  for (const id of ids) estado.pontos[id] = Math.max(0, (estado.pontos[id] ?? 0) + n);
  // O rei manda: quando outra pessoa passa a liderar sozinha, a próxima carta é dela
  const lider = liderUnico();
  if (lider && lider.id !== estado.rei) { estado.rei = lider.id; estado.reiPendente = lider.id; }
  guardaPontos();
  atualizaRanking(ids[0]);
}
/* Quem lidera sozinho (com pontos); num empate não há líder */
function liderUnico() {
  const [a, b] = ordemRanking();
  return a && pontosDe(a) > 0 && (!b || pontosDe(a) > pontosDe(b)) ? a : null;
}
/* Mete a carta "O rei manda" antes da carta que ia sair; essa fica guardada para a seguir */
function meteCartaDoRei() {
  const id = estado.reiPendente;
  estado.reiPendente = null;
  const rei = estado.jogadores.find((j) => j.id === id);
  const jogo = estado.jogo;
  if (!rei || !jogo) return;
  if (jogo.carta?.tipo) { estado.reiPendente = id; return; } // espera por uma carta normal
  jogo.carta = { tipo: 'rei', titulo: 'O rei manda', figura: 'mix', rei, pontos: pontosDe(rei), guardada: jogo.carta };
  som.resultado();
  navigator.vibrate?.([60, 40, 60, 40, 160]);
}
/* Euro Minas: 100 pontos por casa sem mina, dados uma só vez quando o jogador para */
const PONTOS_EURO = 100;
function acaoEuroGanha(c) {
  if (c.pago) return;
  c.pago = true;
  c.fase = 'ganhou';
  daPontos([c.quem], c.abertas.length * PONTOS_EURO);
  som.resultado?.();
}
const custoPasso = () => estado.penalizacao * PONTOS_POR_GOLO;
/* Cartas que dão pontos a quem as cumpre: Perguntas & desafios e Picante.
   Quem as recebe pode cumprir ou passar (a pagar). Devolve quem decide, ou null. */
function desafioDa(c) {
  if (c?.tipo === 'moeda') return c.fase === 'saiu' ? [c.escolhido] : null; // na moeda, o desafio é de quem saiu
  if (!c || c.tipo || c.opcoes) return null;
  if (c.esquerda === 'Desafio') return null; // em Perguntas & desafios, a pergunta ainda pode virar desafio
  if (!['challenges', 'espiga'].includes(c.figura)) return null;
  const quem = c.quem ?? c.dupla?.[0];
  return quem ? [quem] : null;
}
const pontosDaCarta = (c) => (c.figura === 'espiga' ? PONTOS.picante : PONTOS.desafio);
const podePassar = (c) => (desafioDa(c) ?? []).every((j) => pontosDe(j) >= custoPasso());
/* Pontos ao passar à seguinte. Cada carta conta uma vez só, mesmo se voltarem atrás. */
function pontuaCarta(c, direcao) {
  if (!c || c.pontuada) return;
  // Pergunta de Perguntas & desafios respondida
  if (c.esquerda === 'Desafio') {
    if (direcao === 'direita') { c.pontuada = true; daPontos([c.quem], PONTOS.desafio); avisa(`+${PONTOS.desafio} pontos para ${c.quem.nome}`); }
    return;
  }
  const quem = desafioDa(c);
  if (!quem) return;
  c.pontuada = true;
  const nome = quem[0].nome;
  if (direcao === 'esquerda') {
    daPontos(quem, -custoPasso());
    return bebe(quem, estado.penalizacao, `Passou o desafio: −${custoPasso()} pontos`);
  }
  daPontos(quem, pontosDaCarta(c));
  avisa(`+${pontosDaCarta(c)} pontos para ${nome}`);
}
/* Votação: o mais votado ganha pontos (empatados, todos). Conta uma vez só. */
function pontuaVotacao(c) {
  if (c.pontuada || !Object.keys(c.votos ?? {}).length) return;
  c.pontuada = true;
  const max = Math.max(...Object.values(c.votos));
  daPontos(estado.jogadores.filter((j) => c.votos[j.id] === max), PONTOS.votado);
}
/* Faixa no topo de todas as cartas: os 3 primeiros. Toca para ver o ranking todo. */
function faixaRanking() {
  const top = ordemRanking().slice(0, 3);
  if (!top.length) return '';
  return `<div class="faixa-linha"><button class="faixa-ranking" data-acao="verRanking" aria-label="Ver o ranking de pontos">${TROFEU}${top.map((j) => `
    <span class="faixa-jogador" data-lugar="${lugarDe(j)}">${retrato(j)}<b${pontosDe(j) < 0 ? ' class="negativo"' : ''}>${comSinal(pontosDe(j))}</b></span>`).join('')}</button></div>`;
}
function folhaRanking() {
  const lista = ordemRanking();
  const max = Math.max(1, ...lista.map(pontosDe));
  const mexe = !party.convidado;
  const top = lista.slice(0, 3), resto = lista.slice(3);
  // Pódio: 2.º à esquerda, 1.º ao meio (mais alto, com coroa), 3.º à direita
  const degrau = (j, k) => {
    if (!j) return '<div class="degrau vazio" aria-hidden="true"></div>';
    const n = pontosDe(j);
    return `
      <div class="degrau d${k + 1}" data-id="${j.id}" style="--atraso:${[0.34, 0.18, 0.06][k]}s">
        <span class="podio-cara">${k === 0 && n > 0 ? COROA : ''}${retrato(j)}</span>
        <b class="podio-nome">${limpa(j.nome)}</b>
        <span class="podio-pontos"><b data-pontos="${n}">${n}</b> pts</span>
        <span class="pedestal"><i>${lugarDe(j)}</i></span>
      </div>`;
  };
  return `
    <h2 id="folha-titulo" class="escondido">Ranking</h2>
    <div class="podio">${degrau(top[1], 1)}${degrau(top[0], 0)}${degrau(top[2], 2)}</div>
    ${resto.length ? `<ol class="ranking">${resto.map((j, i) => {
      const n = pontosDe(j);
      return `
      <li data-id="${j.id}" style="--p:${(Math.max(0, n) / max) * 100}%;--atraso:${0.45 + i * 0.07}s">
        <span class="lugar">${lugarDe(j)}</span>${retrato(j)}
        <span class="ranking-meio"><b>${limpa(j.nome)}</b><span class="barra"><i></i></span></span>
        <span class="ranking-pontos"><b data-pontos="${n}">${n}</b><small>pts</small></span>
      </li>`;
    }).join('')}</ol>` : ''}
    <div class="penalizacao">
      <span><b>Passar um desafio</b><small>${estado.penalizacao} ${estado.penalizacao === 1 ? 'golo' : 'golos'} · ${custoPasso()} pontos${mexe ? '' : ' · definido pelo anfitrião'}</small></span>
      ${mexe ? `<button class="redondo pequeno" data-acao="penalizacao" data-n="-1" aria-label="Menos golos de penalização" ${estado.penalizacao <= 1 ? 'disabled' : ''}>${icone('menos')}</button>` : ''}
      <output aria-live="polite">${estado.penalizacao}<small>${estado.penalizacao === 1 ? 'golo' : 'golos'}</small></output>
      ${mexe ? `<button class="redondo pequeno" data-acao="penalizacao" data-n="1" aria-label="Mais golos de penalização" ${estado.penalizacao >= 5 ? 'disabled' : ''}>${icone('mais')}</button>` : ''}
    </div>
    <button class="botao cheio" data-acao="fecha">Voltar ao jogo</button>
    ${mexe ? '<button class="botao simples" data-acao="zeraRanking">Recomeçar o ranking</button>' : ''}`;
}
/* Os números do ranking contam de 0 até aos pontos de cada um, ao abrir */
function contaPontos() {
  if (semMovimento.matches) return;
  const inicio = performance.now();
  const numeros = [...folha.querySelectorAll('[data-pontos]')];
  const passo = (agora) => {
    const t = Math.min(1, (agora - inicio) / 900), suave = 1 - (1 - t) ** 3;
    for (const el of numeros) el.textContent = Math.round(+el.dataset.pontos * suave);
    if (t < 1 && folha.open) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}
/* Redesenha o ranking. Com a folha aberta, cada jogador desliza para o novo lugar e as barras crescem ou encolhem. */
function atualizaRanking(quem) {
  if (party.anfitriao) party.difunde();
  const faixa = $('.carta .faixa-linha');
  if (faixa) {
    faixa.outerHTML = faixaRanking();
    if (quem) $('.carta .faixa-ranking')?.classList.add('mexeu');
  }
  if (!folha.open || !folha.querySelector('.podio')) return;
  folha.classList.remove('ranking-entrada'); // as animações de entrada só correm ao abrir
  const antes = Object.fromEntries([...folha.querySelectorAll('[data-id]')].map((el) => {
    const r = el.getBoundingClientRect();
    return [el.dataset.id, [r.left, r.top, el.querySelector('.barra i')?.getBoundingClientRect().width]];
  }));
  const foco = document.activeElement?.closest?.('#folha [data-acao]');
  const alvoFoco = foco && `[data-acao="${foco.dataset.acao}"]${foco.dataset.n ? `[data-n="${foco.dataset.n}"]` : ''}`;
  const rolagem = folha.scrollTop;
  folha.innerHTML = folhaRanking();
  folha.scrollTop = rolagem;
  if (alvoFoco) $(alvoFoco, folha)?.focus({ preventScroll: true });
  if (semMovimento.matches) return;
  for (const el of folha.querySelectorAll('[data-id]')) {
    const [x, y, largura] = antes[el.dataset.id] ?? [];
    if (x == null) continue;
    const r = el.getBoundingClientRect();
    const dx = x - r.left, dy = y - r.top;
    if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.9,.3,1)' });
    const barra = el.querySelector('.barra i');
    if (barra && largura != null) {
      const nova = barra.getBoundingClientRect().width;
      if (Math.abs(nova - largura) > 1) barra.animate([{ width: largura + 'px' }, { width: nova + 'px' }], { duration: 500, easing: 'cubic-bezier(.2,.9,.3,1)' });
    }
    if (el.dataset.id === quem) el.classList.add('subiu');
  }
}

/* Mix: regra em vigor e poderes guardados, por baixo da barra de cima */
function barraMix() {
  const j = estado.jogo;
  if (estado.modo.id !== 'mix' || (!j.regra && !j.poderes?.length)) return '';
  return `<div class="barra-mix">
    ${j.regra ? `<p class="regra-ativa"><b>Regra:</b> ${limpa(j.regra.texto)} <small>· faltam ${j.regra.faltam}</small></p>` : ''}
    ${(j.poderes ?? []).map((p, i) => `<button class="poder-chip" data-acao="poder" data-i="${i}" aria-label="Poder de ${limpa(p.dono.nome)}: ${p.nome}">${retrato(p.dono)}<span>${p.nome}</span></button>`).join('')}
  </div>`;
}

/* A carta ocupa o ecrã todo e leva dentro a barra de cima e os botões. */
function cartaAnonima(c) {
  return c.figura === 'desafioverdade' || c.tipo === 'escrita' || c.tipo === 'escritaParty';
}

const TOPO_TEMA = {
  drinking: '#03282f', challenges: '#0a1244', mostlikely: '#240d32', prefere: '#0d1532', espiga: '#2b080e', balao: '#260f53', matchme: '#200d39',
  moeda: '#250921', ranking: '#420322', redflags: '#320308', euro: '#002820', duelo: '#060f26',
};
function temaCarta(c) {
  if (!c.tipo) return Object.hasOwn(TOPO_TEMA, c.figura) ? c.figura : '';
  if (['voto', 'votoParty', 'matchAnuncio', 'casais'].includes(c.tipo) ||
      (c.tipo === 'passa' && c.figura === 'matchme')) return 'matchme';
  return Object.hasOwn(TOPO_TEMA, c.tipo) ? c.tipo : '';
}

function desenhaCarta(c) {
  const tema = temaCarta(c);
  const tipo = c.tipo ?? 'texto';
  return `
    <article class="carta ${CLASSES[tipo]}${cartaAnonima(c) ? ' anonima' : ''}"${tema ? ` data-tema="${tema}"` : ''} ${c.tipo ? '' : `data-cor="${c.cor}" data-fundo="${c.figura}" data-arrasta`} tabindex="-1">
      <header class="topo entre">
        <button class="redondo" data-acao="vai" data-para="${party.convidado ? 'party' : 'jogos'}" aria-label="Sair do jogo">${icone('fechar')}</button>
        <h1>${tituloDa(c)}</h1>
        <button class="redondo" data-acao="regras" aria-label="Regras">${icone('regras')}</button>
        ${faixaRanking()}
        ${barraMix()}
      </header>
      ${tipo === 'batata' && c.fase === 'rebentou' ? brasasBatata : ''}
      <div class="miolo">${cartas[tipo](c)}</div>
      <footer class="controlos">${party.ativa ? rodapeConvidado(c) : controlos(c, estado.jogo.historico?.length)}</footer>
    </article>`;
}

function controlos(c, podeRecuar) {
  const cheio = (texto, acao) => `<button class="botao cheio" data-acao="${acao}">${texto}</button>`;
  switch (c.tipo) {
    case 'passa': return cheio(`Sou ${artigo(c.quem, 'a', 'o')} ${limpa(c.quem.nome)}`, 'pronto');
    case 'voto': return botaoVoto(c.votos.size, 'confirma');
    case 'escrita': return c.desafio
      ? `<button class="botao escuro" data-acao="anonVoltar">Voltar</button>${cheio('Enviar', 'envia')}`
      : cheio('Seguinte', 'anonSeguinte');
    case 'fim': return cheio('Jogar outra vez', 'reinicia');
    case 'ranking': {
      const falta = Math.min(3, c.candidatos.length) - c.candidatos.filter((j) => Object.values(c.escolhas).includes(j.id)).length;
      return falta > 0
        ? `<button class="botao cheio" disabled>${falta === 1 ? 'Falta 1 escolha' : `Faltam ${falta} escolhas`}</button>`
        : cheio('Próxima', 'direita');
    }
    case 'duelo': return c.duo.map((j) => `<button class="botao cheio" data-acao="duelo" data-id="${j.id}">Ganhou ${limpa(j.nome)}</button>`).join('');
    case 'regra': return cheio('Aceitar a regra', 'direita');
    case 'poder': return cheio('Poder usado', 'direita');
    case 'rei': return cheio('A mesa cumpriu', 'direita');
    case 'anonimoAnuncio': return cheio('Começar a escrever', 'direita');
    case 'matchAnuncio': return cheio('Começar a votar', 'direita');
    case 'verdade': {
      const quem = c.ordem[c.feitas];
      return quem ? `<button class="botao cheio" data-acao="verdadeFeita" data-n="${c.feitas}">${limpa(quem.nome)} já perguntou</button>` : '';
    }
    case 'moeda':
      if (c.fase === 'pronto') return cheio('Lançar a moeda', 'moedaLanca');
      if (c.fase === 'a rodar') return '<p class="nota">A moeda está no ar…</p>';
      return `<button class="botao escuro passo" data-acao="esquerda" ${podePassar(c) ? '' : 'disabled'}>Passo<small>${podePassar(c) ? `−${custoPasso()} pontos` : `precisas de ${custoPasso()}`}</small></button>${cheio('Feito', 'direita')}`;
    case 'euro': return c.fase === 'jogar'
      ? (c.abertas.length ? cheio(`Parar e ficar com ${c.abertas.length * PONTOS_EURO}`, 'euroPara') : '<p class="nota">Escolhe uma casa</p>')
      : cheio('Voltar ao Swipy', 'direita');
    case 'batata': return { pronto: cheio('Acender a batata', 'batataComeca'), 'a arder': cheio('Disse! Passar a batata', 'batataPassa'), rebentou: cheio('Próxima', 'direita') }[c.fase];
    case 'balao': return {
      anuncio: `<button class="botao escuro" data-acao="balaoEquipas" data-modo="posicoes">Sem balões</button>${`<button class="botao cheio" data-acao="balaoEquipas" data-modo="baloes">Com balões</button>`}`,
      formacao: '<p class="nota">A sortear os pares…</p>',
      equipas: cheio(c.equipas.some((e) => e.baloes != null) ? 'Girar para a próxima equipa' : 'Girar a roleta', 'balaoGira'),
      sorteio: '<p class="nota">A sortear…</p>',
      escolhida: cheio('Começar 1 minuto', 'balaoComeca'),
      'a contar': '<p class="nota">O tempo está a contar…</p>',
      registo: cheio('Guardar resultado', 'balaoGuarda'),
      desempate: cheio('Girar o desempate', 'balaoGira'),
      fim: cheio(estado.modo.id === 'mix' ? 'Voltar ao Swipy' : 'Jogar outra vez', 'direita'),
    }[c.fase];
    case 'ronda': return cheio('Começar a ronda', 'direita');
    case 'votoParty': case 'escritaParty': {
      const eu = euJogador(), jogo = estado.jogo.jogadores;
      const feitos = c.feitos, faltam = party.faltam(feitos, jogo);
      if (!feitos.includes(eu.id) && jogo.some((j) => j.id === eu.id)) {
        if (c.tipo === 'votoParty') return botaoVoto(c.votos[eu.id]?.size ?? 0, 'confirmaParty');
        return rascunhoAnon.chave === chaveCarta() && rascunhoAnon.desafio
          ? `<button class="botao escuro" data-acao="anonVoltar">Voltar</button>${cheio('Enviar', 'enviaParty')}`
          : cheio('Seguinte', 'anonSeguinte');
      }
      // O voto é obrigatório: só se avança quando todos os que estão ligados votarem
      return `<p class="nota">${faltam.length ? `À espera de ${limpa(nomes(faltam))}` : 'Espera pelos outros'}</p>`;
    }
    case 'votacao': if (c.fase === 'votoParty') {
      const faltam = party.faltam(c.votaram);
      return c.votaram.includes(euJogador().id) ? `<p class="nota">${faltam.length ? `À espera de ${limpa(nomes(faltam))}` : 'A contar os votos…'}</p>` : '<p class="nota">Toca em quem escolhes</p>';
    }
      return { pronto: cheio('Começar a votar', 'votaComeca'), passa: cheio(`Sou ${artigo(c.ordem?.[c.i] ?? {}, 'a', 'o')} ${limpa(c.ordem?.[c.i]?.nome ?? '')}`, 'votaPronto'), voto: '<p class="nota">Toca em quem escolhes</p>', resultado: cheio('Próxima', 'direita') }[c.fase];
    case 'minijogo': return c.fase === 'pronto' ? cheio('Começar o tempo', 'iniciaMini')
      : c.fase === 'a contar' ? cheio('Conseguimos!', 'ganhou')
      : `<button class="botao escuro" data-acao="perdeu">Falhámos</button>${cheio('Conseguimos', 'ganhou')}`;
    case 'roleta': return c.escolhido ? cheio('Próxima', 'direita') : `<button class="botao cheio" data-acao="girar" ${c.aGirar ? 'disabled' : ''}>Girar</button>`;
    case 'casais': return c.casais.length ? cheio('Continuar a jogar', 'direita') : `<button class="botao escuro" data-acao="reinicia">Votar outra vez</button>${cheio('Continuar a jogar', 'direita')}`;
    case 'minas': return estado.jogo.acabou ? cheio('Novo tabuleiro', 'reinicia') : '<p class="nota">Bomba vale 3 golos</p>';
  }
  const recuar = podeRecuar ? `<button class="redondo grande" data-acao="recua" aria-label="Carta anterior">${icone('desfazer')}</button>` : '';
  if (desafioDa(c)) {
    const pergunta = /\?\s*$/.test(c.texto ?? '') && !c.esquerda;
    return `${recuar}<button class="botao escuro passo" data-acao="esquerda" ${podePassar(c) ? '' : 'disabled'}>Passo<small>${podePassar(c) ? `−${custoPasso()} pontos` : `precisas de ${custoPasso()}`}</small></button>${cheio(c.direita ?? (pergunta ? 'Respondi' : 'Feito'), 'direita')}`;
  }
  return c.esquerda
    ? `${recuar}<button class="botao escuro" data-acao="esquerda">${c.esquerda}</button><button class="botao cheio" data-acao="direita">${c.direita}</button>`
    : recuar + cheio('Próxima', 'direita');
}

/* ---------- Anónimo: dois ecrãs para escrever ---------- */
let rascunhoAnon = {};
const chaveCarta = () => (party.anfitriao ? party.idDa(estado.jogo?.carta) : party.ativa?.ultimo?.cartaId);
const IDEIAS_ANON = {
  1: ['Mostra a última foto da tua galeria', 'Qual foi o teu pior encontro?', 'Liga a alguém e diz que tens saudades'],
  2: ['Alguém aqui ainda fala com o ex', 'Alguém aqui tem uma paixão secreta', 'Alguém aqui já mentiu sobre a idade'],
};
function ecraAnonimo(quem, passo, rascunho = {}, rodape = '') {
  const primeiro = passo === 1;
  const id = primeiro ? 'anon-desafio' : 'anon-verdade';
  const valor = (primeiro ? rascunho.desafio : rascunho.verdade) ?? '';
  return `
    <div class="anon" data-passo="${passo}">
      <div class="anon-topo">${vez(quem, false)}<span class="anon-passo">${passo} de 2</span></div>
      <div class="anon-barra" aria-hidden="true"><i></i><i></i></div>
      <h2>${primeiro ? 'Um desafio ou uma pergunta' : 'Uma verdade sobre alguém'}</h2>
      <p class="anon-ajuda">${primeiro ? 'Para alguém da mesa fazer ou responder.' : 'Algo verdadeiro sobre alguém desta mesa.'} Ninguém vai saber que foste tu.</p>
      <label class="anon-caixa" for="${id}">
        <textarea id="${id}" maxlength="200" data-conta placeholder="${primeiro ? 'Escreve aqui o teu desafio ou pergunta…' : 'Escreve aqui a tua verdade…'}">${limpa(valor)}</textarea>
        <small class="anon-conta">${valor.length}/200</small>
      </label>
      <div class="anon-ideias">${IDEIAS_ANON[passo].map((t) => `<button type="button" data-acao="anonIdeia" data-texto="${limpa(t)}">${limpa(t)}</button>`).join('')}</div>
      <p class="nota">${limpa(rodape)}</p>
    </div>`;
}
/* Contador de letras das caixas de texto */
document.addEventListener('input', (e) => {
  if (!e.target.matches?.('textarea[data-conta]')) return;
  const conta = e.target.parentElement.querySelector('.anon-conta');
  if (conta) conta.textContent = `${e.target.value.length}/200`;
});

/* Party: o que um convidado vê em baixo. Só mostra os botões que pode usar. */
function rodapeConvidado(c) {
  const eu = party.eu.id;
  const pode = (acao) => podeFazer(acao, eu);
  const anfitriao = estado.jogadores.find((j) => j.id === party.ativa.anfitriaoId);
  const nomeAnfitriao = anfitriao?.nome ?? 'O anfitrião';
  const espera = (texto) => `<p class="nota espera-vez">${limpa(texto)}</p>`;
  const recuar = party.anfitriao && estado.jogo.historico?.length;
  // Cartas especiais sem dono: só o anfitrião as passa
  const doAnfitriao = (texto) => (party.anfitriao ? controlos(c, recuar) : espera(texto ?? `${nomeAnfitriao} passa à próxima`));
  switch (c.tipo) {
    case 'votoParty': case 'escritaParty': case 'minas': return controlos(c);
    case 'votacao':
      if (c.fase === 'votoParty') return controlos(c);
      return doAnfitriao(c.fase === 'pronto' ? `${nomeAnfitriao} começa a votação` : undefined);
    case 'ranking': return pode('ranking') ? controlos(c) : espera(`${c.quem.nome} está a escolher`);
    case 'minijogo': return pode('iniciaMini') ? controlos(c) : espera(c.fase === 'pronto' ? 'A equipa começa o tempo' : 'A equipa está a jogar');
    case 'roleta': return c.escolhido ? doAnfitriao() : controlos(c);
    case 'poder': return pode('direita') ? controlos(c) : espera(`${c.dono.nome} está a usar o poder`);
    case 'rei': return pode('direita') ? controlos(c) : espera(`${c.rei.nome} está a dar a ordem`);
    case 'verdade':
      return pode('verdadeFeita') ? controlos(c) : espera(`${c.ordem[c.feitas]?.nome ?? ''} está a perguntar`);
    case 'moeda':
      if (c.fase === 'pronto') return pode('moedaLanca') ? controlos(c) : espera(`${c.lados[0].nome} ou ${c.lados[1].nome} lança a moeda`);
      if (c.fase === 'a rodar') return espera('A moeda está no ar…');
      return pode('direita') ? controlos(c) : espera(`${c.escolhido.nome} está a fazer o desafio`);
    case 'euro':
      if (c.fase === 'jogar') return pode('euroAbre') ? controlos(c) : espera(`${c.quem.nome} está a jogar ao Euro Minas`);
      return doAnfitriao();
    case 'batata':
      if (c.fase === 'a arder') return pode('batataPassa') ? controlos(c) : espera(`A batata está com ${c.ordem[c.com].nome}`);
      return doAnfitriao(c.fase === 'pronto' ? `${nomeAnfitriao} acende a batata` : undefined);
    case 'balao': {
      const acao = { anuncio: 'balaoEquipas', equipas: 'balaoGira', escolhida: 'balaoComeca', registo: 'balaoGuarda', desempate: 'balaoGira', fim: 'direita' }[c.fase];
      if (c.fase === 'sorteio' || c.fase === 'formacao') return controlos(c);
      return acao && pode(acao) ? controlos(c) : espera(c.fase === 'a contar' ? 'Força, equipa!' : ['escolhida', 'registo'].includes(c.fase) ? 'A equipa continua o jogo' : `${nomeAnfitriao} continua o jogo`);
    }
    case undefined: case null: {
      if (pode('direita')) return controlos(c, recuar);
      const dono = c.quem ?? c.dupla?.[0];
      return espera(dono ? `Quem passa a carta é ${artigo(dono, 'a', 'o')} ${dono.nome}` : `${nomeAnfitriao} passa a carta`);
    }
    default: return doAnfitriao();
  }
}

/* Party: depois de desenhar a carta num convidado, a contagem do mini-jogo e a roleta a girar */
let relogioConvidado, ultimaRoleta, inicioTocado, batataOuvida;
/* Som e vibração da batata a rebentar */
function rebentaBatata() {
  som.mina(true);
  navigator.vibrate?.([250, 80, 250]);
}
function depoisDeDesenhar() {
  clearInterval(relogioConvidado);
  const c = estado.jogo?.carta;
  if (!c) return;
  if (c.tipo === 'balao' && c.fase === 'sorteio') animaSorteio(c);
  if (c.tipo === 'moeda' && c.fase === 'a rodar') animaMoeda(c);
  if (c.tipo === 'batata' && c.fase === 'rebentou' && batataOuvida !== c.fim) { batataOuvida = c.fim; rebentaBatata(); }
  if ((c.tipo === 'minijogo' || c.tipo === 'balao') && c.fase === 'a contar' || c.tipo === 'batata' && c.fase === 'a arder') {
    const fim = c.fim + (party.ativa?.desvio ?? 0);
    // Som de partida, uma vez por temporizador, também nos outros telemóveis
    if (inicioTocado !== c.fim) { inicioTocado = c.fim; som.comeca(); }
    let antes = null;
    const conta = () => {
      const r = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
      if (r !== antes) { if (antes !== null) (c.tipo === 'batata' && r > 5 ? som.tic() : som.tique(r)); antes = r; }
      const t = $('#tempo'), anel = $('.mini-tempo');
      if (t) t.textContent = r;
      anel?.style.setProperty('--p', (r / c.tempo) * 100);
      if (r <= 5 && r > 0) anel?.classList.add('urgente');
      if (!r) clearInterval(relogioConvidado);
    };
    conta();
    relogioConvidado = setInterval(conta, 200);
  }
  if (c.tipo === 'roleta' && c.aGirar && c.alvo != null) {
    const disco = $('.disco'), chave = c.texto + c.alvo;
    if (!disco) return;
    if (chave === ultimaRoleta || semMovimento.matches || !disco.animate) { disco.style.transform = `rotate(${c.alvo}deg)`; return; }
    ultimaRoleta = chave;
    som.gira();
    disco.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${c.alvo}deg)` }],
      { duration: 2700, easing: 'cubic-bezier(.15,.55,.18,1)', fill: 'forwards' });
  }
}

/* ---------- Jogo do balão ---------- */
const BALAO = '<svg class="balao-icone" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 2C6.5 2 3 6.4 3 11.5 3 17.6 8 22 12 23c4-1 9-5.4 9-11.5C21 6.4 17.5 2 12 2z" fill="currentColor"/><path d="M10.5 23h3l-1.5 2.2z" fill="currentColor"/><path d="M12 25.5c-1.5 2 1.5 3-.5 5.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" opacity=".7"/><ellipse cx="8.5" cy="8" rx="1.8" ry="3" fill="#fff" opacity=".35" transform="rotate(-20 8.5 8)"/></svg>';
/* Roleta: se o texto, a regra ativa ou o ranking não deixarem espaço, a roda encolhe até caber sem scroll */
function cabeRoda() {
  const miolo = $('.roleta .miolo'), aro = $('.roleta .aro');
  if (!miolo || !aro) return;
  aro.style.width = '';
  let w = aro.offsetWidth;
  while (miolo.scrollHeight > miolo.clientHeight + 1 && w > 130) { w -= 8; aro.style.width = `${w}px`; }
}
addEventListener('resize', () => { if (estado.jogo?.carta?.tipo === 'roleta') cabeRoda(); });

/* Coin flip: a moeda sobe, roda várias vezes, cai, dá um ressalto e assenta na cara que saiu.
   O resultado já está decidido no lançamento; aqui só se mostra, igual em todos os telemóveis. */
const MOEDA_MS = 2900;
let ultimoSomMoeda;
function animaMoeda(c) {
  const salto = $('.moeda-salto'), moeda = $('.moeda'), sombra = $('.moeda-sombra');
  if (!moeda) return;
  const decorrido = Math.max(0, Date.now() - (c.lancada + (party.ativa?.desvio ?? 0)));
  // Usar o mesmo relógio da animação nos vários telemóveis e nos redesenhos da carta.
  const toque = (fracao, tipo, volume) => {
    const atraso = MOEDA_MS * fracao - decorrido;
    if (atraso < -90) return;
    const tocar = () => {
      if (!moeda.isConnected || document.hidden) return;
      const chave = c.lancada + ':' + fracao;
      if (ultimoSomMoeda === chave) return;
      ultimoSomMoeda = chave;
      som.moeda(tipo, volume);
      if (tipo === 'queda' && volume === 1) navigator.vibrate?.(25);
    };
    if (atraso <= 0) tocar();
    else setTimeout(tocar, atraso);
  };
  toque(0, 'lanca', 1);
  if (!semMovimento.matches) {
    for (const f of [.06, .13, .22, .34, .49, .63, .73]) toque(f, 'ar', .8);
  }
  toque(.78, 'queda', 1);
  toque(.95, 'queda', .54);
  if (semMovimento.matches || !salto || !moeda.animate) { moeda.style.transform = `rotateX(${c.graus}deg)`; return; }
  const op = { duration: MOEDA_MS, fill: 'forwards' };
  const anim = [
    salto.animate([
      { transform: 'translateY(0) scale(1)', easing: 'cubic-bezier(.2,.7,.4,1)' },
      { transform: 'translateY(-21dvh) scale(1.22)', offset: .42, easing: 'cubic-bezier(.6,0,.85,.4)' },
      { transform: 'translateY(0) scale(1)', offset: .78, easing: 'cubic-bezier(.2,.6,.4,1)' },
      { transform: 'translateY(-4dvh) scale(1.05)', offset: .87, easing: 'cubic-bezier(.6,0,.8,.5)' },
      { transform: 'translateY(0) scale(1)', offset: .95 },
      { transform: 'translateY(0) scale(1)' },
    ], op),
    // Roda depressa a subir, abranda a cair e o ressalto dá a última meia volta
    moeda.animate([
      { transform: 'rotateX(0deg)', easing: 'cubic-bezier(.3,.6,.6,1)' },
      { transform: `rotateX(${c.graus - 180}deg)`, offset: .78, easing: 'ease-out' },
      { transform: `rotateX(${c.graus}deg)`, offset: .95 },
      { transform: `rotateX(${c.graus}deg)` },
    ], op),
    sombra?.animate([
      { transform: 'scale(1)', opacity: .55 }, { transform: 'scale(.35)', opacity: .15, offset: .42 },
      { transform: 'scale(1)', opacity: .55, offset: .78 }, { transform: 'scale(.8)', opacity: .4, offset: .87 },
      { transform: 'scale(1)', opacity: .55 },
    ], op),
  ].filter(Boolean);
  for (const a of anim) a.currentTime = Math.min(decorrido, MOEDA_MS);
}

/* A roda das equipas gira como a da Roleta e para na equipa escolhida */
/* A ordem do anel é só visual. Os destinos são as equipas já sorteadas pelo anfitrião. */
function animaPares(c) {
  const palco = $('.balao-pares');
  if (!palco) return;
  const { inicio, lugares, intervalo } = c.formacao;
  const desde = inicio + (party.ativa?.desvio ?? 0);
  const caras = [...palco.querySelectorAll('.par-voo')];
  const legendas = [...palco.querySelectorAll('.par-nomes')];
  const reduzir = semMovimento.matches;
  const limite = x => Math.max(0, Math.min(1, x));
  const tamanho = Math.min(.195, 2.45 / caras.length);
  const destinos = c.equipas.flatMap((e, i) => e.membros.map((_, k) => ({
    equipa: i, lugar: k, total: e.membros.length
  })));
  function quadro() {
    if (!palco.isConnected) return;
    const tempo = Math.max(0, Date.now() - desde);
    const ronda = (tempo - 850) / intervalo;
    const indice = Math.min(c.equipas.length - 1, Math.floor(ronda));
    const fase = limite(ronda - indice);
    const giro = .8 * (1 - Math.pow(1 - limite(tempo / 850), 2)) + tempo / 5400;
    for (let i = 0; i < caras.length; i++) {
      const el = caras[i], d = destinos[i];
      el.hidden = d.equipa < indice || (reduzir && d.equipa !== indice);
      if (el.hidden) continue;
      const angulo = 2 * Math.PI * (lugares[i] / caras.length + giro);
      const chegada = reduzir ? 1 : limite((ronda - d.equipa - d.lugar * .065) / .32);
      const p = 1 - (1 - chegada) ** 3;
      const largura = d.total === 3 ? .205 : .275;
      const destino = (d.lugar - (d.total - 1) / 2) * largura * .89;
      const x = .395 * Math.cos(angulo) * (1 - p) + destino * p;
      const y = .395 * Math.sin(angulo) * (1 - p);
      const saida = reduzir || d.equipa === destinos.at(-1).equipa ? 0 : limite((ronda - d.equipa - .86) / .14);
      const escala = (tamanho + (largura - tamanho) * p + .024 * Math.sin(Math.PI * chegada)) * (1 - saida);
      el.style.transform = `translate(${x * 100}%,${y * 100}%) scale(${escala})`;
      el.style.zIndex = p > 0 ? 2 + d.lugar : 1;
    }
    legendas.forEach((el, i) => {
      el.hidden = i !== indice || (!reduzir && fase < .28);
    });
    if (ronda < c.equipas.length) requestAnimationFrame(quadro);
  }
  quadro();
}

let ultimoSorteio;
function animaSorteio(c) {
  const s = c.sorteio, disco = $('.carta .disco');
  if (!disco || s.parou) return;
  if (ultimoSorteio === s.id || semMovimento.matches || !disco.animate) { disco.style.transform = `rotate(${s.graus}deg)`; return; }
  ultimoSorteio = s.id;
  disco.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${s.graus}deg)` }],
    { duration: 2700, easing: 'cubic-bezier(.15,.55,.18,1)', fill: 'forwards' });
}
/* Termina o jogo do balão: pontos para a equipa vencedora (uma vez só) */
function terminaBalao(c) {
  c.fase = 'fim';
  if (!c.pontuada) {
    c.pontuada = true;
    daPontos(c.equipas[c.vencedora].membros, estado.pontosBalao);
  }
  som.resultado();
  navigator.vibrate?.([80, 40, 80]);
}

/* ---------- Quem bebe: carta com a cara, um copo a esvaziar e os golos ---------- */
let bebeRelogio;
function bebe(jogadores, golos, motivo = '') {
  jogadores = jogadores.filter(Boolean);
  if (!jogadores.length) return;
  if (party.anfitriao) party.ativa.ligacao.envia({ tipo: 'bebe', ids: jogadores.map((j) => j.id), golos, motivo });
  mostraBebe(jogadores, golos, motivo);
}
function mostraBebe(jogadores, golos, motivo) {
  $('#bebe')?.remove();
  clearTimeout(bebeRelogio);
  const varios = jogadores.length > 1;
  const el = document.createElement('div');
  el.id = 'bebe';
  el.setAttribute('role', 'alert');
  el.innerHTML = `
    <div class="bebe-carta">
      <div class="bebe-caras${varios ? ' varios' : ''}">${jogadores.slice(0, 5).map((j) => retrato(j)).join('')}
        <span class="copo" aria-hidden="true"><i class="liquido"></i><i class="espuma"></i><i class="bolha"></i><i class="bolha"></i></span>
      </div>
      <p class="bebe-nome">${limpa(nomes(jogadores))} ${varios ? 'bebem' : 'bebe'}</p>
      <p class="bebe-golos"><b>${golos}</b>${golos === 1 ? 'golo' : 'golos'}${varios ? ' cada' : ''}</p>
      ${motivo ? `<p class="bebe-motivo">${limpa(motivo)}</p>` : ''}
      <button class="botao cheio bebe-ok" type="button">Já ${varios ? 'beberam' : 'bebeu'}</button>
    </div>`;
  const fecha = () => { el.classList.add('sai'); setTimeout(() => el.remove(), 250); };
  el.addEventListener('click', fecha);
  document.body.append(el);
  navigator.vibrate?.([80, 50, 80]);
  el.querySelector('.bebe-ok').focus({ preventScroll: true });
}

/* ---------- Navegação ---------- */

let atual = null;

/* A barra do telemóvel fica da cor do topo da carta. */
const TOPO = { indigo: '#1b0cb8', roxo: '#5a0c9c', rosa: '#c40a6e', claro: '#ffacd1', dupla: '#6a10ea', ouro: '#ffc843' };


function mostra(nome, entrada) {
  if (nome !== 'inicio' && !estado.maior) nome = 'inicio';
  if (party.ativa && (nome === 'jogadores' || party.convidado && nome === 'jogos')) nome = 'party';
  if (nome === 'jogo' && !estado.jogo) nome = party.convidado ? 'party' : 'jogos';
  if (nome === 'jogos' && estado.jogadores.length < 2) nome = party.ativa ? 'party' : 'jogadores';
  const anterior = atual;
  const mudou = anterior !== nome;
  atual = nome;
  document.body.dataset.ecra = nome;
  // Redesenhar a mesma carta não apaga o que se está a escrever
  const campos = !mudou && nome === 'jogo' ? [...ecra.querySelectorAll('textarea')].map((t) => [t.id, t.value, t === document.activeElement]) : [];
  const impacto = nome === 'jogo' && estado.jogo.carta.tipo === 'batata' && estado.jogo.carta.fase === 'rebentou'
    ? $('.batata-fogo .faisca')?.getBoundingClientRect() : null;
  // Mede a casa antes de o castigo deslocar o tabuleiro. Só explode na transição de jogo para derrota.
  const euro = nome === 'jogo' && estado.jogo.carta;
  const mina = euro?.tipo === 'euro' && euro.fase === 'rebentou'
    ? $('.euro-tabuleiro[data-fase="jogar"]')?.children[euro.mina]?.getBoundingClientRect() : null;
  const posicoes = movimento.antes(nome, mudou);
  ecra.innerHTML = ecras[nome]();
  for (const [id, valor, focado] of campos) {
    const t = document.getElementById(id);
    if (!t) continue;
    t.value = valor;
    if (focado) t.focus({ preventScroll: true });
  }
  if (mudou && nome === 'jogo') $('.mesa').classList.add('abrir-modo');
  if (anterior === 'jogo' && nome === 'jogos') $('.modos').classList.add('voltar-modos');
  if (mudou) { scrollTo(0, 0); $('#aviso').innerHTML = ''; }
  const cor = nome === 'inicio' ? '#4b0f9c' : nome !== 'jogo' ? '#2f0c62' : cartaAnonima(estado.jogo.carta) ? '#080f30' : estado.jogo.carta.tipo === 'verdade' ? '#031619' : TOPO_TEMA[temaCarta(estado.jogo.carta)] ?? TOPO[estado.jogo.carta.cor] ?? '#2c0850';
  $('meta[name="theme-color"]').content = cor;
  document.body.style.backgroundColor = nome === 'inicio' ? '' : cor;
  if (nome === 'jogo') {
    const carta = $('.carta');
    if (entrada) carta.classList.add(entrada);
    if (carta.hasAttribute('data-arrasta') && (!party.ativa || podeFazer('direita', party.eu.id))) ligaArrastar(carta);
    if (estado.jogo.carta.tipo === 'balao' && estado.jogo.carta.fase === 'formacao') animaPares(estado.jogo.carta);
    if (estado.jogo.carta.tipo === 'roleta') cabeRoda();
    if (impacto) {
      carta.classList.add('impacto');
      explosaoCarta(impacto, 'batata');
    }
    if (mina) {
      explosaoCarta(mina, 'euro');
    }
    if (estado.jogo.carta.tipo === 'batata' && estado.jogo.carta.fase === 'a arder') acendeFaisca(estado.jogo.carta);
    if (party.convidado) depoisDeDesenhar();
    else if (estado.jogo.carta.tipo === 'balao' && estado.jogo.carta.fase === 'sorteio') animaSorteio(estado.jogo.carta);
    else if (estado.jogo.carta.tipo === 'moeda' && estado.jogo.carta.fase === 'a rodar') animaMoeda(estado.jogo.carta);
  }
  if (party.anfitriao) party.difunde();
  movimento.pagina(nome, mudou, posicoes, entrada);
}

/* Party: mudar de ecrã sem criar um passo no botão "voltar" */
function mostraSemHistoria(nome, entrada) {
  if (location.hash !== '#' + nome) history.replaceState(null, '', '#' + nome);
  mostra(nome, entrada);
}

/* O botão "voltar" do telemóvel anda entre ecrãs em vez de fechar o jogo. */
function vai(nome) {
  if (location.hash === '#' + nome) mostra(nome);
  else location.hash = nome;
}
addEventListener('hashchange', () => {
  folha.close();
  if (lerConvite()) return vai(estado.maior ? 'party' : 'inicio');
  mostra(ecras[location.hash.slice(1)] ? location.hash.slice(1) : 'inicio');
});
/* Link de convite: #entrar-KXPA */
function lerConvite() {
  const m = location.hash.match(/^#entrar-([A-Za-z]{4})$/);
  if (m) codigoPendente = m[1].toUpperCase();
  return !!m;
}

let relogio;
function avisa(texto, forte, remoto) {
  if (party.anfitriao && !remoto && atual === 'jogo') party.ativa.ligacao.envia({ tipo: 'aviso', texto, forte });
  const el = $('#aviso');
  clearTimeout(relogio);
  el.innerHTML = `<p class="${forte ? 'forte' : ''}">${limpa(texto)}</p>`;
  relogio = setTimeout(() => { el.innerHTML = ''; }, 2600);
}

/* Escolha do nível de picante, na folha do Mix */
const escolheNivel = () => `
  <div class="niveis" role="radiogroup" aria-label="Nível de picante">${Object.entries(NIVEIS_MIX).map(([n, v]) => `
    <button type="button" role="radio" data-acao="nivel" data-nivel="${n}" aria-checked="${+n === estado.nivelMix}">${calor(+n)}<b>${v.nome}</b></button>`).join('')}</div>
  <p class="nivel-texto" aria-live="polite">${NIVEIS_MIX[estado.nivelMix].texto}</p>
`;

/* Abre a folha com o foco no título: assim o telemóvel não desenha o contorno de foco no primeiro botão. */
folha.addEventListener('close', () => folha.classList.remove('ranking-entrada'));

/* As folhas fecham-se a arrastar para baixo (como no telemóvel) */
(() => {
  let y0 = null, t0 = 0, dy = 0, arrasta = false, engoleClique = false;
  addEventListener('click', (ev) => { if (engoleClique) { ev.stopPropagation(); ev.preventDefault(); engoleClique = false; } }, true);
  const larga = (e) => {
    if (y0 === null) return;
    const rapido = dy > 40 && dy / (e.timeStamp - t0) > 0.6;
    y0 = null;
    if (!arrasta) return;
    arrasta = false;
    // Um arrasto não conta como toque num botão
    engoleClique = true;
    setTimeout(() => { engoleClique = false; }, 60);
    if (dy > 110 || rapido) {
      const fecha = () => { folha.close(); folha.style.transform = ''; folha.style.transition = ''; };
      if (semMovimento.matches || !folha.animate) return fecha();
      folha.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(105%)' }], { duration: 180, easing: 'ease-in' }).finished.then(fecha, fecha);
      folha.style.transform = 'translateY(105%)';
    } else {
      folha.style.transition = 'transform .25s cubic-bezier(.2,1.2,.4,1)';
      folha.style.transform = '';
    }
  };
  folha.addEventListener('pointerdown', (e) => {
    if (e.button || e.target === folha && e.offsetY < 0) return;
    if (e.target.closest('textarea, input, .avatares, .ranking, .jogos-rolagem')) return; // listas com scroll e caixas de texto não arrastam
    y0 = e.clientY; t0 = e.timeStamp; dy = 0; arrasta = false;
    folha.style.transition = '';
  });
  addEventListener('pointermove', (e) => {
    if (y0 === null || !folha.open) return;
    dy = Math.max(0, e.clientY - y0);
    if (!arrasta && dy > 10) arrasta = true;
    if (arrasta) folha.style.transform = `translateY(${dy}px)`;
  }, { passive: true });
  addEventListener('pointerup', larga);
  addEventListener('pointercancel', larga);
})();
function abreModal() {
  folha.showModal();
  movimento.modal();
  const titulo = $('h2', folha);
  if (titulo) { titulo.tabIndex = -1; titulo.focus({ preventScroll: true }); }
}

/* ---------- Definições do Swipy: que jogos saem ---------- */
const JOGOS_SWIPY = [
  ['Cartas', [
    ['beber', 'Quem bebe', 'beber'], ['nunca', 'Eu nunca', 'drinking'], ['provavel', 'Quem é mais provável', 'mostlikely'],
    ['prefere', 'O que preferes?', 'prefere'], ['redflag', 'Red flags', 'redflags'], ['pergunta', 'Perguntas e desafios', 'challenges'],
    ['ranking', 'F*ck, marry, kiss', 'ranking'], ['nota', 'Avalia de 0 a 10', 'challenges'], ['picante', 'Picante', 'espiga'],
  ]],
  ['Jogos especiais', [
    ['roleta', 'Roleta', 'roleta'], ['minijogo', 'Mini-jogos', 'mix'], ['duelo', 'Duelos', 'challenges'], ['regra', 'Novas regras', 'regra'],
    ['votacao', 'Votação secreta', 'votacao'], ['poder', 'Poderes', 'ranking'], ['dourada', 'Carta dourada', 'dourada'],
    ['ronda', 'Rondas temáticas', 'ronda'], ['balao', 'Jogo do balão', 'balao'], ['batata', 'Batata quente', 'batata'],
    ['euro', 'Euro Minas', 'mines'], ['moeda', 'Coin flip', 'moeda'], ['verdade', 'A hora da verdade', 'verdade'], ['match', 'Match me', 'matchme'], ['anonimo', 'Ronda anónima', 'desafioverdade'],
  ]],
];
const CARTAS_BASE = JOGOS_SWIPY[0][1].map(([id]) => id);
function folhaJogosSwipy(aJogar) {
  const des = estado.jogosDesligados;
  const ligadasBase = CARTAS_BASE.filter((id) => !des.has(id)).length;
  const total = JOGOS_SWIPY.flatMap(([, l]) => l).length, ligados = total - des.size;
  return `
    <h2 id="folha-titulo">Jogos no Swipy</h2>
    <p>Escolhe o que pode sair durante o jogo. ${ligados === total ? 'Estão todos ligados.' : `${ligados} de ${total} ligados.`}</p>
    <div class="jogos-rolagem">${JOGOS_SWIPY.map(([grupo, lista]) => `
    <h3 class="jogos-grupo">${grupo}</h3>
    <ul class="jogos-swipy">${lista.map(([id, nome, figura]) => {
      const on = !des.has(id), ultima = on && CARTAS_BASE.includes(id) && ligadasBase === 1;
      return `
      <li><button class="jogo-interruptor" data-acao="alternaJogo" data-id="${id}" data-a-jogar="${aJogar ? 1 : ''}" role="switch" aria-checked="${on}" ${ultima ? 'disabled title="Tem de ficar pelo menos uma carta"' : ''}>
        ${img(figura, 'jogo-icone')}<span>${nome}</span><i class="interruptor" aria-hidden="true"></i>
      </button></li>`;
    }).join('')}</ul>`).join('')}</div>
    ${des.size ? `<button class="botao simples" data-acao="ligaTodos" data-a-jogar="${aJogar ? 1 : ''}">Ligar todos</button>` : ''}
    <button class="botao cheio" data-acao="voltaModo" data-a-jogar="${aJogar ? 1 : ''}">Feito</button>`;
}
const guardaJogos = () => { try { localStorage.setItem('swipy-jogos-desligados', JSON.stringify([...estado.jogosDesligados])); } catch {} };
const refazJogos = (aJogar) => {
  const topo = $('.jogos-rolagem', folha)?.scrollTop ?? 0;
  folha.innerHTML = folhaJogosSwipy(aJogar);
  $('.jogos-rolagem', folha).scrollTop = topo;
};

function abreFolha(m, aJogar) {
  const falta = m.requisito?.(estado.jogadores);
  folha.innerHTML = `
    ${img(aJogar ? 'regra' : m.id, 'figura')}
    <h2 id="folha-titulo">${m.nome}</h2>
    ${m.id === 'mix' ? (aJogar ? `${calor(estado.jogo.nivelAtual)}<p class="nivel-atual">Nível ${NIVEIS_MIX[estado.jogo.nivelAtual].nome.toLowerCase()}${estado.aquece && estado.jogo.nivelAtual < 3 ? ', a aquecer' : ''}</p>` : '') : calor(m.calor)}
    <p>${m.regras}</p>
    ${m.id === 'mix' && !aJogar ? escolheNivel() : ''}
    ${m.id === 'mix' && !party.convidado ? `<button class="botao definicoes-jogos" data-acao="jogosSwipy" data-a-jogar="${aJogar ? 1 : ''}"><svg class="engrenagem" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.9 2.4l.5 2.3a7.7 7.7 0 0 1 1.9 1.1l2.2-.8 1.9 3.3-1.7 1.6a7.8 7.8 0 0 1 0 2.2l1.7 1.6-1.9 3.3-2.2-.8a7.7 7.7 0 0 1-1.9 1.1l-.5 2.3h-3.8l-.5-2.3a7.7 7.7 0 0 1-1.9-1.1l-2.2.8-1.9-3.3 1.7-1.6a7.8 7.8 0 0 1 0-2.2L3.6 8.3l1.9-3.3 2.2.8a7.7 7.7 0 0 1 1.9-1.1l.5-2.3zM12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/></svg><span>Escolher os jogos<small>${estado.jogosDesligados.size ? `${estado.jogosDesligados.size} desligado${estado.jogosDesligados.size === 1 ? '' : 's'}` : 'Todos ligados'}</small></span></button>` : ''}
    ${falta ? `<p class="falta">${falta}.</p>` : ''}
    ${aJogar ? '<button class="botao cheio" data-acao="fecha">Voltar ao jogo</button>'
      : falta ? '<button class="botao cheio" data-acao="vai" data-para="jogadores">Mudar jogadores</button>'
      : `<button class="botao quente" data-acao="comeca" data-modo="${m.id}">Começar</button>`}
    ${aJogar ? '' : '<button class="botao simples" data-acao="fecha">Escolher outro</button>'}`;
  abreModal();
  if (!aJogar && !semMovimento.matches) {
    const origem = $(`.modo[data-modo="${m.id}"] .figura`).getBoundingClientRect();
    const figura = $('.figura', folha);
    const destino = figura.getBoundingClientRect();
    const dx = origem.left + origem.width / 2 - destino.left - destino.width / 2;
    const dy = origem.top + origem.height / 2 - destino.top - destino.height / 2;
    figura.animate?.([{ transform: `translate(${dx}px,${dy}px) scale(${origem.height / destino.height}) rotate(-6deg)` },
      { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.25,1)' });
  }
}

function abreAvatares(j) {
  folha.innerHTML = `
    ${retrato(j, 'enorme')}
    <h2 id="folha-titulo">${limpa(j.nome)}</h2>
    ${opcoesFoto(j, j.id)}
    <div class="avatares">${AVATARES[j.genero].map((a) => `
      <button data-acao="avatar" data-id="${j.id}" data-avatar="${a}" aria-pressed="${!j.foto && a === j.avatar}" aria-label="Avatar ${a.slice(1)}">${retrato({ ...j, foto: null, avatar: a })}</button>`).join('')}</div>
    <button class="botao cheio" data-acao="fecha">Pronto</button>`;
  if (!folha.open) abreModal();
}

const alvoAvatar = (alvo) => (alvo === 'novo' ? novo : euForm);
/* Redesenha a página guardando o nome que já estava escrito */
function redesenhaAlvo(alvo) {
  if (alvo === 'novo') return mudaJogadores();
  euForm.nome = $('#eu-nome')?.value ?? euForm.nome;
  const codigo = $('#codigo')?.value;
  mostra('party');
  if (codigo != null && $('#codigo')) $('#codigo').value = codigo;
}
function abreFolhaAvatar(alvo) {
  const j = alvoAvatar(alvo);
  const nome = alvo === 'novo' ? $('#nome')?.value.trim() : $('#eu-nome')?.value.trim() || j.nome;
  folha.innerHTML = `
    ${retrato(j, 'enorme')}
    <h2 id="folha-titulo">${nome ? limpa(nome) : alvo === 'novo' ? 'Novo jogador' : 'O teu avatar'}</h2>
    ${opcoesFoto(j, alvo)}
    <div class="avatares">${AVATARES[j.genero].map((a) => `
      <button data-acao="escolheAvatarAlvo" data-alvo="${alvo}" data-avatar="${a}" aria-pressed="${!j.foto && a === j.avatar}" aria-label="Avatar ${a.slice(1)}">${retrato({ ...j, foto: null, avatar: a })}</button>`).join('')}</div>
    <button class="botao cheio" data-acao="fecha">Pronto</button>`;
  if (!folha.open) abreModal();
}

/* ---------- Arrastar ---------- */

let ocupado = false;
const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

function atira(direcao, desde = 'none') {
  if (ocupado || atual !== 'jogo') return;
  som.carta(estado.modo.id);
  const carta = $('.carta');
  const lado = direcao === 'esquerda' ? -1 : 1;
  if (party.ativa && !jogadaDe && !podeFazer(direcao, party.eu.id)) return;
  const atual0 = estado.jogo?.carta;
  if (direcao === 'esquerda' && desafioDa(atual0) && !podePassar(atual0)) {
    avisa(`Para passar precisas de ${custoPasso()} pontos. Cumpre o desafio!`, true);
    return mostra('jogo');
  }
  const segue = () => {
    ocupado = false;
    if (atual !== 'jogo') return;
    if (party.convidado) return party.pede(direcao);
    const saiu = estado.jogo.carta;
    pontuaCarta(saiu, direcao);
    if (saiu?.tipo === 'rei') {
      // Depois da ordem do rei, sai a carta que estava guardada
      estado.jogo.historico?.push(saiu);
      estado.jogo.carta = saiu.guardada;
    } else {
      estado.jogo.segue(direcao);
      if (estado.reiPendente) meteCartaDoRei();
    }
    mostra('jogo', 'entra');
    if (estado.jogo.regraAcabou) {
      avisa(`Acabou a regra: ${estado.jogo.regraAcabou}`);
      estado.jogo.regraAcabou = null;
    }
    if (estado.jogo.carta.dourada) { som.resultado(); navigator.vibrate?.([60, 40, 60, 40, 120]); }
    if (estado.jogo.subiu) {
      estado.jogo.subiu = false;
      avisa(`A noite está a aquecer: nível ${NIVEIS_MIX[estado.jogo.nivelAtual].nome.toLowerCase()} 🔥`, true);
      navigator.vibrate?.(120);
    }
  };
  if (semMovimento.matches) return segue();
  ocupado = true;
  carta.classList.add('solta');
  carta.style.setProperty('--' + direcao, 1);
  carta.animate(
    [{ transform: desde }, { transform: `translate(${lado * (innerWidth * 1.15 + 160)}px, 40px) rotate(${lado * 24}deg)` }],
    { duration: 280, easing: 'cubic-bezier(.4,0,.9,.6)', fill: 'forwards' });
  setTimeout(segue, 260);
}

function ligaArrastar(carta) {
  let x0, y0, dx = 0, dy = 0, t0, ativo = false;
  const posicao = () => `translate(${dx}px, ${dy * 0.35}px) rotate(${dx / 18}deg)`;
  carta.addEventListener('pointerdown', (e) => {
    if (ocupado || e.button || e.target.closest('button')) return;
    ativo = true; x0 = e.clientX; y0 = e.clientY; t0 = e.timeStamp; dx = dy = 0;
    carta.setPointerCapture(e.pointerId);
    carta.classList.remove('entra', 'regressa');
    carta.classList.add('solta');
    carta.style.transition = 'none';
  });
  carta.addEventListener('pointermove', (e) => {
    if (!ativo) return;
    dx = e.clientX - x0; dy = e.clientY - y0;
    carta.style.transform = posicao();
    carta.style.setProperty('--esquerda', Math.min(1, Math.max(0, -dx / 90)));
    carta.style.setProperty('--direita', Math.min(1, Math.max(0, dx / 90)));
  });
  const larga = (e) => {
    if (!ativo) return;
    ativo = false;
    const rapido = Math.abs(dx) > 40 && Math.abs(dx) / (e.timeStamp - t0) > 0.5;
    if (e.type === 'pointerup' && (Math.abs(dx) > 95 || rapido)) return atira(dx < 0 ? 'esquerda' : 'direita', posicao());
    carta.classList.remove('solta');
    carta.style.transition = '';
    carta.style.transform = '';
    carta.style.setProperty('--esquerda', 0);
    carta.style.setProperty('--direita', 0);
  };
  carta.addEventListener('pointerup', larga);
  carta.addEventListener('pointercancel', larga);
}

addEventListener('keydown', (e) => {
  if (atual !== 'jogo' || folha.open || !$('.carta[data-arrasta]')) return;
  if (e.key === 'ArrowLeft') atira('esquerda');
  if (e.key === 'ArrowRight') atira('direita');
});

/* ---------- Toques ---------- */

function junta() {
  const campo = $('#nome');
  const nome = campo.value.trim().replace(/\s+/g, ' ');
  if (!novo.genero) { avisa('Escolhe primeiro Mulher ou Homem'); return; }
  if (!nome) { avisa('Escreve o nome'); return campo.focus(); }
  if (estado.jogadores.some((j) => j.nome.toLowerCase() === nome.toLowerCase())) {
    avisa(`Já há alguém chamado ${nome}. Junta uma letra do apelido`);
    return campo.focus();
  }
  estado.jogadores.push({ id: 'j' + Date.now().toString(36) + estado.jogadores.length, nome, genero: novo.genero, avatar: novo.avatar, foto: novo.foto });
  novo.avatar = avatarLivre(novo.genero, estado.jogadores);
  novo.foto = undefined;
  mudaJogadores();
  $('#nome').focus();
}

function mudaJogadores() {
  guardado.grava(estado.jogadores);
  const rascunho = $('#nome').value;
  const novo = estado.jogadores.some((j) => j.nome.toLowerCase() === rascunho.trim().toLowerCase());
  mostra('jogadores');
  if (!novo) $('#nome').value = rascunho;
}

const refresca = () => mostra('jogo');
const avanca = () => { som.carta(estado.modo.id); $('#aviso').innerHTML = ''; mostra('jogo', 'entra'); };
/* Redesenhar perde o foco do teclado; isto devolve-o ao mesmo botão. */
function refrescaEm(alvo) {
  const seletor = Object.entries(alvo.dataset).filter(([k]) => ['acao', 'id', 'i', 'escolha', 'd'].includes(k))
    .map(([k, v]) => `[data-${k}="${v}"]`).join('');
  refresca();
  if (seletor) $(seletor)?.focus({ preventScroll: true });
}

const acoes = {
  girar: () => roleta.gira(),
  entra(el) {
    animaEntrada(el, () => {
      estado.maior = true;
      vai(codigoPendente || party.ativa ? 'party' : estado.jogadores.length >= 2 ? 'jogos' : 'jogadores');
    });
  },
  vai: (el) => { folha.close(); vai(el.dataset.para); },
  junta: () => junta(),
  duelo(el) {
    const [a, b] = estado.jogo.carta.duo;
    const perdeu = a.id === el.dataset.id ? b : a;
    const ganhou = perdeu === a ? b : a;
    const c = estado.jogo.carta;
    if (!c.pontuada) { c.pontuada = true; daPontos([ganhou], PONTOS.duelo); }
    bebe([perdeu], 2, `Perdeu o duelo. ${ganhou.nome} ganha ${PONTOS.duelo} pontos`);
    atira('direita');
  },
  votaComeca() {
    if (party.ativa) Object.assign(estado.jogo.carta, { fase: 'votoParty', votos: {}, votaram: [] });
    else Object.assign(estado.jogo.carta, { fase: 'passa', i: 0, votos: {}, ordem: baralha(estado.jogadores) });
    avanca();
  },
  votaPronto() { estado.jogo.carta.fase = 'voto'; avanca(); },
  votaEm(el) {
    const c = estado.jogo.carta;
    c.votos[el.dataset.id] = (c.votos[el.dataset.id] ?? 0) + 1;
    c.fase = ++c.i < c.ordem.length ? 'passa' : 'resultado';
    if (c.fase === 'resultado') { pontuaVotacao(c); som.resultado(); navigator.vibrate?.(80); }
    avanca();
  },
  poder(el) {
    const p = estado.jogo.poderes[+el.dataset.i];
    const meu = !party.convidado || p.dono.id === party.eu.id;
    folha.innerHTML = `
      ${retrato(p.dono, 'enorme')}
      <h2 id="folha-titulo">${p.nome}</h2>
      <p>Poder ${artigo(p.dono, 'da', 'do')} ${limpa(p.dono.nome)}: ${p.descricao}.</p>
      ${meu ? `<button class="botao quente" data-acao="usarPoder" data-i="${el.dataset.i}">Usar agora</button>
      <button class="botao simples" data-acao="fecha">Guardar para depois</button>`
      : `<p class="nota">Só ${artigo(p.dono, 'a', 'o')} ${limpa(p.dono.nome)} pode usar este poder.</p><button class="botao cheio" data-acao="fecha">Fechar</button>`}`;
    abreModal();
  },
  usarPoder(el) {
    const [p] = estado.jogo.poderes.splice(+el.dataset.i, 1);
    if (!p) return;
    folha.close();
    avisa(`${p.dono.nome} usou o poder: ${p.nome}`, true);
    if (p.efeito === 'passa') atira('direita');
    else mostra('jogo');
  },
  aquece(el) {
    estado.aquece = !estado.aquece;
    el.setAttribute('aria-checked', estado.aquece);
    try { localStorage.setItem('swipy-aquece', estado.aquece ? '1' : '0'); } catch { /* sem armazenamento */ }
  },
  iniciaMini() {
    const c = estado.jogo.carta;
    if (c.fase !== 'pronto') return;
    Object.assign(c, { fase: 'a contar', fim: Date.now() + c.tempo * 1000, restante: c.tempo });
    mostra('jogo');
    som.comeca();
    inicioTocado = c.fim;
    const relogio = setInterval(() => {
      if (atual !== 'jogo' || estado.jogo?.carta !== c || c.fase !== 'a contar') return clearInterval(relogio);
      const r = Math.max(0, Math.ceil((c.fim - Date.now()) / 1000));
      if (r !== c.restante) {
        c.restante = r;
        som.tique(r);
        const t = $('#tempo'), anel = $('.mini-tempo');
        if (t) t.textContent = r;
        anel?.style.setProperty('--p', (r / c.tempo) * 100);
        if (r <= 5 && r > 0) anel?.classList.add('urgente');
      }
      if (r === 0) {
        clearInterval(relogio);
        c.fase = 'tempo';
        mostra('jogo');
        som.mina(true);
        navigator.vibrate?.([120, 60, 120]);
      }
    }, 200);
  },
  ganhou() {
    const c = estado.jogo.carta;
    c.fase = 'feito';
    avisa(`Boa! ${c.equipa.length === estado.jogadores.length ? 'A mesa' : c.equipa.map((j) => j.nome).join(', ')} escolhe quem bebe 2 golos`, true);
    atira('direita');
  },
  perdeu() {
    const c = estado.jogo.carta;
    c.fase = 'feito';
    bebe(c.equipa, 2, 'Falharam o mini-jogo');
    atira('direita');
  },
  nivel(el) {
    estado.nivelMix = +el.dataset.nivel;
    try { localStorage.setItem('swipy-nivel-mix', estado.nivelMix); } catch { /* sem armazenamento */ }
    folha.querySelectorAll('[data-acao="nivel"]').forEach((b) => b.setAttribute('aria-checked', b === el));
    movimento.realce(el);
    $('.nivel-texto', folha).textContent = NIVEIS_MIX[estado.nivelMix].texto;
  },
  novaMesa() {
    const n = estado.jogadores.length;
    folha.innerHTML = `
      <div class="mesa-nova-icone" aria-hidden="true">${icone('mais')}</div>
      <h2 id="folha-titulo">Nova mesa?</h2>
      <p>${n === 1 ? 'O jogador que está na mesa sai' : `Os ${n} jogadores que estão na mesa saem`} e começas do zero, com pessoas novas.</p>
      <button class="botao quente" data-acao="limpaMesa">Começar mesa nova</button>
      <button class="botao simples" data-acao="fecha">Manter esta mesa</button>`;
    abreModal();
  },
  limpaMesa() {
    estado.jogadores = [];
    estado.jogo = null;
    estado.pontos = {};
    estado.rei = estado.reiPendente = null;
    guardaPontos();
    Object.assign(novo, { genero: null, avatar: null });
    folha.close();
    mudaJogadores();
    $('#nome').value = '';
    avisa('Mesa nova. Junta os jogadores');
  },
  genero(el) {
    novo.genero = el.dataset.genero;
    novo.avatar = avatarLivre(novo.genero, estado.jogadores);
    mudaJogadores();
    $('#nome').focus();
  },
  cicla() {
    const lista = AVATARES[novo.genero];
    novo.avatar = lista[(lista.indexOf(novo.avatar) + 1) % lista.length];
    mudaJogadores();
    $('[data-acao="cicla"]').focus();
  },
  tira(el) { estado.jogadores = estado.jogadores.filter((j) => j.id !== el.dataset.id); mudaJogadores(); },
  avatares: (el) => abreAvatares(estado.jogadores.find((j) => j.id === el.dataset.id)),
  avatar(el) {
    const j = estado.jogadores.find((x) => x.id === el.dataset.id);
    j.avatar = el.dataset.avatar;
    delete j.foto;
    mudaJogadores();
    abreAvatares(j);
    movimento.realce(folha.querySelector('.retrato.enorme'));
    $(`[data-avatar="${j.avatar}"]`, folha).focus();
  },
  abre: (el) => abreFolha(modo(el.dataset.modo)),
  regras: () => abreFolha(estado.modo, true),
  fecha: () => folha.close(),
  comeca(el) {
    estado.modo = modo(el.dataset.modo);
    som.inicio(estado.modo.id);
    estado.jogo = new JOGOS[estado.modo.id](estado.jogadores, !!party.ativa);
    folha.close();
    vai('jogo');
  },
  esquerda: () => atira('esquerda'),
  direita: () => atira('direita'),
  recua() { if (!ocupado) { estado.jogo.recua(); mostra('jogo', 'regressa'); } },
  reinicia() { estado.jogo.reinicia(); avanca(); },
  pronto() { estado.jogo.pronto(); avanca(); },
  voto(el) { estado.jogo.vota(el.dataset.id); refrescaEm(el); },
  confirma() {
    if (estado.jogo.carta?.tipo === 'voto' && !estado.jogo.carta.votos.size) return avisa('Tens de votar em alguém');
    estado.jogo.confirma();
    avanca();
  },
  ranking(el) {
    const { escolhas } = estado.jogo.carta;
    const { id, escolha } = el.dataset;
    const repetida = escolhas[escolha] === id;
    for (const a in escolhas) if (escolhas[a] === id) delete escolhas[a];
    if (!repetida) escolhas[escolha] = id;
    refrescaEm(el);
  },
  mina(el) {
    const r = estado.jogo.abre(+el.dataset.i);
    if (!r) return;
    som.mina(r.bomba);
    refrescaEm(el);
    if (r.bomba) {
      bebe([r.quem], 3, 'Bomba!');
      navigator.vibrate?.(180);
    }
  },
  envia() {
    const c = estado.jogo.carta, v = $('#anon-verdade');
    if (!v || v.value.trim().length < 5) { avisa('Escreve pelo menos 5 letras'); return v?.focus(); }
    estado.jogo.envia(c.desafio, v.value.trim());
    avanca();
  },
  /* Anónimo: do 1.º ecrã (desafio ou pergunta) para o 2.º (verdade) */
  anonSeguinte() {
    const t = $('#anon-desafio');
    if (!t || t.value.trim().length < 5) { avisa('Escreve pelo menos 5 letras'); return t?.focus(); }
    const c = estado.jogo.carta;
    if (c.tipo === 'escritaParty') rascunhoAnon = { chave: chaveCarta(), desafio: t.value.trim(), rascunho: rascunhoAnon.rascunho };
    else c.desafio = t.value.trim();
    mostra('jogo', 'entra');
    $('#anon-verdade')?.focus();
  },
  anonVoltar() {
    const c = estado.jogo.carta, v = $('#anon-verdade')?.value ?? '';
    if (c.tipo === 'escritaParty') rascunhoAnon = { chave: chaveCarta(), rascunho: { desafio: rascunhoAnon.desafio, verdade: v } };
    else { c.rascunho = { desafio: c.desafio, verdade: v }; c.desafio = null; }
    mostra('jogo', 'regressa');
  },
  anonIdeia(el) {
    const t = $('.anon textarea');
    if (!t) return;
    t.value = el.dataset.texto;
    t.dispatchEvent(new Event('input', { bubbles: true }));
    t.focus();
  },

  /* ---------- A hora da verdade ---------- */
  verdadeFeita(el) {
    const c = estado.jogo.carta;
    // O número da pergunta evita contar duas vezes o mesmo toque (ou um toque atrasado de outro telemóvel)
    if (c?.tipo !== 'verdade' || c.feitas >= c.ordem.length || +el?.dataset.n !== c.feitas) return;
    c.feitas++;
    navigator.vibrate?.(25);
    if (c.feitas < c.ordem.length) return mostra('jogo');
    // Todos perguntaram: volta ao Mix sozinho
    som.resultado?.();
    avisa(`${c.suspeito.nome} respondeu a tudo!`);
    atira('direita');
  },

  /* ---------- Coin flip ---------- */
  moedaLanca() {
    const c = estado.jogo.carta;
    if (c?.tipo !== 'moeda' || c.fase !== 'pronto') return;
    // 50% para cada lado, decidido agora e sem volta atrás
    const lado = crypto.getRandomValues(new Uint8Array(1))[0] & 1;
    c.escolhido = c.lados[lado];
    c.graus = 360 * (6 + Math.floor(Math.random() * 3)) + (lado ? 180 : 0);
    c.lancada = Date.now();
    c.fase = 'a rodar';
    mostra('jogo');
    setTimeout(() => {
      if (estado.jogo?.carta !== c || c.fase !== 'a rodar') return;
      c.fase = 'saiu';
      if (atual === 'jogo') { mostra('jogo'); som.resultado?.(); }
      else party.difunde();
    }, MOEDA_MS + 250);
  },

  /* ---------- Euro Minas ---------- */
  euroAbre(el) {
    const c = estado.jogo.carta, i = +el?.dataset.i;
    if (c?.tipo !== 'euro' || c.fase !== 'jogar' || !(i >= 0 && i < 9) || c.abertas.includes(i)) return;
    if (i === c.mina) {
      // Mina: perde tudo o que ganhou nesta ronda e o sistema escolhe um castigo
      c.abertas.push(i);
      c.fase = 'rebentou';
      c.castigo = preenche(aoAcaso(CARTAS.castigosEuro), c.quem, c.par);
      som.mina(true);
      navigator.vibrate?.([200, 60, 200]);
    } else {
      c.abertas.push(i);
      navigator.vibrate?.(30);
      if (c.abertas.length >= 3) acaoEuroGanha(c);
    }
    mostra('jogo');
  },
  euroPara() {
    const c = estado.jogo.carta;
    if (c?.tipo !== 'euro' || c.fase !== 'jogar' || !c.abertas.length) return;
    acaoEuroGanha(c);
    mostra('jogo');
  },

  /* ---------- Batata quente ---------- */
  batataComeca() {
    const c = estado.jogo.carta;
    if (c.fase !== 'pronto') return;
    // Rebenta numa altura que ninguém sabe: entre 15 e 40 segundos
    const tempo = 15 + Math.floor(Math.random() * 26);
    Object.assign(c, { fase: 'a arder', tempo, fim: Date.now() + tempo * 1000, com: 0 });
    mostra('jogo');
    som.comeca();
    let antes = tempo;
    const relogio = setInterval(() => {
      if (estado.jogo?.carta !== c || c.fase !== 'a arder') return clearInterval(relogio);
      const r = Math.max(0, Math.ceil((c.fim - Date.now()) / 1000));
      if (r !== antes) {
        antes = r;
        if (r > 5) som.tic(); else som.tique(r);
        if (atual === 'jogo') {
          const t = $('#tempo'), anel = $('.mini-tempo');
          if (t) t.textContent = r;
          anel?.style.setProperty('--p', (r / c.tempo) * 100);
          if (r <= 5 && r > 0) anel?.classList.add('urgente');
        }
      }
      if (Date.now() >= c.fim) {
        clearInterval(relogio);
        Object.assign(c, { fase: 'rebentou', perdeu: c.ordem[c.com] });
        batataOuvida = c.fim;
        if (atual === 'jogo') mostra('jogo'); else party.difunde();
        rebentaBatata();
      }
    }, 100);
  },
  batataPassa() {
    const c = estado.jogo.carta;
    if (c.fase !== 'a arder') return;
    c.com = (c.com + 1) % c.ordem.length;
    navigator.vibrate?.(30);
    mostra('jogo');
  },

  /* ---------- Jogo do balão ---------- */
  balaoEquipas(el) {
    const c = estado.jogo.carta;
    if (c.fase !== 'anuncio') return;
    // Duplas ao acaso; com um número ímpar, o que sobra junta-se a uma equipa ao acaso (fica de 3)
    // Com match no Swipy, cada par tem boa probabilidade de ficar na mesma equipa (o resto é ao acaso)
    const equipas = [];
    const usados = new Set();
    for (const { ela, ele } of baralha(estado.jogo.casais ?? [])) {
      if (usados.has(ela.id) || usados.has(ele.id) || Math.random() > 0.6) continue;
      const [a, b] = [estado.jogadores.find((j) => j.id === ela.id), estado.jogadores.find((j) => j.id === ele.id)];
      if (!a || !b) continue;
      equipas.push({ membros: [a, b], baloes: null });
      usados.add(a.id); usados.add(b.id);
    }
    // O resto: sempre que dá, um homem e uma mulher; quem sobrar faz par ao acaso
    const livres = baralha(estado.jogadores.filter((j) => !usados.has(j.id)));
    const eles = livres.filter((j) => j.genero === 'H'), elas = livres.filter((j) => j.genero === 'M');
    while (eles.length && elas.length) equipas.push({ membros: baralha([elas.pop(), eles.pop()]), baloes: null });
    const mesa = baralha([...eles, ...elas, ...livres.filter((j) => j.genero !== 'H' && j.genero !== 'M')]);
    for (let i = 0; i + 1 < mesa.length; i += 2) equipas.push({ membros: [mesa[i], mesa[i + 1]], baloes: null });
    equipas.splice(0, equipas.length, ...baralha(equipas));
    if (mesa.length % 2) aoAcaso(equipas).membros.push(mesa.at(-1));
    const animar = !semMovimento.matches;
    Object.assign(c, { equipas, fase: animar ? 'formacao' : 'equipas', modo: el?.dataset.modo === 'posicoes' ? 'posicoes' : 'baloes' });
    if (!animar) return avanca();
    const intervalo = Math.max(850, Math.min(1450, 6200 / equipas.length));
    c.formacao = { inicio: Date.now(), lugares: baralha(equipas.flatMap((e) => e.membros).map((_, i) => i)), intervalo };
    avanca();
    setTimeout(() => {
      if (estado.jogo?.carta !== c || c.fase !== 'formacao') return;
      delete c.formacao;
      c.fase = 'equipas';
      if (atual === 'jogo') { mostra('jogo'); som.resultado(); }
      else party.difunde();
    }, 850 + equipas.length * intervalo);
  },
  balaoGira() {
    const c = estado.jogo.carta;
    if (c.fase !== 'equipas' && c.fase !== 'desempate') return;
    const desempate = c.fase === 'desempate';
    const lista = desempate ? c.empatadas : c.equipas.map((e, i) => i).filter((i) => c.equipas[i].baloes == null);
    const alvo = Math.floor(Math.random() * lista.length);
    c.sorteio = { lista, alvo, graus: 4 * 360 - alvo * (360 / lista.length), id: Date.now(), desempate, parou: false };
    c.fase = 'sorteio';
    mostra('jogo');
    som.gira();
    const rapido = semMovimento.matches;
    // Para a roda e mostra a equipa no centro; um instante depois passa ao ecrã seguinte
    setTimeout(() => {
      if (estado.jogo?.carta !== c || c.fase !== 'sorteio') return;
      c.sorteio.parou = true;
      if (atual === 'jogo') mostra('jogo'); else party.difunde();
      som.resultado();
      navigator.vibrate?.(60);
    }, rapido ? 200 : 2750);
    setTimeout(() => {
      if (estado.jogo?.carta !== c || c.fase !== 'sorteio') return;
      const escolhida = c.sorteio.lista[c.sorteio.alvo];
      if (c.sorteio.desempate) { c.vencedora = escolhida; terminaBalao(c); }
      else {
        c.atual = escolhida;
        c.fase = 'escolhida';
      }
      if (atual === 'jogo') mostra('jogo'); else party.difunde();
    }, rapido ? 600 : 4300);
  },
  balaoComeca() {
    const c = estado.jogo.carta;
    if (c.fase !== 'escolhida') return;
    Object.assign(c, { fase: 'a contar', tempo: 60, fim: Date.now() + 60000, restante: 60, contagem: 0 });
    mostra('jogo');
    som.comeca();
    inicioTocado = c.fim;
    const relogio = setInterval(() => {
      if (estado.jogo?.carta !== c || c.fase !== 'a contar') return clearInterval(relogio);
      const r = Math.max(0, Math.ceil((c.fim - Date.now()) / 1000));
      if (r !== c.restante) {
        c.restante = r;
        som.tique(r);
        if (atual === 'jogo') {
          const t = $('#tempo'), anel = $('.mini-tempo');
          if (t) t.textContent = r;
          anel?.style.setProperty('--p', (r / 60) * 100);
          if (r <= 10 && r > 0) anel?.classList.add('urgente');
        }
      }
      if (!r) {
        clearInterval(relogio);
        Object.assign(c, { fase: 'registo', contagem: 0 });
        if (atual === 'jogo') mostra('jogo'); else party.difunde();
        som.mina(true);
        navigator.vibrate?.([120, 60, 120]);
      }
    }, 200);
  },
  balaoAcaba() {
    const c = estado.jogo.carta;
    if (c.fase === 'a contar') { Object.assign(c, { fase: 'registo', contagem: 0 }); mostra('jogo'); }
  },
  balaoConta(el) {
    const c = estado.jogo.carta;
    if (c.fase !== 'registo') return;
    c.contagem = Math.max(0, Math.min(99, c.contagem + (+el.dataset.d > 0 ? 1 : -1)));
    refrescaEm(el);
  },
  balaoGuarda() {
    const c = estado.jogo.carta;
    if (c.fase !== 'registo') return;
    c.equipas[c.atual].baloes = c.contagem;
    c.atual = null;
    const porJogar = c.equipas.map((e, i) => i).filter((i) => c.equipas[i].baloes == null);
    // Só falta uma equipa: não precisa de roleta, joga logo
    if (porJogar.length === 1) Object.assign(c, { atual: porJogar[0], fase: 'escolhida' });
    else if (porJogar.length) c.fase = 'equipas';
    else {
      const max = Math.max(...c.equipas.map((e) => e.baloes));
      const empatadas = c.equipas.map((e, i) => i).filter((i) => c.equipas[i].baloes === max);
      if (empatadas.length > 1) Object.assign(c, { fase: 'desempate', empatadas });
      else { c.vencedora = empatadas[0]; terminaBalao(c); }
    }
    avanca();
  },
  pontosBalao(el) {
    estado.pontosBalao = Math.min(100, Math.max(5, estado.pontosBalao + (+el.dataset.n > 0 ? 5 : -5)));
    guardaPontos();
    atualizaRanking();
  },

  /* ---------- Ranking ---------- */
  verRanking() {
    folha.innerHTML = folhaRanking();
    folha.classList.add('ranking-entrada');
    abreModal();
    contaPontos();
  },
  jogosSwipy(el) {
    folha.innerHTML = folhaJogosSwipy(!!el.dataset.aJogar);
    folha.scrollTop = 0;
    movimento.modal();
    $('h2', folha)?.focus({ preventScroll: true });
  },
  alternaJogo(el) {
    const id = el.dataset.id, des = estado.jogosDesligados;
    if (des.has(id)) des.delete(id);
    else if (!CARTAS_BASE.includes(id) || CARTAS_BASE.filter((x) => !des.has(x)).length > 1) des.add(id);
    guardaJogos();
    refazJogos(!!el.dataset.aJogar);
    const opcao = $(`[data-acao=alternaJogo][data-id="${id}"]`, folha);
    opcao?.focus({ preventScroll: true });
    movimento.realce(opcao?.querySelector(".jogo-icone"));
  },
  ligaTodos(el) {
    estado.jogosDesligados.clear();
    guardaJogos();
    refazJogos(!!el.dataset.aJogar);
  },
  voltaModo(el) {
    abreFolha(modo('mix'), !!el.dataset.aJogar);
  },
  penalizacao(el) {
    estado.penalizacao = Math.min(5, Math.max(1, estado.penalizacao + (+el.dataset.n > 0 ? 1 : -1)));
    guardaPontos();
    atualizaRanking();
  },
  zeraRanking(el) {
    if (!el.dataset.certo) {
      el.dataset.certo = '1';
      el.textContent = 'Toca outra vez para pôr tudo a zero';
      return;
    }
    estado.pontos = {};
    estado.rei = estado.reiPendente = null;
    guardaPontos();
    atualizaRanking();
  },

  /* ---------- Party ---------- */
  generoEu(el) {
    euForm.nome = $('#eu-nome').value;
    euForm.genero = el.dataset.genero;
    euForm.avatar = avatarLivre(euForm.genero, []);
    mostra('party');
    $('#eu-nome').focus();
  },
  ciclaEu() {
    euForm.nome = $('#eu-nome').value;
    const lista = AVATARES[euForm.genero];
    euForm.avatar = lista[(lista.indexOf(euForm.avatar) + 1) % lista.length];
    mostra('party');
    $('[data-acao="ciclaEu"]').focus();
  },
  async criaParty(el) { await ligaParty(el, null); },
  async entraParty(el) {
    const codigo = $('#codigo').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(codigo)) { avisa('O código tem 4 letras'); return $('#codigo').focus(); }
    await ligaParty(el, codigo);
  },
  saiParty() {
    const anfitriao = party.anfitriao;
    folha.innerHTML = `
      <div class="mesa-nova-icone" aria-hidden="true">×</div>
      <h2 id="folha-titulo">Sair da party?</h2>
      <p>${anfitriao ? 'És o anfitrião: se saíres, a party acaba para todos.' : 'Podes voltar a entrar com o mesmo código.'}</p>
      <button class="botao quente" data-acao="confirmaSaiParty">${anfitriao ? 'Acabar a party' : 'Sair da party'}</button>
      <button class="botao simples" data-acao="fecha">Ficar</button>`;
    abreModal();
  },
  confirmaSaiParty() {
    party.sai();
    folha.close();
    vai('jogadores');
    mostra('jogadores');
  },
  async partilhaParty() {
    const url = linkDaParty(), codigo = party.ativa.codigo;
    try {
      if (navigator.share) return await navigator.share({ title: 'Swipy', text: `Entra na minha party do Swipy com o código ${codigo}`, url });
      await navigator.clipboard.writeText(url);
      avisa('Link do convite copiado');
    } catch { /* partilha cancelada */ }
  },
  tiraParty(el) { party.tira(el.dataset.id); },
  expulsaParty(el) {
    const j = estado.jogadores.find((x) => x.id === el.dataset.id);
    if (!j) return;
    folha.innerHTML = `
      ${retrato(j, 'enorme')}
      <h2 id="folha-titulo">Expulsar ${limpa(j.nome)}?</h2>
      <p>${artigo(j, 'Ela', 'Ele')} sai da party e não consegue voltar a entrar com este código.</p>
      <button class="botao quente" data-acao="confirmaExpulsa" data-id="${j.id}">Expulsar</button>
      <button class="botao simples" data-acao="fecha">Cancelar</button>`;
    abreModal();
  },
  confirmaExpulsa(el) {
    folha.close();
    party.expulsa(el.dataset.id);
  },
  avatarParty() {
    const eu = euJogador();
    folha.innerHTML = `
      ${retrato(eu, 'enorme')}
      <h2 id="folha-titulo">O teu avatar</h2>
      ${opcoesFoto(eu, 'eu')}
      <div class="avatares">${AVATARES[eu.genero].map((av) => `
        <button data-acao="escolheAvatarParty" data-avatar="${av}" aria-pressed="${!eu.foto && av === eu.avatar}" aria-label="Avatar ${av.slice(1)}">${retrato({ ...eu, foto: null, avatar: av })}</button>`).join('')}</div>
      <button class="botao cheio" data-acao="fecha">Pronto</button>`;
    if (!folha.open) abreModal();
  },
  /* Folha de avatar e foto para quem ainda não está na mesa */
  folhaAvatar(el) { abreFolhaAvatar(el.dataset.alvo); },
  escolheAvatarAlvo(el) {
    const j = alvoAvatar(el.dataset.alvo);
    j.avatar = el.dataset.avatar;
    j.foto = undefined;
    redesenhaAlvo(el.dataset.alvo);
    abreFolhaAvatar(el.dataset.alvo);
    $(`[data-avatar="${j.avatar}"]`, folha)?.focus();
  },
  tiraFoto(el) {
    const id = el.dataset.id;
    if (id === 'novo' || id === 'euform') {
      alvoAvatar(id).foto = undefined;
      redesenhaAlvo(id);
      return abreFolhaAvatar(id);
    }
    if (id === 'eu') { party.mudaFoto(null); return acoes.avatarParty(); }
    const j = estado.jogadores.find((x) => x.id === id);
    if (!j) return;
    delete j.foto;
    mudaJogadores();
    abreAvatares(j);
  },
  escolheAvatarParty(el) {
    party.mudaAvatar(el.dataset.avatar);
    euForm.avatar = el.dataset.avatar;
    acoes.avatarParty();
    $(`[data-avatar="${el.dataset.avatar}"]`, folha)?.focus();
  },
  voltaJogo() { if (party.ativa?.ultimo?.ecra === 'jogo') mostraSemHistoria('jogo', 'entra'); },
  votoParty(el) {
    const c = estado.jogo.carta, de = quemJoga();
    if (c.feitos.includes(de)) return;
    const meus = (c.votos[de] ??= new Set());
    meus.has(el.dataset.id) ? meus.delete(el.dataset.id) : meus.add(el.dataset.id);
    refresca();
  },
  confirmaParty() {
    const c = estado.jogo.carta, de = quemJoga();
    if (c.tipo !== 'votoParty' || c.feitos.includes(de)) return;
    if (!c.votos[de]?.size) return; // tem de votar em alguém
    c.feitos.push(de);
    refresca();
    party.verificaVotos();
  },
  enviaParty(el) {
    const c = estado.jogo.carta, de = quemJoga();
    const { desafio, verdade } = el.dataset;
    if (c.tipo !== 'escritaParty' || [desafio, verdade].some((t) => String(t ?? '').trim().length < 5)) return;
    estado.jogo.enviaParty(de, String(desafio).trim().slice(0, 200), String(verdade).trim().slice(0, 200));
    refresca();
    party.verificaVotos();
  },
  votaPartyEm(el) {
    const c = estado.jogo.carta, de = quemJoga();
    if (c.fase !== 'votoParty' || c.votaram.includes(de) || !estado.jogadores.some((j) => j.id === el.dataset.id)) return;
    c.votos[el.dataset.id] = (c.votos[el.dataset.id] ?? 0) + 1;
    c.votaram.push(de);
    refresca();
    party.verificaVotos();
  },
  fechaVotos() {
    const c = estado.jogo.carta;
    if (c.tipo === 'votoParty' || c.tipo === 'escritaParty') estado.jogo.fechaParty();
    else if (c.tipo === 'votacao' && c.fase === 'votoParty') {
      if (!c.votaram.length) return;
      c.fase = 'resultado';
      pontuaVotacao(c);
    } else return;
    som.resultado();
    navigator.vibrate?.(80);
    avanca();
  },
};

/* Criar (codigo null) ou entrar numa party com o nome e o género deste telemóvel */
async function ligaParty(botao, codigo) {
  const nome = $('#eu-nome').value.trim().replace(/\s+/g, ' ');
  if (!euForm.genero) return avisa('Escolhe primeiro Mulher ou Homem');
  if (!nome) { avisa('Escreve o teu nome'); return $('#eu-nome').focus(); }
  euForm.nome = nome;
  const eu = { id: euForm.id, nome, genero: euForm.genero, avatar: euForm.avatar, foto: euForm.foto };
  party.grava(eu);
  for (const b of ecra.querySelectorAll('[data-acao="criaParty"], [data-acao="entraParty"]')) b.disabled = true;
  botao.textContent = codigo ? 'A entrar…' : 'A criar…';
  try {
    if (codigo) await party.entra(codigo, eu);
    else await party.cria(eu);
    codigoPendente = null;
    if (atual !== 'jogo') mostraSemHistoria(party.ativa?.ultimo?.ecra === 'jogo' ? 'jogo' : 'party');
  } catch (erro) {
    mostra('party');
    avisa(erro.message === 'expulso' ? 'O anfitrião tirou-te desta party.' : erro.message === 'sem anfitrião' ? `Não encontrámos a party ${codigo}. Confirma o código.` : 'Não foi possível ligar. Confirma a internet e tenta outra vez.', true);
  }
}

document.addEventListener('click', (e) => {
  if (e.target === folha) return folha.close();
  const el = e.target.closest('[data-acao]');
  if (!el || el.disabled) return;
  const acao = el.dataset.acao;
  if (acao === 'enviaParty') {
    const v = $('#anon-verdade');
    if (!v || v.value.trim().length < 5) { avisa('Escreve pelo menos 5 letras'); return v?.focus(); }
    el.dataset.desafio = rascunhoAnon.desafio;
    el.dataset.verdade = v.value.trim();
    rascunhoAnon = {};
  }
  // Na party, cada um só mexe nas suas cartas (o anfitrião também)
  if (party.anfitriao && acoesRemotas.has(acao) && !podeFazer(acao, party.eu.id, el.dataset)) return;
  // Convidado: as jogadas vão para o telemóvel do anfitrião
  if (party.convidado && acoesRemotas.has(acao)) {
    if (!podeFazer(acao, party.eu.id, el.dataset)) return;
    if (acao === 'direita' || acao === 'esquerda') return atira(acao);
    const dados = { ...el.dataset };
    delete dados.acao;
    return party.pede(acao, dados);
  }
  acoes[acao](el);
});
/* Foto tirada com a câmara (ou escolhida da galeria, no computador) */
document.addEventListener('change', async (e) => {
  const input = e.target.closest?.('input[data-foto]');
  const ficheiro = input?.files?.[0];
  if (!ficheiro) return;
  let foto;
  try { foto = await fotoDe(ficheiro); } catch { return avisa('Não foi possível usar esta foto'); }
  const id = input.dataset.foto;
  if (id === 'novo' || id === 'euform') {
    alvoAvatar(id).foto = foto;
    redesenhaAlvo(id);
    return abreFolhaAvatar(id);
  }
  if (id === 'eu') {
    party.mudaFoto(foto);
    if (folha.open) acoes.avatarParty();
    return;
  }
  const j = estado.jogadores.find((x) => x.id === id);
  if (!j) return;
  j.foto = foto;
  mudaJogadores();
  abreAvatares(j);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'novo') junta();
  if (e.target.id === 'entrar-form') acoes.entraParty($('[data-acao="entraParty"]'));
});

/* Ecrã sempre ligado enquanto o Swipy está aberto (Screen Wake Lock).
   O pedido só é aceite depois de um toque, e o telemóvel solta-o ao sair da app: volta-se a pedir. */
const ecraLigado = {
  trinco: null,
  async pede() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible' || this.trinco) return;
    try {
      this.trinco = await navigator.wakeLock.request('screen');
      this.trinco.addEventListener('release', () => { this.trinco = null; });
    } catch { /* bateria fraca ou o navegador não deixa: o jogo continua na mesma */ }
  },
};
document.addEventListener('visibilitychange', () => ecraLigado.pede());
addEventListener('pointerdown', () => ecraLigado.pede(), { passive: true });

lerConvite();
mostra('inicio');
abertura();
