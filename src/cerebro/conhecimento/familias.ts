import type { Familia } from '@/tipos/cerebro'
import { DADOS } from '@/dados'
import { REGISTROS } from './aparelhos'
import { idDaAplicacao } from './aplicacoes'
import { CV } from './dados'
import { nomeCurto } from './empresas'
import { TECNOLOGIAS, abreviado, habilidadeExata } from './habilidades'
import { unicos } from '../texto/listas'
import { TITULOS } from '../vocabulario/aplicacoes'

/** Todos os nomes que a conversa pode lembrar em cada família. Os de tema vêm da página, e não daqui. */
const NOMES: Record<Exclude<Familia, 'tema'>, () => string[]> = {
  emprego: () => CV.experiencia.map(nomeCurto),
  tecnologia: () => TECNOLOGIAS.map((t) => abreviado(t)),
  setup: () => unicos(REGISTROS.map((r) => r.nome)),
  projeto: () => CV.projetos.map((p) => p.nome),
  aplicacao: () => DADOS.aplicacoes.map(idDaAplicacao),
  janela: () => Object.keys(TITULOS),
  impressao: () => DADOS.layoutsImpressao.map((l) => l.id),
  formacao: () => CV.formacao.map((f) => f.curso),
  idioma: () => CV.idiomas.map((i) => i.idioma)
}

export function nomesDaFamilia(familia: Familia): string[] {
  return familia === 'tema' ? [] : NOMES[familia]()
}

/** Como o nome aparece na fala e na pergunta por extenso. */
export function nomeNaTela(familia: Familia, nome: string): string {
  if (familia === 'aplicacao' || familia === 'janela') return TITULOS[nome] || nome
  if (familia === 'tecnologia') return habilidadeExata(nome)?.nome ?? nome
  if (familia === 'impressao') return DADOS.layoutsImpressao.find((l) => l.id === nome)?.nome ?? nome
  return nome
}
