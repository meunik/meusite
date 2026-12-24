import type { ItemDaTela } from './naTela'

/** A Biblioteca de Apps junta por assunto. Aplicação que não está aqui vai para o último grupo. */
const GRUPOS: readonly { nome: string; ids: readonly string[] }[] = [
  { nome: 'Sobre mim', ids: ['curriculo', 'impressao', 'fotos', 'setup'] },
  { nome: 'Desenvolvimento', ids: ['marcos-code', 'vscode', 'projetos'] },
  { nome: 'Redes', ids: ['rede-email', 'rede-linkedin', 'rede-instagram', 'rede-github'] }
]
const RESTO = 'Utilitários'

export function agrupar(itens: readonly ItemDaTela[]): { nome: string; itens: ItemDaTela[] }[] {
  const nomeDoGrupo = (id: string) => GRUPOS.find(({ ids }) => ids.includes(id))?.nome ?? RESTO
  return [...GRUPOS.map(({ nome }) => nome), RESTO]
    .map((nome) => ({ nome, itens: itens.filter(({ id }) => nomeDoGrupo(id) === nome) }))
    .filter((grupo) => grupo.itens.length)
}
