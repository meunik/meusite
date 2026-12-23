import type { ChamadaInterna, ContextoCompleto, Empresa, Leitura } from '../tipos'
import { podeNegar } from './negar'
import { LIMITE_CHAMADAS, LIMITE_TEXTO, pedeOrdem, semPremissa } from '../leitura/chamadas'
import { empresasCitadas } from '../leitura/empresas'
import { lerMensagem, separarClausulas } from '../leitura/mensagem'
import { aparelhosCitados } from '../leitura/setup/citados'
import { pedeDeAparelhoAlheio } from '../leitura/setup/dono'
import { unicos } from '../texto/listas'
import { normalizar } from '../texto/normalizar'

/** Lê a pergunta original com as regras daqui, seja quem for que escolheu as chamadas. null quando não há pergunta. */
export function lerOriginal(contexto: ContextoCompleto): Leitura | null {
  const pergunta = contexto.pergunta
  if (!pergunta || pergunta.charAt(0) === '/') return null
  const clausulas = separarClausulas(pergunta.slice(0, LIMITE_TEXTO))
  const pedidas = lerMensagem(clausulas, contexto)
  const leitura: Leitura = {
    inteira: pergunta.length <= LIMITE_TEXTO, // o que passou do limite não foi lido: não dá para confirmar
    clausulas,
    palavras: clausulas.flatMap((c) => c.palavras),
    termos: pedidas.filter((ch) => ch.ferramenta === 'verificar_habilidade').map((ch) => ch.parametros),
    empresas: empresasDasChamadas(pedidas),
    ordem: pedidas.filter(pedeOrdem),
    lugares: pedidas.filter((ch) => ch.ferramenta === 'consultar_curriculo' && !pedeOrdem(ch)),
    setup: pedidas.slice(0, LIMITE_CHAMADAS).filter((ch) => ch.ferramenta === 'consultar_setup'),
    aparelhos: unicos(clausulas.flatMap(aparelhosCitados)).map((r) => r.nome),
    aparelhoAlheio: clausulas.some(pedeDeAparelhoAlheio),
    pedidas: pedidas.length
  }
  if (!podeNegar(leitura, pedidas)) leitura.ordem = leitura.ordem.map(semPremissa)
  return leitura
}

/** Empresas citadas junto das habilidades: null sem empresa na conversa, [] quando a citada não está no currículo. */
export function empresasDasChamadas(chamadas: ChamadaInterna[]): Empresa[] | null {
  const nomes = chamadas
    .filter((ch) => ch.ferramenta === 'consultar_curriculo' && ch.parametros.empresa && !pedeOrdem(ch))
    .map((ch) => normalizar(ch.parametros.empresa))
  if (!nomes.length) return null
  return unicos(nomes.flatMap((n) => empresasCitadas({ frase: n })))
}
