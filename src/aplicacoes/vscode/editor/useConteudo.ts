import { ref, watch } from 'vue'
import { useArquivosStore } from '../stores/arquivos'

/** O texto de um arquivo da árvore: o que se escreve nele vai para a store, e o que muda nela aparece aqui. `carregar` de novo tenta de novo. */
export function useConteudo(caminho: string | null) {
  const arquivos = useArquivosStore()
  const texto = ref('')
  const estado = ref<'carregando' | 'pronto' | 'erro'>('carregando')

  async function carregar() {
    if (caminho === null) return
    estado.value = 'carregando'
    try {
      texto.value = await arquivos.conteudo(caminho)
      estado.value = 'pronto'
    } catch {
      estado.value = 'erro'
    }
  }

  watch(texto, (novo) => {
    if (caminho !== null && estado.value === 'pronto') arquivos.definirConteudo(caminho, novo)
  }, { flush: 'sync' })
  // Outra pessoa mudou o arquivo, ou ele está aberto também ao lado.
  watch(() => {
    const item = caminho === null || estado.value !== 'pronto' ? null : arquivos.achar(caminho)
    return item?.origem || item?.editavel ? arquivos.textoLocal(item) : null
  }, (novo) => { if (novo !== null) texto.value = novo }, { flush: 'sync' })

  void carregar()
  return { texto, estado, carregar }
}
