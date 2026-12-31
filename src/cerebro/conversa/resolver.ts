import type { ContextoDoChat, Memoria } from '@/tipos/cerebro'
import type { ChamadaInterna, ContextoCompleto } from '../tipos'
import type { Continuacao, Regra } from './continuacao'
import type { MemoriaInterna } from './memoria'
import { interpretar } from '../interpretar'
import { LIMITE_TEXTO } from '../leitura/chamadas'
import { completarContexto } from '../validacao/contexto'
import { aparelho } from './aparelho'
import { lerFrase } from './continuacao'
import { elipse } from './elipse'
import { aceitarImpressao } from './folha'
import { formacao } from './formacao'
import { lembrar } from './lembrar'
import { link } from './link'
import { lugar } from './lugar'
import { mais } from './mais'
import { noTexto } from './noTexto'
import { ordem } from './ordem'
import { pedidos } from './pedidos'
import { pessoal } from './pessoal'
import { posicao } from './posicao'
import { memoriaViva } from './reviver'
import { tecnologia } from './tecnologia'
import { uso } from './uso'
import { valor } from './valor'

export type { Continuacao } from './continuacao'

/** A primeira que reconhecer a frase responde. Cada uma trata um tipo de marca de continuação. */
const REGRAS: Regra[] = [link, pedidos, pessoal, mais, formacao, uso, posicao, ordem, lugar, tecnologia, valor, aparelho, elipse, noTexto]
/** Dentro da mesma mensagem, o setup, a tecnologia e a folha já se leem juntos em `leitura/`: aqui só o que falta lá. */
const REGRAS_NA_MENSAGEM: Regra[] = [posicao, ordem, lugar]
const NENHUMA: Continuacao = { tipo: 'nenhuma' }

const pedeAlgo = ({ ferramenta }: ChamadaInterna) => !['nao_entendi', 'saudar', 'agradecer'].includes(ferramenta)

function resolverFrase(texto: string, memoria: MemoriaInterna, contexto: ContextoCompleto, regras = REGRAS): Continuacao {
  const frase = lerFrase(texto, memoria, contexto)
  const aceita = aceitarImpressao(frase)
  if (aceita) return aceita
  if (!frase.c.palavras.length) return NENHUMA
  for (const regra of regras) {
    const achada = regra(frase)
    if (achada) return achada
  }
  return NENHUMA
}

/** "voltando no emprego, quando ele saiu de lá?": a primeira parte só diz de que assunto se volta a falar. */
function retomar(texto: string, memoria: MemoriaInterna): { texto: string; memoria: MemoriaInterna } {
  const volta = texto.match(/^\s*(?:mas\s+|e\s+|agora\s+)?voltando\s+(?:ao?|n[oa]|pr[oa]|para [oa]|sobre [oa])\s+([^,]+),\s*(.+)$/i)
  if (!volta) return { texto, memoria }
  const foco = /emprego|trabalho|empresa/i.test(volta[1]) ? 'emprego' : /setup|pc|computador/i.test(volta[1]) ? 'setup' : null
  return foco && memoria.porFamilia[foco] ? { texto: volta[2], memoria: { ...memoria, foco } } : { texto, memoria }
}

/** Várias frases na mesma mensagem: cada uma se resolve com o que se lembra e com o que as anteriores perguntaram. */
function resolverVarias(frases: string[], memoria: MemoriaInterna, doChat?: ContextoDoChat | null): Continuacao {
  const contexto = completarContexto(doChat)
  let corrente = memoria
  let regras = REGRAS
  const lidas = frases.map((texto) => {
    const achada = resolverFrase(texto, corrente, contexto, regras)
    const pergunta = achada.tipo === 'resolvida' ? achada.pergunta : texto
    const chamadas = (achada.tipo === 'resolvida' && achada.chamadas) || interpretar(pergunta, doChat)
    if (achada.tipo !== 'resolvida' && chamadas.some(pedeAlgo)) regras = REGRAS_NA_MENSAGEM
    corrente = lembrar(corrente, chamadas, corrente.em)
    return { pergunta, achada, chamadas }
  })
  if (!lidas.some(({ achada }) => achada.tipo === 'resolvida')) return NENHUMA
  const pergunta = lidas.map((l) => l.pergunta.replace(/[\s?.!]*$/, '?')).join(' ')
  const prontas = lidas.some(({ achada }) => achada.tipo === 'resolvida' && achada.chamadas)
  if (!prontas) return { tipo: 'resolvida', pergunta }
  const chamadas = lidas.flatMap((l): ChamadaInterna[] => l.chamadas)
  return { tipo: 'resolvida', pergunta, chamadas: chamadas.filter(pedeAlgo) }
}

export function resolver(texto: string, memoriaRecebida: Memoria, contextoDoChat?: ContextoDoChat | null): Continuacao {
  if (texto.length > LIMITE_TEXTO) return NENHUMA
  const retomada = retomar(texto, memoriaViva(memoriaRecebida, contextoDoChat?.agora ?? Date.now()))
  const frases = retomada.texto.split(/[?!;\n]+|\.(?=\s|$)/).filter((frase) => frase.trim())
  if (frases.length < 2) return resolverFrase(retomada.texto, retomada.memoria, completarContexto(contextoDoChat))
  return resolverVarias(frases, retomada.memoria, contextoDoChat)
}
