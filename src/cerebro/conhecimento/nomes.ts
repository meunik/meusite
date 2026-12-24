import type { Experiencia, Projeto } from '@/tipos/dominio'
import type { Nome } from '../texto/presenca'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { REGISTROS } from './aparelhos'
import { CV } from './dados'
import { EMPRESAS } from './empresas'
import { HABILIDADES } from './habilidades'
import { unicos } from '../texto/listas'

/** Os conjuntos de nomes dos dados que `presenca` consulta. */

const nomesDos = (icones: string[]): Nome[] =>
  icones.map(nomeDaTecnologia).map((nome) => HABILIDADES.find((h) => h.nome === nome) ?? { nome })

export const tecnologiasDe = (exp: Experiencia): Nome[] => nomesDos(exp.stacks)

export const tecnologiasDoProjeto = (projeto: Projeto): Nome[] => nomesDos(projeto.tecnologias)

export const textoDe = (exp: Experiencia) => [exp.cargo, exp.descricao, ...exp.realizacoes].join(' ')

export const NOMES_DE_EMPRESAS: Nome[] = EMPRESAS.map((e) => ({ nome: e.exp.empresa, apelidos: e.chaves }))

/** Tudo o que tem nome entre as tecnologias: a lista de habilidades e o que só aparece nas experiências. */
export const NOMES_DE_TECNOLOGIAS: Nome[] = [
  ...HABILIDADES,
  ...unicos(CV.experiencia.flatMap((e) => e.stacks.map(nomeDaTecnologia)))
    .filter((nome) => !HABILIDADES.some((h) => h.nome === nome))
    .map((nome) => ({ nome }))
]

/** "A / B" são dois cargos do mesmo emprego: valem juntos e cada um por si. "Dev" e "programador" dizem desenvolvedor. */
export const cargoDe = (exp: Experiencia): Nome => ({
  nome: exp.cargo,
  apelidos: [...exp.cargo.split(' / '), ...(/desenvolvedor/i.test(exp.cargo) ? ['dev', 'programador'] : [])]
})

export const NOMES_DE_CARGOS: Nome[] = CV.experiencia.map(cargoDe)

export const NOMES_DE_PECAS: Nome[] = REGISTROS.map((r) => ({ nome: r.nome, apelidos: [r.tipo, ...r.detalhes.split(', ').filter((d) => !d.startsWith('cor:'))] }))

export const NOMES_DE_FORMACAO: Nome[] = CV.formacao.map((f) => ({ nome: f.curso, apelidos: [f.instituicao.split(/[(|]/)[0]] }))

export const NOMES_DE_IDIOMAS: Nome[] = CV.idiomas.map((i) => ({ nome: i.idioma }))
