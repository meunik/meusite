import { limitar } from '@/utilitarios/numero'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import type { Area, Direcao, Geometria } from '@/tipos/sistema'

/** Contas de posição e tamanho das janelas: funções puras, sem tela nem store. */

/** A mais alta das barras de título, entre as três peles. */
const ALTURA_DO_TITULO = 44
/** O que sobra da barra de título dentro da área, dos dois lados: cabem os três botões e um pedaço para puxar. */
const SOBRA = 200
const MENOR_JANELA: Area = { largura: 360, altura: 240 }

export function minimoDe(app: DefinicaoApp): Area {
  return {
    largura: Math.max(MENOR_JANELA.largura, app.larguraMinima),
    altura: Math.max(MENOR_JANELA.altura, app.alturaMinima)
  }
}

/** Numa área menor que o mínimo da janela, vale a área. */
export function minimoQueCabe(minimo: Area, area: Area): Area {
  return { largura: Math.min(minimo.largura, area.largura), altura: Math.min(minimo.altura, area.altura) }
}

/** Tamanho dentro dos limites e barra de título sempre alcançável. */
export function encaixar(g: Geometria, area: Area, minimo: Area): Geometria {
  const { largura: menorLargura, altura: menorAltura } = minimoQueCabe(minimo, area)
  const largura = limitar(g.largura, menorLargura, area.largura)
  const altura = limitar(g.altura, menorAltura, area.altura)
  return {
    largura,
    altura,
    x: limitar(g.x, Math.min(0, SOBRA - largura), Math.max(0, area.largura - SOBRA)),
    y: limitar(g.y, 0, Math.max(0, area.altura - ALTURA_DO_TITULO))
  }
}

/**
 * O que se desenha agora. Se a área encolheu desde que a janela foi posta ali, ela vem inteira para dentro;
 * a geometria guardada não muda, e ao crescer de novo a janela volta ao lugar.
 */
export function geometriaNaTela(g: Geometria, areaDeOrigem: Area, area: Area, minimo: Area): Geometria {
  if (!area.largura || !area.altura) return g
  const desenho = encaixar(g, area, minimo)
  if (area.largura < areaDeOrigem.largura) desenho.x = limitar(desenho.x, 0, area.largura - desenho.largura)
  if (area.altura < areaDeOrigem.altura) desenho.y = limitar(desenho.y, 0, area.altura - desenho.altura)
  return desenho
}

/** Puxa um lado ou canto; o lado oposto fica parado, mesmo quando o tamanho chega ao mínimo. */
export function redimensionar(
  g: Geometria, direcao: Direcao, dx: number, dy: number, area: Area, minimo: Area
): Geometria {
  const { largura: menorLargura, altura: menorAltura } = minimoQueCabe(minimo, area)
  const direita = g.x + g.largura
  const pe = g.y + g.altura
  const nova = { ...g }
  if (['l', 'ne', 'se'].includes(direcao)) nova.largura = Math.max(menorLargura, SOBRA - g.x, g.largura + dx)
  if (['o', 'no', 'so'].includes(direcao)) {
    nova.x = Math.max(direita - area.largura, Math.min(g.x + dx, direita - menorLargura, area.largura - SOBRA))
    nova.largura = direita - nova.x
  }
  if (['s', 'se', 'so'].includes(direcao)) nova.altura = Math.max(menorAltura, g.altura + dy)
  if (['n', 'ne', 'no'].includes(direcao)) {
    nova.y = limitar(g.y + dy, Math.max(0, pe - area.altura), Math.max(0, pe - menorAltura))
    nova.altura = pe - nova.y
  }
  return encaixar(nova, area, minimo)
}

/** Quanto o centro da janela anda para chegar ao centro do alvo. Os dois na mesma referência. */
export function distanciaEntreCentros(de: Geometria, ate: Geometria): { x: number; y: number } {
  return {
    x: Math.round(ate.x + ate.largura / 2 - de.x - de.largura / 2),
    y: Math.round(ate.y + ate.altura / 2 - de.y - de.altura / 2)
  }
}
