/* Pontos de referência de cada rosto numa grelha de 260 × 260.
   Cada olho tem contorno, cantos da pálpebra e tom da pele.
   Na boca, os dois últimos pontos de controlo definem o lábio inferior e o sorriso. */
(() => {
  const rostos = {
    moeda: {
      olhos: [
        ['M86 97 Q120 108 140 110 C146 151 77 161 77 116 Q78 104 86 97',77,116,141,118,'#ffb912'],
        ['M158 106 Q168 107 192 85 C211 86 218 123 193 132 Q162 140 158 106',158,111,210,106,'#ffb912'],
      ],
      boca: [0,0,184,141],
    },
    verdade: {
      olhos: [
        ['M74 86 Q104 96 118 95 C120 124 72 132 69 102 Q68 91 74 86',69,100,118,101,'#46bff5'],
        ['M135 91 Q141 91 162 72 C186 67 183 109 157 110 Q137 110 135 91',135,94,179,88,'#46bff5'],
      ],
      boca: [0,0,156,116],
    },
    beber: {
      olhos: [
        ['M66 116 Q92 125 111 126 C112 157 62 165 60 131 Q60 121 66 116',60,131,111,133,'#c400c6'],
        ['M128 123 Q135 123 155 105 C178 100 177 144 150 144 Q131 144 128 123',128,128,172,123,'#c400c6'],
      ],
      boca: [0,0,148,151],
    },
    batata: {
      olhos: [
        ['M86 141 Q117 150 132 149 C135 179 82 193 81 156 Q81 146 86 141',81,155,132,157,'#e99e44'],
        ['M145 144 Q153 143 173 123 C194 132 189 165 166 165 Q148 165 145 144',145,149,186,141,'#e59a42'],
      ],
      boca: [0,0,164,171],
    },
    regra: {
      olhos: [
        ['M91 159 Q129 168 135 167 C137 210 72 200 91 159',86,175,135,177,'#e8c1fc'],
        ['M151 163 Q159 165 186 144 C216 178 154 208 151 163',151,171,195,165,'#e8c1fc'],
      ],
      boca: [0,0,169,194],
    },
    balao: {
      olhos: [
        ['M79 81 Q118 91 124 90 C126 133 60 123 79 81',75,97,124,100,'#fb368c'],
        ['M141 88 Q149 90 175 63 C206 97 144 133 141 88',141,96,184,84,'#fb368c'],
      ],
      boca: [0,0,162,118],
    },
    votacao: {
      olhos: [
        ['M77 148 Q115 159 121 157 C124 201 58 189 77 148',73,164,121,167,'#01cbbf'],
        ['M139 156 Q147 157 173 139 C203 172 142 200 139 156',139,164,182,159,'#01cbbf'],
      ],
      boca: [0,0,156,187],
    },
    ronda: {
      olhos: [
        ['M81 81 Q116 85 123 83 C125 127 61 123 81 81',76,97,123,93,'#aa52f5'],
        ['M138 75 Q144 77 170 57 C199 90 140 120 138 75',138,83,177,77,'#aa52f5'],
      ],
      boca: [0,0,158,109],
    },
    roleta: {
      olhos: [
        ['M79 107 Q116 118 122 116 C124 160 60 148 79 107',75,123,122,126,'#a945d6'],
        ['M139 114 Q146 116 170 90 C200 123 142 159 139 114',139,122,179,110,'#a945d6'],
      ],
      boca: [0,0,158,140],
    },
    dourada: {
      olhos: [
        ['M73 113 Q112 129 118 128 C121 172 53 154 73 113',68,129,118,138,'#ffca20'],
        ['M136 126 Q143 128 170 106 C201 139 139 171 136 126',136,134,179,126,'#ffca20'],
      ],
      boca: [0,0,152,157],
    },
    mascote: {
      olhos: [
        ['M41 90 Q88 115 97 103 C93 147 20 134 41 90', 40,108,94,115,'#f33680'],
        ['M112 104 Q129 105 161 83 C184 114 129 142 112 104',114,109,165,99,'#f53682'],
      ],
      boca: [85,140,148,123,128,184,121,152,'#f53984'],
    },
    challenges: {
      olhos: [
        ['M76 167 Q123 181 131 178 C136 226 55 218 76 167',73,182,130,187,'#fa82bc'],
        ['M151 172 Q196 139 205 152 C233 190 160 219 151 172',153,177,210,165,'#fa80b9'],
      ],
      boca: [125,218,177,205,157,230,157,230,'#f275b2'],
    },
    drinking: {
      olhos: [['M55 153 C55 116 125 116 125 154 C125 188 55 188 55 153',56,153,124,153,'#f9569e']],
      boca: [105,181,169,170,140,252,139,193,'#f34a93'],
    },
    espiga: {
      olhos: [
        ['M80 123 Q117 153 126 148 C110 187 53 164 80 123',73,141,124,151,'#ed2960'],
        ['M141 153 Q153 154 197 140 C210 178 148 189 141 153',142,157,198,150,'#e12457'],
      ],
      boca: [99,184,168,177,138,230,135,202,'#dc2055'],
    },
    matchme: {
      olhos: [['M58 156 C58 111 125 111 125 156 C125 196 58 196 58 156',59,155,124,155,'#fa50a0']],
      boca: [121,176,171,166,146,257,148,188,'#f1418f'],
    },
    mines: {
      olhos: [
        ['M84 142 Q138 154 154 150 C157 199 59 196 84 142',80,157,153,158,'#8734ae'],
        ['M170 145 Q184 142 215 117 C258 146 187 202 170 145',174,147,226,137,'#8736ac'],
      ],
      boca: [127,188,201,175,169,276,166,207,'#782e9c'],
    },
    mix: {
      olhos: [['M86 92 Q119 115 121 108 C122 156 62 142 86 92',80,112,121,117,'#f73683']],
      boca: [107,146,156,130,136,196,134,152,'#f53582'],
    },
    mostlikely: {
      olhos: [
        ['M81 177 Q88 174 136 183 C142 214 66 221 81 177',79,191,136,191,'#923bb9'],
        ['M154 180 Q181 158 210 162 C235 193 171 215 154 180',156,182,214,175,'#943bbb'],
      ],
      boca: [120,211,187,198,162,251,156,214,'#8c38b4'],
    },
    prefere: {
      olhos: [
        ['M55 103 Q104 130 114 125 C106 178 25 166 55 105',48,129,114,132,'#a047cd'],
        ['M159 125 Q201 103 220 109 C253 148 167 186 159 125',161,135,227,124,'#fc72b3'],
      ],
      boca: [150,179,201,165,183,252,184,184,'#f96aad'],
    },
    ranking: {
      olhos: [
        ['M99 24 C110 17 123 31 133 36 C133 69 84 58 99 24',96,39,132,41,'#ca90ec'],
        ['M151 34 C157 21 171 19 178 27 C194 53 151 66 151 34',152,40,181,37,'#c98eec'],
      ],
      boca: [122,56,158,56,139,102,140,66,'#c98cec'],
    },
    redflags: {
      olhos: [
        ['M98 91 Q142 106 151 99 C150 146 81 140 98 91',95,108,151,108,'#e6295a'],
        ['M159 98 Q178 94 197 78 C219 111 172 137 159 98',161,101,201,92,'#e72858'],
      ],
      boca: [149,142,180,133,164,122,164,122,'#e32656'],
    },
  };

  // Limite exterior do queixo, desde o canto direito até ao esquerdo.
  const limites = {
    mascote: [150,160,103,170], drinking: [176,226,108,235],
    espiga: [161,211,111,225], matchme: [174,225,120,227],
    mines: [201,243,125,249], mix: [155,177,116,181],
    mostlikely: [185,233,128,242], prefere: [210,231,155,227],
    ranking: [153,89,122,87],
  };

  function palpebra(ctx, [forma,x,y,f,g,cor], t) {
    ctx.save();
    ctx.clip(new Path2D(forma));
    const largura = f - x;
    // Os dois arcos encontram-se ligeiramente abaixo do centro do olho.
    for (const lado of [-1, 1]) {
      const abertura = lado * largura * (1 - t) * .68;
      const meio = (y + g) / 2 + abertura;
      ctx.fillStyle = cor;
      const curva = new Path2D();
      curva.moveTo(x-6, y+abertura);
      curva.quadraticCurveTo((x+f)/2, meio+largura*.23*t, f+6, g+abertura);
      const tampa = new Path2D(curva);
      tampa.lineTo(f+6, meio+lado*100);
      tampa.lineTo(x-6, meio+lado*100);
      tampa.closePath();
      ctx.fill(tampa);
      const volume = ctx.createLinearGradient(x, meio-largura*.45, x, meio+largura*.45);
      volume.addColorStop(0, '#44033a38');
      volume.addColorStop(.4, '#ffffff12');
      volume.addColorStop(1, '#5d104925');
      ctx.fillStyle = volume;
      ctx.fill(tampa);
      if (lado === -1) {
        ctx.shadowColor = '#410e4970';
        ctx.shadowBlur = 3;
        ctx.strokeStyle = '#35172c';
        ctx.lineWidth = largura*.095;
        ctx.stroke(curva);
        ctx.shadowBlur = 0;
      }
    }
    ctx.restore();
  }

  function sorriso(ctx, [x,y,f,g,c,d,u,v,cor], t, limite) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#2c1226';
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = Math.min(1, t*6);
    ctx.beginPath();
    if (!limite) {
      // Sorrisos de traço único prolongam-se no canto.
      ctx.moveTo(f,g);
      ctx.quadraticCurveTo(f+3*t,g-t,f+5*t,g-5*t);
    } else {
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(c+(u-c)*t,d+(v-d)*t,f,g);
      ctx.bezierCurveTo(...limite,x,y);
      ctx.fillStyle = cor;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(c+(u-c)*t,d+(v-d)*t,f,g);
    }
    ctx.stroke();
    ctx.restore();
  }

  function reflexo(ctx, t) {
    ctx.save();
    ctx.clip(new Path2D('M75 127 L139 138 Q100 201 75 127 M153 138 L221 129 Q201 201 153 138'));
    const x = 70 + 170*t;
    const luz = ctx.createLinearGradient(x-23,125,x+5,137);
    luz.addColorStop(0,'#ffffff00');
    luz.addColorStop(.5,'#ffecff80');
    luz.addColorStop(1,'#ffffff00');
    ctx.fillStyle = luz;
    ctx.fillRect(70,120,160,60);
    ctx.restore();
  }

  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  if (!('IntersectionObserver' in window)) return;
  const visiveis = new Set();
  const dados = new WeakMap();
  const observador = new IntersectionObserver(entradas => {
    for (const {target, isIntersecting} of entradas) {
      if (isIntersecting && target.isConnected) visiveis.add(target);
      else visiveis.delete(target);
    }
    agendar();
  });

  // O canvas conserva o tamanho e os movimentos CSS da imagem original.
  document.addEventListener('load', async ({target: img}) => {
    if (!(img instanceof HTMLImageElement) || !img.matches('.figura,.mascote') || !img.isConnected) return;
    const nome = img.src.split('/').pop().split('.')[0];
    if (!rostos[nome] && nome !== 'desafioverdade') return;
    // Esperar pela transição da personagem para a folha de regras.
    const entrada = img.getAnimations?.().find(a => a.effect.getTiming().iterations === 1);
    if (entrada) await entrada.finished.catch(() => {});
    if (!img.isConnected) return;
    const tela = document.createElement('canvas');
    const ctx = tela.getContext('2d');
    if (!ctx) return;
    tela.className = img.className;
    tela.style.cssText = 'display:block;max-width:100%;user-select:none;pointer-events:none';
    if (img.alt) {
      tela.setAttribute('role','img');
      tela.setAttribute('aria-label',img.alt);
    } else tela.setAttribute('aria-hidden','true');
    tela.width = img.naturalWidth;
    tela.height = img.naturalHeight;
    ctx.scale(tela.width/260,tela.height/260);
    ctx.drawImage(img,0,0,260,260);
    dados.set(tela, {ctx,img,rosto:rostos[nome], limite:limites[nome]});
    if (nome === 'mascote') tela.addEventListener('piscadela', () => expressao(tela, true), { once: true });
    img.replaceWith(tela);
    observador.observe(tela);
    ligados.add(tela);
  }, true);

  // Também libertar as imagens que saem do DOM fora da área visível.
  const ligados = new Set();
  new MutationObserver(() => {
    for (const tela of ligados) {
      if (tela.isConnected) continue;
      observador.unobserve(tela);
      visiveis.delete(tela);
      ligados.delete(tela);
    }
  }).observe(document.body, { childList: true, subtree: true });

  let temporizador;
  function agendar() {
    clearTimeout(temporizador);
    if (!visiveis.size || document.hidden || reduzir.matches) return;
    temporizador = setTimeout(animar, 1300 + Math.random()*2200);
  }
  function animar() {
    const modal = document.querySelector('dialog[open]');
    const opcoes = [...visiveis].filter(el => el.isConnected && !el.closest('[data-fechado], [data-a-entrar]') && (!modal || modal.contains(el)));
    if (!opcoes.length) return agendar();
    const tela = opcoes[Math.floor(Math.random()*opcoes.length)];
    expressao(tela);
    agendar();
  }

  function expressao(tela, pisca = false) {
    const dadosRosto = dados.get(tela);
    const {ctx,img,rosto,limite} = dadosRosto;
    const versao = dadosRosto.versao = (dadosRosto.versao || 0) + 1;
    const olhos = rosto?.olhos;
    const piscar = olhos && (pisca || Math.random() < .62);
    const pisco = pisca ? [olhos[1]] : piscar && Math.random() < .32 ? [olhos[Math.floor(Math.random()*olhos.length)]] : olhos;
    const duracao = piscar ? 255 : 580;
    const inicio = performance.now();
    function quadro(agora) {
      if (dadosRosto.versao !== versao || !tela.isConnected) return;
      const fase = Math.max(0, (agora-inicio)/duracao);
      ctx.clearRect(0,0,260,260);
      ctx.drawImage(img,0,0,260,260);
      if (fase >= 1 || reduzir.matches || !visiveis.has(tela) || document.hidden) return;
      const intensidade = Math.sin(Math.PI*fase);
      if (!rosto) reflexo(ctx,fase);
      else if (piscar) pisco.forEach(olho => palpebra(ctx,olho,intensidade));
      else sorriso(ctx,rosto.boca,intensidade*.65,limite);
      requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  }
  document.addEventListener('visibilitychange',agendar);
  reduzir.addEventListener('change',agendar);
})();
