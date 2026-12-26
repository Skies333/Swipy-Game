/* Pequenas ajudas usadas em todo o jogo. */

const $ = (seletor, base = document) => base.querySelector(seletor);

/* Texto escrito pelos jogadores passa sempre por aqui antes de ir para o HTML. */
const limpa = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const icone = (nome) => `<img class="icone" src="img/icones/${nome}.webp?v=7" alt="" draggable="false">`;

const aoAcaso = (lista) => lista[Math.floor(Math.random() * lista.length)];

function baralha(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/* Monte de cartas que só repete depois de saírem todas. */
class Monte {
  constructor(cartas) {
    this.cartas = cartas;
    this.porSair = [];
  }
  tira() {
    if (!this.porSair.length) this.porSair = baralha(this.cartas);
    return this.porSair.pop();
  }
}

/* Escolhe uma chave de { chave: peso }. */
function comPeso(pesos) {
  let alvo = Math.random() * Object.values(pesos).reduce((a, b) => a + b, 0);
  for (const [chave, peso] of Object.entries(pesos)) if ((alvo -= peso) < 0) return chave;
  return Object.keys(pesos)[0];
}

const artigo = (jogador, ela, ele) => (jogador.genero === 'M' ? ela : ele);

/* Troca {eu}, {par} e as formas {a|o}, que seguem o género de "par". */
function preenche(texto, eu, par) {
  return texto
    .replace(/\{([^{}|]+)\|([^{}|]+)\}/g, (_, ela, ele) => artigo(par, ela, ele))
    .replaceAll('{eu}', () => eu.nome)
    .replaceAll('{par}', () => par?.nome ?? '');
}

/* Foto de um jogador: quadrada, pequena e em JPEG, para caber no telemóvel e passar pela party. */
const fotoValida = (f) => typeof f === 'string' && f.startsWith('data:image/jpeg;base64,') && f.length < 150000;
async function fotoDe(ficheiro, lado = 200, espelho = false) {
  const url = URL.createObjectURL(ficheiro);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - s) / 2, sy = (img.naturalHeight - s) * 0.3; // a cara costuma estar mais acima
    const tela = document.createElement('canvas');
    tela.width = tela.height = lado;
    const g = tela.getContext('2d');
    g.imageSmoothingQuality = 'high';
    // A câmara da frente mostra-nos ao espelho mas guarda a foto ao contrário; aqui fica como no ecrã
    if (espelho) { g.translate(lado, 0); g.scale(-1, 1); }
    g.drawImage(img, sx, sy, s, s, 0, 0, lado, lado);
    return tela.toDataURL('image/jpeg', 0.8);
  } finally { URL.revokeObjectURL(url); }
}

/* Vira uma foto já guardada da esquerda para a direita */
async function viraFoto(foto) {
  const img = new Image();
  img.src = foto;
  await img.decode();
  const tela = document.createElement('canvas');
  tela.width = img.naturalWidth;
  tela.height = img.naturalHeight;
  const g = tela.getContext('2d');
  g.translate(tela.width, 0);
  g.scale(-1, 1);
  g.drawImage(img, 0, 0);
  return tela.toDataURL('image/jpeg', 0.85);
}

/* Os identificadores mantêm as escolhas já guardadas. */
const AVATARES = {
  M: Array.from({ length: 12 }, (_, i) => `m${i + 1}`),
  H: Array.from({ length: 12 }, (_, i) => `h${i + 1}`),
};

/* Dá um avatar que ainda ninguém tenha; com muita gente, repete os menos usados. */
function avatarLivre(genero, jogadores) {
  const usos = (a) => jogadores.filter((j) => j.avatar === a).length;
  return baralha(AVATARES[genero]).sort((a, b) => usos(a) - usos(b))[0];
}

/* Os jogadores ficam guardados neste aparelho. */
const guardado = {
  le() {
    try {
      const lista = JSON.parse(localStorage.getItem('swipy-jogadores'));
      if (!Array.isArray(lista)) return [];
      const jogadores = lista.filter((j) => j?.id && j.nome && AVATARES[j.genero]);
      for (const j of jogadores) if (j.foto && !fotoValida(j.foto)) delete j.foto;
      for (const j of jogadores) if (!AVATARES[j.genero].includes(j.avatar)) j.avatar = avatarLivre(j.genero, jogadores);
      return jogadores;
    } catch { return []; }
  },
  grava(lista) {
    try { localStorage.setItem('swipy-jogadores', JSON.stringify(lista)); } catch { /* sem armazenamento */ }
  },
};
