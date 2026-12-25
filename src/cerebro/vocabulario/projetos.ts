import { abrirSecao } from './registro'

const grupo = abrirSecao('projetos')

/** Só "projetos" é o assunto; com uma destas é a tela. */
export const TELA_DE_PROJETOS = grupo('tela de projetos|tela dos projetos|pagina de projetos|pagina dos projetos|janela de projetos|janela dos projetos')

/** Lojas em que os projetos dele estão, além das que já são habilidade. */
export const LOJAS = grupo('microsoft store')

/** Do trabalho, e não os projetos pessoais. */
export const PROJETOS_DE_TRABALHO = grupo('projetos de trabalho|projetos do trabalho|projetos no trabalho|projetos profissionais|sistemas internos|sistemas do trabalho')
