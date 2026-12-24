import { useAmbiente } from '@/composables/useAmbiente'
import { fundos } from '@/sistema/fundos'
import { papeis } from '@/sistema/papeis'
import { acharApp } from '@/sistema/registro'
import { temas } from '@/sistema/temas'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { Acao } from '@/tipos/cerebro'
import type { ResultadoDeAcao } from '@/tipos/sistema'

type AcaoDeJanela = Extract<Acao, { alvo: string }>
type AcaoDeAbrir = Extract<Acao, { tipo: 'abrir' }>
type AcaoDeAparencia = Extract<Acao, { id: string }>

const FEITO = { fechar: 'fechada', minimizar: 'minimizada', maximizar: 'maximizada', restaurar: 'restaurada' }

const certo = (detalhe: string): ResultadoDeAcao => ({ ok: true, detalhe })
const errado = (detalhe: string): ResultadoDeAcao => ({ ok: false, detalhe })

function abrir({ app: pedido, args }: AcaoDeAbrir): ResultadoDeAcao {
  const store = useJanelasStore()
  const app = acharApp(pedido)
  if (!app) return errado(`O app "${pedido}" não está disponível`)
  const jaAberta = store.retratos.some((janela) => janela.app === (app.dentroDe ?? app.id))
  const janela = store.abrir(app.id, args, { silencioso: true })
  if (janela && store.falhas.has(janela.id)) return errado(`O app "${app.titulo}" abriu com erro`)
  return certo(jaAberta ? 'Janela trazida para a frente' : 'Janela aberta')
}

function agirEmTodas({ tipo, exceto }: AcaoDeJanela): ResultadoDeAcao {
  if (tipo !== 'fechar' && tipo !== 'minimizar') return errado('Só dá para fechar ou minimizar todas as janelas')
  const store = useJanelasStore()
  const poupado = exceto === undefined ? undefined : acharApp(exceto)?.id
  const alvos = store.retratos.filter((janela) =>
    janela.app !== poupado && !(tipo === 'minimizar' && janela.estado === 'minimizada'))
  if (!alvos.length) return errado('Não há outra janela aberta')
  alvos.forEach((janela) => store[tipo](janela.id))
  return certo(alvos.length === 1 ? `1 janela ${FEITO[tipo]}` : `${alvos.length} janelas ${FEITO[tipo]}s`)
}

function agirNaJanela(acao: AcaoDeJanela): ResultadoDeAcao {
  const { tipo, alvo } = acao
  if (alvo === 'todas') return agirEmTodas(acao)
  const store = useJanelasStore()
  const app = acharApp(alvo)
  const achada = store.achar(alvo ?? '')
  const janela = store.retratos.find((item) => item.id === achada?.id)
  if (!janela) return errado(`${app?.titulo ?? (alvo || 'Esse app')} não está aberto`)
  if (tipo === 'restaurar' && useAmbiente().ehCelular.value && janela.estado !== 'minimizada') {
    return errado('Nesta tela as janelas ficam sempre maximizadas')
  }
  store[tipo](janela.id)
  return certo(`Janela ${FEITO[tipo]}`)
}

function mudarAparencia({ tipo, id }: AcaoDeAparencia): ResultadoDeAcao {
  const preferencias = usePreferenciasStore()
  const { lista, nome, definir } = {
    tema: { lista: temas, nome: 'Tema', definir: preferencias.definirTema },
    fundo: { lista: fundos, nome: 'Fundo', definir: preferencias.definirFundo },
    papel: { lista: papeis, nome: 'Papel de parede', definir: preferencias.definirPapel }
  }[tipo]
  if (!definir(id)) return errado(`O ${nome.toLowerCase()} "${id}" não existe`)
  return certo(`${nome}: ${lista.find((item) => item.id === id)?.nome ?? id}`)
}

/** Única ponte entre a conversa e o sistema. Nunca lança; `detalhe` é texto pronto para mostrar. */
export function executarAcao(acao: Acao): ResultadoDeAcao {
  switch (acao?.tipo) {
    case 'abrir': return abrir(acao)
    case 'fechar':
    case 'minimizar':
    case 'maximizar':
    case 'restaurar': return agirNaJanela(acao)
    case 'tema':
    case 'fundo':
    case 'papel': return mudarAparencia(acao)
    default: return errado(`Ação desconhecida: ${acao?.tipo}`)
  }
}
