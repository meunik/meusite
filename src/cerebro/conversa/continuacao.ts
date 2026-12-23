import type { SobreO } from '../catalogo/conversa'
import type { ChamadaInterna, Clausula, ContextoCompleto, Palavra } from '../tipos'
import type { MemoriaInterna } from './memoria'
import { aparelhosCitados, categoriasCitadas, citaPC, registrosCitados } from '../leitura/setup/citados'
import { empresasCitadas } from '../leitura/empresas'
import { tecnologiasCitadas } from '../leitura/tecnologias'
import { clausula } from '../texto/clausulas'
import { lerVisitante } from '../texto/correcao'
import { emPalavras } from '../texto/listas'

/** Se a mensagem depende da anterior, e o que ela quer dizer por extenso. */
export type Continuacao =
  | { tipo: 'nenhuma' }
  /** `pergunta` completa, só com nomes de DADOS; é ela que o `executar` confere. `chamadas`, se já souber quais. */
  | { tipo: 'resolvida'; pergunta: string; chamadas?: ChamadaInterna[] }
  | { tipo: 'sem-antecedente'; sobre: SobreO; topico?: string }

/** Uma frase do visitante, pronta para comparar com o que se lembra. */
export interface Frase {
  /** Como foi escrita. */
  texto: string
  /** Sem a abertura ("legal, e ...") nem o fecho ("..., né?"). */
  c: Clausula
  memoria: MemoriaInterna
  contexto: ContextoCompleto
}
export type Regra = (f: Frase) => Continuacao | null

const ABERTURA = emPalavras('e mas ah ata entendi legal ok okay hum hm certo beleza show massa nossa opa oi entao agora bom sim top bacana interessante tipo ai uau')
const FECHO = emPalavras('ne certo entao mesmo hein tambem pfv pf please ai')

function aparar(palavras: Palavra[]): Palavra[] {
  let inicio = 0
  let fim = palavras.length
  // "é" não é a emenda "e"
  while (inicio < fim && ABERTURA.includes(palavras[inicio].n) && palavras[inicio].bruta !== 'é') inicio++
  while (fim > inicio && FECHO.includes(palavras[fim - 1].n)) fim--
  return palavras.slice(inicio, fim)
}

export function lerFrase(texto: string, memoria: MemoriaInterna, contexto: ContextoCompleto): Frase {
  return { texto, c: clausula(aparar(lerVisitante(texto))), memoria, contexto }
}

/** Começou com "e ...": a frase continua a anterior. */
export function emenda({ texto }: Frase): boolean {
  return /^\s*(mas\s+)?e\s/i.test(texto)
}

/** Assunto dito com todas as letras: ganha sempre do que se lembra. */
export function temAssunto(c: Clausula): boolean {
  return empresasCitadas(c).length > 0 || tecnologiasCitadas(c).length > 0 || citaSetup(c)
}

export function citaSetup(c: Clausula): boolean {
  return aparelhosCitados(c).length > 0 || categoriasCitadas(c).length > 0 || citaPC(c) || registrosCitados(c, []).length > 0
}

export function resolvida(pergunta: string, ...chamadas: ChamadaInterna[]): Continuacao {
  return chamadas.length ? { tipo: 'resolvida', pergunta, chamadas } : { tipo: 'resolvida', pergunta }
}

export function semAntecedente(sobre: SobreO, topico?: string | null): Continuacao {
  return topico ? { tipo: 'sem-antecedente', sobre, topico } : { tipo: 'sem-antecedente', sobre }
}
