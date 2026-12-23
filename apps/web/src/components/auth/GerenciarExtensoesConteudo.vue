<script setup lang="ts">
// "Extensões" na UI = recurso "servers" da API (GET/POST/PUT/DELETE /api/servers).
// São atalhos para serviços do portfólio. O vocabulário da UI foi unificado em
// "extensão" (issue 015); a rota/schema do backend seguem como `server`.
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { usePermissoes } from '@/composables/usePermissoes'
import ModalDinamico from '@/components/common/ModalDinamico.vue'
import ErrorMessage from '@/components/common/ErrorMessage.vue'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:9101/api'

const authStore = useAuthStore()
const { podeAcessarAdmin } = usePermissoes()
const servidores = ref([])
const carregando = ref(false)
const erro = ref(null)
const sucesso = ref(null)

// Modal de criar/editar
const modalAberto = ref(false)
const modoEdicao = ref(false)
const servidorEditando = ref(null)
const formulario = ref({
  id: '',
  hostname: '',
  nome: '',
  url: '',
  icone: '',
  corFundo: '',
  posicao: 0,
  novo: false,
  personalizado: false
})

// Modal de confirmação de exclusão
const modalExclusaoAberto = ref(false)
const servidorParaExcluir = ref(null)

const carregarServidores = async () => {
  try {
    carregando.value = true
    erro.value = null
    const response = await axios.get(`${API_URL}/servers`, {
      headers: {
        'Authorization': `Bearer ${authStore.token}`
      }
    })
    servidores.value = response.data.sort((a, b) => a.posicao - b.posicao)
  } catch (err) {
    erro.value = 'Erro ao carregar extensões: ' + (err.response?.data?.message || err.message)
  } finally {
    carregando.value = false
  }
}

const abrirModalCriar = () => {
  modoEdicao.value = false
  servidorEditando.value = null
  formulario.value = {
    id: '',
    hostname: '',
    nome: '',
    url: '',
    icone: '',
    corFundo: '',
    posicao: servidores.value.length,
    novo: false,
    personalizado: true
  }
  modalAberto.value = true
}

const abrirModalEditar = (servidor) => {
  modoEdicao.value = true
  servidorEditando.value = servidor
  formulario.value = {
    id: servidor.id,
    hostname: servidor.hostname,
    nome: servidor.nome,
    url: servidor.url,
    icone: servidor.icone || '',
    corFundo: servidor.corFundo || '',
    posicao: servidor.posicao,
    novo: servidor.novo,
    personalizado: servidor.personalizado
  }
  modalAberto.value = true
}

const fecharModal = () => {
  modalAberto.value = false
  erro.value = null
  sucesso.value = null
}

const salvarServidor = async () => {
  try {
    erro.value = null
    sucesso.value = null

    if (!formulario.value.id || !formulario.value.hostname || !formulario.value.nome || !formulario.value.url) {
      erro.value = 'Preencha todos os campos obrigatórios'
      return
    }

    if (modoEdicao.value) {
      await axios.put(`${API_URL}/servers/${servidorEditando.value._id}`, formulario.value, {
        headers: {
          'Authorization': `Bearer ${authStore.token}`
        }
      })
      sucesso.value = 'Extensão atualizada com sucesso!'
    } else {
      await axios.post(`${API_URL}/servers`, formulario.value, {
        headers: {
          'Authorization': `Bearer ${authStore.token}`
        }
      })
      sucesso.value = 'Extensão criada com sucesso!'
    }

    setTimeout(() => {
      fecharModal()
      carregarServidores()
    }, 1500)
  } catch (err) {
    erro.value = err.response?.data?.message || err.message
  }
}

const abrirModalExclusao = (servidor) => {
  servidorParaExcluir.value = servidor
  modalExclusaoAberto.value = true
}

const fecharModalExclusao = () => {
  modalExclusaoAberto.value = false
  servidorParaExcluir.value = null
}

const confirmarExclusao = async () => {
  try {
    erro.value = null
    await axios.delete(`${API_URL}/servers/${servidorParaExcluir.value._id}`, {
      headers: {
        'Authorization': `Bearer ${authStore.token}`
      }
    })
    sucesso.value = 'Extensão excluída com sucesso!'
    fecharModalExclusao()
    
    setTimeout(() => {
      sucesso.value = null
      carregarServidores()
    }, 1500)
  } catch (err) {
    erro.value = 'Erro ao excluir extensão: ' + (err.response?.data?.message || err.message)
    fecharModalExclusao()
  }
}

onMounted(() => {
  if (podeAcessarAdmin.value) {
    carregarServidores()
  }
})
</script>

