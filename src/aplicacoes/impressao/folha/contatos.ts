import type { Curriculo } from '@/tipos/dominio'

export interface Contato { rotulo: string; endereco: string }

/** Cidade, e-mail e os links que não são `mailto:` nem `tel:`, nesta ordem. Sem endereço, sai como texto. */
export function contatosDe({ links, informacoesPessoais: { email } }: Curriculo): Contato[] {
  const cidades = links.filter((link) => link.tipo === 'cidade')
  const paginas = links.filter((link) => link.tipo !== 'cidade' && link.url && !/^(mailto|tel):/i.test(link.url))
  return [
    ...cidades.map((link) => ({ rotulo: link.titulo, endereco: '' })),
    ...(email ? [{ rotulo: email, endereco: `mailto:${email}` }] : []),
    ...paginas.map((link) => ({ rotulo: link.titulo || (link.url ?? ''), endereco: link.url ?? '' }))
  ]
}
