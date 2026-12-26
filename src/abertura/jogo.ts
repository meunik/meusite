/** A regra do minigame, sem tela. As medidas são quadradinhos do desenho (`personagem.svg`) e segundos. */
export interface Bug {
  x: number
  pulado: boolean
  /** O que já estava em cena quando a pessoa assumiu o controle: passa sem derrubar ninguém. */
  inofensivo?: boolean
}

export interface Jogo {
  /** Quanto os pés estão acima do chão. */
  altura: number
  subida: number
  distancia: number
  bugs: Bug[]
  pulados: number
  acabou: boolean
  /** Por quanto tempo um pulo pedido no ar ainda vale: apertar um pouco antes de cair não se perde. */
  pedido: number
  /** Quanto falta andar até nascer o próximo bug. */
  falta: number
}

const GRAVIDADE = 185
/** Sobe 13 quadradinhos e volta em 0,75 s. */
const IMPULSO = 69
const VALE_O_PEDIDO = 0.14
const VELOCIDADE = { inicial: 42, porBug: 1.3, maxima: 84 }
/** Tempo entre um bug e o próximo: sempre dá para cair e pular de novo. */
const INTERVALO = { minimo: 1, maximo: 1.75 }
const LARGURA_DO_BUG = 7
/** A partir desta velocidade um pulo passa por cima de dois. */
const DUPLA_A_PARTIR_DE = 54
const CHANCE_DE_DUPLA = 0.35
const PASSO = 1 / 120
/** Aba que voltou do fundo ou computador engasgado: o jogo atrasa, não salta. */
const MAIOR_QUADRO = 0.05

/** O corpo que esbarra é menor que o desenho: raspar não conta. */
const PERSONAGEM = { esquerda: 7, direita: 15 }
const BUG = { esquerda: 1, direita: 6, altura: 4 }

export const velocidade = ({ pulados }: Jogo) => Math.min(VELOCIDADE.maxima, VELOCIDADE.inicial + pulados * VELOCIDADE.porBug)

/** `emCena`: onde o laço da abertura estava, para o jogo começar dali sem pulo na imagem. */
export function criarJogo(emCena?: { altura: number; bug: number }): Jogo {
  const jogo: Jogo = { altura: 0, subida: 0, distancia: 0, bugs: [], pulados: 0, acabou: false, pedido: 0, falta: 0 }
  if (!emCena) return jogo
  jogo.altura = Math.max(0, emCena.altura)
  jogo.bugs = [{ x: emCena.bug, pulado: true, inofensivo: true }]
  const chegando = emCena.bug > -2 && emCena.bug < 32
  if (chegando) jogo.subida = jogo.altura > 0 ? Math.sqrt(2 * GRAVIDADE * Math.max(0, 9 - jogo.altura)) : IMPULSO
  return jogo
}

export function pular(jogo: Jogo): void {
  jogo.pedido = VALE_O_PEDIDO
}

const esbarra = (jogo: Jogo, { x, inofensivo }: Bug) =>
  !inofensivo && jogo.altura < BUG.altura && x + BUG.direita > PERSONAGEM.esquerda && x + BUG.esquerda < PERSONAGEM.direita

function nascer(jogo: Jogo, borda: number, sorte: () => number): void {
  const veloz = velocidade(jogo)
  const quantos = veloz >= DUPLA_A_PARTIR_DE && sorte() < CHANCE_DE_DUPLA ? 2 : 1
  for (let indice = 0; indice < quantos; indice++) jogo.bugs.push({ x: borda + indice * LARGURA_DO_BUG, pulado: false })
  jogo.falta = veloz * (INTERVALO.minimo + sorte() * (INTERVALO.maximo - INTERVALO.minimo)) + (quantos - 1) * LARGURA_DO_BUG
}

function andar(jogo: Jogo, tempo: number, borda: number, sorte: () => number): void {
  const passo = velocidade(jogo) * tempo
  jogo.distancia += passo
  jogo.falta -= passo
  if (jogo.falta <= 0) nascer(jogo, borda, sorte)

  if (jogo.pedido > 0 && jogo.altura === 0 && jogo.subida === 0) {
    jogo.subida = IMPULSO
    jogo.pedido = 0
  }
  jogo.pedido = Math.max(0, jogo.pedido - tempo)
  if (jogo.altura > 0 || jogo.subida > 0) {
    jogo.altura += jogo.subida * tempo
    jogo.subida -= GRAVIDADE * tempo
    if (jogo.altura <= 0) jogo.altura = jogo.subida = 0
  }

  for (const bug of jogo.bugs) {
    bug.x -= passo
    if (esbarra(jogo, bug)) jogo.acabou = true
    else if (!bug.pulado && bug.x + BUG.direita < PERSONAGEM.esquerda) {
      bug.pulado = true
      jogo.pulados++
    }
  }
}

/** Avança `tempo` segundos. `borda`: onde a cena termina à direita, que é por onde os bugs entram. */
export function avancar(jogo: Jogo, tempo: number, borda: number, sorte: () => number = Math.random): void {
  for (let resta = Math.min(tempo, MAIOR_QUADRO); resta > 0 && !jogo.acabou; resta -= PASSO) andar(jogo, Math.min(PASSO, resta), borda, sorte)
  jogo.bugs = jogo.bugs.filter(({ x }) => x > -borda)
}
