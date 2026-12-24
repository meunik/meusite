import type { ContextoCompleto, Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { idDaAplicacao } from '../conhecimento/aplicacoes'
import { link, lista, semProtocolo, texto } from '../fala/blocos'
import { falaDoProjeto } from '../fala/contexto'
import { linkAplicacao, repositorioDele } from '../fala/links'
import { trechosCom } from '../fala/trechos'

export function listarAplicacoes(p: Parametros): RespostaDaFerramenta {
  const uma = DADOS.aplicacoes.find((item) => idDaAplicacao(item) === p.aplicacao)
  if (uma) {
    const projeto = DADOS.curriculo.projetos.find(({ nome }) => nome === uma.nome)
    if (projeto) return { fala: falaDoProjeto(projeto, false), sugestoes: [`Abre o ${uma.nome}`, 'Que projetos ele tem?'] }
    return {
      fala: [
        texto(`Entre as aplicações públicas do Marcos consta ${linkAplicacao(uma)}. Sobre ela, os dados só trazem o nome e o endereço.`)
      ],
      sugestoes: [`Abre o ${uma.nome}`, 'Quais aplicações ele tem no ar?']
    }
  }
  const emLoja = trechosCom('app store').slice(0, 1)
  return {
    fala: [texto('As aplicações públicas do Marcos:'), lista(DADOS.aplicacoes.map(linkAplicacao))].concat(
      emLoja.length ? [texto('Sobre lojas de aplicativos, o currículo registra:'), lista(emLoja)] : []
    ),
    sugestoes: DADOS.aplicacoes.map((item) => `Abre o ${item.nome}`)
  }
}

export function listarRepositorios(_p: Parametros, contexto: ContextoCompleto): RespostaDaFerramenta {
  const repos = contexto.repositorios
  const perfil = link(semProtocolo(DADOS.github.perfil), DADOS.github.perfil)
  const sugestoes = ['Abre o VSCode', 'Que projetos ele tem?', 'Quais tecnologias ele usa?']
  const itens = repos.itens.filter(repositorioDele)
  if (repos.estado !== 'ok')
    return { fala: [texto(`Não tenho a lista de repositórios agora. Eles estão no perfil do GitHub: ${perfil}.`)], sugestoes }
  if (!itens.length) return { fala: [texto(`O GitHub não devolveu nenhum repositório público. O perfil é ${perfil}.`)], sugestoes }
  return {
    fala: [
      texto(`Repositórios públicos no GitHub: **${itens.length}**.${itens.length > 8 ? ' Os 8 atualizados por último:' : ''}`),
      lista(
        itens
          .slice(0, 8)
          .map((r) => link(r.nome, r.url) + (/^[\p{L}\p{N}+#.' -]{1,40}$/u.test(r.linguagem || '') ? ` (${r.linguagem})` : ''))
      ),
      texto(`Todos em ${perfil}.`)
    ],
    sugestoes
  }
}
