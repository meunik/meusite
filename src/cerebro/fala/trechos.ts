import type { Experiencia } from '@/tipos/dominio'
import { CV } from '../conhecimento/dados'
import { nomeCurto } from '../conhecimento/empresas'
import { abreviado, habilidadeExata } from '../conhecimento/habilidades'
import { mesmaPalavra } from '../texto/flexao'
import { lista, texto } from './blocos'
import { emPalavras } from '../texto/listas'
import { contem, normalizar } from '../texto/normalizar'
import { palavrasDe } from '../texto/presenca'
import { GRAFIA, SINONIMOS } from '../vocabulario/tecnologias'

/** O termo do visitante volta para a tela só com letras, números e os sinais de nome de tecnologia. */
export function mostrarTermo(termo: string): string {
  const limpo = termo
    .replace(/[^\p{L}\p{N}+#. ]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
  if (!limpo) return 'Isso'
  const grafia = GRAFIA[normalizar(limpo)] || habilidadeExata(abreviado(limpo))?.nome
  if (grafia) return grafia
  return limpo.length <= 3 ? limpo.toUpperCase() : limpo.charAt(0).toUpperCase() + limpo.slice(1)
}

/** Trechos do currículo que citam o termo, por palavra inteira (e plural simples). */
export function trechosCom(termo: string): string[] {
  if (termo.length < 2) return []
  const formas = [termo, `${termo}s`, termo.replace(/s$/, ''), termo.replace(/al$/, 'ais')]
  return FRASES.filter(({ n }) => formas.some((f) => contem(n, f))).map(escrita).slice(0, 4)
}

interface FraseDoCurriculo {
  onde: string
  frase: string
  n: string
  exp?: Experiencia
  /** Frase escrita, e não rótulo: cargo e curso ficam de fora. */
  livre: boolean
}

const escrita = ({ onde, frase }: FraseDoCurriculo) => `**${onde}**: ${frase}`

/** Tudo o que o currículo diz por extenso, frase por frase. */
const FRASES: FraseDoCurriculo[] = (() => {
  const achadas: FraseDoCurriculo[] = []
  function procurar(conteudo: string, onde: string, exp?: Experiencia, livre = true): void {
    conteudo.split(/(?<=\.)\s+/).forEach((frase) => achadas.push({ onde, frase, n: normalizar(frase), exp, livre }))
  }
  procurar(CV.informacoesPessoais.cargo, 'Cargo', undefined, false)
  procurar(CV.informacoesPessoais.resumo, 'Resumo')
  CV.experiencia.forEach((e) => {
    const onde = `${nomeCurto(e)} (${e.periodo})`
    procurar(e.cargo, onde, e, false)
    procurar(e.descricao, onde, e)
    e.realizacoes.forEach((r) => {
      procurar(r, onde, e)
    })
  })
  CV.formacao.forEach((f) => {
    procurar(`${f.curso}, ${f.instituicao}, ${f.status}`, 'Formação', undefined, false)
  })
  CV.projetos.forEach((p) => {
    procurar(`${p.nome}: ${p.descricao}`, 'Projetos')
    if (p.publicacao) procurar(`${p.nome}, publicado na ${p.publicacao.onde}`, 'Projetos')
  })
  return achadas
})()

/** Estão em quase toda frase: sozinhas não dizem do que se fala. */
const GENERICAS = emPalavras('sistema sistemas projeto projetos desenvolvimento experiencia software programa aplicacao area parte coisa dados novo novos ano anos otimizacao pessoa pessoas pessoal pessoais trabalho')

export interface NoTexto {
  trechos: string[]
  /** Alguma frase traz tudo o que foi dito; senão, é só o mais próximo. */
  inteiro: boolean
}

/** "11 sistemas internos": o número está junto do que se conta. */
const contaAlgum = (ditas: string[], daFrase: string[]) =>
  daFrase.some((p, i) => /^\d+\+?$/.test(p) && daFrase.slice(i + 1, i + 3).some((perto) => ditas.some((d) => mesmaPalavra(d, perto))))

/** As frases do currículo que falam do que foi dito, em qualquer ordem e flexão: "automatizar deploy" acha
 * "automatizando deploy". Com `exps`, só as daqueles empregos; com `contando`, só as que trazem o número. */
export function trechosSobre(dito: string, exps?: Experiencia[], contando = false): NoTexto {
  const sinonimo = SINONIMOS[palavrasDe(dito).join(' ')]
  const ditas = palavrasDe(sinonimo ?? dito)
  // número só conta junto do assunto: "30 anos" não é o "6+ anos de experiência"
  const proprias = ditas.filter((p) => !GENERICAS.includes(p) && !/^\d+$/.test(p))
  const frases = FRASES.filter((f) => f.livre && (!exps || (f.exp && exps.includes(f.exp))))
  const notas = frases.map((f) => {
    const daFrase = f.n.split(' ')
    const tem = (dita: string) => daFrase.some((p) => mesmaPalavra(dita, p))
    const doAssunto = proprias.length ? proprias.some(tem) : ditas.every(tem)
    return { f, nota: doAssunto && (!contando || contaAlgum(ditas, daFrase)) ? ditas.filter(tem).length : 0 }
  })
  const maior = Math.max(0, ...notas.map((x) => x.nota))
  const achadas = maior ? notas.filter((x) => x.nota === maior).map((x) => escrita(x.f)) : []
  return { trechos: achadas.slice(0, 4), inteiro: maior > 0 && maior === ditas.length }
}

export const temSinonimo = (dito: string) => !!SINONIMOS[palavrasDe(dito).join(' ')]

/** Mostra o trecho sem dizer "Sim" nem "Não". */
export const falaDoTexto = (trechos: string[]) => [texto('O que consta sobre isso no texto do currículo:'), lista(trechos)]
