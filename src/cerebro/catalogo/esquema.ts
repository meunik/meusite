import type { Parametros } from '../tipos'

/** Um parâmetro, em JSON Schema: é o formato que as "tools" de uma LLM esperam. */
export interface Regra {
  type: 'string' | 'boolean' | 'array'
  description?: string
  enum?: string[]
  items?: Regra
}

export interface Ferramenta {
  nome: string
  descricao: string
  parametros: { type: 'object'; additionalProperties: false; required: string[]; properties: Record<string, Regra> }
  comando?: string
  exemplos: { frase: string; parametros: Parametros }[]
}

export function esquema(propriedades: Record<string, Regra> = {}, obrigatorios: string[] = []): Ferramenta['parametros'] {
  return { type: 'object', additionalProperties: false, required: obrigatorios, properties: propriedades }
}

/** Exemplo curto: frase e parâmetros esperados. */
export function ex(frase: string, parametros: Parametros = {}) {
  return { frase, parametros }
}
