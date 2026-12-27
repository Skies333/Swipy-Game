/* Frases curtas em Hz. O último valor de cada modo define o intervalo entre notas. */
const som = (() => {
  const temas = {
    mix:            ['triangle', [392, 523, 659, 784], .065],
    drinking:       ['sine', [440, 880, 660], .08],
    challenges:     ['triangle', [294, 440, 587], .085],
    mostlikely:     ['sine', [659, 523, 784], .09],
    redflags:       ['triangle', [440, 349, 220], .075],
    prefere:        ['sine', [494, 740, 494, 880], .07],
    mines:          ['triangle', [196, 147, 98], .11],
    balao:          ['sine', [523, 659, 880, 1047], .07],
    desafioverdade: ['sine', [330, 392, 494, 370], .08],
    espiga:         ['triangle', [370, 466, 554, 740], .06],
    ranking:        ['triangle', [523, 659, 784, 1047], .095],
    matchme:        ['sine', [523, 784, 659, 988], .115],
  };
  let contexto, saida;

  // Criar ou retomar o áudio apenas após uma interação.
  function preparaAudio() {
    if (!contexto) {
      contexto = new (window.AudioContext || window.webkitAudioContext)();
      saida = contexto.createGain();
      saida.connect(contexto.destination);
    }
    if (contexto.state !== 'running') contexto.resume().catch(() => {});
  }

  // Timbre metálico da moeda: ressonâncias da liga, impulso e contacto com a mesa.
  const amostrasMoeda = new Map();
  function moeda(tipo, volume = 1) {
    try {
      preparaAudio();
      if (!amostrasMoeda.has(tipo)) {
        const ar = tipo === 'ar', mesa = tipo === 'queda';
        const hz = contexto.sampleRate;
        const buffer = contexto.createBuffer(1, Math.ceil(hz * (ar ? .11 : mesa ? .34 : .65)), hz);
        const dados = buffer.getChannelData(0);
        let ruido = 0;
        for (let i = 0; i < dados.length; i++) {
          const t = i / hz, fase = 2 * Math.PI * t;
          const impulso = Math.random() * 2 - 1;
          ruido += .14 * (impulso - ruido);
          if (ar) {
            dados[i] = ruido * .12 * Math.sin(Math.PI * i / dados.length) ** 2;
            continue;
          }
          const metal = .052 * Math.sin(fase * 2680) + .032 * Math.sin(fase * 4369) + .015 * Math.sin(fase * 6190);
          const base = mesa ? .115 * Math.sin(fase * 326) * Math.exp(-68 * t) : 0;
          dados[i] = Math.min(1, t * 1600) * (base + metal * Math.exp(-(mesa ? 24 : 12) * t) + .095 * impulso * Math.exp(-260 * t));
        }
        amostrasMoeda.set(tipo, buffer);
      }
      const fonte = contexto.createBufferSource(), ganho = contexto.createGain();
      fonte.buffer = amostrasMoeda.get(tipo);
      ganho.gain.value = volume;
      fonte.connect(ganho).connect(saida);
      fonte.start();
    } catch { /* O lançamento também funciona sem áudio. */ }
  }

  function toca([tipo, notas, passo], volume = .055) {
    try {
      preparaAudio();
      notas.forEach((hz, i) => {
        const inicio = contexto.currentTime + i * passo;
        const fim = inicio + passo * 1.8;
        const onda = contexto.createOscillator(), ganho = contexto.createGain();
        onda.type = tipo;
        onda.frequency.value = hz;
        ganho.gain.setValueAtTime(0, inicio);
        ganho.gain.linearRampToValueAtTime(volume, inicio + .008);
        ganho.gain.exponentialRampToValueAtTime(.0001, fim);
        onda.connect(ganho).connect(saida);
        onda.start(inicio);
        onda.stop(fim);
      });
    } catch { /* O jogo funciona mesmo sem Web Audio. */ }
  }

  return {
    moeda,
    inicio: id => toca(temas[id]),
    carta(id) {
      const [tipo, notas] = temas[id];
      toca([tipo, notas.slice(-2), .045], .032);
    },
    mina: bomba => toca(bomba ? ['triangle', [164, 110, 65], .095] : ['sine', [784, 988], .045]),
    gira: () => toca(['triangle', [392, 494, 587, 784], .05]),
    /* Batata quente: tique-taque seco enquanto arde */
    tic: () => toca(['square', [Math.random() < .5 ? 220 : 247], .03], .03),
    /* Partida do temporizador: três notas a subir */
    comeca() {
      toca(['square', [523, 659, 1047], .09], .045);
      navigator.vibrate?.(80);
    },
    /* Tique dos últimos 5 segundos do temporizador: mais agudo nos 3 finais. O fim tem o seu próprio som. */
    tique(r) {
      if (r < 1 || r > 5) return;
      toca(['square', [r <= 3 ? 1175 : 880], .05], r <= 3 ? .05 : .035);
      navigator.vibrate?.(r <= 3 ? 40 : 20);
    },
    resultado: () => toca(['sine', [523, 659, 784, 1047], .075]),
  };
})();

