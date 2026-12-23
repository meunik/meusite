import type { Formacao } from '@/tipos/dominio'
import type { Clausula } from '../../tipos'
import type { Campo } from './campos'
import { CV } from '../../conhecimento/dados'
import { NOMES_DE_FORMACAO } from '../../conhecimento/nomes'
import { tem } from '../../texto/clausulas'
import { emPalavras, juntarLista } from '../../texto/listas'
import { normalizar } from '../../texto/normalizar'
import { ausente } from '../../texto/presenca'
import { sobraPalavra } from './campos'

/** O que passar a constar nos dados sai sozinho das listas do que se desmente. */
const deFora = (nome: string) => ausente(nome, NOMES_DE_FORMACAO)

/** Cursos e instituições que se citam e que não se confundem com os dos dados. "Informática", "TI" e "computação"
 * sozinhas ficam de fora: podem ser um jeito de dizer o curso dele. */
const CURSOS = emPalavras(
  'engenharia medicina administracao contabilidade arquitetura fisica quimica biologia psicologia enfermagem jornalismo publicidade marketing geografia filosofia odontologia veterinaria farmacia estatistica pedagogia'
).filter(deFora)

/** "fez direito", "fez história": só são curso ao lado de uma palavra de estudo. */
const CURSOS_AMBIGUOS = emPalavras('direito economia letras historia')

const ESTUDO = emPalavras('formado formou graduado faculdade graduacao diploma bacharel')

const ESCOLAS = emPalavras(
  'usp ufrj uff unirio puc unicamp unesp ufmg ufrgs ufsc ufpr fgv unip uninove mackenzie senac senai fiap anhanguera unopar harvard mit stanford ime ita cefet faetec veiga unicarioca unigranrio insper ibmec'
).filter(deFora)

const CURSOU = emPalavras('formado formou graduado curso cursou fez estudou estuda faculdade graduacao diploma bacharel concluiu terminou formacao se pela pelo tem na')

const CONCLUIU = ['formado', 'formou', 'graduado', 'diploma', 'bacharel', 'concluiu', 'terminou']

const COMPLEMENTO = emPalavras('civil software eletrica mecanica producao computacao universidade')

/** Palavras do nome, sem as de ligação e sem o plural. */
const partes = (nome: string) =>
  normalizar(nome)
    .split(' ')
    .filter((p) => p.length > 3)
const semPlural = (p: string) => p.replace(/s$/, '')
const escolaDe = (f: Formacao) => partes(f.instituicao.split(/[(|]/)[0]).filter((p) => p !== 'universidade')

export function citaCurso(c: Clausula, f: Formacao): boolean {
  return partes(f.curso).every((parte) => c.palavras.some((p) => semPlural(p.n) === semPlural(parte)))
}

export const cursoEInstituicao: Campo = (c) => {
  const cursos = CV.formacao.filter((f) => citaCurso(c, f))
  const escolas = CV.formacao.filter((f) => tem(c, escolaDe(f)))
  const curso = tem(c, CURSOS) || (tem(c, CURSOS_AMBIGUOS) && tem(c, ESTUDO))
  const alheio = curso || (tem(c, ESCOLAS) && !escolas.length)
  if (!tem(c, CURSOU) || !(alheio || cursos.length || escolas.length)) return null
  const conhecidas = CV.formacao.flatMap((f) => normalizar(`${f.curso} ${f.instituicao}`).split(' ')).flatMap((p) => [p, `${p}s`])
  if (sobraPalavra(c, [...CURSOS, ...CURSOS_AMBIGUOS, ...ESCOLAS, ...CURSOU, ...COMPLEMENTO, ...conhecidas])) return null

  const servem = CV.formacao.filter(
    (f) =>
      !alheio &&
      (!cursos.length || cursos.includes(f)) &&
      (!escolas.length || escolas.includes(f)) &&
      (f.status === 'Concluído' || !tem(c, CONCLUIU))
  )
  if (servem.length) return null
  const registradas = CV.formacao.map((f) => `**${f.curso}** em ${f.instituicao.split(/ [(|]/)[0]} (${f.status.toLowerCase()})`)
  return `a formação registrada é ${juntarLista(registradas)}.`
}
