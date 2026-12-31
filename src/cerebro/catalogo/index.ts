import type { Ferramenta } from './esquema'
import { FERRAMENTAS_DE_APARENCIA } from './aparencia'
import { FERRAMENTAS_DE_APLICATIVOS } from './aplicativos'
import { FERRAMENTAS_DE_ARQUIVOS } from './arquivos'
import { FERRAMENTAS_DO_ASSISTENTE } from './assistente'
import { FERRAMENTAS_DE_CONSULTA } from './consultas'
import { FERRAMENTAS_DE_CONVERSA } from './conversa'
import { FERRAMENTAS_DE_IMPRESSAO } from './impressao'
import { FERRAMENTAS_DA_PAGINA } from './pagina'
import { FERRAMENTAS_PESSOAIS } from './pessoal'
import { FERRAMENTAS_DE_SETUP } from './setup'
import { FERRAMENTAS_DE_SITUACOES } from './situacoes'

/**
 * Tudo o que o chat sabe fazer. Hoje as regras escolhem daqui; amanhã a mesma lista vira as "tools" da LLM.
 * Os `enum` que dependem dos dados saem de DADOS.
 */
export const FERRAMENTAS: Ferramenta[] = [
  ...FERRAMENTAS_DO_ASSISTENTE,
  ...FERRAMENTAS_DE_CONSULTA,
  ...FERRAMENTAS_DE_SETUP,
  ...FERRAMENTAS_DE_APLICATIVOS,
  ...FERRAMENTAS_DE_IMPRESSAO,
  ...FERRAMENTAS_DA_PAGINA,
  ...FERRAMENTAS_DE_CONVERSA,
  ...FERRAMENTAS_DE_SITUACOES,
  ...FERRAMENTAS_DE_APARENCIA,
  ...FERRAMENTAS_DE_ARQUIVOS,
  ...FERRAMENTAS_PESSOAIS
]
