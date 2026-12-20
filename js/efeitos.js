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
    desafioverdade: ['sine', [330, 392, 494, 370], .08],
    espiga:         ['triangle', [370, 466, 554, 740], .06],
    ranking:        ['triangle', [523, 659, 784, 1047], .095],
    matchme:        ['sine', [523, 784, 659, 988], .115],
  };
  let ativo = true, contexto, saida;
  try { ativo = localStorage.getItem('swipy-som') !== '0'; } catch {}

  // Criar ou retomar o áudio apenas após uma interação.
  function toca([tipo, notas, passo], volume = .055) {
    if (!ativo) return;
    try {
      if (!contexto) {
        contexto = new (window.AudioContext || window.webkitAudioContext)();
        saida = contexto.createGain();
        saida.connect(contexto.destination);
      }
      if (contexto.state !== 'running') contexto.resume().catch(() => {});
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
    botao: () => `<button class="atalho som" data-acao="som" aria-pressed="${ativo}" aria-label="Som"><i aria-hidden="true"></i>Som ${ativo ? 'ligado' : 'desligado'}</button>`,
    alterna() {
      ativo = !ativo;
      try { localStorage.setItem('swipy-som', ativo ? '1' : '0'); } catch {}
      if (saida) saida.gain.value = ativo ? 1 : 0;
      document.querySelectorAll('.som').forEach(el => {
        el.setAttribute('aria-pressed', String(ativo));
        el.lastChild.textContent = ativo ? 'Som ligado' : 'Som desligado';
      });
      if (ativo) toca(['sine', [523, 784], .06]);
    },
    inicio: id => toca(temas[id]),
    carta(id) {
      const [tipo, notas] = temas[id];
      toca([tipo, notas.slice(-2), .045], .032);
    },
    mina: bomba => toca(bomba ? ['triangle', [164, 110, 65], .095] : ['sine', [784, 988], .045]),
    gira: () => toca(['triangle', [392, 494, 587, 784], .05]),
    resultado: () => toca(['sine', [523, 659, 784, 1047], .075]),
  };
})();

const atalhoRoleta = '<button class="atalho" data-acao="roleta"><span aria-hidden="true">↻</span>Roleta</button>';
const atalhos = () => `<div class="atalhos">${atalhoRoleta}${som.botao()}</div>`;

// A roleta é independente da ordem das cartas e nunca altera a lista de jogadores.
const roleta = (() => {
  const painel = $('#roleta');
  let volta = 0, animacao;
  painel.addEventListener('close', () => {
    animacao?.cancel();
    animacao = null;
  });

  function abre() {
    const lista = estado.jogadores;
    volta = 0;
    painel.innerHTML = `
      <header class="topo entre"><h2 id="titulo-roleta">Roleta</h2>
      <button class="redondo pequeno" data-acao="sairRoleta" aria-label="Fechar roleta">${icone('fechar')}</button></header>
      <div class="aro" aria-hidden="true">
        <div class="disco" style="--passo:${360 / lista.length}deg;--diametro:${Math.min(24, 207 / lista.length)}%">
          ${lista.map((j, i) => `<div class="raio" style="--angulo:${360*i/lista.length}deg">${retrato(j)}</div>`).join('')}
        </div>
        <div class="centro-roleta">${img('mascote','premio')}</div>
      </div>
      <h3 role="status" aria-live="polite">A quem vai calhar?</h3>
      <button class="botao cheio" data-acao="girar">Girar</button>`;
    painel.showModal();
  }

  async function gira(botao) {
    if (animacao) return;
    const lista = estado.jogadores;
    const indice = Math.floor(Math.random() * lista.length);
    const disco = $('.disco', painel), centro = $('.centro-roleta', painel), texto = $('h3', painel);
    const alvo = (Math.ceil(volta / 360) + 4) * 360 - indice * 360 / lista.length;
    botao.disabled = true;
    texto.textContent = 'A girar…';
    centro.innerHTML = img('mascote', 'premio');
    som.gira();
    if (!semMovimento.matches && disco.animate) {
      animacao = disco.animate([{transform: `rotate(${volta}deg)`}, {transform: `rotate(${alvo}deg)`}],
        { duration: 2700, easing: 'cubic-bezier(.15,.55,.18,1)' });
      try { await animacao.finished; } catch { return; }
      animacao = null;
    }
    volta = alvo % 360;
    disco.style.transform = `rotate(${volta}deg)`;
    centro.innerHTML = retrato(lista[indice], 'premio');
    texto.textContent = lista[indice].nome;
    botao.textContent = 'Girar outra vez';
    botao.disabled = false;
    botao.focus({preventScroll:true});
    som.resultado();
  }
  return { abre, gira, fecha: () => painel.close() };
})();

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
