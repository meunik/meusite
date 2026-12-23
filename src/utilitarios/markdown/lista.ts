import { abrirCerca, fechaCerca } from './cerca'
import { comecaBloco, ehRegua, recuoDe } from './linhas'
import { PROFUNDIDADE_MAXIMA, type ItemDaLista, type LeitorDeBloco } from './tipos'

interface Marcador { recuo: number; ordenada: boolean; numero: number; conteudo: string; recuoDoConteudo: number }

function lerMarcador(linha: string): Marcador | null {
  const recuo = recuoDe(linha)
  const achado = /^(?:[-*+]|(\d{1,9})[.)])(?=[ \t]|$)/.exec(linha.slice(recuo, recuo + 12))
  if (!achado) return null
  const resto = linha.slice(recuo + achado[0].length).replace(/^\t/, ' ')
  const espacos = recuoDe(resto)
  const folga = espacos >= 1 && espacos <= 4 ? espacos : 1
  return {
    recuo,
    ordenada: achado[1] !== undefined,
    numero: Number(achado[1] ?? 1),
    conteudo: resto.slice(folga),
    recuoDoConteudo: recuo + achado[0].length + folga
  }
}

/** Linhas do item que começa em `i`, já sem o recuo dele, e onde o item acaba. */
function juntarItem(linhas: string[], i: number, marcador: Marcador, recuoDaLista: number): { doItem: string[]; fim: number } {
  const doItem = [marcador.conteudo]
  let cerca = abrirCerca(marcador.conteudo.trim())
  let depoisDeBranco = !marcador.conteudo.trim()
  let j = i + 1
  for (; j < linhas.length; j++) {
    const linha = linhas[j]
    const recuo = recuoDe(linha)
    const semRecuo = linha.slice(Math.min(recuo, marcador.recuoDoConteudo))
    if (cerca) {
      if (fechaCerca(semRecuo, cerca)) cerca = null
    } else if (linha.trim()) {
      const dentro = recuo >= recuoDaLista + 2
      if (!dentro && (depoisDeBranco || comecaBloco(linha) || lerMarcador(linha))) break
      cerca = abrirCerca(semRecuo.trim())
    }
    depoisDeBranco = !linha.trim()
    doItem.push(semRecuo)
  }
  return { doItem, fim: j }
}

/** Tolerante com o recuo: dois espaços bastam para aninhar, mesmo embaixo de `1. `. */
export const lerLista: LeitorDeBloco = (linhas, i, contexto) => {
  const primeiro = lerMarcador(linhas[i])
  if (!primeiro || contexto.profundidade >= PROFUNDIDADE_MAXIMA) return null
  // "...em\n2026. Depois" não é lista: só um item com texto e, se numerado, o 1, interrompe um parágrafo.
  if (contexto.emParagrafo && (!primeiro.conteudo.trim() || primeiro.numero !== 1)) return null

  const itens: ItemDaLista[] = []
  let marcador: Marcador | null = primeiro
  while (marcador && marcador.ordenada === primeiro.ordenada && !ehRegua(linhas[i])) {
    const { doItem, fim } = juntarItem(linhas, i, marcador, primeiro.recuo)
    const tarefa = /^\[([ xX])\](?: |$)/.exec(doItem[0])
    if (tarefa) doItem[0] = doItem[0].slice(tarefa[0].length)
    const filhos = contexto.blocos(doItem)
    if (filhos.length) itens.push({ feito: tarefa ? tarefa[1] !== ' ' : null, filhos })
    i = fim
    marcador = i < linhas.length ? lerMarcador(linhas[i]) : null
  }
  return { no: itens.length ? { tipo: 'lista', ordenada: primeiro.ordenada, inicio: primeiro.numero, itens } : null, fim: i }
}
