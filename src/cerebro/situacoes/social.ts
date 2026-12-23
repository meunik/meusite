import type { Clausula } from '../tipos'
import type { MomentoDaConversa } from '../catalogo/situacoes'
import { clausula, tem } from '../texto/clausulas'
import { emPalavras } from '../texto/listas'
import { chamada } from '../leitura/chamadas'
import { CUMPRIMENTO } from '../vocabulario/pedidos'
import { AGRADECE, COMENTA, DESPEDE, ENFEITA } from './palavras'
import { soTem } from './frase'

const RISADA = /^(k+|(k?a?ha)+h?|(he)+h?|(rs)+|(hua)+s?)$/

const PUXA_CONVERSA = emPalavras('fala iae eai')
const EM_CUMPRIMENTO = emPalavras('ai mano cara moco gente galera tudo bom bem com voce tarde noite dia boa beleza ne e esta como vai')

/** "boa tarde, tudo bom com você?", "fala mano": só cumprimenta. */
function soCumprimenta(c: Clausula): boolean {
  const abre = tem(c, CUMPRIMENTO) || (PUXA_CONVERSA.includes(c.palavras[0]?.n) && c.palavras.length > 1)
  return abre && soTem(c, [...CUMPRIMENTO, ...PUXA_CONVERSA, ...EM_CUMPRIMENTO])
}

/** Depois do "obrigado": "vc ajudou muito", "era isso que eu queria saber". */
const COMPLEMENTO = emPalavras(
  'ajudou ajudaram ajudar me muito bastante demais foi util uteis gentil atencioso esclareceu esclarecedor tirou duvida duvidas minha minhas todas toda com sua suas seus tempo paciencia queria precisava saber resolveu salvou bem aqui na no os as para pra'
)

function momentoDe(c: Clausula): MomentoDaConversa | null {
  if (tem(c, AGRADECE) && soTem(c, [...AGRADECE, ...DESPEDE, ...COMENTA, ...ENFEITA, ...COMPLEMENTO])) return 'agradecimento'
  if (!soTem(c, [...AGRADECE, ...DESPEDE, ...COMENTA, ...ENFEITA])) return null
  if (tem(c, DESPEDE)) return 'despedida'
  return tem(c, COMENTA) ? 'comentario' : null
}

/** "valeu", "tchau, obrigado", "kkk legal": a mensagem inteira é conversa. Com pergunta junto, quem responde é a pergunta. */
export function lerSocial(clausulas: Clausula[]) {
  const semRisada = clausulas.map((c) => clausula(c.palavras.map((p) => (RISADA.test(p.n) ? { ...p, n: 'rs' } : p))))
  const inteira = clausula(semRisada.flatMap((c) => c.palavras))
  const momento = momentoDe(inteira)
  if (!momento && soCumprimenta(inteira)) return [chamada('saudar')]
  return momento ? [chamada('agradecer', { momento })] : null
}
