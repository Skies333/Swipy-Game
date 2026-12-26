/* Os 11 modos: o que aparece na lista e o que cada um precisa para abrir. */

const homemEMulher = (jogadores) =>
  jogadores.some((j) => j.genero === 'M') && jogadores.some((j) => j.genero === 'H')
    ? null : 'Precisa de pelo menos uma mulher e um homem';

const MODOS = [
  { id: 'mix', nome: 'Swipy', calor: 2, frase: 'Uma carta muda tudo.',
    regras: 'Escolham o nível e joguem à vez. Entre perguntas, duelos e votações secretas, quem vai tirar a carta dourada?' },
  { id: 'drinking', nome: 'Eu nunca', calor: 1, frase: 'Para começar a noite',
    regras: 'Lê a carta em voz alta. Quem já fez, bebe. Pelo meio saem cartas que dizem logo quem bebe.' },
  { id: 'challenges', nome: 'Perguntas & desafios', calor: 2, frase: 'Ou respondes, ou fazes',
    regras: 'Responde à pergunta e arrasta para a direita. Se não queres responder, arrasta para a esquerda e sai-te um desafio.' },
  { id: 'mostlikely', nome: 'Quem é mais provável', calor: 1, frase: 'Apontem todos ao mesmo tempo',
    regras: 'Lê a carta, contem até três e apontem. Quem tiver mais dedos apontados, bebe. Quanto mais rosa a carta, mais ousada.' },
  { id: 'redflags', nome: 'Red flags', calor: 1, frase: 'Na boa ou nem pensar?',
    regras: 'Lê em voz alta e decidam em grupo se é red flag ou não. Quem discordar, defende-se. Depois passa à próxima.' },
  { id: 'prefere', nome: 'O que preferes?', calor: 3, frase: 'Duas opções, sem fugir',
    regras: 'Respondam todos ao mesmo tempo. Às vezes sai uma carta pessoal, só para um jogador.' },
  { id: 'balao', nome: 'Jogo do balão', calor: 1, frase: 'Duplas contra o relógio',
    requisito: (jogadores) => (jogadores.length >= 4 ? null : 'Precisa de pelo menos 4 jogadores'),
    regras: 'O jogo faz duplas ao acaso e a roleta escolhe quem joga. Cada equipa tem 1 minuto para rebentar o máximo de balões (ou fazer o máximo de posições), sem usar as mãos. Ganha quem fizer mais.' },
  { id: 'desafioverdade', nome: 'Anónimo', calor: 1, frase: 'Escrevam o que quiserem',
    regras: 'O telemóvel passa por todos. Cada um escreve um desafio ou pergunta e uma verdade sobre alguém. Depois as cartas saem baralhadas, sem dizer quem escreveu.' },
  { id: 'espiga', nome: 'Picante', calor: 3, frase: 'Perguntas sem filtro', requisito: homemEMulher,
    regras: 'Perguntas íntimas entre homens e mulheres. Responde quem vem primeiro na carta.' },
  { id: 'ranking', nome: 'F*ck, marry, kiss', calor: 3, frase: 'Um de cada', requisito: homemEMulher,
    regras: 'Sai um jogador e até três candidatos. Escolhe com quem ficavas, com quem casavas e quem beijavas.' },
  { id: 'matchme', nome: 'Match me', calor: 3, frase: 'Voto secreto', requisito: homemEMulher,
    regras: 'O telemóvel passa por todos e cada um vota em segredo. Depois joga toda a gente: quem fez par recebe também cartas picantes com o seu par, os outros ficam com perguntas normais.' },
];

const modo = (id) => MODOS.find((m) => m.id === id);
