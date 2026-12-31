import assert from 'node:assert/strict'
import { vi } from 'vitest'
import * as cerebro from '@/cerebro'
import { FERRAMENTAS } from '@/cerebro/catalogo'
import type { Ordem, Parametros } from '@/cerebro/tipos'
import { DADOS } from '@/dados'
import type { Acao, Bloco, Chamada, ContextoDoChat, Resposta } from '@/tipos/cerebro'
import type { Experiencia } from '@/tipos/dominio'

/* O que os casos do esboço (esboco/testes/cerebro.test.mjs) usam em mais de um arquivo. Os valores esperados são os de lá. */

// as varreduras fazem milhares de perguntas em um caso só
vi.setConfig({ testTimeout: 120_000 })

type Pedido = { ferramenta: string; parametros: Parametros }
type Lidas = Omit<Resposta, 'chamadas'> & { chamadas: Pedido[] }

/** O cérebro com a entrada solta: os casos mandam, de propósito, texto, chamada e contexto quebrados. */
export const Cerebro = {
  responder: async (texto: unknown, contexto?: unknown) => (await cerebro.responder(texto, contexto as ContextoDoChat)) as Lidas,
  interpretar: (texto: unknown, contexto?: unknown) => cerebro.interpretar(texto, contexto as ContextoDoChat) as Pedido[],
  executar: (chamadas: unknown[], contexto?: unknown) => cerebro.executar(chamadas as Chamada[], contexto as ContextoDoChat) as Lidas,
  boasVindas: cerebro.boasVindas,
  comandos: cerebro.comandos,
  falaEmTexto: cerebro.falaEmTexto
}

/* ---------- Atalhos para escrever a chamada esperada ---------- */
export const c = (ferramenta: string, parametros: object = {}): Pedido => ({ ferramenta, parametros })
export const cv = (topico: string, empresa?: string) => c('consultar_curriculo', empresa ? { topico, empresa } : { topico })
export const hab = (termo: string) => c('verificar_habilidade', { termo })
export const setup = (...itens: string[]) => c('consultar_setup', { itens })
export const sem = (assunto: string) => c('sem_informacao', { assunto })
export const pessoal = (...assuntos: string[]) => c('consultar_pessoal', { assuntos })
export const app = (id: string, arquivo?: string) => c('abrir_app', arquivo ? { app: id, arquivo } : { app: id })
export const ordem = (qual: Ordem, empresa?: string) =>
  c('consultar_curriculo', empresa ? { topico: 'experiencia', ordem: qual, empresa } : { topico: 'experiencia', ordem: qual })
export const premissa = (qual: Ordem, dita: string, empresa?: string) =>
  c('consultar_curriculo', { ...ordem(qual, empresa).parametros, premissa: dita })

/* ---------- Ações ---------- */
export const semRotulo = (acoes: Acao[]) =>
  acoes.map(({ rotulo, ...resto }) => {
    assert.ok(rotulo, 'ação sem rótulo')
    return resto
  })
export const abrir = (id: string, args?: object) => (args ? { tipo: 'abrir', app: id, args } : { tipo: 'abrir', app: id })

/* ---------- Conversa ---------- */
export const falar = async (frase: unknown, contexto?: unknown) => {
  const r = await Cerebro.responder(frase, contexto)
  return { ...r, texto: Cerebro.falaEmTexto(r.fala) }
}
export const dizer = (chamadas: unknown[], contexto?: unknown) => Cerebro.falaEmTexto(Cerebro.executar(chamadas, contexto).fala)
export const semHtml = (r: { fala: Bloco[] }) => assert.doesNotMatch(JSON.stringify(r.fala), /<[a-z]/i, 'HTML na fala')
export const janelas = (...apps: string[]) => ({
  janelas: ['marcos-code', ...apps].map((id, i) => ({ id: `j${i}`, app: id, titulo: id, estado: 'normal', ativa: !i }))
})
/** O emprego respondido é o primeiro título da fala. */
export const respondido = (r: { fala: Bloco[] }) => r.fala.flatMap((b) => (b.tipo === 'titulo' ? [b.texto] : []))[0]
export const CONFIRMA = /(^|\n)(- )?(sim|exato|isso mesmo|correto|certo|claro|ele (sabe|usa|trabalha|tem|é))\b/i

/** Interpretador descuidado: acerta a ferramenta e esquece todo parâmetro opcional.
 *  Quem segura a confirmação e o dono do dado é o executar. */
export const semOpcionais = (chamadas: Pedido[]) =>
  chamadas.map(({ ferramenta, parametros }) => {
    const required = FERRAMENTAS.find((f) => f.nome === ferramenta)?.parametros.required ?? []
    return c(ferramenta, Object.fromEntries(Object.entries(parametros).filter(([k]) => required.includes(k))))
  })

/* ---------- Dados ---------- */
export const habilidades = DADOS.curriculo.habilidades.flatMap((cat) => cat.itens.map((i) => i.nome))
export const citadas = (frase: string) =>
  habilidades.filter((h) => ` ${frase.toLowerCase().replace(/[^a-z0-9. ]/g, ' ')} `.includes(` ${h.toLowerCase().replace(/\.js$/, '')}`))
export const DO_PC = '64GB|2x32GB|i7-13700F|RX 6750|ASUS|Kingston|KINGSTON|Seagate|931GB|ULTRAWIDE|AOC|Vengeance|K55|Harpoon'.split('|')
export const DO_MAC = ['MacBook', '8GB RAM', 'Apple Silicon']
/** Do mais novo para o mais antigo, conferido no caso "ordem vem das datas". */
export const EMP = DADOS.curriculo.experiencia
export const [ATUAL, VIVA, B2, OFICIO] = EMP
export const tituloDe = (e: Experiencia) => `${e.cargo} · ${e.empresa}`
export const SEM_REGISTRO = 'O currículo não registra emprego'

/* ---------- Tabelas de casos ---------- */
type Trechos = (string | RegExp)[]
/** [frase, tem de conter, não pode conter] */
export type CasoDeFala = [frase: string, contem: string[], naoContem?: string[]]
export type CasoDeChamada = [frase: string, chamadas: Pedido[]]
export type CasoDoRoteiro = [id: string, frase: string, chamadas: Pedido[], contem?: string[], naoContem?: Trechos, acoes?: object[]]
/** Só dá o tipo à lista escrita direto no `for`. */
export const casos = <T>(lista: T[]): T[] => lista
export type { Pedido }
