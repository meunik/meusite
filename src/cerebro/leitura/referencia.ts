import type { ChamadaInterna, Clausula, Empresa } from '../tipos'
import { cronologia, nomeCurto } from '../conhecimento/empresas'
import { chamada, chamadaDeOrdem, comPremissa, curriculo, semInfo, verificar } from './chamadas'
import { empresaDaReferencia, empresasCitadas, nomeDasEmpresas } from './empresas'
import { lugarDeTrabalho } from './lugares'
import { DO_ATUAL, semReferencia } from './ordem'
import { afirmaOrdem } from './premissaDeOrdem'
import { termosDepois } from './tecnologias'
import { clausula, fraseDe, semVazias, tem } from '../texto/clausulas'
import { contem, normalizar } from '../texto/normalizar'
import { EMPREGO, MARCA_ANTES } from '../vocabulario/empregos'
import { NAO_E_LUGAR } from '../vocabulario/frases'

export function lerReferencia(c: Clausula, em: number, empresas: Empresa[], tecnologias: string[]): ChamadaInterna[] | null {
  const marca = c.palavras[em].n
  const ordem = MARCA_ANTES.includes(marca) ? 'anterior' : 'posterior'
  const adjetivo = /^(anterior|posterior|seguinte)/.test(marca) && !/mente$/.test(marca)
  const depois = c.palavras.slice(em + 1)
  const ligada = depois.length && (adjetivo ? /^(a|ao|aos|as)$/ : /^(d[aeo]s?|a|o|que|dess[ae]|dest[ae]|disso|dela)$/).test(depois[0].n)
  const falaDeEmprego = tem(c, EMPREGO) || (!empresas.length && semVazias(c.palavras).length === 1) // "e antes?"

  const referencia = ligada ? empresaDaReferencia(depois) : []
  if (referencia.length) {
    const nome = nomeDasEmpresas(referencia)
    if (tem(c, ['formou', 'formado', 'formacao', 'faculdade', 'graduacao', 'estudou', 'estudava', 'curso'])) {
      return [curriculo('formacao'), chamada('consultar_curriculo', { topico: 'experiencia', empresa: nome })] // as datas dos dois respondem
    }
    // "trabalhou na <desconhecida> antes da <conhecida>": a desconhecida também é respondida
    const resto = clausula(em > 0 ? c.palavras.slice(0, em) : depois)
    let lugar =
      termosDepois(
        resto,
        /(^| )(trabalhou|trabalhava|fez|fazia|atuou|atuava|estagiou|passou|entrou|saiu|foi|era) (.* )?(na|no|pela|pelo) /
      )[0] ||
      termosDepois(resto, /(^| )(foi|era|saiu) (da|do) /)[0] ||
      ''
    if (
      lugar &&
      (/\d/.test(lugar) || empresasCitadas({ frase: normalizar(lugar) }).length || NAO_E_LUGAR.includes(normalizar(lugar).split(' ')[0]))
    )
      lugar = ''
    // "trabalhou na <empresa> antes da <outra>, certo?": a fala confere a afirmação pelas datas
    const pedida = chamadaDeOrdem(ordem, nome)
    const outras = empresas.filter((e) => !referencia.includes(e))
    if (outras.length === 1 && referencia.length === 1 && !lugar && !tecnologias.length && afirmaOrdem(c, empresas))
      comPremissa(pedida, outras[0])
    const soLugar = lugar ? [chamada('consultar_curriculo', { topico: 'experiencia', empresa: lugar })] : []
    return soLugar.concat(pedida, verificar(tecnologias.filter((tec) => !contem(normalizar(lugar), tec))))
  }

  // "depois do primeiro emprego"
  const mais = cronologia()
  if (mais && ligada && !empresas.length && !tecnologias.length && /^(de|do|da|a|ao) (seu |sua )?primeir[oa]( |$)/.test(fraseDe(depois)))
    return [chamadaDeOrdem(ordem, nomeCurto(mais[0]))]

  if (depois.some((p) => /^(19|20)\d\d$/.test(p.n))) {
    // "antes de 2020": quem responde são os períodos
    return falaDeEmprego && !empresas.length && !tecnologias.length ? [curriculo('experiencia')] : null
  }
  if (tecnologias.length || !falaDeEmprego) return null
  const doAtual = semReferencia(depois) || (ligada && depois.slice(0, 4).some((p) => DO_ATUAL.includes(p.n)))
  if (adjetivo) {
    return /s$/.test(marca) || !doAtual || !new RegExp(`(emprego|trabalho|empresa|cargo|experiencia) (dele )?${marca}( |$)`).test(c.frase)
      ? null
      : [chamadaDeOrdem(ordem)]
  }
  if (doAtual)
    return (empresas.length && !ligada) || contem(c.frase, 'ja trabalhou') || (!ligada && lugarDeTrabalho(c))
      ? null
      : [chamadaDeOrdem(ordem)]
  if (!ligada || /^(de|do) (tudo|mais|nada)( |$)/.test(fraseDe(depois))) return null
  // referência que os dados não conhecem: "antes da <desconhecida>"
  return empresas.map((e) => chamada('consultar_curriculo', { topico: 'experiencia', empresa: nomeCurto(e.exp) })).concat(semInfo('outro'))
}
