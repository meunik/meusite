import type { ItemDaArvore } from '../tipos'
import type { Extensao } from './extensoes'

export interface Trecho { linha: number; antes: string; achado: string; depois: string }
/** `trechos` traz só os primeiros; `outros` é quantas linhas ficaram de fora. */
export interface ArquivoAchado { item: ItemDaArvore; trechos: Trecho[]; outros: number }

const TRECHOS_POR_ARQUIVO = 5
const LETRAS_ANTES = 24
const LETRAS_DEPOIS = 120

/** Sem acento e sem maiúscula, com o mesmo tamanho do texto: a posição achada aqui vale no original. */
export function simplificar(texto: string): string {
  return Array.from({ length: texto.length }, (_, i) => {
    const letra = texto.charAt(i)
    const simples = letra.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
    return simples.length === 1 ? simples : letra
  }).join('')
}

function trechosDe(texto: string, termo: string): Pick<ArquivoAchado, 'trechos' | 'outros'> {
  const trechos: Trecho[] = []
  let outros = 0
  for (const [i, linha] of texto.split('\n').entries()) {
    const onde = simplificar(linha).indexOf(termo)
    if (onde < 0) continue
    if (trechos.length === TRECHOS_POR_ARQUIVO) {
      outros++
      continue
    }
    const inicio = Math.max(0, onde - LETRAS_ANTES)
    const fim = onde + termo.length
    trechos.push({
      linha: i + 1,
      antes: (inicio ? '…' : '') + linha.slice(inicio, onde).trimStart(),
      achado: linha.slice(onde, fim),
      depois: linha.slice(fim, fim + LETRAS_DEPOIS)
    })
  }
  return { trechos, outros }
}

const preparar = (termo: string) => simplificar(termo.normalize('NFC').trim())

/** Por nome, caminho e conteúdo; quem acerta no nome vem primeiro. `textoDe` devolve `null` quando o texto não está aqui. */
export function pesquisarArquivos(termo: string, itens: readonly ItemDaArvore[], textoDe: (item: ItemDaArvore) => string | null): ArquivoAchado[] {
  const alvo = preparar(termo)
  if (!alvo) return []
  const peloNome: ArquivoAchado[] = []
  const peloTexto: ArquivoAchado[] = []
  for (const item of itens) {
    if (item.tipo !== 'arquivo') continue
    const achado = { item, ...trechosDe(textoDe(item) ?? '', alvo) }
    if (simplificar(item.caminho).includes(alvo)) peloNome.push(achado)
    else if (achado.trechos.length) peloTexto.push(achado)
  }
  return [...peloNome, ...peloTexto]
}

export function pesquisarExtensoes(termo: string, extensoes: readonly Extensao[]): Extensao[] {
  const alvo = preparar(termo)
  return extensoes.filter(({ nome, endereco }) => simplificar(`${nome}\n${endereco}`).includes(alvo))
}
