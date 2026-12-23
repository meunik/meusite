import { DADOS } from '@/dados'

/** Modelo e seções vêm do chat, do endereço da página ou dos cliques: só passa o que está em `DADOS`. */
export interface Escolha { layout: string; ocultar: string[] }

export function layoutValido(id: unknown): id is string {
  return DADOS.layoutsImpressao.some((layout) => layout.id === id)
}

/** Aceita lista ou "a,b" (é assim que chega pelo endereço). Id desconhecido cai fora; a ordem é a de `DADOS`. */
export function lerOcultar(valor: unknown): string[] {
  const pedidas = (Array.isArray(valor) ? valor : String(valor ?? '').split(',')).map((id) => String(id).trim())
  return DADOS.secoesCurriculo.map((secao) => secao.id).filter((id) => pedidas.includes(id))
}

/** "Moderno, sem Projetos" ou "Clássico, com todas as seções". */
export function descrever({ layout, ocultar }: Escolha): string {
  const nome = DADOS.layoutsImpressao.find((item) => item.id === layout)?.nome ?? layout
  const fora = DADOS.secoesCurriculo.filter((secao) => ocultar.includes(secao.id)).map((secao) => secao.nome)
  return nome + (fora.length ? `, sem ${fora.join(', ')}` : ', com todas as seções')
}
