import { DADOS } from '@/dados'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { REGISTROS } from '@/cerebro/conhecimento/aparelhos'
import { nomeCurto } from '@/cerebro/conhecimento/empresas'
import { EMP } from './apoio'

/** Perguntas de premissa feitas a partir dos próprios JSON: cada nome que está nos dados, escrito de vários jeitos. */

export interface Caso {
  conversa: string
  /** Basta um destes na fala: a resposta tem de ser sobre o que se perguntou. */
  traz: string[]
}

const unicos = <T>(lista: T[]): T[] => [...new Set(lista)]
const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '')
const LIGACAO = new Set(['de', 'do', 'da', 'dos', 'das', 'e', 'em'])

/** Como as pessoas chamam o que o nome não diz: [o nome normalizado contém, os apelidos]. */
const APELIDOS: [RegExp, string[]][] = [
  [/of[ií]cio de notas/i, ['cartório', 'cartorio', 'tabelionato']],
  [/^javascript$/i, ['js']],
  [/^typescript$/i, ['ts']],
  [/^vue/i, ['vuejs', 'vue js']],
  [/^node/i, ['nodejs', 'node js']],
  [/^html/i, ['html', 'css']],
  [/^tailwind/i, ['tailwindcss']],
  [/^macos$/i, ['mac os']]
]

/** As variações mecânicas de um nome: caixa, acento, primeira e última palavra, sufixo, pontuação, ordinal, apelido. */
export function variacoes(nome: string): string[] {
  const partes = nome.split(/[\s/]+/).filter((p) => p.length > 1 && !LIGACAO.has(p.toLowerCase()))
  const base = [
    nome,
    nome.toLowerCase(),
    semAcento(nome).toLowerCase(),
    partes[0] ?? nome,
    partes.at(-1) ?? nome,
    nome.replace(/\s*(\.js|js|css)$/i, ''),
    nome.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim(),
    ...APELIDOS.flatMap(([padrao, apelidos]) => (padrao.test(nome) ? apelidos : []))
  ]
  const ordinais = base.flatMap((v) => (/\d+º/.test(v) ? ['o', '', '°'].map((sinal) => v.replace(/(\d+)º/, `$1${sinal}`)) : []))
  return unicos([...base, ...ordinais, ...ordinais.map((v) => v.toLowerCase())].filter((v) => v.length > 1))
}

const casos = (nome: string, traz: string[], formatos: (v: string) => string[]): Caso[] =>
  variacoes(nome).flatMap((v) => formatos(v).map((conversa) => ({ conversa, traz: [...traz, v] })))

/** Como citar cada empresa ao falar de outra coisa: o nome curto e, no cartório, o apelido. */
const chamadas = EMP.map((e) => ({ e, nomes: unicos([nomeCurto(e), ...variacoes(nomeCurto(e)).filter((v) => /cart[oó]rio/.test(v)).slice(0, 1)]) }))

const cargosDe = (cargo: string) => unicos([cargo, ...cargo.split(' / ')])

/** A mesma palavra em mais de uma empresa ("rio") pode trazer qualquer uma delas. */
const comPalavra = (v: string, nomes: string[]) => nomes.filter((n) => semAcento(n).toLowerCase().includes(semAcento(v).toLowerCase()))

