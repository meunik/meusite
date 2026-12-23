import type { Alinhamento, LeitorDeBloco } from './tipos'

function celulas(linha: string): string[] {
  const partes: string[] = ['']
  for (let i = 0; i < linha.length; i++) {
    if (linha[i] === '\\' && linha[i + 1] === '|') partes[partes.length - 1] += linha[++i]
    else if (linha[i] === '|') partes.push('')
    else partes[partes.length - 1] += linha[i]
  }
  // As barras das pontas são enfeite.
  if (partes.length > 1 && !partes[0].trim()) partes.shift()
  if (partes.length > 1 && !partes[partes.length - 1].trim()) partes.pop()
  return partes.map((parte) => parte.trim())
}

function lerAlinhamentos(linha: string | undefined): Alinhamento[] | null {
  if (!linha?.includes('-') || !linha.includes('|')) return null
  const partes = celulas(linha)
  if (!partes.every((parte) => /^:?-+:?$/.test(parte))) return null
  return partes.map((parte) => (parte.endsWith(':') ? (parte[0] === ':' ? 'centro' : 'direita') : 'esquerda'))
}

export const lerTabela: LeitorDeBloco = (linhas, i, { emLinha }) => {
  if (!linhas[i].includes('|')) return null
  const alinhamentos = lerAlinhamentos(linhas[i + 1])
  const cabecalho = alinhamentos && celulas(linhas[i])
  if (!cabecalho || cabecalho.length !== alinhamentos.length) return null
  let fim = i + 2
  while (linhas[fim]?.includes('|')) fim++
  // Linha curta fica curta: completar com células vazias deixaria uma tabela maliciosa crescer sem limite.
  const corpo = linhas.slice(i + 2, fim).map((linha) => celulas(linha).slice(0, cabecalho.length).map(emLinha))
  return { no: { tipo: 'tabela', alinhamentos, cabecalho: cabecalho.map(emLinha), linhas: corpo }, fim }
}
