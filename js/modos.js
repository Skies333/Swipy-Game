/* Os 11 modos: o que aparece na lista e o que cada um precisa para abrir. */

const solteiros = (jogadores, genero) =>
  jogadores.filter((j) => !j.relacao && (!genero || j.genero === genero));

const doisSolteiros = (jogadores) =>
  solteiros(jogadores, 'M').length && solteiros(jogadores, 'H').length
    ? null : 'Precisa de uma mulher e de um homem solteiros';

const homemEMulher = (jogadores) =>
  jogadores.some((j) => j.genero === 'M') && jogadores.some((j) => j.genero === 'H')
    ? null : 'Precisa de pelo menos uma mulher e um homem';

const MODOS = [
  { id: 'mix', nome: 'Mix', calor: 2, frase: 'Um bocado de tudo',
    regras: 'Cartas de quase todos os modos, baralhadas. Lê em voz alta, faz o que a carta pede e arrasta para a próxima.' },
  { id: 'drinking', nome: 'Eu nunca', calor: 1, frase: 'Para começar a noite',
    regras: 'Lê a carta em voz alta. Quem já fez, bebe. Pelo meio saem cartas que dizem logo quem bebe.' },
  { id: 'challenges', nome: 'Perguntas & desafios', calor: 2, frase: 'Ou respondes, ou fazes',
    regras: 'Responde à pergunta e arrasta para a direita. Se não queres responder, arrasta para a esquerda e sai-te um desafio.' },
  { id: 'mostlikely', nome: 'Quem é mais provável', calor: 1, frase: 'Apontem todos ao mesmo tempo',
    regras: 'Lê a carta, contem até três e apontem. Quem tiver mais dedos apontados, bebe. Quanto mais rosa a carta, mais ousada.' },
  { id: 'redflags', nome: 'Red flags', calor: 1, frase: 'Passa ou nem pensar?',
    regras: 'Decidam em grupo. Arrasta para a esquerda se é red flag, para a direita se passa. Quem discordar, defende-se.' },
  { id: 'prefere', nome: 'O que preferes?', calor: 3, frase: 'Duas opções, sem fugir',
    regras: 'Respondam todos ao mesmo tempo. Às vezes sai uma carta pessoal, só para um jogador.' },
  { id: 'mines', nome: 'Minas', calor: 1, frase: '25 casas, 10 bombas',
    regras: 'À vez, cada um abre uma casa. Se sair bomba, bebe 3 golos.' },
  { id: 'desafioverdade', nome: 'Anónimo', calor: 1, frase: 'Escrevam o que quiserem',
    regras: 'O telemóvel passa por todos. Cada um escreve um desafio ou pergunta e uma verdade sobre alguém. Depois as cartas saem baralhadas, sem dizer quem escreveu.' },
  { id: 'espiga', nome: 'Picante', calor: 3, frase: 'Só para solteiros', requisito: doisSolteiros,
    regras: 'Perguntas íntimas entre homens e mulheres solteiros. Quem está numa relação não entra.' },
  { id: 'ranking', nome: 'F*ck, marry, kiss', calor: 3, frase: 'Um de cada', requisito: homemEMulher,
    regras: 'Sai um jogador e até três candidatos. Escolhe com quem ficavas, com quem casavas e quem beijavas.' },
  { id: 'matchme', nome: 'Match me', calor: 3, frase: 'Voto secreto', requisito: doisSolteiros,
    regras: 'O telemóvel passa pelos solteiros e cada um vota em segredo. Se for mútuo, dá match e começam os desafios a dois.' },
];

const modo = (id) => MODOS.find((m) => m.id === id);
