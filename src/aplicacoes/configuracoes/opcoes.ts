import { fundos } from '@/sistema/fundos'
import { papeis } from '@/sistema/papeis'
import { detectarPele, lerSinaisDoNavegador, peles } from '@/sistema/peles'
import { temas } from '@/sistema/temas'
import type { Opcao } from '@/tipos/opcoes'
import type { DefinicaoDePele, IdFundo, IdPapel, IdTema, Pele, PreferenciaDePele } from '@/tipos/sistema'

export const ABAS = ['tema', 'fundo', 'papel', 'sistema'] as const
export type Aba = (typeof ABAS)[number]

/** A aba vem do endereço ou do chat: só vale o que está na lista (`__proto__` não está). */
export function ehAba(valor: unknown): valor is Aba {
  return ABAS.some((aba) => aba === valor)
}

export const opcoesDeTema: Opcao<IdTema>[] = temas.map(({ id, nome, tipo }) => ({
  id, titulo: nome, descricao: tipo === 'claro' ? 'Claro' : 'Escuro'
}))

export const opcoesDeFundo: Opcao<IdFundo>[] = fundos.map(({ id, nome, resumo }) => ({ id, titulo: nome, descricao: resumo }))

export const opcoesDePapel: Opcao<IdPapel>[] = papeis.map(({ id, nome }) => ({ id, titulo: nome }))

const RESUMOS: Record<Pele, string> = {
  windows: 'Barra embaixo, de ponta a ponta',
  macos: 'Barra no topo e dock solta',
  linux: 'Barra no topo e lançador ao lado'
}

const reconhecida = peles[detectarPele(lerSinaisDoNavegador())]

export const opcoesDeSistema: Opcao<PreferenciaDePele>[] = [
  { id: 'auto', titulo: 'Automático', descricao: `Reconhecido: ${reconhecida.nome}` },
  ...Object.values(peles).map(({ id, nome }) => ({ id, titulo: nome, descricao: RESUMOS[id] }))
]

export function peleDaOpcao(id: PreferenciaDePele): DefinicaoDePele {
  return id === 'auto' ? reconhecida : peles[id]
}
