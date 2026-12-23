import { abrirCerca, fechaCerca } from './cerca'
import { atributo, DE_BLOCO, lerMarca, SOLTAS, SOMEM_INTEIRAS, type Marca } from './marca'
import { acharPares } from './pares'
import { QUEBRA } from './tipos'

/**
 * Troca o HTML de um README por markdown ou por nada, numa passada só. Isto é para ficar legível: a segurança
 * não depende daqui, porque o que sobrar é desenhado como texto. Marca desconhecida (`Array<string>`) fica como está.
 */

const codificar = (endereco: string) => endereco.trim().replace(/[\s()<>\\]/g, (sinal) => `%${sinal.charCodeAt(0).toString(16).padStart(2, '0')}`)

/** Procura para a frente guardando a resposta: a mesma pergunta não percorre o texto de novo. */
function criarBusca(texto: string) {
  const minusculo = texto.replace(/[A-Z]+/g, (letras) => letras.toLowerCase()) // não muda o tamanho do texto
  const achados = new Map<string, number>()
  return (alvo: string, de: number) => {
    const guardado = achados.get(alvo)
    if (guardado !== undefined && (guardado < 0 || guardado >= de)) return guardado
    const posicao = minusculo.indexOf(alvo, de)
    achados.set(alvo, posicao)
    return posicao
  }
}

/** Fim do bloco de código que começa na linha de `i`, mesmo dentro de lista ou citação; -1 se não há um. */
function fimDaCerca(texto: string, i: number): number {
  const fimDaLinha = (de: number) => (texto.indexOf('\n', de) + 1 || texto.length + 1) - 1
  const semPrefixo = (linha: string) => linha.replace(/^[ \t>]+/, '')
  let fim = fimDaLinha(i)
  const cerca = abrirCerca(semPrefixo(semPrefixo(texto.slice(i, fim)).replace(/^(?:[-*+]|\d{1,9}[.)])(?=[ \t])/, '')))
  if (!cerca) return -1
  while (fim < texto.length) {
    const de = fim + 1
    fim = fimDaLinha(de)
    if (fechaCerca(semPrefixo(texto.slice(de, fim)), cerca)) break
  }
  return fim
}

export function reduzirHtml(texto: string): string {
  if (!texto.includes('<')) return texto
  const procurar = criarBusca(texto)
  const { codigos } = acharPares(texto, true)
  const saida: string[] = []
  const listas: string[] = []
  let link: { posicao: number; endereco: string } | null = null
  let emTitulo = false
  let emTabela = false // linha `| a | b |`: um bloco aqui dentro não pode quebrar a linha

  const bloco = (valor: string) => saida.push(emTabela ? ' ' : valor)

  function fecharLink() {
    if (!link) return
    const rotulo = saida.splice(link.posicao).join('').replace(/[[\]]/g, '').trim().split(/\s+/).join(' ').replace(/^#+ /, '')
    if (rotulo) saida.push(`[${rotulo}](${codificar(link.endereco)})`)
    link = null
  }

  function trocar({ nome, fecha, texto: marca, fim }: Marca): number {
    if (nome === 'a') {
      if (fecha) fecharLink()
      else link = { posicao: saida.length, endereco: atributo(marca, 'href') } // um <a> sem fechar é esquecido aqui
      if (link && !link.endereco) link = null
    } else if (nome === 'img') saida.push(` ${atributo(marca, 'alt').replace(/[[\]]/g, '')} `)
    else if (nome === 'br') saida.push(QUEBRA)
    else if (nome === 'hr') bloco('\n\n---\n\n')
    else if (/^h[1-6]$/.test(nome)) {
      emTitulo = !fecha && !emTabela && procurar('</h', fim) >= 0
      bloco(emTitulo ? `\n\n${'#'.repeat(Number(nome[1]))} ` : '\n\n')
    } else if (nome === 'ul' || nome === 'ol') {
      if (fecha) listas.pop()
      else listas.push(nome)
      bloco('\n\n')
    } else if (nome === 'li') {
      bloco(fecha ? '\n' : `\n${'  '.repeat(Math.min(Math.max(listas.length - 1, 0), 8))}${listas.at(-1) === 'ol' ? '1.' : '-'} `)
      if (!fecha) while (texto[fim] === ' ' || texto[fim] === '\n') fim++
    } else if ((nome === 'td' || nome === 'th') && fecha) {
      const seguinte = /^\s*(?=<t[dh]\b)/i.exec(texto.slice(fim, fim + 200))
      if (seguinte) saida.push(' · ')
      return fim + (seguinte?.[0].length ?? 0)
    } else if (DE_BLOCO.has(nome)) bloco('\n\n')
    return fim
  }

  /** Trata o `<` em `i` e devolve onde continuar. */
  function lerAngulo(i: number): number {
    if (texto.startsWith('<!--', i)) {
      const fim = procurar('-->', i + 4)
      return fim < 0 ? i + 4 : fim + 3
    }
    const marca = procurar('>', i) < 0 ? null : lerMarca(texto, i)
    if (marca && SOMEM_INTEIRAS.has(marca.nome)) {
      const fim = marca.fecha ? -1 : procurar(`</${marca.nome}`, marca.fim)
      const depois = fim < 0 ? -1 : procurar('>', fim)
      return depois < 0 ? marca.fim : depois + 1
    }
    const conhecida = marca && (SOLTAS.has(marca.nome) || DE_BLOCO.has(marca.nome) || /^(?:h[1-6r]|br|[uo]l|li)$/.test(marca.nome))
    if (conhecida) return trocar(marca)
    saida.push('<')
    return i + 1
  }

  for (let i = 0, inicioDeLinha = true; i < texto.length;) {
    if (inicioDeLinha) {
      inicioDeLinha = false
      emTabela = /^\s*\|/.test(texto.slice(i, i + 20))
      const fim = fimDaCerca(texto, i)
      if (fim >= 0) {
        saida.push(texto.slice(i, fim))
        i = fim
        continue
      }
    }
    const sinal = texto[i]
    const fimDoCodigo = codigos.get(i)
    if (fimDoCodigo !== undefined) {
      let fim = fimDoCodigo
      while (texto[fim] === '`') fim++
      const codigo = texto.slice(i, fim)
      const inteiro = !codigo.includes('\n\n') // crase não atravessa parágrafo
      saida.push(inteiro ? codigo : sinal)
      i = inteiro ? fim : i + 1
    } else if (sinal === '<') i = lerAngulo(i)
    else {
      const tamanho = sinal === '\\' && i + 1 < texto.length && texto[i + 1] !== '\n' ? 2 : 1
      saida.push(sinal === '\n' && emTitulo ? ' ' : texto.slice(i, i + tamanho))
      inicioDeLinha = sinal === '\n'
      i += tamanho
    }
  }
  return saida.join('')
}
