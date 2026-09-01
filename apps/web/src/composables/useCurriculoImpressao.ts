import type { Curriculo } from '@/types/dominio'

export interface LayoutImpressao {
  id: string
  nome: string
  descricao: string
}

/** As 6 opções de layout de impressão. A primeira é o padrão (igual ao PDF). */
export const LAYOUTS_IMPRESSAO: LayoutImpressao[] = [
  {
    id: 'classico',
    nome: 'Clássico',
    descricao: 'Uma coluna, tipografia sóbria, compatível com ATS. Igual ao seu PDF.',
  },
  {
    id: 'compacto',
    nome: 'Compacto',
    descricao: 'Uma coluna com espaçamento reduzido — cabe mais em uma página.',
  },
  {
    id: 'duas-colunas',
    nome: 'Duas colunas',
    descricao: 'Barra lateral com contato, habilidades, formação e idiomas.',
  },
  {
    id: 'timeline',
    nome: 'Linha do tempo',
    descricao: 'Experiência em linha do tempo vertical com marcadores.',
  },
  {
    id: 'moderno',
    nome: 'Moderno',
    descricao: 'Cabeçalho com faixa de cor e títulos de seção destacados.',
  },
  {
    id: 'minimalista',
    nome: 'Minimalista',
    descricao: 'Serifado, bastante respiro e fios finos.',
  },
]

export const LAYOUT_PADRAO = LAYOUTS_IMPRESSAO[0].id

/** Helpers de formatação usados pelos componentes de layout. */
export function formatarCurriculo(dados: Curriculo | null | undefined) {
  const ip = dados?.informacoesPessoais
  const nomeCompleto = [ip?.nome, ip?.sobreNome].filter(Boolean).join(' ')

  const contato = [
    ip?.localizacao,
    ip?.telefone,
    ip?.email,
  ].filter(Boolean)

  const web = (dados?.links || [])
    .filter((l) => l?.url && !/^(mailto:|tel:)/i.test(l.url))
    .map((l) => l.titulo || l.url)

  return { nomeCompleto, cargo: ip?.cargo || '', resumo: ip?.resumo || '', contato, web }
}

/** Markdown inline mínimo (negrito e itálico) para o texto do currículo. Escapa HTML. */
export function mdInline(texto: string | undefined | null): string {
  if (!texto) return ''
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>')
}

