import { ref } from 'vue'
import { defineStore } from 'pinia'
import { ErroDosArquivos } from '@/servicos/arquivos'
import { useAvisosStore } from '@/stores/avisos'
import { recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'
import { abaDoArquivo } from '../editor/abas'
import { focarNoTexto } from '../editor/foco'
import type { ItemDaArvore } from '../tipos'
import { useArquivosStore } from './arquivos'
import { useEditorStore } from './editor'
import { useSalvosStore } from './salvos'

/** `fechando`: a pergunta veio do X da aba, e depois dela a aba fecha. `comNome`: o arquivo já é seu, falta só salvar. */
export interface PedidoDeNome { caminho: string; sugestao: string; fechando: boolean; comNome: boolean }

/** `notas.txt` vira `notas-copia.txt`; um rascunho sem título começa em branco. */
function sugerir({ nome, origem }: ItemDaArvore): string {
  if (origem === 'rascunho') return nome.startsWith('Sem título') ? '' : nome
  return nome.replace(/(\.[^.]+)?$/, (fim) => `-copia${fim}`)
}

/** Ctrl+S, o nome do arquivo novo e o cuidado de não perder texto ao fechar uma aba. */
export const useSalvamentoStore = defineStore('vscode-salvamento', () => {
  const arquivos = useArquivosStore()
  const editor = useEditorStore()
  const salvos = useSalvosStore()
  const avisos = useAvisosStore()
  const pedido = ref<PedidoDeNome | null>(null)

  function perguntarNome(item: ItemDaArvore, fechando = false): void {
    editor.ativar(item.caminho)
    pedido.value = { caminho: item.caminho, sugestao: sugerir(item), fechando, comNome: item.origem === 'salvo' && Boolean(item.editavel) }
  }

  /** O arquivo saiu do ar: o texto continua na tela, como um arquivo novo que ainda não foi salvo. */
  async function soltar(nome: string, motivo: string): Promise<void> {
    const item = arquivos.achar(nome)
    if (item?.origem !== 'salvo') return
    const texto = arquivos.textoLocal(item)
    const aberto = editor.abas.some(({ caminho }) => caminho === item.caminho)
    if (aberto && texto !== null) editor.trocar(item.caminho, abaDoArquivo(arquivos.novoRascunho(item.nome, texto)))
    else editor.fechar(item.caminho)
    if (pedido.value?.caminho === item.caminho) pedido.value = null
    arquivos.descartar(item.caminho)
    salvos.esquecer(item.nome)
    if (aberto) avisos.avisar(motivo, 'aviso', 8000)
  }

  async function salvarPorCima(item: ItemDaArvore): Promise<void> {
    const texto = arquivos.textoLocal(item)
    if (texto === null || !arquivos.pendente(item.caminho)) return
    try {
      await salvos.atualizar(item.nome, texto)
      arquivos.definirConteudo(item.caminho, arquivos.textoLocal(item) ?? texto)
    } catch (erro) {
      if (erro instanceof ErroDosArquivos && erro.status === 404) return soltar(item.nome, erro.message)
      avisos.avisar((erro as Error).message, 'erro', 6000)
    }
  }

  /** Arquivo seu é salvo na hora. Qualquer outro texto pede um nome: o que já existe não muda. */
  async function salvar(): Promise<void> {
    const item = editor.ativa === null ? null : arquivos.achar(editor.ativa)
    if (item?.tipo !== 'arquivo' || pedido.value) return
    if (item.origem === 'salvo' && item.editavel) return salvarPorCima(item)
    perguntarNome(item)
  }

  /** Cria o arquivo no servidor. Devolve o motivo da recusa, ou `null` se deu certo. */
  async function confirmar(nome: string): Promise<string | null> {
    if (!pedido.value) return null
    const { caminho, fechando, comNome } = pedido.value
    if (comNome) {
      await salvarPorCima(arquivos.achar(caminho)!)
      pedido.value = null
      if (!arquivos.pendente(caminho)) editor.fechar(caminho)
      return null
    }
    const recusa = recusaDoNomeSalvo(nome)
    if (recusa) return recusa
    try {
      const texto = await arquivos.conteudo(caminho)
      const criado = arquivos.achar((await salvos.criar(nome, texto)).nome)!
      const eraRascunho = arquivos.achar(caminho)?.origem === 'rascunho'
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
    if (item && arquivos.pendente(caminho)) {
      perguntarNome(item, true)
      return false
    }
    editor.fechar(caminho)
    if (item?.origem === 'rascunho') arquivos.descartar(caminho)
    if (pedido.value?.caminho === caminho) pedido.value = null
    return true
  }

  /** Fecha as que não têm nada por salvar e pergunta pela primeira que tem. */
  function fecharTodas(): void {
    const pendentes = editor.abas.filter(({ caminho }) => arquivos.pendente(caminho))
    if (!pendentes.length) {
      editor.abas.forEach(({ caminho }) => arquivos.descartar(caminho))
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

  return { pedido, salvar, confirmar, cancelar, fecharSemSalvar, fechar, fecharTodas, criarRascunho, soltar }
})