/* Roleta: carta que sai de vez em quando no Mix. Gira os avatares e calha a alguém. */
const roleta = {
  desenha(c) {
    const lista = estado.jogadores, passo = 360 / lista.length;
    return `
      <p class="roleta-regra">${limpa(c.texto)}</p>
      <div class="aro" aria-hidden="true">
        <div class="disco" style="--passo:${passo}deg;--diametro:${Math.min(24, 207 / lista.length)}%;transform:rotate(${c.volta}deg)">
          ${lista.map((j, i) => `<div class="raio" style="--angulo:${passo * i}deg">${retrato(j)}</div>`).join('')}
        </div>
        <div class="centro-roleta">${c.escolhido ? retrato(c.escolhido, 'premio') : img('roleta', 'premio figura')}</div>
      </div>
      <h2 class="roleta-nome" role="status" aria-live="polite">${c.escolhido ? limpa(c.escolhido.nome) : c.aGirar ? 'A girar…' : 'A quem vai calhar?'}</h2>`;
  },
  async gira() {
    const c = estado.jogo.carta;
    if (c.aGirar || c.escolhido) return;
    const lista = estado.jogadores, i = Math.floor(Math.random() * lista.length);
    const alvo = 4 * 360 - i * 360 / lista.length;
    Object.assign(c, { aGirar: true, alvo, iAlvo: i });
    mostra('jogo');
    som.gira();
    const disco = $('.disco');
    if (!semMovimento.matches && disco.animate) {
      const a = disco.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${alvo}deg)` }],
        { duration: 2700, easing: 'cubic-bezier(.15,.55,.18,1)', fill: 'forwards' });
      // Com o ecrã em segundo plano a animação para; o tempo é que decide (na party o anfitrião pode estar noutra app)
      await Promise.race([a.finished.catch(() => {}), new Promise((ok) => setTimeout(ok, 2750))]);
    }
    if (estado.jogo.carta !== c) return;
    Object.assign(c, { aGirar: false, escolhido: lista[i], volta: alvo % 360 });
    mostra('jogo');
    som.resultado();
    navigator.vibrate?.(60);
  },
};

function abertura() {
  const inicio = $('.inicio');
  const logo = $('.logo', inicio);
  if (semMovimento.matches || !logo.animate) return;

  // O próprio logótipo do cabeçalho viaja do centro até à sua posição natural.
  inicio.classList.add('em-abertura');
  const capa = document.createElement('button');
  capa.className = 'abertura';
  capa.setAttribute('aria-label', 'Saltar abertura');
  document.body.append(capa);
  const destino = logo.getBoundingClientRect();
  const x = (capa.clientWidth - destino.width) / 2 - destino.left;
  const y = (capa.clientHeight - destino.height) / 2 - destino.top;
  const escala = Math.min(capa.clientWidth * .68, 360) / destino.width;
  const centro = `translate(${x}px, ${y}px) scale(${escala})`;
  const voo = logo.animate([
    { transform: centro + ' scale(.7) rotate(-7deg)', opacity: 0, easing: 'ease-out' },
    { transform: centro + ' scale(1.05) rotate(2deg)', opacity: 1, offset: .24, easing: 'ease-in-out' },
    { transform: centro, offset: .4 },
    { transform: centro, offset: .48, easing: 'cubic-bezier(.68,0,.2,1)' },
    { transform: 'none' },
  ], { duration: 1450, fill: 'both' });

  function sair() {
    if (!capa.isConnected) return;
    capa.remove();
    voo.cancel();
    inicio.classList.replace('em-abertura', 'apresentada');
    semMovimento.removeEventListener('change', sair);
    window.removeEventListener('hashchange', sair);
  }
  capa.onclick = sair;
  voo.onfinish = sair;
  semMovimento.addEventListener('change', sair);
  window.addEventListener('hashchange', sair);
  setTimeout(sair, 1800);
}

/* A faísca mantém a trajetória quando a carta muda de mãos. */
function acendeFaisca(c) {
  const palco = $('.batata-fogo');
  if (!palco || semMovimento.matches) return;
  const estrela = palco.querySelector('.faisca');
  const brasas = [...palco.querySelectorAll('i')];
  const duracao = c.tempo * 1000;
  const fim = c.fim + (party.ativa?.desvio ?? 0);
  function quadro() {
    if (!palco.isConnected || semMovimento.matches) return;
    const falta = Math.max(0, fim - Date.now());
    const raio = palco.clientWidth * .46;
    const progresso = Math.min(1, falta / duracao);
    palco.style.setProperty('--fogo', progresso * 100);
    function move(el, atraso) {
      const a = 2 * Math.PI * progresso - Math.PI / 2 + atraso * .0022;
      const r = Math.min(1, (falta + atraso * .38) / 320);
      const x = Math.cos(a) * raio * r;
      const y = Math.sin(a) * raio * r;
      const escala = atraso ? 1 - atraso / 490 : 1 + .07 * Math.sin(falta / 110) + .28 * (1 - r);
      el.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px) rotate(${Math.sin(falta / 190) * 12}deg) scale(${escala})`;
    }
    move(estrela, 0);
    brasas.forEach((el, i) => move(el, 34 * (i + 1)));
    if (falta > 0) requestAnimationFrame(quadro);
  }
  quadro();
}

