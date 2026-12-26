import { limitar } from '@/utilitarios/numero'
import { minimoDe, minimoQueCabe } from './geometria'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import type { Area, Geometria } from '@/tipos/sistema'

/** Onde uma janela nova nasce: funções puras. Nenhuma delas mexe nas janelas que já existem. */

const PASSO = 32
const SALTO = 64
const MARGEM = 16
/** Coluna de ícones da área de trabalho (`IconesDaArea`: 8 de margem e 92 de célula) e um respiro. */
const COLUNA_DE_ICONES = 112
/** Se poupar os ícones deixar as janelas mais estreitas que isto, melhor cobri-los. */
const LARGURA_CONFORTAVEL = 640
const PARTE_DA_LARGURA = 0.78
const PARTE_DA_LARGURA_LARGA = 0.9
const PARTE_DA_ALTURA = 0.82
const PARTE_DA_ALTURA_AMPLA = 0.95
/** Abaixo disto nenhum canto deixa à mostra um pedaço útil da janela em foco. */
const LARGURA_PARA_ESCOLHER_CANTO = 1200

export type LadoDosIcones = 'esquerda' | 'direita'

/** Na ordem do desempate: os de cima primeiro, para o pé da janela de trás (o campo do chat) ficar à mostra. */
const CANTOS = ['topo-esquerda', 'topo-direita', 'pe-esquerda', 'pe-direita'] as const
export type Canto = (typeof CANTOS)[number]

/**
 * Por onde a cascata anda: a área menos a coluna de ícones, que cada pele põe de um lado. Tudo sai só da
 * área, nunca do tamanho da aplicação: com tamanhos diferentes, duas janelas seguidas poderiam recomeçar
 * no mesmo ponto. A largura máxima já deixa lugar para a descida e para uma volta mais à direita.
 */
function medirCascata(area: Area, icones: LadoDosIcones) {
  const passos = Math.max(1, Math.floor((area.altura * (1 - PARTE_DA_ALTURA) - MARGEM) / PASSO) + 1)
  const caminho = (passos - 1) * PASSO + SALTO
  const comIcones = area.largura - COLUNA_DE_ICONES - caminho
  const poupa = comIcones - MARGEM >= LARGURA_CONFORTAVEL
  const inicio = poupa && icones === 'esquerda' ? COLUNA_DE_ICONES : MARGEM
  const fim = area.largura - (poupa && icones === 'direita' ? COLUNA_DE_ICONES : 0)
  const larguraMaxima = Math.min(area.largura * PARTE_DA_LARGURA, fim - inicio - caminho)
  const voltas = Math.max(1, Math.floor((fim - inicio - larguraMaxima - caminho) / SALTO) + 2)
  return { passos, voltas, inicio, fim, larguraMaxima }
}

/** O tamanho do registro, até onde a área deixa. */
function tamanhoInicial(area: Area, app: DefinicaoApp, { inicio, fim, larguraMaxima }: ReturnType<typeof medirCascata>): Area {
  const minimo = minimoQueCabe(minimoDe(app), area)
  const parteDaAltura = app.ampla ? PARTE_DA_ALTURA_AMPLA : PARTE_DA_ALTURA
  const teto = app.larga ? Math.max(larguraMaxima, Math.min(area.largura * PARTE_DA_LARGURA_LARGA, fim - inicio)) : larguraMaxima
  return {
    largura: Math.round(Math.max(minimo.largura, Math.min(app.largura, teto))),
    altura: Math.round(Math.max(minimo.altura, Math.min(app.altura, area.altura * parteDaAltura)))
  }
}

/** Inteira dentro da área, em pixels inteiros. */
function porDentro(area: Area, x: number, y: number, { largura, altura }: Area): Geometria {
  return {
    x: Math.round(limitar(x, 0, area.largura - largura)),
    y: Math.round(limitar(y, 0, area.altura - altura)),
    largura,
    altura
  }
}

