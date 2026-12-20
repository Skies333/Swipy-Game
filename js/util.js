/* Pequenas ajudas usadas em todo o jogo. */

const $ = (seletor, base = document) => base.querySelector(seletor);

/* Texto escrito pelos jogadores passa sempre por aqui antes de ir para o HTML. */
const limpa = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const icone = (nome) => `<svg class="icone" aria-hidden="true"><use href="#i-${nome}"/></svg>`;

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

/* Os jogadores ficam guardados neste aparelho. */
const guardado = {
  le() {
    try {
      const lista = JSON.parse(localStorage.getItem('swipy-jogadores'));
      return Array.isArray(lista) ? lista.filter((j) => j?.id && j.nome) : [];
    } catch { return []; }
  },
  grava(lista) {
    try { localStorage.setItem('swipy-jogadores', JSON.stringify(lista)); } catch { /* sem armazenamento */ }
  },
};
