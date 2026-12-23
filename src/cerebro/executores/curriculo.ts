import type { ContextoCompleto, EstadoDaExecucao, Parametros, RespostaDaFerramenta } from '../tipos'
import { ressalvaDoTermo } from '../conferencia/ressalva'
import { CV } from '../conhecimento/dados'
import { abrir } from './janelas'
import { primeiraFrase, texto } from '../fala/blocos'
import { FALAS_CURRICULO } from '../fala/curriculo'
import { falaDoTermo } from '../fala/habilidade'
import { nomeCompleto } from '../fala/links'
import { falaPorOrdem } from '../fala/ordem'
import { tabela } from '../texto/normalizar'

export function consultarCurriculo(p: Parametros, _contexto: ContextoCompleto, estado: EstadoDaExecucao): RespostaDaFerramenta {
  const topico = p.topico ?? ''
  const sugestoes = tabela<string[]>({
    quem: ['Onde ele trabalha hoje?', 'Quais tecnologias ele usa?', 'Mostra o currículo'],
    contato: ['Quem é o Marcos?', 'Mostra o currículo'],
    como_trabalha: ['Abre o VSCode', 'Quais tecnologias ele usa?', 'Me mostra o setup dele'],
    projetos: ['Quais aplicações ele tem no ar?', 'Quais repositórios ele tem?'],
    habilidades: ['Que projetos ele tem?', 'Onde ele trabalha hoje?', 'Quais repositórios ele tem?']
  })
  return {
    fala: p.ordem ? falaPorOrdem(p.ordem, p.empresa, p.premissa, estado.dito) : FALAS_CURRICULO[topico](p),
    sugestoes: sugestoes[topico] || ['Quais tecnologias ele usa?', 'Mostra o currículo', 'Como falo com ele?']
  }
}

export function verificarHabilidade(p: Parametros, _contexto: ContextoCompleto, estado: EstadoDaExecucao): RespostaDaFerramenta {
  return {
    fala: falaDoTermo(p.termo ?? '', ressalvaDoTermo(p, estado.leitura), estado.empresas),
    sugestoes: ['Quais tecnologias ele usa?', 'Que projetos ele tem?', 'Mostra o currículo']
  }
}

export function mostrarCurriculo(p: Parametros, contexto: ContextoCompleto, estado: EstadoDaExecucao): RespostaDaFerramenta {
  const aviso = p.pediu_envio ? [texto('Não envio e-mail por aqui. Na janela do currículo dá para imprimir ou salvar em PDF.')] : []
  return {
    fala: aviso.concat([
      texto(`Currículo de **${nomeCompleto()}**, ${CV.informacoesPessoais.cargo}.`),
      texto(primeiraFrase(CV.informacoesPessoais.resumo))
    ]),
    acoes: [abrir('curriculo', null, 'Abrir currículo', contexto, estado)],
    sugestoes: ['Imprime o currículo', 'Onde ele trabalha hoje?', 'Como falo com ele?']
  }
}
