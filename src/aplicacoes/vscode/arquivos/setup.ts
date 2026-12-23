import type { Setup } from '@/tipos/dominio'

const CAMPOS_DO_BANCO = new Set(['_id', '__v', 'createdAt', 'updatedAt'])

/** `Setup.json`: os dados do setup, sem o que é do banco. */
export function gerarSetup(setup: Setup): string {
  return JSON.stringify(setup, (chave, valor: unknown) => (CAMPOS_DO_BANCO.has(chave) ? undefined : valor), 2) + '\n'
}
