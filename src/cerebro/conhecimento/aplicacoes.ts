import type { AplicacaoPublicada } from '@/tipos/dominio'

export function idDaAplicacao(item: AplicacaoPublicada): string {
  return item.hostname.split('.')[0]
}
