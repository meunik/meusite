import type { Parametros } from '../tipos'
import type { Bloco } from '@/tipos/cerebro'
import type { Experiencia, Projeto } from '@/tipos/dominio'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { CV } from '../conhecimento/dados'
import { nomeCurto, resumoDe } from '../conhecimento/empresas'
import { link, lista, semProtocolo, texto, titulo } from './blocos'
import { juntarLista } from '../texto/listas'

/** Os empregos pedidos, na ordem do currículo. Sem pedido, todos: a fala diz de quem é cada coisa. */
function experiencias(p: Parametros): Experiencia[] {
  const pedidas = p.empresas?.length ? p.empresas : p.empresa ? [p.empresa] : []
  const achadas = CV.experiencia.filter((e) => pedidas.includes(nomeCurto(e)))
  return achadas.length ? achadas : CV.experiencia
}

function falaAtividades(p: Parametros): Bloco[] {
  const exps = experiencias(p)
  if (exps.length > 1) {
    return [texto('O que ele fazia em cada emprego, segundo o currículo:')].concat(
      exps.flatMap((e) => [titulo(`${nomeCurto(e)} (${e.periodo})`), texto(`Cargo: ${e.cargo}. ${e.descricao}`)])
    )
  }
  const [e] = exps
  const fala = [texto(`${resumoDe(e)}, como **${e.cargo}**:`), texto(e.descricao)]
  return e.realizacoes.length ? fala.concat(lista(e.realizacoes.slice())) : fala
}

function falaResultados(p: Parametros): Bloco[] {
  const exps = experiencias(p)
  const com = exps.filter((e) => e.realizacoes.length)
  const sem = exps.filter((e) => !e.realizacoes.length)
  const falta = sem.length ? [texto(`O currículo não lista realizações em ${juntarLista(sem.map(resumoDe))}.`)] : []
  return com.flatMap((e) => [texto(`Realizações registradas em ${resumoDe(e)}:`), lista(e.realizacoes.slice())]).concat(falta)
}

function falaTecnologias(p: Parametros): Bloco[] {
  return experiencias(p).map((e) => {
    if (!e.stacks.length) return texto(`O currículo não lista as tecnologias usadas em ${resumoDe(e)}.`)
    return texto(`Tecnologias registradas em ${resumoDe(e)}: ${e.stacks.map(nomeDaTecnologia).join(', ')}.`)
  })
}

function porEmprego(p: Parametros, umaLinha: (e: Experiencia) => string): Bloco[] {
  const linhas = experiencias(p).map(umaLinha)
  return linhas.length > 1 ? [lista(linhas)] : linhas.map(texto)
}

export const FALAS_DE_EMPREGO: Record<string, (p: Parametros) => Bloco[]> = {
  atividades: falaAtividades,
  resultados: falaResultados,
  tecnologias_do_emprego: falaTecnologias,
  periodo: (p) => porEmprego(p, (e) => `O período que consta em **${e.empresa}** é **${e.periodo}**.`),
  cargo: (p) => porEmprego(p, (e) => `O cargo que consta em ${resumoDe(e)} é **${e.cargo}**.`),
  chefia: (p) =>
    porEmprego(p, (e) => `O cargo que consta em ${resumoDe(e)} é **${e.cargo}**.`).concat(
      texto('Se ele tinha função de chefia, os dados não informam.')
    )
}

const naLoja = ({ publicacao }: Projeto): Bloco[] =>
  publicacao ? [texto(`Publicado na ${link(publicacao.onde, publicacao.url)}.`)] : []

export function falaDoProjeto(p: Projeto, pediuLink: boolean): Bloco[] {
  const endereco = link(semProtocolo(p.url), p.url)
  if (pediuLink) return [texto(`**${p.nome}** fica fora desta página. Clique para abrir em outra aba: ${endereco}`), ...naLoja(p)]
  const tecnologias = p.tecnologias?.length ? [texto(`Tecnologias: ${p.tecnologias.map(nomeDaTecnologia).join(', ')}.`)] : []
  return [titulo(p.nome), texto(`${p.descricao}.${p.situacao ? ` ${p.situacao}.` : ''}`), ...tecnologias, texto(endereco), ...naLoja(p)]
}
