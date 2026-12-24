import type { Habilidade } from '../tipos'
import { abrirSecao } from '../vocabulario/registro'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { CV } from './dados'
import { unicos } from '../texto/listas'
import { normalizar } from '../texto/normalizar'
import { LOJAS } from '../vocabulario/projetos'
import { ABREVIACOES, OUTRAS_TECNOLOGIAS } from '../vocabulario/tecnologias'

const grupo = abrirSecao('habilidades')

function apelidosHabilidade(nome: string): string[] {
  let lista = [normalizar(nome)]
  nome.split('/').forEach((parte) => {
    const n = normalizar(parte)
    lista.push(n, n.replace(/js$/, ''), n.replace(/\d+$/, ''))
  })
  lista = unicos(lista.filter((a) => a.length > 1))
  Object.keys(ABREVIACOES).forEach((abrev) => {
    if (lista.includes(ABREVIACOES[abrev])) lista.push(abrev)
  })
  return lista
}

export const HABILIDADES: Habilidade[] = CV.habilidades.flatMap((cat) =>
  cat.itens.map((item) => ({ nome: item.nome, categoria: cat.categoria, apelidos: apelidosHabilidade(item.nome) }))
)

const junto = (nome: string) => nome.replace(/ /g, '')

/** "Tailwind" basta para dizer Tailwind CSS, mas "google" sozinho é a empresa, e não o Google Play. */
const DE_EMPRESA = ['google']

export const TECNOLOGIAS = (() => {
  let lista = OUTRAS_TECNOLOGIAS.concat(Object.keys(ABREVIACOES))
  HABILIDADES.forEach((h) => {
    lista = lista.concat(h.apelidos)
    normalizar(h.nome)
      .split(' ')
      .forEach((p, i) => {
        if (i === 0 && p.length > 4 && !DE_EMPRESA.includes(p)) lista.push(p)
      })
  })
  CV.experiencia.forEach((e) => {
    e.stacks.forEach((s) => {
      lista.push(normalizar(nomeDaTecnologia(s)))
    })
  })
  lista = unicos(lista).filter((t) => t !== 'vscode')
  grupo(lista.join('|'))
  // escrito junto ("reactnative") é a mesma tecnologia. Fica fora do grupo: não é palavra do vocabulário
  lista = unicos(lista.concat(LOJAS, HABILIDADES.flatMap((h) => h.apelidos).filter((a) => a.includes(' ')).map(junto)))
  return lista.sort((a, b) => b.length - a.length) // o mais longo primeiro: "react native" antes de "react"
})()

export function abreviado(termo = ''): string {
  const n = normalizar(termo)
  return ABREVIACOES[n] || n
}

export function habilidadeExata(n: string): Habilidade | undefined {
  return HABILIDADES.find((h) => h.apelidos.includes(n)) ?? HABILIDADES.find((h) => h.apelidos.some((a) => junto(a) === n))
}

export function mesmaTecnologia(a = '', b = ''): boolean {
  const x = abreviado(a)
  const y = abreviado(b)
  return x === y || (!!habilidadeExata(x) && habilidadeExata(x) === habilidadeExata(y))
}

export function podeConfirmar(termo = ''): boolean {
  return (
    !!habilidadeExata(termo) ||
    CV.experiencia.some((e) => e.stacks.some((s) => normalizar(nomeDaTecnologia(s)) === termo))
  )
}
