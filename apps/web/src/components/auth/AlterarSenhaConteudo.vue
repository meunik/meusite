<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

const senhaAtual = ref('')
const novaSenha = ref('')
const confirmarSenha = ref('')
const erro = ref('')
const sucesso = ref('')
const carregando = ref(false)

const emit = defineEmits(['senha-alterada', 'fechar'])

const validarFormulario = () => {
  if (!senhaAtual.value || !novaSenha.value || !confirmarSenha.value) {
    erro.value = 'Por favor, preencha todos os campos'
    return false
  }

  if (novaSenha.value.length < 6) {
    erro.value = 'A nova senha deve ter no mínimo 6 caracteres'
    return false
  }

  if (novaSenha.value !== confirmarSenha.value) {
    erro.value = 'As senhas não coincidem'
    return false
  }

  return true
}

const alterarSenha = async () => {
  erro.value = ''
  sucesso.value = ''

  if (!validarFormulario()) return

  carregando.value = true

  const resultado = await authStore.alterarSenha(senhaAtual.value, novaSenha.value)

  if (resultado) {
    sucesso.value = 'Senha alterada com sucesso!'
    senhaAtual.value = ''
    novaSenha.value = ''
    confirmarSenha.value = ''
    
    setTimeout(() => {
      emit('senha-alterada')
      emit('fechar')
    }, 2000)
  } else {
    erro.value = authStore.erro
  }

  carregando.value = false
}

const handleSubmit = (e) => {
  e.preventDefault()
  alterarSenha()
}
</script>

<template>
  <div class="flex items-center justify-center min-h-full px-5 py-10 bg-principal">
    <div class="w-full max-w-125 bg-secundario border border-borda-principal rounded-lg px-8 py-8 shadow-[0_4px_16px_rgba(0,0,0,0.2)]">
      <div class="text-center mb-8">
        <h1 class="text-2xl font-semibold text-texto-principal mb-2">Alterar Senha</h1>
        <p class="text-sm text-texto-secundario">Digite sua senha atual e a nova senha</p>
      </div>

      <form @submit="handleSubmit" class="flex flex-col gap-5">
        <div class="flex flex-col gap-2">
          <label for="senhaAtual" class="text-[13px] font-medium text-texto-principal">Senha Atual</label>
          <input
            id="senhaAtual"
            v-model="senhaAtual"
            type="password"
            class="w-full px-3 py-2.5 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)] disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="Digite sua senha atual"
            :disabled="carregando"
            required
          />
        </div>

        <div class="flex flex-col gap-2">
          <label for="novaSenha" class="text-[13px] font-medium text-texto-principal">Nova Senha</label>
          <input
            id="novaSenha"
            v-model="novaSenha"
            type="password"
            class="w-full px-3 py-2.5 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)] disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="Digite a nova senha (mínimo 6 caracteres)"
            :disabled="carregando"
            required
          />
        </div>

        <div class="flex flex-col gap-2">
          <label for="confirmarSenha" class="text-[13px] font-medium text-texto-principal">Confirmar Nova Senha</label>
          <input
            id="confirmarSenha"
            v-model="confirmarSenha"
            type="password"
            class="w-full px-3 py-2.5 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)] disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="Digite a nova senha novamente"
            :disabled="carregando"
            required
          />
        </div>

        <div v-if="erro" class="px-3 py-3 bg-[rgba(244,67,54,0.1)] border border-[rgba(244,67,54,0.3)] rounded text-[#f44336] text-[13px] text-center">
          {{ erro }}
        </div>

        <div v-if="sucesso" class="px-3 py-3 bg-[rgba(76,175,80,0.1)] border border-[rgba(76,175,80,0.3)] rounded text-[#4caf50] text-[13px] text-center">
          {{ sucesso }}
        </div>

        <div class="flex gap-3 mt-2">
          <button
            type="button"
            class="flex-1 px-3 py-3 text-sm font-semibold text-texto-principal bg-transparent border border-borda-principal rounded cursor-pointer transition-all hover:bg-hover disabled:opacity-60 disabled:cursor-not-allowed"
            @click="emit('fechar')"
            :disabled="carregando"
          >
            Cancelar
          </button>
          <button
            type="submit"
            class="flex-1 px-3 py-3 text-sm font-semibold text-white bg-botao border-none rounded cursor-pointer transition-all hover:bg-botao-hover disabled:opacity-60 disabled:cursor-not-allowed"
            :disabled="carregando"
          >
            <span v-if="!carregando">Alterar Senha</span>
            <span v-else>Alterando...</span>
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
