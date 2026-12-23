import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@/estilos/principal.css'
import { useModoDeEntrada } from '@/composables/useModoDeEntrada'
import { iniciarDiagnostico, registrarErro } from '@/sistema/diagnostico'

iniciarDiagnostico()
useModoDeEntrada()

/** A vitrine só existe em desenvolvimento: no build esta escolha some, e ela com o resto. */
async function escolherRaiz() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('vitrine')) return import('@/vitrine/Vitrine.vue')
  return import('@/App.vue')
}

const { default: raiz } = await escolherRaiz()
const aplicacao = createApp(raiz)
aplicacao.config.errorHandler = (erro, _instancia, origem) => {
  registrarErro(erro, origem)
  if (import.meta.env.DEV) console.error(erro)
}
aplicacao.use(createPinia()).mount('#app')
