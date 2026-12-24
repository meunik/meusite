import { ErroDosArquivos, pedirArquivo } from '@/servicos/arquivos'
import { ocupar } from '@/sistema/diagnostico'
import { useAvisosStore } from '@/stores/avisos'
import { useBloqueioStore } from '@/stores/bloqueio'
import { useJanelasStore } from '@/stores/janelas'
import { nomesDoEndereco } from '@/utilitarios/arquivoSalvo'

/**
 * `/teste.txt/teste/` abre o VSCode com os dois arquivos. Só lê: endereço de arquivo que não existe, ou que já venceu,
 * vira um aviso e volta a `/`, sem abrir nem criar nada.
 */
export async function abrirArquivosDoEndereco(caminho: string): Promise<void> {
  const nomes = nomesDoEndereco(caminho)
  if (!nomes.length) return
  const liberar = ocupar()
  try {
    const feitos = await Promise.allSettled(nomes.map(pedirArquivo))
    // Sem resposta do servidor, o VSCode abre assim mesmo e conta o que houve com cada um.
    const algum = feitos.some((feito) => feito.status === 'fulfilled' || (feito.reason as ErroDosArquivos).status !== 404)
    if (algum) {
      useJanelasStore().abrir('vscode', { arquivos: nomes }, { silencioso: useBloqueioStore().estado !== 'livre' })
      return
    }
    history.replaceState(history.state, '', `/${location.search}${location.hash}`)
    const texto = nomes.length === 1 ? `O arquivo "${nomes[0]}" não existe ou já expirou.` : 'Os arquivos deste endereço não existem ou já expiraram.'
    useBloqueioStore().aoDestravar(() => useAvisosStore().avisar(texto, 'aviso', 8000))
  } finally {
    liberar()
  }
}
