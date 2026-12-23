import type { Executor } from '../tipos'
import { agradecer, appInexistente, explicarSite, listarModelos, semPreferencia } from '../situacoes/falaDaPagina'
import { consultarArea, consultarPeriodo, verificarNoEmprego } from '../situacoes/falaDeEmprego'

/** Quem monta a fala das ferramentas de `catalogo/situacoes.ts`. */
export const EXECUTORES_DE_SITUACOES: Record<string, Executor> = {
  consultar_periodo: consultarPeriodo,
  consultar_area: consultarArea,
  verificar_no_emprego: verificarNoEmprego,
  sem_preferencia: semPreferencia,
  explicar_site: explicarSite,
  listar_modelos: listarModelos,
  app_inexistente: appInexistente,
  agradecer
}
