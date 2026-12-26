import { nextTick } from 'vue'
import { aoSairDaAbertura } from '@/abertura/saida'
import { marcarPronto } from '@/sistema/diagnostico'
import { peles } from '@/sistema/peles'
import { acharApp } from '@/sistema/registro'
import { useAvisosStore } from '@/stores/avisos'
import { useBloqueioStore } from '@/stores/bloqueio'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import type { ArgsApp, Janela, ParametrosDaPagina } from '@/tipos/sistema'
import { abrirArquivosDoEndereco } from './arquivosDoEndereco'
import { avisosDosLimites, lerParametros } from './linksDiretos'

const CHAT = 'marcos-code'

/** O link pode usar o id ou qualquer apelido: `?abrir=code&vscode.arquivo=README.md`. */
function argsDoApp(id: string, args: ParametrosDaPagina['args']): ArgsApp {
  const pedidos = Object.entries(args).filter(([nome]) => acharApp(nome)?.id === id)
  return Object.assign(Object.create(null), ...pedidos.map(([, valores]) => valores))
}

function abrirJanelas({ abrir, args, comandos, maximizar, semChat }: ParametrosDaPagina): void {
  const janelas = useJanelasStore()
  // No celular um aplicativo tapa a tela toda: sem pedido no link, quem chega vê a tela inicial.
  const comChat = !semChat && !peles[usePreferenciasStore().pele].celular
  if (comChat || comandos.length) janelas.abrir(CHAT, {}, { silencioso: true })

  let ultima: Janela | null = null
  for (const nome of abrir) {
    const app = acharApp(nome)
    if (app) ultima = janelas.abrir(app.id, argsDoApp(app.id, args), { silencioso: true }) ?? ultima
  }
  if (ultima && maximizar) janelas.maximizar(ultima.id)
}

/** Só depois da abertura e de destravar: antes disso ninguém veria as respostas nem os avisos, e nada na área aceita foco. */
function aoEntrar(comandos: string[], avisos: string[]): void {
  const janelas = useJanelasStore()
  avisos.forEach((texto) => useAvisosStore().avisar(texto, 'aviso', 8000))
  // Abrir já põe o foco; sem frases, ele vai para a janela que ficou na frente.
  const enviou = comandos.length > 0 && janelas.abrir(CHAT, { comandos }, { silencioso: true })
  if (!enviou && janelas.ativa) janelas.focar(janelas.ativa.id)
}

/**
 * Primeira metade do arranque, antes de desenhar: preferências e bloqueio, para a tela já nascer certa.
 * Devolve a segunda, para quando a área de trabalho estiver montada e medida.
 */
export function iniciar(busca: string, caminho = '/'): () => Promise<void> {
  const parametros = lerParametros(busca)
  const bloqueio = useBloqueioStore()
  usePreferenciasStore().iniciar(parametros)
  if (parametros.semBloqueio) bloqueio.concluir()

  return async () => {
    try {
      abrirJanelas(parametros)
      bloqueio.aoDestravar(() => aoSairDaAbertura(() => aoEntrar(parametros.comandos, avisosDosLimites(busca))))
      void abrirArquivosDoEndereco(caminho)
      if (import.meta.env.DEV && new URLSearchParams(busca).get('teste') === '1') (await import('./paraTestes')).expor()
      await nextTick()
    } finally {
      // O sinal sai mesmo se algo falhar: a ferramenta de captura espera por ele.
      marcarPronto()
    }
  }
}
