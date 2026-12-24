import { shallowRef } from 'vue'
import { defineStore } from 'pinia'
import { pedirAlbum } from '@/servicos/fotos'
import type { Album } from '@/tipos/arquivos'

/** O álbum, buscado uma vez para a janela Fotos e para a aba do VSCode. Depois de um erro, chamar de novo tenta de novo. */
export const useFotosStore = defineStore('fotos', () => {
  const estado = shallowRef<'carregando' | 'ok' | 'erro'>('carregando')
  const album = shallowRef<Album | null>(null)
  let emAndamento: Promise<void> | null = null

  async function pedir(): Promise<void> {
    estado.value = 'carregando'
    try {
      album.value = await pedirAlbum()
      estado.value = 'ok'
    } catch {
      estado.value = 'erro'
    } finally {
      emAndamento = null
    }
  }

  function buscar(): Promise<void> {
    if (album.value) return Promise.resolve()
    emAndamento ??= pedir()
    return emAndamento
  }

  return { estado, album, buscar }
})