/* Uma única expansão de fogo, seguida de um anel e brasas em queda. */
function explosaoCarta(origem, tipo) {
  const mina = tipo === 'euro';
  const alvo = mina ? '.euro-tabuleiro[data-fase="rebentou"]' : '.batata .rebentou';
  if (semMovimento.matches || document.hidden) return;
  const tela = document.createElement('canvas');
  const g = tela.getContext('2d');
  if (!g) return;
  tela.className = 'explosao-batata';
  tela.setAttribute('aria-hidden', 'true');
  document.body.append(tela);
  const w = tela.clientWidth, h = tela.clientHeight;
  const escala = Math.min(devicePixelRatio || 1, 1.5, 1500 / Math.max(w, h));
  tela.width = Math.round(w * escala);
  tela.height = Math.round(h * escala);
  g.scale(escala, escala);
  const x = origem.left + origem.width / 2, y = origem.top + origem.height / 2;
  const alcance = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  const cores = mina ? ['#fff9b4', '#ffbd28', '#36ffc1', '#a8ffdf'] : ['#fff8b0', '#ffbc21', '#ff5431', '#ff3596'];
  const raios = Array.from({length: 68}, (_, i) => ({
    a: (i + Math.random()) * Math.PI * 2 / 68, v: .32 + Math.random() * .96,
    largura: 2 + Math.random() * 6, cor: cores[i % cores.length]
  }));
  const inicio = performance.now();
  function quadro(agora) {
    const t = Math.min(1, Math.max(0, (agora - inicio) / 1150));
    if (t >= 1 || semMovimento.matches || atual !== 'jogo' || !$(alvo)) {
      tela.remove();
      return;
    }
    g.clearRect(0, 0, w, h);
    const onda = 1 - (1 - t) ** 4;
    const r = 16 + alcance * onda * 1.55;
    g.globalAlpha = Math.min(1, Math.max(0, (.61 - t) * 3));
    const fogo = g.createRadialGradient(x, y, 0, x, y, r);
    fogo.addColorStop(0, '#fffac1');
    fogo.addColorStop(.24, '#ffdb42');
    fogo.addColorStop(.53, '#ff7124');
    fogo.addColorStop(.79, mina ? '#ed3910' : '#f62569');
    fogo.addColorStop(1, mina ? '#ed391000' : '#f6256900');
    g.fillStyle = fogo;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff6b4';
    g.lineWidth = 2 + 11 * (1 - onda);
    g.beginPath();
    g.arc(x, y, r * .68, 0, Math.PI * 2);
    g.stroke();
    g.lineCap = 'round';
    g.globalAlpha = Math.min(1, (1 - t) * 2);
    for (const p of raios) {
      const d = alcance * p.v * (1 - (1 - t) ** 2);
      const dx = Math.cos(p.a), dy = Math.sin(p.a);
      const ponta = 4 + 56 * (1 - onda);
      const queda = h * .44 * t * t;
      g.strokeStyle = p.cor;
      g.lineWidth = p.largura * (1 - .7 * t);
      g.beginPath();
      g.moveTo(x + dx * d, y + dy * d + queda);
      g.lineTo(x + dx * (d + ponta), y + dy * (d + ponta) + queda);
      g.stroke();
    }
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  setTimeout(() => tela.remove(), 1300);
}

/* Confirmação de idade: a mascote salta e espalha os naipes da carta. */
function animaEntrada(botao, jogar) {
  const inicio = botao.closest('.inicio');
  const mascote = inicio?.querySelector('.mascote');
  if (semMovimento.matches || !mascote?.animate) return jogar();
  if (inicio.dataset.aEntrar) return;
  inicio.dataset.aEntrar = '1';
  botao.setAttribute('aria-disabled', 'true');
  botao.textContent = 'Bora!';
  const duracao = 780;
  let terminou = false;
  function concluir() {
    if (terminou) return;
    terminou = true;
    clearTimeout(reserva);
    semMovimento.removeEventListener('change', concluir);
    if (inicio.isConnected && atual === 'inicio') jogar();
  }
  const reserva = setTimeout(concluir, duracao + 100);
  semMovimento.addEventListener('change', concluir);
  mascote.dispatchEvent(new Event('piscadela'));
  botao.animate([
    { transform: 'scale(.94)' },
    { transform: 'scale(1.05) rotate(-2deg)', backgroundColor: '#ffcf46', offset: .32 },
    { transform: 'scale(1)', backgroundColor: '#ffcf46', offset: .64 },
    { transform: 'translateY(25px) scale(.93)', opacity: 0, backgroundColor: '#ffcf46' }
  ], { duration: duracao, fill: 'forwards' });
  inicio.querySelectorAll('.autocolante').forEach((el, i) => {
    el.animate([
      { transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .25 },
      { transform: `translateX(${i ? 125 : -125}%) rotate(${i ? 22 : -22}deg)`, opacity: 0 }
    ], { duration: 410, fill: 'forwards', easing: 'ease-in' });
  });
  const palco = mascote.parentElement;
  const raio = Math.min(290, inicio.clientWidth * .6);
  for (let i = 0; i < 20; i++) {
    const naipe = document.createElement('span');
    naipe.setAttribute('aria-hidden', 'true');
    naipe.textContent = ['♥︎', '♠︎', '♦︎', '♣︎'][i % 4];
    const cor = ['#ffdc55', '#ff84ca', '#fff', '#64ffe0', '#ff4197'][i % 5];
    naipe.style.cssText = `position:absolute;pointer-events:none;color:${cor};font:bold ${16 + i % 4 * 5}px/1 sans-serif`;
    palco.append(naipe);
    const a = i * Math.PI / 10;
    const r = raio * (.82 + (i % 3) * .19);
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    naipe.animate([
      { transform: 'scale(0)', opacity: 0 },
      { transform: `translate(${x * .8}px,${y * .8 - 30}px) rotate(${i * 21}deg)`, opacity: 1, offset: .45 },
      { transform: `translate(${x}px,${y + 40}px) rotate(${i * 21 + 115}deg) scale(.55)`, opacity: 0 }
    ], { duration: 560, delay: 145 + i % 4 * 20, fill: 'both', easing: 'ease-out' });
  }
  mascote.style.zIndex = '1';
  const salto = mascote.animate([
    { transform: getComputedStyle(mascote).transform },
    { transform: 'translateY(7%) scale(1.09,.86) rotate(-8deg)', offset: .19 },
    { transform: 'translateY(-13%) scale(1.13) rotate(10deg)', offset: .49 },
    { transform: 'translateY(-4%) scale(1.05) rotate(-4deg)', offset: .73, easing: 'ease-in' },
    { transform: 'translateY(-10%) scale(2.5) rotate(14deg)', opacity: 0 }
  ], { duration: duracao, fill: 'forwards', easing: 'ease-in-out' });
  salto.onfinish = concluir;
}

/* Anima apenas mudanças visíveis: as sincronizações da Party também redesenham o DOM. */
const movimento = (() => {
  const mola = 'cubic-bezier(.2,1.42,.4,1)';
  const suave = 'cubic-bezier(.18,.78,.28,1)';
  const ativo = () => !semMovimento.matches && !document.hidden && !!Element.prototype.animate;

  function entrada(el, de, atraso = 0, duracao = 300, curva = suave) {
    if (!el || !ativo()) return;
    el.animate([{ opacity: 0, transform: de }, { opacity: 1, transform: 'none' }],
      { duration: duracao, delay: atraso, easing: curva, fill: 'backwards' });
  }
  function grupo(base, seletor, de, passo = 35, atraso = 0) {
    base.querySelectorAll(seletor).forEach((el, i) => entrada(el, de, atraso + Math.min(i, 7) * passo));
  }
  function realce(el) {
    if (!el || !ativo()) return;
    el.animate([{ scale: '1' }, { scale: '1.12', offset: .36 }, { scale: '1' }],
      { duration: 310, easing: 'ease-out' });
  }
  function festa(base) {
    const camada = document.createElement('div');
    camada.className = 'festa-carta';
    camada.setAttribute('aria-hidden', 'true');
    base.append(camada);
    for (let i = 0; i < 24; i++) {
      const fita = document.createElement('i');
      const lado = i % 2 ? 1 : -1;
      fita.style.left = lado > 0 ? '3%' : '97%';
      fita.style.background = ['#ffda46','#ff62bf','#78ffdc','#ffffff','#b98aff'][i % 5];
      camada.append(fita);
      const x = lado * (13 + (i * 17) % 42);
      fita.animate([
        { transform: 'scale(0)', opacity: 0 },
        { transform: `translate(${x * .72}vmin, -${18 + i * 7 % 33}vmin) rotate(${i * 79}deg)`, opacity: 1, offset: .42 },
        { transform: `translate(${x}vmin, 18vmin) rotate(${i * 79 + 330}deg)`, opacity: 0 }
      ], { duration: 820 + i % 4 * 75, delay: 90 + i % 5 * 36, fill: 'both' });
    }
    setTimeout(() => camada.remove(), 1400);
  }

  function antes(nome, mudou) {
    if (!ativo() || mudou) return null;
    if (nome === 'party' || nome === 'jogadores') {
      const linhas = new Map();
      ecra.querySelectorAll('[data-jogador]').forEach(li => linhas.set(li.dataset.jogador, li.offsetTop));
      return { linhas, codigo: ecra.querySelector('.party-codigo')?.textContent };
    }
    return { fase: ecra.dataset.movimento };
  }

  function pagina(nome, mudou, anterior, animacao) {
    if (!ativo()) return;
    const pega = seletor => ecra.querySelector(seletor);
    if (mudou) {
      grupo(ecra, '.pagina > .topo, .pagina > h1, .party-lead, .party-entrada, .novo, .party-entrar, .rodape', 'translateY(14px)', 42);
      grupo(ecra, '.grupo > *', 'translateX(-14px) scale(.65)', 42);
      grupo(ecra, '.modos:not(.voltar-modos) > li', 'translateY(24px) scale(.96)', 43, 55);
    }
    if (nome === 'party' || nome === 'jogadores') {
      const codigo = pega('.party-codigo');
      if (codigo && codigo.textContent !== anterior?.codigo) {
        grupo(codigo, 'span', 'translateY(-13px) rotate(-8deg)', 65);
        entrada(pega('.party-qr'), 'scale(.9)', 120);
      }
      const lista = [...ecra.querySelectorAll('[data-jogador]')].map(li => [li, li.offsetTop]);
      lista.forEach(([li, topo], i) => {
        const de = anterior?.linhas?.get(li.dataset.jogador);
        if (de == null) {
          const atraso = mudou ? 90 + Math.min(i, 6) * 36 : 0;
          entrada(li, 'translateX(-22px)', atraso);
          entrada(li.querySelector('.retrato'), 'scale(.55) rotate(-24deg)', atraso + 40, 350, mola);
        } else if (de !== topo) {
          li.animate([{ transform: `translateY(${de - topo}px)` }, { transform: 'none' }], { duration: 230, easing: suave });
        }
      });
      return;
    }
    if (nome !== 'jogo') { delete ecra.dataset.movimento; return; }
    const c = estado.jogo.carta;
    const fase = JSON.stringify([c.tipo, c.fase, c.i, typeof c.feitas === 'number' ? c.feitas : null, c.atual, c.com]);
    ecra.dataset.movimento = fase;
    const nova = mudou || !!animacao;
    if (!nova && anterior?.fase === fase) return;

    if (nova) {
      entrada(pega('.carta-corpo'), 'translateY(16px)', 60);
      entrada(pega('.miolo > .figura.especial'), 'scale(.82) rotate(-7deg)', 20, 350, mola);
      entrada(pega('.duelo .retrato:first-child'), 'translateX(-95%) rotate(-18deg)', 0, 340, mola);
      entrada(pega('.duelo .retrato:last-child'), 'translateX(95%) rotate(18deg)', 0, 340, mola);
      entrada(pega('.duelo i'), 'scale(2.2) rotate(-12deg)', 175, 220, mola);
      entrada(pega('.opcoes > span:first-child'), 'translateX(-24px)', 50);
      entrada(pega('.opcoes > span:last-child'), 'translateX(24px)', 90);
      entrada(pega('.verdade-folha'), 'translateY(22px) rotate(4deg)', 110);
      realce(pega('.verdade-selo'));
      grupo(ecra, '.campo-minas > button, .euro-tabuleiro > button', 'scale(.8)', 20);
      grupo(ecra, '.fmk > .pessoa, .miolo > .dupla > .retrato', 'translateY(12px) scale(.78)', 52);
    }
    if (c.tipo === 'verdade') entrada(pega('.verdade-rol [data-estado="agora"]'), 'translateX(-6px)');
    if (c.tipo === 'batata') entrada(pega('.batata-nome'), 'translateX(16px)', 0, 180);
    if (c.tipo === 'balao') grupo(ecra, '.balao-equipa', 'translateX(22px)', 42);
    if (c.fase === 'a contar') realce(pega('.mini-tempo'));
    entrada(pega('.poder-nome'), 'scale(.8)', 80, 320, mola);
    grupo(ecra, '.voto-contagem li', 'translateX(-16px)', 45, 80);
    grupo(ecra, '.voto-caras .retrato', 'scale(.68)', 70);
    grupo(ecra, '.voto-contagem .barra i', 'scaleX(0)', 45, 170);
    if (pega('.voto-vencedor, .balao-vencedores, .rei-retrato') || c.dourada) festa(pega('.carta'));
  }

  function modal() {
    if (!ativo()) return;
    grupo(folha, '.avatares button', 'scale(.65) rotate(-8deg)', 26, 40);
    grupo(folha, '.niveis button', 'translateY(9px)', 42, 75);
    grupo(folha, '.jogo-interruptor', 'translateX(-12px)', 25);
  }
  return { antes, pagina, modal, realce };
})();
