import type { Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { COMANDOS } from '../comandos'
import { CV } from '../conhecimento/dados'
import { SUGESTOES, link, pares, texto, titulo } from '../fala/blocos'
import { linkDe } from '../fala/links'
import { juntarLista } from '../texto/listas'

export function saudar(): RespostaDaFerramenta {
  return {
    fala: [texto(`Olá! Eu respondo sobre o ${CV.informacoesPessoais.nome} e abro os apps desta página. O que você quer saber?`)],
    sugestoes: SUGESTOES
  }
}

export function ajuda(): RespostaDaFerramenta {
  return {
    fala: [
      texto(
        'Pergunte sobre o Marcos (experiência, formação, habilidades, idiomas, projetos, contato), o setup, as aplicações e os repositórios. Também dá para pedir uma ação: abrir, minimizar ou fechar um app, trocar o tema, ver as fotos, imprimir o currículo.'
      ),
      texto(`Modelos de impressão: ${juntarLista(DADOS.layoutsImpressao.map((l) => l.nome))}.`),
      titulo('Comandos'),
      pares(COMANDOS.map((item) => ['`' + item.comando + '`', item.descricao]))
    ],
    sugestoes: ['Quem é o Marcos?', 'Me mostra o setup dele', 'Imprime o currículo no modelo moderno', 'Muda pro tema claro']
  }
}

export function sobreAssistente(): RespostaDaFerramenta {
  return {
    fala: [
      texto(
        'Sou o **Marcos Code**, o assistente desta página. Não sou o Marcos: sou um programa que responde com os dados que ele publicou aqui.'
      ),
      texto('O que não está nesses dados, eu digo que não sei. Nada é estimado nem inventado.')
    ],
    sugestoes: ['Quem é o Marcos?', 'O que você sabe fazer?', 'Como falo com ele?']
  }
}

export function limparConversa(): RespostaDaFerramenta {
  return { fala: [], acoes: [{ tipo: 'limpar', rotulo: 'Limpar conversa' }], sugestoes: SUGESTOES }
}

export function semInformacao(p: Parametros): RespostaDaFerramenta {
  if (!p.assunto) {
    return {
      fala: [texto('Não achei uma resposta para isso nos dados do Marcos. Tente perguntar de outro jeito, ou abra o currículo.')],
      sugestoes: SUGESTOES
    }
  }
  const fala = [texto('Não tenho essa informação nos dados do Marcos.')]
  if (p.assunto === 'telefone') {
    const email = linkDe('email')
    fala.push(
      texto(
        `Para falar com ele, use o e-mail ${link(email?.titulo ?? '', email?.url ?? '')} ou o ${link('LinkedIn', linkDe('linkedin')?.url ?? '')}.`
      )
    )
  } else {
    fala.push(texto('Sei responder sobre currículo, experiência, habilidades, contato, setup e aplicações.'))
  }
  return { fala, sugestoes: SUGESTOES }
}

export function naoEntendi(): RespostaDaFerramenta {
  return {
    fala: [
      texto('Não entendi.'),
      texto('Pergunte sobre currículo, experiência, habilidades, contato, setup ou aplicações, ou digite `/ajuda`.')
    ],
    sugestoes: SUGESTOES
  }
}

export function comandoDesconhecido(p: Parametros): RespostaDaFerramenta {
  return { fala: [texto('Não conheço o comando `' + p.comando + '`. Digite `/ajuda` para ver os comandos.')], sugestoes: ['/ajuda'] }
}
