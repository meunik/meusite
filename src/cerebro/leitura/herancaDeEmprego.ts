import type { Clausula } from '../tipos'
import type { Experiencia } from '@/tipos/dominio'
import { cronologia, nomeCurto } from '../conhecimento/empresas'
import { empresasCitadas } from './empresas'
import { marcaDeOrdem, semReferencia } from './ordem'
import { clausula, semVazias, tem } from '../texto/clausulas'
import { normalizar } from '../texto/normalizar'

/** "o que ele fez na <empresa>? e antes?": a segunda pergunta parte da empresa da primeira. */
export function herdarEmpresa(clausulas: Clausula[]): Clausula[] {
  const ordenadas = cronologia()
  let ultima: Experiencia | null = null
  return clausulas.map((c, i) => {
    const citadas = empresasCitadas(c)
    const em = marcaDeOrdem(c)
    if (citadas.length === 1) ultima = citadas[0].exp
    else if (ordenadas && /(^| )primeir[oa] (emprego|trabalho|empresa|experiencia)( |$)/.test(c.frase)) ultima = ordenadas[0]
    // "antes e depois da <empresa>": a referência vem na marca seguinte
    const proxima = clausulas[i + 1]
    const daProxima = proxima && marcaDeOrdem(proxima) >= 0 ? empresasCitadas(proxima) : []
    const soMarca = em >= 0 && semVazias(c.palavras).length === 1
    if (!citadas.length && em >= 0 && daProxima.length === 1 && (soMarca || !ultima)) ultima = daProxima[0].exp
    if (!ultima || citadas.length || em < 0 || !/^(antes|depois)$/.test(c.palavras[em].n)) return c
    const depois = c.palavras.slice(em + 1)
    if (!semReferencia(depois) || tem(c, ['atual', 'hoje', 'agora', 'ja trabalhou'])) return c
    const nome = `da ${normalizar(nomeCurto(ultima))}`.split(' ').map((n) => ({ n, bruta: n }))
    return clausula(c.palavras.slice(0, em + 1).concat(nome, depois))
  })
}

/** "qual o primeiro emprego e o último?", "o emprego atual e o anterior": a parte sem o nome pega o da vizinha. */
export function herdarEmprego(partes: Clausula[]): Clausula[] {
  if (!partes.some((c) => tem(c, ['emprego', 'trabalho', 'empresa', 'cargo', 'experiencia']))) return partes
  return partes.map((c) => {
    const nucleo = semVazias(c.palavras)
    if (nucleo.length !== 1) return c
    const palavra = nucleo[0]
    const emprego = { n: 'emprego', bruta: 'emprego' }
    if (/^(primeir|ultim|penultim)[oa]$/.test(palavra.n)) return clausula([palavra, emprego])
    return /^(anterior|posterior|seguinte|atual)$/.test(palavra.n) ? clausula([emprego, palavra]) : c
  })
}
