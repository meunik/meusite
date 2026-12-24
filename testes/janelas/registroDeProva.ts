import type { DefinicaoApp } from '@/tipos/aplicacoes'

/** Registro de mentira, com a mesma cara de `@/sistema/registro`. Serve aos testes e à página de prova. */
const componente = () => import('./AplicacaoDeProva.vue')
const medidas = { largura: 860, altura: 560, larguraMinima: 420, alturaMinima: 300 }

export const aplicacoes: readonly DefinicaoApp[] = [
  { id: 'marcos-code', titulo: 'Marcos Code', icone: 'app:marcos-code', apelidos: ['chat', 'claude'], largura: 760, altura: 620, larguraMinima: 380, alturaMinima: 340 },
  { id: 'vscode', titulo: 'VSCode', icone: 'app:vscode', apelidos: ['editor'], largura: 1180, altura: 740, larguraMinima: 480, alturaMinima: 340 },
  { id: 'curriculo', titulo: 'Currículo', icone: 'app:curriculo', ...medidas, largura: 1200, altura: 980, ampla: true },
  { id: 'setup', titulo: 'Meu Setup', icone: 'app:setup', ...medidas },
  { id: 'fotos', titulo: 'Fotos', icone: 'app:fotos', ...medidas, largura: 900, altura: 620 },
  { id: 'aplicacoes', titulo: 'Aplicações', icone: 'app:aplicacoes', ...medidas, largura: 700 },
  { id: 'configuracoes', titulo: 'Configurações', icone: 'app:configuracoes', ...medidas, largura: 640, altura: 520 },
  { id: 'parte', titulo: 'Parte', naArea: false, icone: 'app:aplicacao', ...medidas, dentroDe: 'configuracoes' },
  { id: 'quebrada', titulo: 'Quebrada', icone: 'app:aplicacao', ...medidas },
  { id: 'ausente', titulo: 'Ausente', naArea: false, icone: 'app:aplicacao', ...medidas, componente: () => Promise.reject(new Error('pedaço que não baixou')) }
].map((app, ordem) => ({ componente, ordem, ...app }))

export function acharApp(idOuApelido: string): DefinicaoApp | null {
  return aplicacoes.find((app) => app.id === idOuApelido || app.apelidos?.includes(idOuApelido)) ?? null
}
