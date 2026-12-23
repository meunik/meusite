import type { ChamadaInterna, EstadoDaExecucao } from './tipos'
import type { Bloco, ContextoDoChat, Resposta } from '@/tipos/cerebro'
import { corrigirOrdem } from './conferencia/ordem'
import { empresasDasChamadas, lerOriginal } from './conferencia/original'
import { desmentir } from './conferencia/premissas'
import { corrigirSetup } from './conferencia/setup'
import { EXECUTORES } from './executores'
import { texto } from './fala/blocos'
import { LIMITE_CHAMADAS, chamada, pedeOrdem } from './leitura/chamadas'
import { juntarImpressoes } from './leitura/folha'
import { unicos } from './texto/listas'
import { completarContexto } from './validacao/contexto'
import { validar } from './validacao/validar'

/** O chat executa de novo as chamadas de uma resposta quando a lista do GitHub chega, sem repetir a pergunta:
 * a lista de chamadas devolvida lembra de qual pergunta saiu. */
const PERGUNTA_DAS_CHAMADAS = new WeakMap<object, string>()

/** O desmentido já traz o dado certo: "não tenho essa informação" e o mesmo dado de novo não cabem depois dele. */
function jaRespondida({ ferramenta, parametros }: ChamadaInterna): boolean {
  return ferramenta === 'sem_informacao' || (ferramenta === 'consultar_curriculo' && ['cargo', 'periodo'].includes(parametros.topico ?? ''))
}

export function executar(chamadas: readonly unknown[], contextoBruto?: ContextoDoChat | null): Resposta {
  const contexto = completarContexto(contextoBruto)
  const recebidas = Array.isArray(chamadas) && chamadas.length ? chamadas : [chamada('nao_entendi')]
  contexto.pergunta = contexto.pergunta || PERGUNTA_DAS_CHAMADAS.get(recebidas) || ''
  const leitura = lerOriginal(contexto)
  const validas = juntarImpressoes(corrigirOrdem(corrigirSetup(recebidas.slice(0, LIMITE_CHAMADAS).map(validar), leitura), leitura))
  const empresas = leitura?.empresas || empresasDasChamadas(validas)
  const estado: EstadoDaExecucao = {
    janelas: contexto.janelas.map((j) => ({ app: j.app, titulo: j.titulo, estado: j.estado, ativa: !!j.ativa })),
    leitura,
    empresas,
    dito: []
  }
  const resposta: Resposta = { fala: [], acoes: [], sugestoes: [], chamadas: validas, memoria: contexto.memoria }
  PERGUNTA_DAS_CHAMADAS.set(validas, contexto.pergunta)
  const desmentido = desmentir(contexto.pergunta, leitura)
  let comEmpresa: Bloco[] = [] // "X na empresa Y?" responde antes de mostrar a experiência
  validas.forEach((ch) => {
    estado.dito = resposta.fala
    const r = EXECUTORES[ch.ferramenta](ch.parametros, contexto, estado)
    if (ch.ferramenta === 'verificar_habilidade' && empresas && empresas.length) {
      comEmpresa = comEmpresa.concat(r.fala)
      r.fala = []
    }
    if (desmentido && jaRespondida(ch)) return
    r.fala = r.fala.filter((bloco) => {
      // duas perguntas sem resposta não repetem o parágrafo
      return pedeOrdem(ch) || !resposta.fala.some((dito) => JSON.stringify(dito) === JSON.stringify(bloco))
    })
    resposta.fala = resposta.fala.concat(r.fala)
    resposta.acoes = resposta.acoes.concat((r.acoes || []).filter((acao) => acao !== null))
    resposta.sugestoes = resposta.sugestoes.concat(r.sugestoes || [])
  })
  resposta.fala = [...(desmentido ? [desmentido] : []), ...comEmpresa, ...resposta.fala]
  // o que ficou de fora não some em silêncio
  if (validas.length === LIMITE_CHAMADAS && (leitura?.pedidas ?? 0) > LIMITE_CHAMADAS)
    resposta.fala.push(texto(`Respondi só parte: atendo até ${LIMITE_CHAMADAS} assuntos por mensagem. Pergunte o resto em outra.`))
  resposta.sugestoes = unicos(resposta.sugestoes).slice(0, 4)
  return resposta
}
