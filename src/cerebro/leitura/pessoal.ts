import type { ChamadaInterna, Clausula } from '../tipos'
import type { AssuntoPessoal } from '../catalogo/pessoal'
import { tem } from '../texto/clausulas'
import { CASAMENTO, DETALHE_PESSOAL, DO_GATO, FILHOS, GATO, NOME_PESSOAL, PETS } from '../vocabulario/pessoal'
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
  if (tem(c, PETS) || (tem(c, GATO) && tem(c, DO_GATO))) assuntos.push('pets')
  return assuntos
}

/** "como se chama" tem resposta; "como ela é", não. */
const pedeDetalhe = (c: Clausula) => tem(c, DETALHE_PESSOAL) || (tem(c, ['como']) && !tem(c, NOME_PESSOAL))

/** Casamento, filhos e animais. null: a pergunta não é disso. */
export function lerPessoal(c: Clausula): ChamadaInterna[] | null {
  const assuntos = assuntosPessoais(c)
  if (!assuntos.length) return null
  return [chamada('consultar_pessoal', pedeDetalhe(c) ? { assuntos, detalhe: true } : { assuntos })]
}

/** Fala da vida do Marcos, haja ou não o dado: não é sobre peça, tecnologia nem emprego. */
export function ehPessoal(c: Clausula): boolean {
  return assuntosPessoais(c).length > 0 || assuntoSemDados(c) !== null
}
