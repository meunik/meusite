import type { Chamada, Familia } from '@/tipos/cerebro'
import type { Lembrada, MemoriaInterna, Nivel } from './memoria'
import { nomesDaFamilia } from '../conhecimento/familias'
import { validar } from '../validacao/validar'
import { FAMILIAS_DE_ASSUNTO, memoriaVazia } from './memoria'

const TURNOS_LEMBRADOS = 12
const PAUSA_QUE_ESQUECE = 30 * 60 * 1000
const NIVEIS: Nivel[] = ['descricao', 'resultados', 'tecnologias']

type Objeto = Record<string, unknown>
const ehObjeto = (valor: unknown): valor is Objeto => !!valor && typeof valor === 'object' && !Array.isArray(valor)
const numero = (valor: unknown): number => (typeof valor === 'number' && Number.isFinite(valor) ? valor : 0)
const familiaDe = (valor: unknown): Familia | null => FAMILIAS_DE_ASSUNTO.find((f) => f === valor) ?? null

function textos(valor: unknown): string[] {
  return Array.isArray(valor) ? valor.filter((v) => typeof v === 'string') : []
}

function chamadaValida(valor: unknown): Chamada | null {
  const { ferramenta, parametros } = validar(valor)
  return ferramenta === 'nao_entendi' ? null : { ferramenta, parametros: { ...parametros } }
}

/** Só volta para a conversa nome que existe nos dados. O de tema vem da página, e quem o confere é o `executar`. */
function nomes(familia: Familia, valor: unknown): string[] {
  const lista = textos(valor)
  if (familia === 'tema') return lista.map((nome) => nome.slice(0, 40)).slice(0, 2)
  const conhecidos = nomesDaFamilia(familia)
  return lista.filter((nome) => conhecidos.includes(nome))
}

function lembranca(familia: Familia, valor: unknown, turno: number): Lembrada | null {
  if (!ehObjeto(valor)) return null
  const chamada = chamadaValida(valor.chamada)
  const daLembranca = numero(valor.turno)
  if (!chamada || daLembranca > turno || turno - daLembranca >= TURNOS_LEMBRADOS) return null
  return {
    entidades: nomes(familia, valor.entidades),
    mostrado: nomes(familia, valor.mostrado),
    chamada,
    turno: daLembranca,
    dito: NIVEIS.filter((nivel) => textos(valor.dito).includes(nivel))
  }
}

/** A memória que chegou de fora, conferida: sem o que venceu, sem o que veio quebrado e sem nome estranho aos dados. */
export function memoriaViva(valor: unknown, agora: number): MemoriaInterna {
  const memoria = memoriaVazia()
  if (!ehObjeto(valor)) return memoria
  const em = numero(valor.em)
  if (em && agora - em > PAUSA_QUE_ESQUECE) return memoria
  memoria.turno = numero(valor.turno)
  memoria.em = em
  const recebidas = ehObjeto(valor.porFamilia) ? valor.porFamilia : {}
  for (const familia of FAMILIAS_DE_ASSUNTO) {
    const lembrada = lembranca(familia, recebidas[familia], memoria.turno)
    if (lembrada) memoria.porFamilia[familia] = lembrada
  }
  const foco = familiaDe(valor.foco)
  memoria.foco = foco && memoria.porFamilia[foco] ? foco : null
  memoria.opcoes = familiaDe(valor.opcoes)
  memoria.ultima = valor.ultima ? chamadaValida(valor.ultima) : null
  return memoria
}
