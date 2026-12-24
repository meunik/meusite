import { computed, reactive, ref, shallowReactive, shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { useAmbiente } from '@/composables/useAmbiente'
import { usePele } from '@/composables/usePele'
import { daParaEscolherCanto, escolherCanto, posicaoInicial, posicaoNoCanto } from '@/sistema/cascata'
import type { Canto } from '@/sistema/cascata'
import { encaixar, geometriaNaTela, minimoDe } from '@/sistema/geometria'
import { acharApp } from '@/sistema/registro'
import { useAvisosStore } from './avisos'
import type { DefinicaoApp } from '@/tipos/aplicacoes'
import type { ArgsApp, Area, EstadoDaJanela, Geometria, Janela, RetratoDeJanela } from '@/tipos/sistema'

/** Para onde vai o foco do teclado. `saindo`: a aplicação que fechou ou minimizou; o foco só anda se era dela. */
export interface PedidoDeFoco { para: string | null; saindo: string | null }

/** O que a aplicação põe no alto dela no celular: uma linha embaixo do nome e botões só de ícone. */
export interface NoAlto { detalhe?: string; acoes?: { icone: string; rotulo: string; endereco?: string; aoTocar?: () => void }[] }

/** Página aberta dentro da aplicação. No celular o nome vai para o cabeçalho, e voltar chama `voltar` antes de fechar a janela. */
export interface PaginaInterna { titulo: string; voltar?: () => void; tituloPequeno?: boolean }

export const useJanelasStore = defineStore('janelas', () => {
  const { ehCelular } = useAmbiente()
  const pele = usePele()
  /** Ordem de abertura; nunca se reordena (mover um iframe no DOM o recarrega). */
  const janelas = ref<Janela[]>([])
  const area = ref<Area>({ largura: 0, altura: 0 })
  const pedidoDeFoco = shallowRef<PedidoDeFoco | null>(null)
  /** Ids das janelas cuja aplicação deu erro. */
  const falhas = reactive(new Set<string>())
  const internas = shallowReactive(new Map<string, PaginaInterna>())
  const noAlto = shallowReactive(new Map<string, NoAlto>())
  /** Área de quando cada geometria foi escolhida: é o que deixa a janela voltar ao lugar quando a página cresce. */
  const areasDeOrigem = new Map<string, Area>()
  /** Canto da cascata em andamento e a última janela que nasceu nela. */
  let cascata: { canto: Canto; ultima: string } | null = null
  let abertas = 0
  let ultimoZ = 0

  const emCena = computed(() => janelas.value.filter((janela) => janela.fase !== 'fechando').sort((a, b) => a.z - b.z))
  const ativa = computed<Janela | null>(() => emCena.value.filter((janela) => !janela.minimizada).at(-1) ?? null)
  /** Do fundo para a frente (contrato do cérebro). */
  const retratos = computed<RetratoDeJanela[]>(() => emCena.value.map((janela) => ({
    id: janela.id, app: janela.app, titulo: janela.titulo, estado: estadoDe(janela), ativa: janela.id === ativa.value?.id, parte: janela.parte
  })))

  /** No celular toda janela é desenhada maximizada; a geometria fica guardada. */
  function ehMaximizada(janela: Janela): boolean {
    return janela.maximizada || ehCelular.value
  }

  function estadoDe(janela: Janela): EstadoDaJanela {
    return janela.minimizada ? 'minimizada' : ehMaximizada(janela) ? 'maximizada' : 'normal'
  }

  /** `alvo`: id de janela, id ou apelido de aplicação. A que está fechando já não conta; a que mora em outra, só se está à mostra. */
  function achar(alvo: string): Janela | null {
    const app = acharApp(alvo)
    const ehDoApp = (janela: Janela) => (app?.dentroDe ? janela.app === app.dentroDe && janela.parte === app.id : janela.app === app?.id)
    return emCena.value.find((janela) => janela.id === alvo) ?? emCena.value.find(ehDoApp) ?? null
  }

  function minimoDaJanela(janela: Janela): Area {
    const app = acharApp(janela.app)
    return app ? minimoDe(app) : { largura: 0, altura: 0 }
  }

  /** Onde a janela aparece agora, fora de maximizada. */
  function naTela(janela: Janela): Geometria {
    return geometriaNaTela(janela.geometria, areasDeOrigem.get(janela.id) ?? area.value, area.value, minimoDaJanela(janela))
  }

  function definirArea(nova: Area): void {
    area.value = nova
    // Aberta antes da primeira medida: só agora dá para escolher o lugar.
    janelas.value.forEach((janela, indice) => {
      const app = acharApp(janela.app)
      if (!app || areasDeOrigem.get(janela.id)?.largura || !nova.largura) return
      janela.geometria = posicaoInicial(nova, app, indice, pele.value.icones)
      areasDeOrigem.set(janela.id, nova)
    })
  }

  /** Só põe na frente; não mexe no foco do teclado (clique e Tab já o puseram no lugar certo). */
  function trazer(id: string): void {
    const janela = achar(id)
    if (!janela) return
    if (janela.id !== ativa.value?.id) janela.z = ++ultimoZ
    janela.minimizada = false
  }

  function focarJanela(janela: Janela): true {
    trazer(janela.id)
    pedidoDeFoco.value = { para: janela.id, saindo: null }
    return true
  }

  function passarFoco(janela: Janela): true {
    pedidoDeFoco.value = { para: ativa.value?.id ?? null, saindo: janela.app }
    return true
  }

  /** Num canto que deixe à mostra a janela em foco; aberturas seguidas continuam a cascata do mesmo canto. */
  function escolherLugar(id: string, app: DefinicaoApp): Geometria {
    const foco = ativa.value
    const { icones } = pele.value
    if (!foco || !daParaEscolherCanto(area.value)) return posicaoInicial(area.value, app, abertas, icones)
    const naFrente = ehMaximizada(foco) ? { x: 0, y: 0, ...area.value } : naTela(foco)
    const canto = cascata?.ultima === foco.id ? cascata.canto : escolherCanto(area.value, app, naFrente, icones)
    cascata = { canto, ultima: id }
    return posicaoNoCanto(area.value, app, canto, emCena.value.map(naTela), icones)
  }

  function criar(id: string, args: ArgsApp): Janela | null {
    const app = acharApp(id)
    if (!app) return null
    const idNovo = `j${abertas + 1}`
    const nova: Janela = {
      id: idNovo, app: app.id, titulo: app.titulo, geometria: escolherLugar(idNovo, app),
      minimizada: false, maximizada: false, fase: 'abrindo', z: ++ultimoZ, args
    }
    abertas += 1
    areasDeOrigem.set(nova.id, area.value)
    janelas.value.push(nova)
    return janelas.value.at(-1) ?? null
  }

  /** Uma janela por aplicação. Abrir nunca muda outra janela. A que mora em outra abre a página dela lá. */
  function abrir(idOuApelido: string, args?: ArgsApp, opcoes?: { silencioso?: boolean }): Janela | null {
    const pedido = acharApp(idOuApelido)
    const app = pedido?.dentroDe ? acharApp(pedido.dentroDe) : pedido
    if (!pedido || !app) {
      if (!opcoes?.silencioso) useAvisosStore().avisar(`O app "${idOuApelido}" não está disponível`, 'aviso')
      return null
    }
    const novos = pedido === app ? { ...args } : { ...args, aba: pedido.id }
    // A que ainda está saindo de cena volta de onde está, em vez de nascer outra por cima.
    const existente = janelas.value.find((janela) => janela.app === app.id)
    if (existente) {
      if (existente.fase === 'fechando') Object.assign(existente, { fase: 'parada', z: ++ultimoZ })
      existente.args = novos
    }
    const janela = existente ?? criar(app.id, novos)
    if (!janela) return null
    if (pedido !== app) janela.parte = pedido.id
    focarJanela(janela)
    return janela
  }

  /** Aplica `fazer` à janela do alvo; `false` se ela não existe. */
  function em(alvo: string, fazer: (janela: Janela) => boolean): boolean {
    const janela = achar(alvo)
    return janela ? fazer(janela) : false
  }

  const fechar = (alvo: string) => em(alvo, (janela) => {
    janela.fase = 'fechando'
    return passarFoco(janela)
  })
  const minimizar = (alvo: string) => em(alvo, (janela) => {
    if (janela.minimizada) return true
    janela.minimizada = true
    return passarFoco(janela)
  })
  const maximizar = (alvo: string) => em(alvo, (janela) => {
    // No celular ela já ocupa tudo; não marca, para voltar ao normal na tela larga.
    if (!ehCelular.value) janela.maximizada = true
    return focarJanela(janela)
  })
  /** Minimizada volta como estava; à vista, sai de maximizada. */
  const restaurar = (alvo: string) => em(alvo, (janela) => {
    if (!janela.minimizada) janela.maximizada = false
    return focarJanela(janela)
  })
  const alternarMaximizada = (alvo: string) => em(alvo, (janela) => {
    if (ehCelular.value) return false
    return janela.maximizada ? restaurar(janela.id) : maximizar(janela.id)
  })
  /** Restaura se minimizada. */
  const focar = (alvo: string) => em(alvo, focarJanela)

  /** Fechada abre; ativa minimiza; outra foca ou restaura. */
  function acionarNaBarra(app: string): void {
    const janela = achar(app)
    if (!janela) abrir(app)
    else if (janela.id === ativa.value?.id) minimizar(janela.id)
    else focarJanela(janela)
  }

  function definirTitulo(id: string, titulo: string): void {
    const janela = achar(id)
    if (janela) janela.titulo = titulo.trim() || (acharApp(janela.app)?.titulo ?? janela.app)
  }

  function definirParte(id: string, parte: string | undefined): void {
    const janela = achar(id)
    if (janela) janela.parte = parte
  }

  function definirInterna(id: string, pagina: PaginaInterna | undefined): void {
    if (pagina) internas.set(id, pagina)
    else internas.delete(id)
  }

  function definirNoAlto(id: string, conteudo: NoAlto): void {
    noAlto.set(id, conteudo)
  }

  /** Um passo para trás, como nos celulares: da página de dentro para a anterior ou, sem ela, fecha. */
  function voltar(id: string): void {
    const pagina = internas.get(id)
    if (pagina?.voltar) pagina.voltar()
    else fechar(id)
  }

  /** De trás para a frente, para nenhuma das de trás aparecer no caminho. */
  function irParaInicio(): void {
    emCena.value.filter((janela) => !janela.minimizada).forEach((janela) => minimizar(janela.id))
  }

  function definirGeometria(id: string, geometria: Geometria): void {
    const janela = achar(id)
    if (!janela) return
    if (cascata?.ultima === id) cascata = null // quem a tirou do lugar espera outra escolha
    janela.geometria = encaixar(geometria, area.value, minimoDaJanela(janela))
    areasDeOrigem.set(janela.id, area.value)
  }

  function definirFalha(id: string, falhou: boolean): void {
    if (falhou) falhas.add(id)
    else falhas.delete(id)
  }

  /** 'abrindo' vira 'parada'; 'fechando' sai da lista. */
  function concluirFase(id: string): void {
    const janela = janelas.value.find((item) => item.id === id)
    if (janela?.fase === 'abrindo') janela.fase = 'parada'
    if (janela?.fase !== 'fechando') return
    janelas.value = janelas.value.filter((item) => item.id !== id)
    falhas.delete(id)
    internas.delete(id)
    noAlto.delete(id)
    areasDeOrigem.delete(id)
  }

  return {
    janelas, emCena, ativa, retratos, area, definirArea, achar, abrir, fechar, minimizar, maximizar, restaurar,
    alternarMaximizada, focar, acionarNaBarra, definirTitulo, definirParte, definirGeometria, concluirFase,
    internas, definirInterna, noAlto, definirNoAlto, voltar, irParaInicio, pedidoDeFoco, falhas, definirFalha, ehMaximizada, naTela, minimoDaJanela, trazer
  }
})
