import { DADOS } from '@/dados'
import { idDaAplicacao } from '../conhecimento/aplicacoes'

/** Todo app que o chat pode abrir. */
export const APPS = [
  'marcos-code',
  'vscode',
  'curriculo',
  'impressao',
  'setup',
  'fotos',
  'projetos',
  ...DADOS.aplicacoes.map(idDaAplicacao),
  'configuracoes'
]
