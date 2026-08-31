<script setup lang="ts">
import { ref } from 'vue'
import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

defineProps({
  dados: {
    type: Object,
    required: true
  }
})

const authStore = useAuthStore()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:9101/api'
const API_ORIGEM = API_URL.replace(/\/api\/?$/, '')

const inputArquivo = ref<HTMLInputElement | null>(null)
const enviando = ref(false)
const erroUpload = ref('')

const aoSelecionarArquivo = async (evento: Event, dados: Record<string, any>) => {
  const alvo = evento.target as HTMLInputElement
  const arquivo = alvo.files?.[0]
  if (!arquivo) return

  erroUpload.value = ''
  enviando.value = true
  try {
    const form = new FormData()
    form.append('file', arquivo)
    const { data } = await axios.post(`${API_URL}/upload`, form, {
      headers: { Authorization: `Bearer ${authStore.token}` }
    })
    // Salva URL absoluta para funcionar como <img src> na visualização.
    dados.foto = data.url?.startsWith('http') ? data.url : `${API_ORIGEM}${data.url}`
  } catch (err: any) {
    erroUpload.value = err.response?.data?.message || err.message || 'Falha no upload'
  } finally {
    enviando.value = false
    if (alvo) alvo.value = ''
  }
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">Nome</label>
      <input
        v-model="dados.nome"
        type="text"
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors"
      />
    </div>
    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">Sobrenome</label>
      <input
        v-model="dados.sobreNome"
        type="text"
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors"
      />
    </div>
    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">Cargo</label>
      <input
        v-model="dados.cargo"
        type="text"
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors"
      />
    </div>
    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">Email</label>
      <input
        v-model="dados.email"
        type="email"
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors"
      />
    </div>
    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">Telefone</label>
      <input
        v-model="dados.telefone"
        type="tel"
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors"
      />
    </div>
    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">Localização</label>
      <input
        v-model="dados.localizacao"
        type="text"
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors"
      />
    </div>

    <!-- Foto: upload ou URL -->
    <div class="space-y-2">
      <label class="block text-xs font-medium text-texto-secundario">Foto</label>
      <div class="flex items-start gap-3">
        <img
          v-if="dados.foto"
          :src="dados.foto"
          alt="Prévia da foto"
          class="w-16 h-16 rounded-full object-cover border border-borda-principal shrink-0"
        />
        <div class="flex-1 space-y-2">
          <input
            v-model="dados.foto"
            type="url"
            placeholder="Cole uma URL de imagem ou envie um arquivo"
            class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors"
          />
          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="inputArquivo?.click()"
              :disabled="enviando"
              class="px-3 py-1.5 bg-hover text-texto-principal rounded text-xs font-medium hover:bg-borda-principal transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {{ enviando ? 'Enviando...' : 'Enviar arquivo' }}
            </button>
            <button
              v-if="dados.foto"
              type="button"
              @click="dados.foto = ''"
              class="px-3 py-1.5 text-xs text-texto-secundario hover:text-[#f44336] transition-colors"
            >
              Remover
            </button>
          </div>
          <input
            ref="inputArquivo"
            type="file"
            accept="image/*"
            class="hidden"
            @change="(e) => aoSelecionarArquivo(e, dados)"
          />
          <p v-if="erroUpload" class="text-xs text-[#f44336]">{{ erroUpload }}</p>
        </div>
      </div>
    </div>

    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">Resumo</label>
      <textarea
        v-model="dados.resumo"
        rows="4"
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors sm-scrollbar"
      ></textarea>
    </div>
  </div>
</template>
