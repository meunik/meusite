import type { Regra } from './continuacao'
import { interpretar } from '../interpretar'
import { buscaNoTexto } from '../situacoes/nomeDosDados'
import { em } from '../texto/porExtenso'
import { resolvida } from './continuacao'
import { emFoco } from './memoria'

const SEM_RESPOSTA = ['nao_entendi', 'sem_informacao', 'buscar_no_texto']

/** "quantos sistemas?", "o que ele coordenou?", depois de um emprego: se mais nada responde, o texto daquele emprego. */
export const noTexto: Regra = ({ c, memoria, texto }) => {
  const empregos = emFoco(memoria, 'emprego')?.entidades ?? []
  if (!empregos.length || !interpretar(texto).every((ch) => SEM_RESPOSTA.includes(ch.ferramenta))) return null
  const busca = buscaNoTexto(c, empregos)
  return busca && resolvida(`${busca.parametros.procurado} ${em(empregos[0])}?`, busca)
}
