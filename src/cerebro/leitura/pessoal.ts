import type { ChamadaInterna, Clausula } from '../tipos'
import type { AssuntoPessoal } from '../catalogo/pessoal'
import { tem } from '../texto/clausulas'
import { CASAMENTO, DETALHE_PESSOAL, FILHOS, PETS } from '../vocabulario/pessoal'
import { chamada } from './chamadas'
import { assuntoSemDados } from './semDados'

/** "ele é pai?", e não "quem é o pai dele?". */
const E_PAI = /(^| )(e|ja e|virou) pai( de .+)?$/
/** A dele, e não a "clínica da família" do currículo. */
const FAMILIA = /(^| )(tem|sua) familia( |$)|familia (dele|do marcos)$|vida pessoal/

function assuntosPessoais(c: Clausula): AssuntoPessoal[] {
  const familia = FAMILIA.test(c.frase)
  const assuntos: AssuntoPessoal[] = []
  if (familia || tem(c, CASAMENTO)) assuntos.push('estado_civil')
  if (familia || tem(c, FILHOS) || E_PAI.test(c.frase)) assuntos.push('filhos')
  if (tem(c, PETS)) assuntos.push('pets')
  return assuntos
}

/** Casamento, filhos e animais. null: a pergunta não é disso. */
export function lerPessoal(c: Clausula): ChamadaInterna[] | null {
  const assuntos = assuntosPessoais(c)
  if (!assuntos.length) return null
  return [chamada('consultar_pessoal', tem(c, DETALHE_PESSOAL) ? { assuntos, detalhe: true } : { assuntos })]
}

/** Fala da vida do Marcos, haja ou não o dado: não é sobre peça, tecnologia nem emprego. */
export function ehPessoal(c: Clausula): boolean {
  return assuntosPessoais(c).length > 0 || assuntoSemDados(c) !== null
}
