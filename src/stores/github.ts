import { ref } from 'vue'
import { defineStore } from 'pinia'
import { ErroDoGithub, falhaForcada, lerGuardados, pedirReadme, pedirRepositorios } from '@/servicos/github'
import { ocupar } from '@/sistema/diagnostico'
import type { EstadoGithub, LeituraDeReadme, Repo } from '@/tipos/github'

/** Nenhuma busca daqui rejeita: falha vira `estado: 'erro'` ou `ok: false`, e quem mostra oferece o link do perfil. */
export const useGithubStore = defineStore('github', () => {
  const estado = ref<EstadoGithub>('nao-carregado')
  const itens = ref<Repo[]>([])
  const erro = ref<string | null>(null)

  let emAndamento: Promise<void> | null = null
  const readmes = new Map<string, Promise<LeituraDeReadme>>()

  function definir(novo: EstadoGithub, lista: Repo[] = [], mensagem: string | null = null) {
    estado.value = novo
    itens.value = lista
    erro.value = mensagem
  }

  async function irARede() {
    const liberar = ocupar()
    definir('carregando')
    try {
      definir('ok', await pedirRepositorios())
    } catch (falha) {
      definir('erro', [], (falha instanceof Error && falha.message) || 'Falha de rede')
    } finally {
      emAndamento = null
      liberar()
    }
  }

  /** Com a lista já em memória ou guardada, não vai à rede. Depois de um erro, chamar de novo tenta de novo. */
  async function buscarRepositorios(): Promise<void> {
    if (emAndamento) return emAndamento
    if (falhaForcada()) return definir('erro', [], 'Falha simulada pela URL')
    if (estado.value === 'ok') return
    const guardados = lerGuardados()
    if (guardados) return definir('ok', guardados)
    emAndamento = irARede()
    return emAndamento
  }

  async function lerReadme(nome: string): Promise<LeituraDeReadme> {
    const liberar = ocupar()
    try {
      return { ok: true, markdown: await pedirReadme(nome) }
    } catch (falha) {
      // 404 é definitivo (repositório sem README); o resto pode dar certo numa nova tentativa.
      if (falha instanceof ErroDoGithub && falha.status === 404) return { ok: false, markdown: '', ausente: true }
      readmes.delete(nome)
      return { ok: false, markdown: '' }
    } finally {
      liberar()
    }
  }

  async function buscarReadme(nome: string): Promise<LeituraDeReadme> {
    if (falhaForcada()) return { ok: false, markdown: '' }
    const pedido = readmes.get(nome) ?? lerReadme(nome)
    readmes.set(nome, pedido)
    return pedido
  }

  return { estado, itens, erro, buscarRepositorios, buscarReadme }
})
