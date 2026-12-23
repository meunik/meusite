import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@/estilos/principal.css'
import AreaDeTrabalho from '@/componentes/sistema/AreaDeTrabalho.vue'
import { iniciarDiagnostico, marcarPronto } from '@/sistema/diagnostico'
import { executarAcao } from '@/sistema/acoes'
import { useJanelasStore } from '@/stores/janelas'
import { usePreferenciasStore } from '@/stores/preferencias'
import Prova from './Prova.vue'
import { contagem } from './contagem'

/**
 * Página de prova: `npx vite --config testes/janelas/prova.config.ts`, em `/testes/janelas/prova.html`.
 * Parâmetros: `abrir=a,b`, `tema`, `so` e `real=1`, que troca a barra mínima pela área de trabalho de verdade.
 */
iniciarDiagnostico()
const pinia = createPinia()
const busca = new URLSearchParams(location.search)
createApp(busca.has('real') ? AreaDeTrabalho : Prova).use(pinia).mount('#app')

const store = useJanelasStore(pinia)
const preferencias = usePreferenciasStore(pinia)
preferencias.definirTema(busca.get('tema') ?? 'seilaColor')
preferencias.definirPele(busca.get('so') ?? 'windows')
for (const app of (busca.get('abrir') ?? '').split(',').filter(Boolean)) store.abrir(app)
Object.assign(window, { prova: { store, contagem, executarAcao } })
marcarPronto()
