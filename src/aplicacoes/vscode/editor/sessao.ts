import { computed, nextTick, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { ocupar } from '@/sistema/diagnostico'
import { useAvisosStore } from '@/stores/avisos'
import { useGithubStore } from '@/stores/github'
import { gravar, ler } from '@/utilitarios/armazenar'
import { nomesDoEndereco } from '@/utilitarios/arquivoSalvo'
import { useArquivosStore } from '../stores/arquivos'
import { useEditorStore } from '../stores/editor'
import { useSalvamentoStore } from '../stores/salvamento'
import { useSalvosStore } from '../stores/salvos'
import { PASTA_DO_GITHUB } from '../tipos'
import type { Aba } from '../tipos'
import { ABA_DE_BOAS_VINDAS, abaDoArquivo, abaFixa } from './abas'
import { intercalar } from './intercalar'

interface Sessao { caminhos: string[]; ativa: string | null }

const CHAVE = 'vscode.abas'

function ehSessao(valor: unknown): valor is Sessao {
  if (!valor || typeof valor !== 'object') return false
  const { caminhos, ativa } = valor as Partial<Record<keyof Sessao, unknown>>
  return Array.isArray(caminhos) && caminhos.every((item) => typeof item === 'string') && (ativa === null || typeof ativa === 'string')
}

const ehRepositorio = (caminho: string) => caminho.toLowerCase().startsWith(`${PASTA_DO_GITHUB.toLowerCase()}/`)

/** Traz de volta as abas da última visita, guarda as de agora e abre o arquivo pedido por link ou pela conversa. */
export const useSessaoStore = defineStore('vscode-sessao', () => {
  const editor = useEditorStore()
  const arquivos = useArquivosStore()
  const github = useGithubStore()

  let iniciada = false
  let guardados: string[] = []
  /** Repositórios guardados que esperam a lista do GitHub. Se ela falhar, continuam guardados para a próxima visita. */
  const ausentes = ref<string[]>([])
  /** A ativa da última visita está entre os ausentes; vale enquanto o visitante não escolher outra. */
  const ativaAusente = ref<string | null>(null)
  const pedido = ref<string | null>(null)
  /** Os arquivos do endereço ainda estão vindo do servidor. */
  const trazendo = ref(false)

  const esperando = computed(() => trazendo.value || (github.estado !== 'erro' && (pedido.value !== null || ausentes.value.length > 0)))

  function abaDe(caminho: string): Aba | null {
    const item = arquivos.achar(caminho)
    return item?.tipo === 'arquivo' ? abaDoArquivo(item) : abaFixa(caminho)
  }
  const abasDe = (caminhos: string[]) => caminhos.flatMap((caminho) => abaDe(caminho) ?? [])

  function iniciar(temPedido: boolean): void {
    void github.buscarRepositorios()
    if (iniciada) return
    iniciada = true
    void soltarOsQueSairam()
    const sessao = ler<Sessao | null>(CHAVE, ehSessao, null, 20_000)
    if (sessao) trazerDeVolta(sessao)
    const nadaVoltou = !editor.abas.length && !ausentes.value.length
    if (nadaVoltou && !temPedido && sessao?.caminhos.length !== 0) editor.abrir(ABA_DE_BOAS_VINDAS)
    watch(retrato, (atual) => gravar(CHAVE, atual), { deep: true })
    watch(() => github.estado, aoMudarOGithub)
    editor.$onAction(({ name }) => {
      if (name === 'definirAbas') return
      if (name === 'fecharTodas') ausentes.value = []
      if (name === 'abrir' || name === 'ativar' || name === 'fecharTodas') ativaAusente.value = pedido.value = null
    })
  }

  function trazerDeVolta({ caminhos, ativa }: Sessao): void {
    guardados = [...new Set(caminhos)]
    const abas = abasDe(guardados)
    if (github.estado !== 'ok') ausentes.value = guardados.filter((caminho) => ehRepositorio(caminho) && !abaDe(caminho))
    ativaAusente.value = ativa !== null && ausentes.value.includes(ativa) ? ativa : null
    editor.definirAbas(abas, ativa)
  }

  const retrato = computed<Sessao>(() => ({
    caminhos: intercalar(editor.abas.map((aba) => aba.caminho), guardados, ausentes.value),
    ativa: ativaAusente.value ?? editor.ativa
  }))

  async function aoMudarOGithub(estado: string): Promise<void> {
    if (estado !== 'ok' && estado !== 'erro') return
    await nextTick()
    if (estado === 'ok' && ausentes.value.length) {
      const { caminhos, ativa } = retrato.value
      ausentes.value = []
      ativaAusente.value = null
      const abertas = new Map(editor.abas.map((aba) => [aba.caminho, aba]))
      const abas = caminhos.flatMap((caminho) => abertas.get(caminho) ?? abaDe(caminho) ?? [])
      editor.definirAbas(abas, abas.some((aba) => aba.caminho === ativa) ? ativa : editor.ativa)
    }
    if (pedido.value !== null) abrirCaminho(pedido.value)
  }

  /** Arquivo abre em aba; pasta aparece no Explorador; repositório espera a lista chegar. */
  function abrirCaminho(valor: unknown): void {
    const caminho = String(valor ?? '').trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '')
    if (!caminho) return
    pedido.value = null
    const item = arquivos.achar(caminho)
    if (item?.tipo === 'arquivo') return void arquivos.abrirArquivo(item.caminho)
    if (!item && ehRepositorio(caminho) && github.estado !== 'ok' && github.estado !== 'erro') {
      pedido.value = caminho
      return
    }
    if (!editor.abas.length) editor.abrir(ABA_DE_BOAS_VINDAS)
    if (item) {
      editor.painel = 'explorador'
      arquivos.revelar(item.caminho)
      arquivos.abertas.add(item.caminho)
    } else {
      const falhou = ehRepositorio(caminho) && github.estado === 'erro'
      useAvisosStore().avisar(falhou ? 'Não foi possível carregar os repositórios do GitHub.' : `O arquivo "${caminho}" não existe.`, 'aviso')
    }
  }

  /** O que foi apagado no servidor enquanto o visitante estava fora. */
  async function soltarOsQueSairam(): Promise<void> {
    for (const nome of await useSalvosStore().conferir()) void useSalvamentoStore().soltar(nome, `O arquivo "${nome}" não está mais no servidor.`)
  }

  /** Arquivos de 24 horas pedidos pelo endereço ou pelo chat. Quem não existe só gera aviso: abrir nunca cria. */
  async function abrirSalvos(pedidos: unknown): Promise<void> {
    const nomes = nomesDoEndereco((Array.isArray(pedidos) ? pedidos : [pedidos]).filter((nome) => typeof nome === 'string').map(encodeURIComponent).join('/'))
    if (!nomes.length) return
    trazendo.value = true
    const liberar = ocupar()
    try {
      const feitos = await Promise.allSettled(nomes.map((nome) => useSalvosStore().buscar(nome)))
      const abertos = nomes.filter((_, i) => feitos[i].status === 'fulfilled')
      feitos.forEach((feito, i) => {
        if (feito.status === 'rejected') useAvisosStore().avisar(`"${nomes[i]}": ${(feito.reason as Error).message}`, 'aviso', 8000)
      })
      abertos.forEach((nome) => arquivos.abrirArquivo(nome))
      if (abertos.length) arquivos.abrirArquivo(abertos[0])
      else if (!editor.abas.length) editor.abrir(ABA_DE_BOAS_VINDAS)
    } finally {
      trazendo.value = false
      liberar()
    }
  }

  return { esperando, trazendo, iniciar, abrirCaminho, abrirSalvos }
})
