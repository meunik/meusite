import type { Bloco } from '@/tipos/cerebro'
import { DADOS } from '@/dados'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import type { TrabalhoNaEmpresa } from '../conhecimento/trabalhos'
import { lista, texto, titulo } from './blocos'

const SEM_LINK = 'São sistemas de clientes e empregadores, por isso não têm link nem imagem aqui.'

export function falaDoTrabalho(t: TrabalhoNaEmpresa): Bloco[] {
  return [
    titulo(t.nome),
    texto(`${t.empresa}, ${t.periodo}.${t.situacao ? ` ${t.situacao}.` : ''}`),
    texto(t.descricao),
    texto(`**Onde o Marcos atuou** (${t.papel.toLowerCase()}): ${t.atuacao}`),
    texto(`Tecnologias: ${t.tecnologias.map(nomeDaTecnologia).join(', ')}.`),
    texto('É um sistema de trabalho, por isso não tem link nem imagem aqui.')
  ]
}

export function falaDosTrabalhos(): Bloco[] {
  if (!DADOS.trabalhos.length) return [texto('Os dados não trazem projetos de trabalho.')]
  return [
    texto('Os sistemas em que o Marcos atuou no trabalho:'),
    ...DADOS.trabalhos.flatMap(({ empresa, projetos }) => [titulo(empresa), lista(projetos.map((p) => `**${p.nome}**: ${p.papel.toLowerCase()}`))]),
    texto(SEM_LINK)
  ]
}

/** O fim da lista de projetos: diz que há mais, sem repetir tudo. */
export function chamadaDosTrabalhos(): Bloco[] {
  const total = DADOS.trabalhos.reduce((soma, { projetos }) => soma + projetos.length, 0)
  if (!total) return []
  return [texto(`No trabalho, ele atuou em mais **${total} sistemas**, sem link por serem de clientes e empregadores. Pergunte pelos **projetos de trabalho** ou veja a tela de Projetos.`)]
}
