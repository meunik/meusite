import { computed, ref } from 'vue'
import { EXTENSOES } from '../../arquivos/extensoes'
import { pesquisarArquivos, pesquisarExtensoes } from '../../arquivos/pesquisar'
import { useArquivosStore } from '../../stores/arquivos'

export function usePesquisa() {
  const termo = ref('')
  const arquivos = useArquivosStore()
  const achados = computed(() => pesquisarArquivos(termo.value, arquivos.todos, arquivos.textoLocal))
  const extensoes = computed(() => pesquisarExtensoes(termo.value, EXTENSOES))
  const vazio = computed(() => !termo.value.trim())
  const nada = computed(() => !achados.value.length && !extensoes.value.length)

  /** Lido em voz alta a cada letra. */
  const resumo = computed(() => {
    if (vazio.value) return ''
    if (nada.value) return 'Nenhum resultado'
    const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
    return `${contar(achados.value.length, 'arquivo', 'arquivos')} e ${contar(extensoes.value.length, 'aplicação', 'aplicações')}`
  })

  return { termo, achados, extensoes, vazio, nada, resumo }
}
