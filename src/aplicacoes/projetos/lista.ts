import { DADOS } from '@/dados'
import type { Projeto } from '@/tipos/dominio'
import { publicadas } from './publicadas'
import type { Publicada } from './publicadas'

export interface ProjetoNaTela extends Projeto {
  /** A aplicação de mesmo nome: dá a imagem e abre em janela aqui dentro. */
  aplicacao?: Publicada
}

/** Os do currículo, na ordem dos dados. */
export const projetos: readonly ProjetoNaTela[] = DADOS.curriculo.projetos.map((projeto) => ({
  ...projeto,
  aplicacao: publicadas.find(({ app }) => app.titulo === projeto.nome)
}))

/** As aplicações que ainda não apareceram como projeto. */
export const semProjeto: readonly Publicada[] = publicadas.filter((publicada) => !projetos.some(({ aplicacao }) => aplicacao === publicada))
