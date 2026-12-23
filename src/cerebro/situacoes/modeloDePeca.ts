import type { Leitor } from './frase'
import { pedirSetup } from '../leitura/chamadas'
import { categoriasCitadas } from '../leitura/setup/citados'

const DE_CPU = /^(ele )?(tem|usa|roda|comprou) (um |com )?(core )?i[3579]( \d{4,5}[a-z]*)?( (ne|certo|correto|mesmo))?$/
const DE_GPU = /^(ele )?(tem|usa|roda|comprou) (uma |com )?(\S+ )?rx( \d{4}( ?xt)?)?( (ne|certo|correto|mesmo))?$/

/** "ele tem um i7?": o modelo, sem o nome da peça, já diz qual peça é. */
export const lerModeloDePeca: Leitor = (c) => {
  if (categoriasCitadas(c).length) return null
  if (DE_CPU.test(c.frase)) return [pedirSetup(['cpu'], [], [])]
  return DE_GPU.test(c.frase) ? [pedirSetup(['gpu'], [], [])] : null
}