/**
 * Sem janela em foco, ou em área estreita. `abertas`: quantas já se abriram desde o início, não quantas estão
 * na tela. A primeira fica no centro; as outras descem em diagonal e, embaixo, recomeçam no topo mais à direita.
 */
export function posicaoInicial(
  area: Area, app: DefinicaoApp, abertas: number, icones: LadoDosIcones = 'esquerda'
): Geometria {
  if (!area.largura || !area.altura) return { x: 0, y: 0, largura: app.largura, altura: app.altura }
  const medidas = medirCascata(area, icones)
  const { passos, voltas, inicio, fim } = medidas
  const tamanho = tamanhoInicial(area, app, medidas)
  if (abertas === 0) {
    const x = limitar((area.largura - tamanho.largura) / 2, inicio, Math.max(inicio, fim - tamanho.largura))
    return porDentro(area, x, (area.altura - tamanho.altura) / 2, tamanho)
  }
  const passo = (abertas - 1) % passos
  const volta = Math.floor((abertas - 1) / passos) % voltas
  return porDentro(area, inicio + passo * PASSO + volta * SALTO, MARGEM + passo * PASSO, tamanho)
}

export function daParaEscolherCanto(area: Area): boolean {
  return area.largura >= LARGURA_PARA_ESCOLHER_CANTO
}

function sobreposicao(a: Geometria, b: Geometria): number {
  const largura = Math.min(a.x + a.largura, b.x + b.largura) - Math.max(a.x, b.x)
  const altura = Math.min(a.y + a.altura, b.y + b.altura) - Math.max(a.y, b.y)
  return Math.max(0, largura) * Math.max(0, altura)
}

/** O canto em que a janela nova menos cobre a que está em foco. */
export function escolherCanto(area: Area, app: DefinicaoApp, foco: Geometria, icones: LadoDosIcones): Canto {
  const coberto = (canto: Canto) => sobreposicao(posicaoNoCanto(area, app, canto, [], icones), foco)
  return CANTOS.reduce((melhor, canto) => (coberto(canto) < coberto(melhor) ? canto : melhor))
}

/**
 * A primeira vaga da cascata que sai do canto. Ela desce também nos cantos do pé: subindo, cada janela nova
 * taparia o título da anterior. `presentes`: as janelas que já existem, para não nascer em cima de nenhuma.
 */
export function posicaoNoCanto(
  area: Area, app: DefinicaoApp, canto: Canto, presentes: readonly Geometria[], icones: LadoDosIcones
): Geometria {
  const medidas = medirCascata(area, icones)
  const { passos, voltas, inicio, fim } = medidas
  const tamanho = tamanhoInicial(area, app, medidas)
  const aDireita = canto.endsWith('direita')
  const descida = (passos - 1) * PASSO
  const topo = canto.startsWith('pe') ? Math.max(MARGEM, area.altura - MARGEM - tamanho.altura - descida) : MARGEM
  const beirada = fim === area.largura ? fim - MARGEM : fim

  const vaga = (indice: number) => {
    const passo = indice % passos
    const desvio = passo * PASSO + Math.floor(indice / passos) * SALTO
    const x = aDireita ? Math.max(inicio, beirada - tamanho.largura - desvio) : inicio + desvio
    return porDentro(area, x, topo + passo * PASSO, tamanho)
  }
  // Compara o lado que fica encostado no canto: com larguras diferentes, é nele que os títulos coincidem.
  const lado = (g: Geometria) => (aDireita ? g.x + g.largura : g.x)
  const livre = (g: Geometria) => presentes.every((outra) =>
    Math.max(Math.abs(lado(g) - lado(outra)), Math.abs(g.y - outra.y)) >= PASSO)

  const vagas = Array.from({ length: passos * voltas }, (_, indice) => vaga(indice))
  return vagas.find(livre) ?? vagas[presentes.length % vagas.length]
}
