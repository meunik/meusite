import type { Leitor } from './frase'
import { nomeCurto } from '../conhecimento/empresas'
import { CV } from '../conhecimento/dados'
import { cargoDe } from '../conhecimento/nomes'
import { chamada } from '../leitura/chamadas'
import { empresasCitadas } from '../leitura/empresas'
import { ausente, casaTudo, palavrasDe } from '../texto/presenca'

const DIZ_CARGO = /^(?:ele )?(?:ja )?(?:era|foi|(?:atuou|atuava|trabalhou|trabalhava) como) (?:o |um )?(.+?)(?: (?:ne|certo|correto|mesmo))?$/

/** "ele era <cargo>?", sem dizer em qual emprego: os cargos que casam com o que foi dito, cada um com o seu emprego. */
export const lerCargo: Leitor = (c) => {
  const dito = c.frase.match(DIZ_CARGO)?.[1]
  if (!dito || dito.split(' ').length > 6 || empresasCitadas(c).length) return null
  // "desenvolvedor" vale para todos os empregos que têm a palavra, e não só para o que tem só ela
  const inteiros = CV.experiencia.filter((e) => palavrasDe(dito).length && casaTudo(dito, cargoDe(e)))
  const empregos = inteiros.length ? inteiros : CV.experiencia.filter((e) => !ausente(dito, [cargoDe(e)]))
  return empregos.length ? [chamada('consultar_curriculo', { topico: 'cargo', empresas: empregos.map(nomeCurto) })] : null
}
