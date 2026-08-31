import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useRouter } from 'vue-router'

export function usePermissoes() {
  const authStore = useAuthStore()
  const router = useRouter()

  const estaAutenticado = computed(() => authStore.estaAutenticado)
  const eAdmin = computed(() => authStore.eAdmin)
  const usuario = computed(() => authStore.usuario)

  const podeAcessarAdmin = computed(() => {
    return estaAutenticado.value && eAdmin.value
  })

  const verificarPermissaoAdmin = () => {
    if (!podeAcessarAdmin.value) {
      console.error('Acesso negado: Apenas administradores podem acessar este recurso')
      return false
    }
    return true
  }

  const redirecionarSeNaoAdmin = () => {
    if (!podeAcessarAdmin.value) {
      router.push('/')
      return false
    }
    return true
  }

  return {
    estaAutenticado,
    eAdmin,
    usuario,
    podeAcessarAdmin,
    verificarPermissaoAdmin,
    redirecionarSeNaoAdmin
  }
}
