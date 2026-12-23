import { nomeDaTecnologia } from '@/dados/tecnologias'
import type { Curriculo } from '@/tipos/dominio'
import { enderecoSeguro } from '@/utilitarios/endereco'

const ROTULOS = new Map([
  ['cidade', 'Cidade'], ['email', 'E-mail'], ['linkedin', 'LinkedIn'], ['instagram', 'Instagram'], ['github', 'GitHub']
])

/** Endereço recusado vira só o texto. */
export function linkEmMarkdown(rotulo: string, url: string | null): string {
  const endereco = url ? enderecoSeguro(url) : ''
  return endereco ? `[${rotulo}](${endereco})` : rotulo
}

const lista = (itens: string[]) => itens.map((item) => `- ${item}`).join('\n')
const tecnologias = (icones: string[]) => (icones.length ? `Tecnologias: ${icones.map(nomeDaTecnologia).join(', ')}` : '')

function contato(curriculo: Curriculo): string {
  return lista(curriculo.links.map(({ tipo, titulo, url }) => {
    const rotulo = ROTULOS.get(tipo)
    return (rotulo && rotulo !== titulo ? `${rotulo}: ` : '') + linkEmMarkdown(titulo, url)
  }))
}

/** `Curriculo.md`: tudo o que há nos dados e nada além. */
export function gerarCurriculo(curriculo: Curriculo): string {
  const pessoa = curriculo.informacoesPessoais
  return [
    `# ${[pessoa.nome, pessoa.sobreNome].filter(Boolean).join(' ')}`,
    `**${pessoa.cargo}**`,
    '## Resumo', pessoa.resumo,
    '## Contato', contato(curriculo),
    '## Habilidades',
    ...curriculo.habilidades.flatMap((grupo) => [`### ${grupo.categoria}`, grupo.itens.map((item) => item.nome).join(', ')]),
    '## Experiência',
    ...curriculo.experiencia.flatMap((e) => [
      `### ${e.cargo}`, `**${e.empresa}**`, `*${e.periodo}*`, e.descricao, lista(e.realizacoes), tecnologias(e.stacks)
    ]),
    '## Formação',
    ...curriculo.formacao.flatMap((f) => [
      `### ${f.curso}`, f.instituicao, f.periodo === f.status ? f.status : `${f.periodo} (${f.status})`
    ]),
    '## Projetos',
    ...curriculo.projetos.flatMap((p) => [`### ${p.nome}`, p.descricao, linkEmMarkdown(p.url, p.url), tecnologias(p.tecnologias)]),
    '## Idiomas', lista(curriculo.idiomas.map((i) => `**${i.idioma}**: ${i.nivel}`))
  ].filter(Boolean).join('\n\n') + '\n'
}
