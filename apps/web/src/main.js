import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@/assets/css/style.css'
import '@/assets/css/dark.css'
import '@/assets/css/light.css'
import '@/assets/css/monokai.css'
import '@/assets/css/dracula.css'
import '@/assets/css/solarized.css'
import '@/assets/css/seilaColor.css'
import App from './App.vue'

import ui from '@nuxt/ui/vue-plugin'
import router from '@/router'
import i18n from '@/i18n/i18n'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'

const pinia = createPinia()
const app = createApp(App)
app.use(pinia)

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:9101/api'
const authStore = useAuthStore()

// INICIALIZAR SINCRONAMENTE do localStorage (sem validar o token ainda)
authStore.inicializar()

// Configurar interceptor de REQUEST para garantir que o token está sendo enviado
axios.interceptors.request.use(
  (config) => {
    const token = authStore.token || localStorage.getItem('token')
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Configurar interceptor do axios
axios.interceptors.response.use(
  (response) => response,
  async (error) => {
    const isOurAPI = error.config?.url?.includes(API_URL)
    
    if (isOurAPI && error.response && (error.response.status === 401 || error.response.status === 403)) {
      if (!authStore.verificandoToken) {
        await authStore.logout()
        if (router.currentRoute.value.path !== '/') {
          await router.push('/')
        }
      }
    }
    return Promise.reject(error)
  }
)

// Configurar o router
app.use(router)
app.use(i18n)
app.use(ui)

// Montar a aplicação
app.mount('#app')

// VALIDAR o token de forma ASSÍNCRONA após montar (em background)
if (authStore.token) {
  authStore.carregarUsuarioSalvo()
}