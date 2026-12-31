import type { Parametros } from '../tipos'
import type { Link } from '@/tipos/dominio'
import { FALAS_DE_TOPICOS } from '../executores/contexto'
import { tabela } from '../texto/normalizar'
import type { Bloco } from '@/tipos/cerebro'
import { DADOS } from '@/dados'
import { CV } from '../conhecimento/dados'
import { link, lista, pares, semProtocolo, texto } from './blocos'
import { falaPorEmpresa } from './experiencia'
import { linkDe, nomeCompleto } from './links'
import { chamadaDosTrabalhos } from './trabalhos'

function falaFormacao(): Bloco {
  return lista(
    CV.formacao.map((f) => {
      // "Incompleto" vem repetido em periodo e status
      return `**${f.curso}**, ${f.instituicao}. ${f.periodo === f.status ? f.status : `${f.periodo} (${f.status})`}.`
    })
  )
}

const ROTULOS_DE_LINK: Partial<Record<Link['tipo'], string>> = {
  email: 'E-mail',
  linkedin: 'LinkedIn',
  github: 'GitHub',
  instagram: 'Instagram'
}

/** Uma fala por tópico de `consultar_curriculo`. */
export const FALAS_CURRICULO = tabela<(p: Parametros) => Bloco[]>({
  quem: () => [texto(`**${nomeCompleto()}**, ${CV.informacoesPessoais.cargo}.`), texto(CV.informacoesPessoais.resumo)],
  resumo: () => [texto(CV.informacoesPessoais.resumo)],
  emprego_atual: () => {
    const atuais = CV.experiencia.filter((e) => e.periodo.includes('Presente'))
    if (!atuais.length) return [texto('O currículo não informa um emprego atual.')]
    return atuais.flatMap((e) => [texto(`**${e.empresa}**, como **${e.cargo}** (${e.periodo}).`), texto(e.descricao)])
  },
  empregos_anteriores: () => {
    const anteriores = CV.experiencia.filter((e) => !e.periodo.includes('Presente'))
    return [
      texto('Empregos anteriores, do mais recente para o mais antigo:'),
      lista(anteriores.map((e) => `**${e.empresa}** (${e.periodo}): ${e.cargo}.`))
    ]
  },
  experiencia: (parametros) => {
    if (parametros.empresa) return falaPorEmpresa(parametros.empresa)
    return [
      texto('A experiência que consta no currículo:'),
      lista(CV.experiencia.map((e) => `**${e.empresa}** (${e.periodo}): ${e.cargo}.`))
    ]
  },
  formacao: () => [texto('A formação que consta no currículo:'), falaFormacao()],
  habilidades: () => [
    texto('As habilidades que constam no currículo:'),
    pares(CV.habilidades.map((cat) => [cat.categoria, cat.itens.map((i) => i.nome).join(', ')]))
  ],
  idiomas: () => [texto('Os idiomas que constam no currículo:'), pares(CV.idiomas.map((i) => [i.idioma, i.nivel]))],
  projetos: () => [
    texto('Os projetos que constam no currículo:'),
    lista(CV.projetos.map((p) => `**${p.nome}**${p.situacao ? ` (${p.situacao.toLowerCase()})` : ''}: ${p.descricao}. ${link(semProtocolo(p.url), p.url)}`)),
    ...chamadaDosTrabalhos()
  ],
  contato: () => [
    texto('Dá para falar com o Marcos por aqui:'),
    pares(
      CV.links.flatMap((l): [string, string][] => {
        if (!l.url) return []
        return [[ROTULOS_DE_LINK[l.tipo] || l.titulo, link(l.tipo === 'email' ? l.titulo : semProtocolo(l.url), l.url)]]
      })
    )
  ],
  cidade: () => [texto(`A cidade que consta no currículo é **${linkDe('cidade')?.titulo ?? ''}**.`)],
  como_trabalha: () => [texto(DADOS.notas.comoTrabalha)],
  ...FALAS_DE_TOPICOS
})
