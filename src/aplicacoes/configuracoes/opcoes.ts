import { fundos } from '@/sistema/fundos'
import { papeis } from '@/sistema/papeis'
import { detectarPele, lerSinaisDoNavegador, peles } from '@/sistema/peles'
import { temas } from '@/sistema/temas'
import type { Opcao } from '@/tipos/opcoes'
import type { DefinicaoDePele, IdFundo, IdPapel, IdTema, Pele, PreferenciaDeFundo, PreferenciaDePele } from '@/tipos/sistema'

export const opcoesDeTema: Opcao<IdTema>[] = temas.map(({ id, nome, tipo }) => ({
  id, titulo: nome, descricao: tipo === 'claro' ? 'Claro' : 'Escuro'
}))

/** O primeiro deixa o fundo acompanhar o sistema em uso. */
export function opcoesDeFundo(pele: DefinicaoDePele): Opcao<PreferenciaDeFundo>[] {
  const doSistema = fundos.find(({ id }) => id === pele.fundo)?.nome
  return [
    { id: 'auto', titulo: 'Automático', descricao: `O do ${pele.nome}: ${doSistema}` },
    ...fundos.map(({ id, nome, resumo }) => ({ id, titulo: nome, descricao: resumo }))
  ]
}

export function fundoDaOpcao(id: PreferenciaDeFundo, pele: DefinicaoDePele): IdFundo {
  return id === 'auto' ? pele.fundo : id
}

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
