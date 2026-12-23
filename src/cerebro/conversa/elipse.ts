import type { Clausula } from '../tipos'
import type { Frase, Regra } from './continuacao'
import { nomeCurto } from '../conhecimento/empresas'
import { nomeNaTela } from '../conhecimento/familias'
import { empresasCitadas } from '../leitura/empresas'
import { lerPergunta } from '../leitura/pergunta'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { clausula, tirar } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { em } from '../texto/porExtenso'
import { aspectoDaChamada } from './aspecto'
import { emenda, resolvida } from './continuacao'
import { falarDeEmprego } from './emprego'
import { emFoco } from './memoria'
import { falarDeTecnologia } from './tecnologia'

const LIGA = emPalavras('e o a os as na no da do de pela pelo em com sobre la ele empresa emprego')

function soONome(c: Clausula, nomes: string[]): boolean {
  return !tirar(c.palavras, nomes.concat(LIGA)).length
}

/** A tecnologia da última resposta, sozinha ou conferida em um emprego. */
function tecnologiaDaVez({ memoria }: Frase): string | null {
  const termo = emFoco(memoria, 'tecnologia')?.entidades
  return termo?.length === 1 ? termo[0] : null
}

/** "e na <empresa>?": a mesma pergunta, com o outro emprego. */
const outraEmpresa: Regra = (f) => {
  const { c, memoria } = f
  const citadas = empresasCitadas(c)
  if (citadas.length !== 1) return null
  const [{ exp, chaves }] = citadas
  if (!soONome(c, chaves.flatMap((chave) => chave.split(' ')))) return null
  const empresa = nomeCurto(exp)
  const { ultima } = memoria
  if (ultima?.ferramenta === 'pedir_esclarecimento') {
    const topico = aspectoDaChamada(ultima.parametros)
    return topico ? falarDeEmprego([empresa], topico) : null
  }
  const termo = tecnologiaDaVez(f)
  if (termo) return resolvida(`${nomeNaTela('tecnologia', termo)} ${em(empresa)}?`)
  const topico = aspectoDaChamada(emFoco(memoria, 'emprego')?.chamada.parametros)
  return topico ? falarDeEmprego([empresa], topico) : null
}

/** "e <tecnologia>?": a mesma pergunta, com a outra tecnologia. Sem verbo dito, a resposta é sempre neutra. */
const outraTecnologia: Regra = (f) => {
  const { c, memoria } = f
  const termos = tecnologiasCitadas(c)
  if (termos.length !== 1 || empresasCitadas(c).length || !soONome(c, termos[0].split(' ').concat(c.palavras.length === 1 ? c.frase : []))) return null
  const emprego = emFoco(memoria, 'emprego')
  if (emprego?.entidades.length === 1 && (tecnologiaDaVez(f) || emprego.chamada.parametros.topico === 'tecnologias_do_emprego'))
    return resolvida(`${nomeNaTela('tecnologia', termos[0])} ${em(emprego.entidades[0])}?`)
  const anterior = memoria.foco === 'tecnologia' ? memoria.porFamilia.tecnologia?.chamada.parametros.ressalva : null
  const ressalva = (['onde', 'tempo', 'nivel'] as const).find((r) => r === anterior)
  return ressalva ? falarDeTecnologia(termos, ressalva) : null
}

/** "e na <empresa que não está nos dados>?", depois de um emprego: quem diz que não consta é o `executar`. */
const empresaDesconhecida: Regra = (f) => {
  const { c, memoria } = f
  const dita = c.frase.match(/^(na|no|pela|pelo) (.+)$/)
  const respondeAoChat = memoria.opcoes === 'emprego'
  if (!dita || c.palavras.length > 4 || !(respondeAoChat || (emenda(f) && emFoco(memoria, 'emprego')))) return null
  const resto = clausula(c.palavras.slice(1))
  if (empresasCitadas(c).length || tecnologiasCitadas(c).length || lerPergunta(resto)) return null
  if (/^(primeir|segund|terceir|quart|ultim|outr|mesm|anterior|seguinte|atual)/.test(dita[2])) return null
  const nome = resto.palavras.map((p) => p.bruta).join(' ')
  return resolvida(`Ele trabalhou ${dita[1]} ${nome}?`)
}

/** "e em <ano>?", depois de perguntar onde ele estava em outro ano ou de falar de um emprego. */
const outroAno: Regra = ({ c, memoria }) => {
  const [, ano] = c.frase.match(/^(?:em |no ano de |no ano |[oa] d[eo] )?((?:19|20)\d\d)$/) ?? []
  return ano && (memoria.ultima?.ferramenta === 'consultar_periodo' || emFoco(memoria, 'emprego')) ? resolvida(`Onde ele estava em ${ano}?`) : null
}

export const elipse: Regra = (f) => outroAno(f) ?? outraEmpresa(f) ?? outraTecnologia(f) ?? empresaDesconhecida(f)
