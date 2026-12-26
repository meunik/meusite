import { computed, onBeforeUnmount, watch } from 'vue'
import { enderecoDosNomes } from '@/utilitarios/arquivoSalvo'
import { useArquivosStore } from '../stores/arquivos'
import { useEditorStore } from '../stores/editor'
import { useSessaoStore } from './sessao'

function escrever(caminho: string): void {
  if (location.pathname !== caminho) history.replaceState(history.state, '', caminho + location.search + location.hash)
}

/** Os arquivos salvos que estão abertos viram o endereço da página: `/teste.txt/teste/`. Sem nenhum, ou sem o VSCode, volta a `/`. */
export function useEndereco(): void {
  const editor = useEditorStore()
  const arquivos = useArquivosStore()
  const sessao = useSessaoStore()

  const caminho = computed(() => enderecoDosNomes(editor.abas.flatMap((aba) => {
    const item = arquivos.achar(aba.caminho)
    return item?.origem === 'salvo' ? [item.nome] : []
  })))
  // Enquanto os do endereço não chegam, ele fica como está: recarregar no meio não pode perdê-los.
  watch([caminho, () => sessao.trazendo], ([novo, trazendo]) => { if (!trazendo) escrever(novo) }, { immediate: true })
  onBeforeUnmount(() => escrever('/'))
}
