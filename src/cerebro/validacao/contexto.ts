import type { ContextoCompleto } from '../tipos'
import type { ContextoDoChat } from '@/tipos/cerebro'
import { memoriaVazia } from '../conversa/memoria'
import { TITULOS } from '../vocabulario/aplicacoes'

const APPS_PADRAO = Object.keys(TITULOS)

const TEMAS_PADRAO = [
  { id: 'seilaColor', nome: 'SeilaColor', tipo: 'escuro' },
  { id: 'light', nome: 'Light', tipo: 'claro' }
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
    apps: listaOu(c.apps, APPS_PADRAO),
    repositorios: { estado: repos?.estado || 'nao-carregado', itens: listaOu(repos?.itens, []), erro: repos?.erro || null },
    pergunta: typeof c.pergunta === 'string' ? c.pergunta.trim() : '',
    memoria: c.memoria ?? memoriaVazia()
  }
}
