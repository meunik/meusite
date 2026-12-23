import { defineAsyncComponent } from 'vue'
import type { Component } from 'vue'
import Carregando from '@/componentes/base/Carregando.vue'
import { ocupar } from '@/sistema/diagnostico'
import { acharApp } from '@/sistema/registro'

const carregadas = new Map<string, Component>()

/** O componente da aplicação, baixado na primeira vez que ela abre. Se falhar, a próxima montagem tenta de novo. */
export function aplicacaoAssincrona(id: string): Component | null {
  const app = acharApp(id)
  if (!app) return null
  const pronta = carregadas.get(app.id)
  if (pronta) return pronta
  const nova = defineAsyncComponent({
    loadingComponent: Carregando,
    async loader() {
      const liberar = ocupar()
      try {
        return (await app.componente()).default
      } finally {
        liberar()
      }
    }
  })
  carregadas.set(app.id, nova)
  return nova
}
