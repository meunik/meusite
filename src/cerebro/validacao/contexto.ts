import type { ContextoCompleto } from '../tipos'
import type { ContextoDoChat } from '@/tipos/cerebro'
import { memoriaVazia } from '../conversa/memoria'
import { TITULOS } from '../vocabulario/aplicacoes'

const APPS_PADRAO = Object.keys(TITULOS)

const TEMAS_PADRAO = [
  { id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' },
  { id: 'light', nome: 'Light', tipo: 'claro' }
]

const FUNDOS_PADRAO = [
  { id: 'solido', nome: 'Sólido', vidro: false },
  { id: 'liquidGlass', nome: 'Liquid Glass', vidro: true }
]

function listaOu<T>(valor: T[] | null | undefined, padrao: T[]): T[] {
  return Array.isArray(valor) && valor.length ? valor.filter(Boolean) : padrao
}

export function completarContexto(contexto?: ContextoDoChat | null): ContextoCompleto {
  const c = contexto && typeof contexto === 'object' ? contexto : {}
  const repos = c.repositorios
  return {
    janelas: listaOu(c.janelas, []),
    tema: typeof c.tema === 'string' ? c.tema : TEMAS_PADRAO[0].id,
    temas: listaOu(c.temas, TEMAS_PADRAO)
      .filter((t) => t.id)
      .map((t) => ({ id: String(t.id), nome: String(t.nome || t.id), tipo: t.tipo })),
    fundo: typeof c.fundo === 'string' ? c.fundo : FUNDOS_PADRAO[0].id,
    fundos: listaOu(c.fundos, FUNDOS_PADRAO)
      .filter((f) => f.id)
      .map((f) => ({ id: String(f.id), nome: String(f.nome || f.id), vidro: Boolean(f.vidro) })),
    apps: listaOu(c.apps, APPS_PADRAO),
    repositorios: { estado: repos?.estado || 'nao-carregado', itens: listaOu(repos?.itens, []), erro: repos?.erro || null },
    arquivos: c.arquivos ?? { estado: 'erro', agora: 0, itens: [], textos: {} },
    pergunta: typeof c.pergunta === 'string' ? c.pergunta.trim() : '',
    memoria: c.memoria ?? memoriaVazia()
  }
}
