<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const email = ref('')
const senha = ref('')
const erro = ref('')
const carregando = ref(false)

const emit = defineEmits(['login-sucesso'])

const fazerLogin = async () => {
  if (!email.value || !senha.value) {
    erro.value = 'Por favor, preencha todos os campos'
    return
  }

  carregando.value = true
  erro.value = ''

  const sucesso = await authStore.login(email.value, senha.value)

  if (sucesso) {
    emit('login-sucesso')
  } else {
    erro.value = authStore.erro
  }

  carregando.value = false
}

const handleSubmit = (e) => {
  e.preventDefault()
  fazerLogin()
}
</script>

<template>
  <div class="flex justify-center min-h-full px-3 py-10 bg-principal">
    <div class="w-full">
      <div class="text-center mb-8">
        <h1 class="text-2xl font-semibold text-texto-principal mb-2">Bem-vindo</h1>
        <p class="text-sm text-texto-secundario">Faça login para continuar</p>
      </div>

      <form @submit="handleSubmit" class="flex flex-col gap-2">
        <div class="flex flex-col gap-1">
          <label for="email" class="text-[13px] font-medium text-texto-principal">E-mail</label>
          <input
            id="email"
            v-model="email"
            type="email"
            class="w-full px-3 py-2 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)] disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="seu@email.com"
            :disabled="carregando"
            required
          />
        </div>

        <div class="flex flex-col gap-1">
          <label for="senha" class="text-[13px] font-medium text-texto-principal">Senha</label>
          <input
            id="senha"
            v-model="senha"
            type="password"
            class="w-full px-3 py-2 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)] disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="••••••••"
            :disabled="carregando"
            required
          />
        </div>

        <div v-if="erro" class="px-3 py-3 bg-[rgba(244,67,54,0.1)] border border-[rgba(244,67,54,0.3)] rounded text-[#f44336] text-[13px] text-center">
          {{ erro }}
        </div>

        <button
          type="submit"
          class="w-full px-3 py-3 text-sm font-semibold text-white bg-botao border-none rounded cursor-pointer transition-all mt-2 hover:bg-botao-hover disabled:opacity-60 disabled:cursor-not-allowed"
          :disabled="carregando"
        >
          <span v-if="!carregando">Entrar</span>
          <span v-else>Entrando...</span>
        </button>
      </form>
    </div>
  </div>
</template>
