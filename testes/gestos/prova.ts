import { createApp } from 'vue'
import { iniciarDiagnostico, marcarPronto } from '@/sistema/diagnostico'
import './prova.css'
import Prova from './Prova.vue'

// Página de prova dos gestos: /testes/gestos/prova.html, só com o servidor de desenvolvimento.
iniciarDiagnostico()
createApp(Prova).mount('#app')
marcarPronto()