export const FAMILIAS: Record<string, Caso[]> = {
  empresa: EMP.flatMap((e) =>
    variacoes(nomeCurto(e)).flatMap((v) => {
      const traz = unicos([e.empresa, ...comPalavra(v, EMP.map((x) => x.empresa))])
      return [`ele trabalhou na ${v}?`, `o que ele fazia na ${v}?`, `ele trabalhou no ${v}, né?`, `o que ele fazia no ${v}?`, `quando ele entrou na ${v}?`, `quais os empregos? -> e na ${v}?`].map((conversa) => ({ conversa, traz }))
    })
  ),
  cargo: EMP.flatMap((e) =>
    cargosDe(e.cargo).flatMap((cargo) =>
      casos(cargo, [e.cargo, ...comPalavra(cargo.split(' ')[0], EMP.map((x) => x.cargo))], (v) => [
        `ele era ${v}?`,
        `ele era ${v}, né?`,
        `ele foi ${v}?`,
        `ele trabalhou como ${v}?`,
        ...chamadas.find((x) => x.e === e)!.nomes.flatMap((n) => [`ele era ${v} na ${n}?`, `me fala da ${n} -> era ${v}, né?`])
      ])
    )
  ),
  tecnologiaDoEmprego: chamadas.flatMap(({ e, nomes }) =>
    e.stacks.map(nomeDaTecnologia).flatMap((tec) =>
      casos(tec, [tec], (v) =>
        nomes.flatMap((n) => [
          `ele usou ${v} na ${n}?`,
          `na ${n} ele usava ${v}?`,
          `${v} na ${n}, certo?`,
          `me fala da ${n} -> usava ${v}, né?`,
          `ele sabe ${v}? -> usou na ${n}, né?`
        ])
      )
    )
  ),
  habilidade: unicos([...DADOS.curriculo.habilidades.flatMap((c) => c.itens.map((i) => i.nome)), ...EMP.flatMap((e) => e.stacks.map(nomeDaTecnologia))]).flatMap((tec) =>
    casos(tec, [tec, ...comPalavra(tec.split(/[\s/]/)[0], DADOS.curriculo.habilidades.flatMap((c) => c.itens.map((i) => i.nome)))], (v) => [
      `ele sabe ${v}?`,
      `ele usa ${v}?`,
      `ele conhece ${v}, né?`,
      `${v}, certo?`,
      `quais tecnologias ele usa? -> tem ${v}?`
    ])
  ),
  peca: REGISTROS.flatMap((r) => {
    const marcas = r.chaves.filter((k) => /^[a-z]{3,}$/.test(k) && r.nome.toLowerCase().split(/\s+/).includes(k))
    const tipo = r.tipo === 'Periférico' ? r.item : r.tipo === 'SSD' || r.tipo === 'HD' || r.tipo === 'M.2' ? 'disco' : r.tipo
    const traz = (v: string) => unicos([r.nome, ...comPalavra(v, REGISTROS.map((x) => `${x.nome} ${x.detalhes}`)).map((n) => REGISTROS.find((x) => `${x.nome} ${x.detalhes}` === n)!.nome)])
    return unicos([...variacoes(r.nome), ...marcas]).flatMap((v) =>
      [`tem ${v}?`, `ele tem ${v}?`, `ele usa ${v}, né?`, `qual ${r.item === 'gpu' || r.item === 'placa_mae' || r.item === 'memoria' || r.item === 'cadeira' ? 'a' : 'o'} ${tipo.toLowerCase()} dele? -> é ${v}, né?`].map((conversa) => ({ conversa, traz: [...traz(v), v] }))
    )
  }),
  curso: DADOS.curriculo.formacao.flatMap((f) => [
    ...casos(f.curso, [f.curso], (v) => [`ele fez ${v}?`, `ele estudou ${v}?`, `ele cursou ${v}, né?`, `qual a formação dele? -> é ${v}, né?`]),
    ...unicos(f.instituicao.split(/\s*[(|)]\s*/)[0].split(' ').filter((p) => p.length > 3 && !/universidade/i.test(p))).flatMap((escola) =>
      casos(escola, [f.curso], (v) => [`ele estudou na ${v}?`, `ele fez faculdade na ${v}, né?`, `qual a formação dele? -> foi na ${v}, né?`])
    )
  ]),
  idioma: DADOS.curriculo.idiomas.flatMap((i) => casos(i.idioma, [i.nivel], (v) => [`ele fala ${v}?`, `ele sabe ${v}?`, `ele fala ${v}, né?`, `quais idiomas ele fala? -> tem ${v}?`]))
}
