import { abrirCerca, fechaCerca, type Cerca } from './cerca'
import { analisarEmLinha, nomeDaReferencia, textoDosNos } from './emLinha'
import { reduzirHtml } from './html'
import { comecaBloco, ehCitacao, ehRegua, nivelDoTitulo } from './linhas'
import { lerLista } from './lista'
import { lerTabela } from './tabela'
import { PROFUNDIDADE_MAXIMA, QUEBRA, type LeitorDeBloco, type NoDeBloco, type NoEmLinha } from './tipos'

export const LIMITE_DO_MARKDOWN = 40_000

export interface OpcoesDoMarkdown {
  /** Só os primeiros `limite` caracteres são lidos: um README gigante não pode travar a aba. */
  limite?: number
  /** Pasta dos links relativos, como `https://github.com/meunik/x/blob/HEAD`. */
  base?: string
}

const lerCodigo: LeitorDeBloco = (linhas, i) => {
  const cerca = abrirCerca(linhas[i].trim())
  if (!cerca) return null
  let fim = i + 1
  while (fim < linhas.length && !fechaCerca(linhas[fim], cerca)) fim++
  return { no: { tipo: 'codigo', linguagem: cerca.linguagem, texto: linhas.slice(i + 1, fim).join('\n') }, fim: fim + 1 }
}

const lerTitulo: LeitorDeBloco = (linhas, i, { emLinha }) => {
  const nivel = nivelDoTitulo(linhas[i])
  if (!nivel) return null
  const texto = linhas[i].trim().slice(nivel).trim()
  let fim = texto.length
  while (texto[fim - 1] === '#') fim--
  const filhos = emLinha(fim === 0 || texto[fim - 1] === ' ' ? texto.slice(0, fim).trim() : texto)
  return { no: textoDosNos(filhos).trim() ? { tipo: 'titulo', nivel, filhos } : null, fim: i + 1 }
}

const lerRegua: LeitorDeBloco = (linhas, i) => (ehRegua(linhas[i]) ? { no: { tipo: 'regua' }, fim: i + 1 } : null)

const lerCitacao: LeitorDeBloco = (linhas, i, { profundidade, blocos }) => {
  if (!ehCitacao(linhas[i]) || profundidade >= PROFUNDIDADE_MAXIMA) return null
  const dentro: string[] = []
  // Linha sem `>` logo abaixo ainda é da citação, se for só texto.
  for (; i < linhas.length && linhas[i].trim(); i++) {
    if (ehCitacao(linhas[i])) dentro.push(linhas[i].trimStart().slice(1).replace(/^ /, ''))
    else if (comecaBloco(linhas[i])) break
    else dentro.push(linhas[i])
  }
  if (/^\[!\w{1,20}\]$/.test(dentro[0].trim())) dentro.shift() // aviso do GitHub: `[!NOTE]`
  const filhos = blocos(dentro)
  return { no: filhos.length ? { tipo: 'citacao', filhos } : null, fim: i }
}

const LEITORES = [lerCodigo, lerTitulo, lerRegua, lerCitacao, lerTabela, lerLista]

function juntarLinhas(linhas: string[]): string {
  return linhas.map((linha, i) => linha.trim() + (i === linhas.length - 1 ? '' : linha.endsWith('  ') ? QUEBRA : '\n')).join('')
}

/** Tira espaço e quebra das duas pontas. */
function aparar(nos: NoEmLinha[]): NoEmLinha[] {
  const vazio = (no: NoEmLinha) => no.tipo === 'quebra' || (no.tipo === 'texto' && !no.texto.trim())
  const de = nos.findIndex((no) => !vazio(no))
  return de < 0 ? [] : nos.slice(de, nos.findLastIndex((no) => !vazio(no)) + 1)
}

/** Tira do texto as linhas `[nome]: endereço`, que não estejam dentro de código. */
function separarReferencias(linhas: string[]) {
  const referencias = new Map<string, string>()
  let cerca: Cerca | null = null
  const restantes = linhas.filter((linha) => {
    if (cerca) {
      if (fechaCerca(linha, cerca)) cerca = null
      return true
    }
    cerca = abrirCerca(linha.trim())
    const achado = /^ {0,3}\[(?!\^)([^\]]{1,200})\]:[ \t]*<?([^\s>]+)/.exec(linha)
    if (achado) referencias.set(nomeDaReferencia(achado[1]), achado[2])
    return !achado
  })
  return { referencias, restantes }
}

export function analisarMarkdown(markdown: string, { limite = LIMITE_DO_MARKDOWN, base }: OpcoesDoMarkdown = {}): NoDeBloco[] {
  const texto = markdown.slice(0, limite).replace(/\r\n?/g, '\n').replace(/[\u0000\u0001]/g, '')
  const linhas = reduzirHtml(texto).split('\n').map((linha) => linha.replace(/^[ \t]+/, (recuo) => recuo.replaceAll('\t', '    ')))
  const { referencias, restantes } = separarReferencias(linhas)
  const emLinha = (trecho: string) => analisarEmLinha(trecho, { completo: true, referencias, base })

  function blocos(linhasDoBloco: string[], profundidade: number): NoDeBloco[] {
    const saida: NoDeBloco[] = []
    let paragrafo: string[] = []
    const contexto = { profundidade, emParagrafo: false, emLinha, blocos: (dentro: string[]) => blocos(dentro, profundidade + 1) }

    /** Encerra o texto corrido acumulado, como parágrafo ou, com nível, como título sublinhado. */
    function fechar(nivel = 0) {
      const filhos = aparar(emLinha(juntarLinhas(paragrafo)))
      if (filhos.length) saida.push(nivel ? { tipo: 'titulo', nivel, filhos } : { tipo: 'paragrafo', filhos })
      paragrafo = []
    }

    for (let i = 0; i < linhasDoBloco.length;) {
      const linha = linhasDoBloco[i].trim()
      const sublinhado = paragrafo.length > 0 && /^(?:=+|-{2,})$/.test(linha)
      contexto.emParagrafo = paragrafo.length > 0
      const lido = linha && !sublinhado ? LEITORES.reduce<ReturnType<LeitorDeBloco>>((achado, ler) => achado ?? ler(linhasDoBloco, i, contexto), null) : null
      if (lido || !linha || sublinhado) fechar(sublinhado ? (linha[0] === '=' ? 1 : 2) : 0)
      else paragrafo.push(linhasDoBloco[i])
      if (lido?.no) saida.push(lido.no)
      i = lido?.fim ?? i + 1
    }
    fechar()
    return saida
  }

  return blocos(restantes, 0)
}
