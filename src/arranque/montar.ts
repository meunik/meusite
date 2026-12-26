import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@/estilos/principal.css'
import { useModoDeEntrada } from '@/composables/useModoDeEntrada'
import { registrarErro } from '@/sistema/diagnostico'

/** Até quando a abertura espera as janelas do link terminarem de baixar; depois elas mostram o próprio carregamento. */
const PRAZO_DAS_JANELAS = 3000

/** A vitrine só existe em desenvolvimento: no build esta escolha some, e ela com o resto. */
async function escolherRaiz() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('vitrine')) return import('@/vitrine/Vitrine.vue')
  return import('@/App.vue')
}

const assentado = () => {
  const { pronto, ocupado } = document.documentElement.dataset
  return pronto === '1' && (ocupado ?? '0') === '0'
}

function esperarAssentar(): Promise<void> {
  const limite = performance.now() + PRAZO_DAS_JANELAS
  return new Promise((resolve) => {
    const olhar = () => (assentado() || performance.now() > limite ? resolve() : setTimeout(olhar, 50))
    olhar()
  })
}

/** Monta o site por baixo da abertura e termina quando ele está pronto para ser visto. */
export async function montar(): Promise<void> {
  useModoDeEntrada()
  const { default: raiz } = await escolherRaiz()
  const aplicacao = createApp(raiz)
  aplicacao.config.errorHandler = (erro, _instancia, origem) => {
    registrarErro(erro, origem)
    if (import.meta.env.DEV) console.error(erro)
  }
  aplicacao.use(createPinia()).mount('#app')
  await esperarAssentar()
}
