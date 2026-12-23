import type { ContextoCompleto, Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { nomeDaTecnologia } from '@/dados/tecnologias'
import { CV } from '../conhecimento/dados'
import { semInformacao } from '../executores/conversa'
import { SUGESTOES, link, pares, semProtocolo, texto } from '../fala/blocos'
import { FALAS_CURRICULO } from '../fala/curriculo'
import { mostrarTermo } from '../fala/trechos'
import { juntarLista } from '../texto/listas'
import { contem, normalizar, tabela } from '../texto/normalizar'
import { ausente } from '../texto/presenca'
import { TITULOS } from '../vocabulario/aplicacoes'

const SEM_ESCOLHA = tabela({
  projetos: 'Os dados não destacam um projeto entre os outros.',
  habilidades: 'Os dados não dizem qual ele prefere nem qual usa mais.',
  experiencia: 'Os dados não destacam uma experiência entre as outras.'
})

export function semPreferencia(p: Parametros): RespostaDaFerramenta {
  const topico = p.topico ?? ''
  return {
    fala: [texto(SEM_ESCOLHA[topico]), ...FALAS_CURRICULO[topico](p)],
    sugestoes: ['Quem é o Marcos?', 'Quais aplicações ele tem no ar?', 'Mostra o currículo']
  }
}

/** O projeto do currículo que é um site: é tudo o que os dados dizem sobre a feitura desta página. */
export function explicarSite(): RespostaDaFerramenta {
  const projeto = CV.projetos.find((p) => contem(normalizar(p.nome), 'site'))
  if (!projeto) return semInformacao({ assunto: 'outro' })
  return {
    fala: [
      texto(`O currículo registra o projeto **${projeto.nome}** (${link(semProtocolo(projeto.url), projeto.url)}): ${projeto.descricao}.`),
      texto(`Tecnologias: ${projeto.tecnologias.map(nomeDaTecnologia).join(', ')}.`),
      texto('É o registro do currículo. Sobre como esta versão da página foi feita, não tenho outra informação.')
    ],
    sugestoes: ['Que projetos ele tem?', 'Quais tecnologias ele usa?']
  }
}

export function listarModelos(): RespostaDaFerramenta {
  return {
    fala: [
      texto('O currículo pode ser impresso nestes modelos:'),
      pares(DADOS.layoutsImpressao.map((l) => [l.nome, l.descricao])),
      texto(`Dá para ligar e desligar as seções ${juntarLista(DADOS.secoesCurriculo.map((s) => s.nome))}.`)
    ],
    sugestoes: DADOS.layoutsImpressao.slice(-2).map((l) => `Imprime no modelo ${l.nome}`).concat('Imprime o currículo sem projetos')
  }
}

export function appInexistente(p: Parametros, contexto: ContextoCompleto): RespostaDaFerramenta {
  const apps = contexto.apps.filter((id) => TITULOS[id])
  const pedido = p.pedido ?? ''
  const semEle = ausente(pedido, apps.map((id) => ({ nome: TITULOS[id] }))) ? `Não tenho **${mostrarTermo(pedido)}** nesta página. ` : ''
  return {
    fala: [texto(`${semEle}O que dá para abrir: ${juntarLista(apps.map((id) => TITULOS[id]))}.`)],
    sugestoes: ['Abre o VSCode', 'Mostra o currículo', 'Me mostra o setup dele']
  }
}

const DESPEDIDAS = tabela({
  agradecimento: 'De nada, e se surgir outra dúvida sobre o Marcos é só perguntar.',
  despedida: 'Até mais, e obrigado pela visita!',
  comentario: 'Beleza! Se quiser saber mais alguma coisa sobre o Marcos, é só perguntar.'
})

export function agradecer(p: Parametros): RespostaDaFerramenta {
  return { fala: [texto(DESPEDIDAS[p.momento ?? 'agradecimento'])], sugestoes: SUGESTOES }
}