<template>
  <div class="h-full flex flex-col bg-principal text-texto-principal overflow-hidden">
    <div v-if="!podeAcessarAdmin" class="flex-1 flex items-center justify-center p-6">
      <ErrorMessage mensagem="Acesso negado. Apenas administradores podem gerenciar extensões." />
    </div>

    <div v-else class="h-full flex flex-col">
      <!-- Header -->
      <div class="flex items-center justify-between px-6 py-4 border-b border-borda-principal">
        <div>
          <h1 class="text-xl font-semibold text-texto-principal">Gerenciar Extensões</h1>
          <p class="text-sm text-texto-secundario mt-1">Gerencie as extensões (atalhos para serviços) disponíveis</p>
        </div>
        <button
        @click="abrirModalCriar"
        class="flex items-center gap-2 px-4 py-2 bg-botao text-white rounded cursor-pointer transition-all hover:bg-botao-hover disabled:opacity-60 disabled:cursor-not-allowed"
        :disabled="!authStore.eAdmin"
      >
        <UIcon name="line-md:plus" class="w-4 h-4" />
        <span>Nova Extensão</span>
      </button>
    </div>

    <!-- Mensagens -->
    <div v-if="erro" class="mx-6 mt-4 px-3 py-3 bg-[rgba(244,67,54,0.1)] border border-[rgba(244,67,54,0.3)] rounded text-[#f44336] text-[13px]">
      {{ erro }}
    </div>
    <div v-if="sucesso" class="mx-6 mt-4 px-3 py-3 bg-[rgba(76,175,80,0.1)] border border-[rgba(76,175,80,0.3)] rounded text-[#4caf50] text-[13px]">
      {{ sucesso }}
    </div>

    <!-- Loading -->
    <div v-if="carregando" class="flex-1 flex items-center justify-center">
      <div class="text-texto-secundario">Carregando extensões...</div>
    </div>

    <!-- Lista de extensões -->
    <div v-else class="flex-1 overflow-auto px-6 py-4 sm-scrollbar">
      <div v-if="servidores.length === 0" class="text-center text-texto-secundario py-8">
        Nenhuma extensão cadastrada
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full border-collapse">
          <thead>
            <tr class="border-b border-borda-principal">
              <th class="text-left px-3 py-3 text-sm font-semibold text-texto-secundario">Posição</th>
              <th class="text-left px-3 py-3 text-sm font-semibold text-texto-secundario">ID</th>
              <th class="text-left px-3 py-3 text-sm font-semibold text-texto-secundario">Nome</th>
              <th class="text-left px-3 py-3 text-sm font-semibold text-texto-secundario">Hostname</th>
              <th class="text-left px-3 py-3 text-sm font-semibold text-texto-secundario">URL</th>
              <th class="text-left px-3 py-3 text-sm font-semibold text-texto-secundario">Status</th>
              <th class="text-right px-3 py-3 text-sm font-semibold text-texto-secundario">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="servidor in servidores"
              :key="servidor._id"
              class="border-b border-borda-principal hover:bg-hover transition-colors"
            >
              <td class="px-3 py-3 text-sm text-texto-principal">{{ servidor.posicao }}</td>
              <td class="px-3 py-3 text-sm font-mono text-texto-principal">{{ servidor.id }}</td>
              <td class="px-3 py-3 text-sm text-texto-principal">{{ servidor.nome }}</td>
              <td class="px-3 py-3 text-sm text-texto-principal">{{ servidor.hostname }}</td>
              <td class="px-3 py-3 text-sm">
                <a :href="servidor.url" target="_blank" class="text-borda-destaque hover:underline">
                  {{ servidor.url }}
                </a>
              </td>
              <td class="px-3 py-3 text-sm">
                <div class="flex gap-2">
                  <span
                    v-if="servidor.novo"
                    class="px-2 py-1 text-xs bg-[rgba(33,150,243,0.2)] text-[#2196f3] rounded"
                  >
                    Novo
                  </span>
                  <span
                    v-if="servidor.personalizado"
                    class="px-2 py-1 text-xs bg-[rgba(156,39,176,0.2)] text-[#ab47bc] rounded"
                  >
                    Personalizado
                  </span>
                </div>
              </td>
              <td class="px-3 py-3 text-sm">
                <div class="flex items-center justify-end gap-2">
                  <button
                    @click="abrirModalEditar(servidor)"
                    class="p-2 hover:bg-hover rounded transition-colors text-icone-normal hover:text-icone-hover"
                    title="Editar"
                  >
                    <UIcon name="line-md:edit" class="w-4 h-4" />
                  </button>
                  <button
                    @click="abrirModalExclusao(servidor)"
                    class="p-2 hover:bg-hover rounded transition-colors text-icone-normal hover:text-[#f44336]"
                    title="Excluir"
                  >
                    <UIcon name="line-md:remove" class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Criar/Editar -->
    <ModalDinamico
      :aberto="modalAberto"
      :titulo="modoEdicao ? 'Editar Extensão' : 'Nova Extensão'"
      largura="600px"
      @fechar="fecharModal"
    >
      <div class="flex flex-col gap-4">
        <div v-if="erro" class="px-3 py-3 bg-[rgba(244,67,54,0.1)] border border-[rgba(244,67,54,0.3)] rounded text-[#f44336] text-sm">
          {{ erro }}
        </div>
        <div v-if="sucesso" class="px-3 py-3 bg-[rgba(76,175,80,0.1)] border border-[rgba(76,175,80,0.3)] rounded text-[#4caf50] text-sm">
          {{ sucesso }}
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-texto-principal">ID *</label>
          <input
            v-model="formulario.id"
            type="text"
            :disabled="modoEdicao"
            class="w-full px-3 py-2 bg-input border border-borda-principal rounded outline-none transition-all focus:border-borda-destaque disabled:opacity-50"
            placeholder="extensao-exemplo"
          />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-texto-principal">Hostname *</label>
          <input
            v-model="formulario.hostname"
            type="text"
            class="w-full px-3 py-2 bg-input border border-borda-principal rounded outline-none transition-all focus:border-borda-destaque"
            placeholder="Exemplo"
          />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-texto-principal">Nome *</label>
          <input
            v-model="formulario.nome"
            type="text"
            class="w-full px-3 py-2 bg-input border border-borda-principal rounded outline-none transition-all focus:border-borda-destaque"
            placeholder="Minha Extensão"
          />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-texto-principal">URL *</label>
          <input
            v-model="formulario.url"
            type="url"
            class="w-full px-3 py-2 bg-input border border-borda-principal rounded outline-none transition-all focus:border-borda-destaque"
            placeholder="https://exemplo.com"
          />
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-texto-principal">Ícone</label>
          <input
            v-model="formulario.icone"
            type="text"
            class="w-full px-3 py-2 bg-input border border-borda-principal rounded outline-none transition-all focus:border-borda-destaque"
            placeholder="nome-do-icone"
          />
          <p class="text-xs text-texto-secundario mt-1">Nome do ícone do sistema de ícones</p>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-texto-principal">Cor de Fundo</label>
          <input
            v-model="formulario.corFundo"
            type="text"
            class="w-full px-3 py-2 bg-input border border-borda-principal rounded outline-none transition-all focus:border-borda-destaque"
            placeholder="#007ACC"
          />
          <p class="text-xs text-texto-secundario mt-1">Código hexadecimal da cor</p>
        </div>

        <div>
          <label class="block text-sm font-medium mb-2 text-texto-principal">Posição</label>
          <input
            v-model.number="formulario.posicao"
            type="number"
            min="0"
            class="w-full px-3 py-2 bg-input border border-borda-principal rounded outline-none transition-all focus:border-borda-destaque"
          />
        </div>

        <div class="flex gap-4">
          <label class="flex items-center gap-2 cursor-pointer">
            <input
              v-model="formulario.novo"
              type="checkbox"
              class="w-4 h-4"
            />
            <span class="text-sm text-texto-principal">Marcar como Novo</span>
          </label>

          <label class="flex items-center gap-2 cursor-pointer">
            <input
              v-model="formulario.personalizado"
              type="checkbox"
              class="w-4 h-4"
            />
            <span class="text-sm text-texto-principal">Personalizado</span>
          </label>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2">
          <button
            @click="fecharModal"
            class="px-4 py-2 bg-transparent border border-borda-principal text-texto-principal hover:bg-hover rounded transition-colors"
          >
            Cancelar
          </button>
          <button
            @click="salvarServidor"
            class="px-4 py-2 bg-botao text-white rounded hover:bg-botao-hover transition-colors"
          >
            {{ modoEdicao ? 'Salvar' : 'Criar' }}
          </button>
        </div>
      </template>
    </ModalDinamico>

    <!-- Modal Confirmação Exclusão -->
    <ModalDinamico
      :aberto="modalExclusaoAberto"
      titulo="Confirmar Exclusão"
      largura="400px"
      @fechar="fecharModalExclusao"
    >
      <div class="flex flex-col gap-4">
        <p class="text-texto-principal">Tem certeza que deseja excluir a extensão <strong>{{ servidorParaExcluir?.nome }}</strong>?</p>
        <p class="text-sm text-texto-secundario">Esta ação não pode ser desfeita.</p>
      </div>

      <template #footer>
        <div class="flex justify-end gap-2">
          <button
            @click="fecharModalExclusao"
            class="px-4 py-2 bg-transparent border border-borda-principal text-texto-principal hover:bg-hover rounded transition-colors"
          >
            Cancelar
          </button>
          <button
            @click="confirmarExclusao"
            class="px-4 py-2 bg-[#f44336] text-white rounded hover:bg-[#d32f2f] transition-colors"
          >
            Excluir
          </button>
        </div>
      </template>
    </ModalDinamico>
    </div>
  </div>
</template>

<style scoped>
</style>
