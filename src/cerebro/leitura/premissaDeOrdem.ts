import type { ChamadaInterna, Clausula, Empresa } from '../tipos'
import { chamadaDeOrdem, comPremissa } from './chamadas'
import { ATE_A_EMPRESA } from './empresas'
import { marcaDeOrdem } from './ordem'
import { perguntaAberta } from './premissas'
import { tem, tirar } from '../texto/clausulas'
import { MARCA_ANTES, MARCA_DEPOIS } from '../vocabulario/empregos'
import { CONVERSA, LIGACAO, NEGACAO } from '../vocabulario/ligacao'
import { emPalavras } from '../texto/listas'

/** Afirmação curta sobre a ordem: tirados os nomes, a marca e as palavras de ligação, não sobra nada. A lista é do que
 * pode; "ele não ...", "antes de sair de ..." e pergunta aberta ficam de fora, porque nelas o "Não" poderia errar. */
export const AFIRMA = emPalavras(
  'emprego empregos trabalho empresa experiencia trabalhou trabalhava trabalha foi era e estava esta esteve passou veio entrou atuou atuava estagiou primeiro primeira ultimo ultima atual dele direto logo mais recente antigo antiga'
)

export function afirmaOrdem(c: Clausula, empresas: Empresa[]): boolean {
  if (perguntaAberta(c) || tem(c, NEGACAO.concat(['sair', 'saiu', 'deixar', 'deixou']))) return false
  const nomes = empresas.flatMap((e) => e.chaves.join(' ').split(' ').concat(e.compacto))
  const resto = tirar(c.palavras, nomes.concat(AFIRMA, ATE_A_EMPRESA, LIGACAO, CONVERSA, MARCA_ANTES, MARCA_DEPOIS))
  return !resto.some((p) => !empresas.some((e) => e.compacto.includes(p.n)))
}

/** "o primeiro emprego foi na <empresa>, certo?", "a <empresa> é o emprego atual?" */
export function lerPremissaDePonta(c: Clausula, empresas: Empresa[], tecnologias: string[]): ChamadaInterna[] | null {
  if (empresas.length !== 1 || tecnologias.length || marcaDeOrdem(c) >= 0 || !afirmaOrdem(c, empresas)) return null
  if (!c.palavras.some((p) => ['foi', 'era', 'é'].includes(p.bruta) || (p.bruta === 'e' && !p.virgula))) return null
  const nome = '(emprego|trabalho|empresa|experiencia)'
  const ponta = new RegExp(`(^| )primeir[oa] ${nome}( |$)|${nome} mais antig[oa]`).test(c.frase)
    ? 'primeira'
    : new RegExp(`(^| )(ultim[oa]|atual) ${nome}( |$)|${nome} (atual|mais recente)( |$)`).test(c.frase)
      ? 'mais_recente'
      : ''
  return ponta ? [comPremissa(chamadaDeOrdem(ponta), empresas[0])] : null
}
