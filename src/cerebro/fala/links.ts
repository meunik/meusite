import type { AplicacaoPublicada, Link } from '@/tipos/dominio'
import type { Repo } from '@/tipos/github'
import { DADOS } from '@/dados'
import { CV } from '../conhecimento/dados'
import { link, semProtocolo } from './blocos'

export function nomeCompleto(): string {
  return `${CV.informacoesPessoais.nome} ${CV.informacoesPessoais.sobreNome}`
}

export function linkDe(tipo: string): Link | undefined {
  return CV.links.find((l) => l.tipo === tipo)
}

/** A lista vem de fora: só entra repositório do perfil dele, com nome que não forma marcação. */
export function repositorioDele(r: Repo): boolean {
  return (
    typeof r.nome === 'string' &&
    /^[\w.-]{1,100}$/.test(r.nome) &&
    typeof r.url === 'string' &&
    r.url.toLowerCase() === `${DADOS.github.perfil}/${r.nome}`.toLowerCase()
  ) // o GitHub não diferencia maiúscula
}

export function linkAplicacao(item: AplicacaoPublicada): string {
  return `**${item.nome}**: ${link(semProtocolo(item.url), item.url)}`
}
