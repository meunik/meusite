import type { ContextoCompleto, EstadoDaExecucao, Parametros, RespostaDaFerramenta } from '../tipos'
import { DADOS } from '@/dados'
import { abrir } from './janelas'
import { pares, texto } from '../fala/blocos'
import { mostrarTermo } from '../fala/trechos'
import { ehPersonalizado } from '../leitura/impressao'
import { juntarLista, unicos } from '../texto/listas'
import { ausente } from '../texto/presenca'

export function imprimirCurriculo(p: Parametros, contexto: ContextoCompleto, estado: EstadoDaExecucao): RespostaDaFerramenta {
  const id = p.layout || DADOS.layoutPadrao
  const personalizado = p.personalizado || (!p.layout && !!p.modelo_pedido && ehPersonalizado(p.modelo_pedido))
  const naoExiste = !p.layout && p.modelo_pedido && !ehPersonalizado(p.modelo_pedido)
  const layout = DADOS.layoutsImpressao.find((l) => l.id === id) ?? DADOS.layoutsImpressao[0]
  const ocultar = unicos(p.ocultar || [])
  const fora = DADOS.secoesCurriculo.filter((s) => ocultar.includes(s.id)).map((item) => item.nome)
  const dentro = DADOS.secoesCurriculo.map((item) => item.nome).filter((nome) => !fora.includes(nome))
  // com poucas seções ligadas, dizer as que ficaram é mais claro do que listar as que saíram
  const poucas = dentro.length && dentro.length < fora.length
  const recorte = !fora.length ? '' : poucas ? `, só com ${juntarLista(dentro)}` : `, sem ${juntarLista(fora)}`
  const recorteDito = !fora.length ? '' : (poucas ? ', só com ' : ', sem ') + juntarLista((poucas ? dentro : fora).map((n) => `**${n}**`))
  const acao = abrir('impressao', { layout: id, ocultar }, `Abrir impressão (${layout.nome}${recorte})`, contexto, estado)
  if (!acao) return { fala: [texto('A tela de impressão não está disponível agora.')], sugestoes: ['Mostra o currículo'] }
  const modelos = DADOS.layoutsImpressao.map((item) => item.nome)
  const inexistentes = (p.secoes_pedidas || []).filter((s) => ausente(s, DADOS.secoesCurriculo)).slice(0, 3).map((s) => `**${mostrarTermo(s)}**`)
  const avisoSecoes = !inexistentes.length
    ? []
    : [
        texto(
          `Não ${inexistentes.length > 1 ? 'existem as seções ' : 'existe a seção '}${juntarLista(inexistentes)} na impressão. As que existem são ${juntarLista(DADOS.secoesCurriculo.map((s) => `**${s.nome}**`))}. Nome, cargo e contato sempre entram.`
        )
      ]
  if (personalizado) {
    const outro = DADOS.layoutsImpressao.find((l) => l.id !== id) ?? layout
    return {
      fala: avisoSecoes.concat([
        texto(`Abri a impressão no modelo **${layout.nome}**${recorteDito || ', com todas as seções'}. Na janela dá para escolher:`),
        pares([
          ['Modelo', juntarLista(modelos)],
          ['Seções, para ligar e desligar', juntarLista(DADOS.secoesCurriculo.map((item) => item.nome))]
        ]),
        texto(
          'O texto de cada seção é o do currículo: aqui não dá para adaptá-lo a uma vaga. Quando a pré-visualização estiver como você quer, aperte Imprimir.'
        )
      ]),
      acoes: [acao],
      sugestoes: [`Imprime no modelo ${outro.nome}`].concat(
        DADOS.secoesCurriculo
          .filter((s) => s.id === 'experiencia' || s.id === 'projetos')
          .map((s) => `Imprime o currículo ${s.id === 'projetos' ? 'sem ' : 'só com '}${s.nome}`)
      )
    }
  }
  const fala = [
    texto(
      `Deixei o currículo pronto no modelo **${layout.nome}**${recorteDito || (inexistentes.length ? ', com todas as seções' : '')}. Confira a pré-visualização e aperte Imprimir; para PDF, escolha salvar como PDF na caixa do navegador.`
    )
  ]
  if (naoExiste) {
    const pedido = p.modelo_pedido ?? ''
    const semEle = ausente(pedido, DADOS.layoutsImpressao) ? `Não tenho o modelo **${mostrarTermo(pedido)}**. Os que` : 'Os modelos que'
    fala.unshift(
      texto(
        `${semEle} existem são ${juntarLista(DADOS.layoutsImpressao.map((l) => `**${l.nome}**`))}.`
      )
    )
  } else if (!p.layout) {
    fala.push(texto(`Outros modelos: ${juntarLista(DADOS.layoutsImpressao.filter((l) => l.id !== id).map((l) => l.nome))}.`))
  }
  return {
    fala: avisoSecoes.concat(fala),
    acoes: [acao],
    sugestoes: ['Imprime no modelo minimalista', 'Imprime o currículo sem projetos', 'Mostra o currículo']
  }
}
