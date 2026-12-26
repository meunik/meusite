import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { useAvisosStore } from '@/stores/avisos'
import { recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'
import { abaDoArquivo } from '../editor/abas'
import { focarNoTexto } from '../editor/foco'
import type { ItemDaArvore } from '../tipos'
import { useArquivosStore } from './arquivos'
import { useEditorStore } from './editor'
import { useSalvosStore } from './salvos'
import { useSincroniaStore } from './sincronia'

/** `fechando`: a pergunta veio do X da aba, e depois dela a aba fecha. `comNome`: o arquivo já está no servidor, falta só o texto. */
export interface PedidoDeNome { caminho: string; sugestao: string; fechando: boolean; comNome: boolean }

/** `notas.txt` vira `notas-copia.txt`; um rascunho sem título começa em branco. */
function sugerir({ nome, origem }: ItemDaArvore): string {
  if (origem === 'rascunho') return nome.startsWith('Sem título') ? '' : nome
  return nome.replace(/(\.[^.]+)?$/, (fim) => `-copia${fim}`)
}

/** Ctrl+S, o nome do arquivo novo e o cuidado de não perder texto ao fechar uma aba. O que já tem nome sobe sozinho (`sincronia.ts`). */
export const useSalvamentoStore = defineStore('vscode-salvamento', () => {
  const arquivos = useArquivosStore()
  const editor = useEditorStore()
  const salvos = useSalvosStore()
  const sincronia = useSincroniaStore()
  const pedido = ref<PedidoDeNome | null>(null)
  // O arquivo pode sair do ar com a pergunta na tela.
  watch(() => pedido.value && !arquivos.achar(pedido.value.caminho), (sumiu) => { if (sumiu) pedido.value = null })

  /** Texto que só existe aqui e que não vai subir sozinho. */
  function sePerde(caminho: string): boolean {
    const item = arquivos.achar(caminho)
    return arquivos.pendente(caminho) && (item?.origem === 'rascunho' || sincronia.falha(item!.nome) !== null)
  }

  function perguntarNome(item: ItemDaArvore, fechando = false): void {
    editor.ativar(item.caminho)
    pedido.value = { caminho: item.caminho, sugestao: sugerir(item), fechando, comNome: item.origem === 'salvo' }
  }

  /** A primeira falha a sincronia já conta; quem insiste também precisa de resposta. */
  async function salvarPorCima({ nome }: ItemDaArvore): Promise<void> {
    const jaFalhava = sincronia.falha(nome) !== null
    await sincronia.sincronizar(nome)
    const motivo = sincronia.falha(nome)
    if (jaFalhava && motivo) useAvisosStore().avisar(motivo, 'erro', 6000)
  }

  /** O que já está no servidor é salvo na hora, sem esperar a vez. Qualquer outro texto pede um nome: os da página não mudam. */
  async function salvar(): Promise<void> {
    const item = editor.ativa === null ? null : arquivos.achar(editor.ativa)
    if (item?.tipo !== 'arquivo' || pedido.value) return
    if (item.origem === 'salvo') return salvarPorCima(item)
    perguntarNome(item)
  }

  /** Cria o arquivo no servidor. Devolve o motivo da recusa, ou `null` se deu certo. */
  async function confirmar(nome: string): Promise<string | null> {
    if (!pedido.value) return null
    const { caminho, fechando, comNome } = pedido.value
    if (comNome) {
      const item = arquivos.achar(caminho)
      if (item) await salvarPorCima(item)
      pedido.value = null
      if (!arquivos.pendente(caminho)) editor.fechar(caminho)
      return null
    }
    const recusa = recusaDoNomeSalvo(nome)
    if (recusa) return recusa
    try {
      const texto = await arquivos.conteudo(caminho)
      const criado = arquivos.achar((await salvos.criar(nome, arquivos.pastaPara(arquivos.achar(caminho) ?? undefined), texto)).nome)!
      const item = arquivos.achar(caminho)
      const eraRascunho = item?.origem === 'rascunho'
      // O que se escreveu enquanto o servidor respondia vai junto, e sobe em seguida.
      if (eraRascunho) arquivos.definirConteudo(criado.caminho, arquivos.textoLocal(item) ?? texto)
      if (eraRascunho) editor.trocar(caminho, abaDoArquivo(criado))
      if (eraRascunho || fechando) arquivos.descartar(caminho)
      if (fechando) editor.fechar(eraRascunho ? criado.caminho : caminho)
      else {
        arquivos.abrirArquivo(criado.caminho)
        void focarNoTexto(criado.caminho)
      }
      pedido.value = null
      return null
    } catch (erro) {
      return (erro as Error).message
    }
  }

  function cancelar(): void {
    const caminho = pedido.value?.caminho
    pedido.value = null
    if (caminho) void focarNoTexto(caminho)
  }

  function fecharSemSalvar(): void {
    const caminho = pedido.value?.caminho
    pedido.value = null
    if (!caminho) return
    editor.fechar(caminho)
    arquivos.descartar(caminho)
  }

  /** Fecha a aba; com texto por salvar, pergunta antes. Devolve se fechou. */
  function fechar(caminho: string): boolean {
    const item = arquivos.achar(caminho)
    if (item && sePerde(caminho)) {
      perguntarNome(item, true)
      return false
    }
    if (arquivos.pendente(caminho)) void sincronia.sincronizar(item!.nome)
    editor.fechar(caminho)
    if (item?.origem === 'rascunho') arquivos.descartar(caminho)
    if (pedido.value?.caminho === caminho) pedido.value = null
    return true
  }

  /** Fecha as que não têm nada a perder e pergunta pela primeira que tem. */
  function fecharTodas(): void {
    const pendentes = editor.abas.filter(({ caminho }) => sePerde(caminho))
    if (!pendentes.length) {
      for (const { caminho } of editor.abas) {
        if (arquivos.pendente(caminho)) void sincronia.sincronizar(arquivos.achar(caminho)!.nome)
        else arquivos.descartar(caminho)
      }
      return editor.fecharTodas()
    }
    editor.abas.filter((aba) => !pendentes.includes(aba)).forEach(({ caminho }) => fechar(caminho))
    fechar(pendentes[0].caminho)
  }

  function criarRascunho(): void {
    const { caminho } = arquivos.novoRascunho()
    arquivos.abrirArquivo(caminho)
    void focarNoTexto(caminho)
  }

  return { pedido, sePerde, salvar, confirmar, cancelar, fecharSemSalvar, fechar, fecharTodas, criarRascunho }
})
