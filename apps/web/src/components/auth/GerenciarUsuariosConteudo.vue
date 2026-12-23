<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { usePermissoes } from '@/composables/usePermissoes'
import ModalDinamico from '@/components/common/ModalDinamico.vue'
import ErrorMessage from '@/components/common/ErrorMessage.vue'

const authStore = useAuthStore()
const { podeAcessarAdmin } = usePermissoes()

const usuarios = ref([])
const carregando = ref(false)
const erro = ref('')

// Modal de criação/edição
const modalAberto = ref(false)
const modoEdicao = ref(false)
const usuarioSelecionado = ref(null)
const formUsuario = ref({
  nome: '',
  email: '',
  senha: '',
  admin: false,
  ativo: true,
})

// Modal de confirmação de exclusão
const modalExclusao = ref(false)
const usuarioParaExcluir = ref(null)

const carregarUsuarios = async () => {
  // Não carregar se não estiver autenticado
  if (!authStore.estaAutenticado || !authStore.token) {
    console.log('Usuário não autenticado. Aguardando login...')
    return
  }
  
  carregando.value = true
  erro.value = ''

  try {
    usuarios.value = await authStore.listarUsuarios()
  } catch (error) {
    erro.value = 'Erro ao carregar usuários'
  } finally {
    carregando.value = false
  }
}

const abrirModalCriar = () => {
  modoEdicao.value = false
  usuarioSelecionado.value = null
  formUsuario.value = {
    nome: '',
    email: '',
    senha: '',
    admin: false,
    ativo: true,
  }
  modalAberto.value = true
}

const abrirModalEditar = (usuario) => {
  modoEdicao.value = true
  usuarioSelecionado.value = usuario
  formUsuario.value = {
    nome: usuario.nome,
    email: usuario.email,
    senha: '',
    admin: usuario.admin,
    ativo: usuario.ativo,
  }
  modalAberto.value = true
}

const salvarUsuario = async () => {
  erro.value = ''

  if (!formUsuario.value.nome || !formUsuario.value.email) {
    erro.value = 'Nome e e-mail são obrigatórios'
    return
  }

  if (!modoEdicao.value && !formUsuario.value.senha) {
    erro.value = 'Senha é obrigatória para novos usuários'
    return
  }

  try {
    if (modoEdicao.value) {
      const dados = {
        nome: formUsuario.value.nome,
        admin: formUsuario.value.admin,
        ativo: formUsuario.value.ativo,
      }
      await authStore.atualizarUsuario(usuarioSelecionado.value._id, dados)
    } else {
      await authStore.criarUsuario(
        formUsuario.value.email,
        formUsuario.value.senha,
        formUsuario.value.nome,
        formUsuario.value.admin
      )
    }

    modalAberto.value = false
    await carregarUsuarios()
  } catch (error) {
    erro.value = authStore.erro
  }
}

const confirmarExclusao = (usuario) => {
  usuarioParaExcluir.value = usuario
  modalExclusao.value = true
}

const excluirUsuario = async () => {
  try {
    await authStore.excluirUsuario(usuarioParaExcluir.value._id)
    modalExclusao.value = false
    usuarioParaExcluir.value = null
    await carregarUsuarios()
  } catch (error) {
    erro.value = authStore.erro
  }
}

onMounted(() => {
  // Só carregar se já estiver autenticado
  if (authStore.estaAutenticado && authStore.token) {
    carregarUsuarios()
  }
})

// Watch para carregar quando o token estiver disponível
watch(
  () => authStore.token,
  (novoToken) => {
    if (novoToken && !usuarios.value.length && !carregando.value) {
      carregarUsuarios()
    }
  },
  { immediate: false }
)
</script>

<template>
  <div class="px-6 py-6 bg-principal min-h-full">
    <div v-if="!podeAcessarAdmin" class="text-center py-10">
      <ErrorMessage mensagem="Acesso negado. Apenas administradores podem gerenciar usuários." />
    </div>

    <div v-else>
      <div class="flex justify-between items-center mb-6">
        <div>
          <h1 class="text-2xl font-semibold text-texto-principal mb-1">Gerenciar Usuários</h1>
          <p class="text-sm text-texto-secundario">Adicione, edite ou remova usuários do sistema</p>
        </div>
        <button @click="abrirModalCriar" class="px-4 py-2.5 text-sm font-medium border-none rounded cursor-pointer transition-all inline-flex items-center gap-2 bg-botao text-white hover:bg-botao-hover">
          <UIcon name="line-md:plus" class="w-4 h-4" />
          Novo Usuário
        </button>
      </div>
    </div>

    <div v-if="erro && !modalAberto" class="px-3 py-3 bg-[rgba(244,67,54,0.1)] border border-[rgba(244,67,54,0.3)] rounded text-[#f44336] text-[13px] mb-4">
      {{ erro }}
    </div>

    <div v-if="carregando" class="text-center py-10 text-texto-secundario">
      <p>Carregando usuários...</p>
    </div>

    <div v-else-if="usuarios.length === 0" class="text-center py-10 text-texto-secundario">
      <p>Nenhum usuário encontrado</p>
    </div>

    <div v-else class="bg-secundario border border-borda-principal rounded-lg overflow-hidden">
      <table class="w-full border-collapse">
        <thead class="bg-principal">
          <tr>
            <th class="px-4 py-3 text-left text-[13px] font-semibold text-texto-principal border-b border-borda-principal">Nome</th>
            <th class="px-4 py-3 text-left text-[13px] font-semibold text-texto-principal border-b border-borda-principal">E-mail</th>
            <th class="px-4 py-3 text-left text-[13px] font-semibold text-texto-principal border-b border-borda-principal">Tipo</th>
            <th class="px-4 py-3 text-left text-[13px] font-semibold text-texto-principal border-b border-borda-principal">Status</th>
            <th class="px-4 py-3 text-left text-[13px] font-semibold text-texto-principal border-b border-borda-principal">Ações</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="usuario in usuarios" :key="usuario._id" class="border-b border-borda-principal last:border-b-0 hover:bg-hover transition-colors">
            <td class="px-4 py-3 text-sm text-texto-principal">{{ usuario.nome }}</td>
            <td class="px-4 py-3 text-sm text-texto-principal">{{ usuario.email }}</td>
            <td class="px-4 py-3 text-sm">
              <span class="inline-block px-2 py-1 text-xs font-medium rounded" :class="usuario.admin ? 'bg-[rgba(156,39,176,0.2)] text-[#ab47bc]' : 'bg-[rgba(158,158,158,0.2)] text-[#9e9e9e]'">
                {{ usuario.admin ? 'Admin' : 'Usuário' }}
              </span>
            </td>
            <td class="px-4 py-3 text-sm">
              <span class="inline-block px-2 py-1 text-xs font-medium rounded" :class="usuario.ativo ? 'bg-[rgba(76,175,80,0.2)] text-[#4caf50]' : 'bg-[rgba(158,158,158,0.2)] text-[#9e9e9e]'">
                {{ usuario.ativo ? 'Ativo' : 'Inativo' }}
              </span>
            </td>
            <td class="px-4 py-3 text-sm">
              <div class="flex gap-2">
                <button @click="abrirModalEditar(usuario)" class="p-1.5 bg-transparent border-none cursor-pointer text-icone-normal rounded transition-all flex items-center justify-center hover:text-icone-hover hover:bg-hover" title="Editar">
                  <UIcon name="line-md:edit" class="w-4 h-4" />
                </button>
                <button
                  v-if="usuario._id !== authStore.usuario?.id"
                  @click="confirmarExclusao(usuario)"
                  class="p-1.5 bg-transparent border-none cursor-pointer text-icone-normal rounded transition-all flex items-center justify-center hover:text-[#f44336] hover:bg-hover"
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

    <!-- Modal de Criação/Edição -->
    <ModalDinamico
      :aberto="modalAberto"
      :titulo="modoEdicao ? 'Editar Usuário' : 'Novo Usuário'"
      largura="500px"
      @fechar="modalAberto = false"
    >
      <form @submit.prevent="salvarUsuario" class="flex flex-col gap-5">
        <div class="flex flex-col gap-2">
          <label class="text-[13px] font-medium text-texto-principal">Nome</label>
          <input
            v-model="formUsuario.nome"
            type="text"
            class="w-full px-3 py-2.5 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)]"
            placeholder="Nome completo"
            required
          />
        </div>

        <div class="flex flex-col gap-2">
          <label class="text-[13px] font-medium text-texto-principal">E-mail</label>
          <input
            v-model="formUsuario.email"
            type="email"
            class="w-full px-3 py-2.5 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)] disabled:opacity-50 disabled:cursor-not-allowed"
            placeholder="email@exemplo.com"
            :disabled="modoEdicao"
            required
          />
        </div>

        <div v-if="!modoEdicao" class="flex flex-col gap-2">
          <label class="text-[13px] font-medium text-texto-principal">Senha</label>
          <input
            v-model="formUsuario.senha"
            type="password"
            class="w-full px-3 py-2.5 text-sm text-texto-principal bg-input border border-borda-principal rounded outline-none transition-all focus:border-[#0e639c] focus:shadow-[0_0_0_2px_rgba(14,99,156,0.1)]"
            placeholder="Mínimo 6 caracteres"
            required
          />
        </div>

        <div class="flex gap-6">
          <label class="flex items-center gap-2 text-sm text-texto-principal cursor-pointer">
            <input
              v-model="formUsuario.admin"
              type="checkbox"
              class="w-4.5 h-4.5 cursor-pointer"
            />
            <span>Administrador</span>
          </label>

          <label class="flex items-center gap-2 text-sm text-texto-principal cursor-pointer">
            <input
              v-model="formUsuario.ativo"
              type="checkbox"
              class="w-4.5 h-4.5 cursor-pointer"
            />
            <span>Ativo</span>
          </label>
        </div>

        <div v-if="erro" class="px-3 py-3 bg-[rgba(244,67,54,0.1)] border border-[rgba(244,67,54,0.3)] rounded text-[#f44336] text-[13px] text-center">
          {{ erro }}
        </div>

        <div class="flex gap-3 mt-2">
          <button type="button" @click="modalAberto = false" class="flex-1 px-3 py-3 text-sm font-semibold text-texto-principal bg-transparent border border-borda-principal rounded cursor-pointer transition-all hover:bg-hover">
            Cancelar
          </button>
          <button type="submit" class="flex-1 px-3 py-3 text-sm font-semibold text-white bg-botao border-none rounded cursor-pointer transition-all hover:bg-botao-hover">
            {{ modoEdicao ? 'Salvar' : 'Criar' }}
          </button>
        </div>
      </form>
    </ModalDinamico>

    <!-- Modal de Confirmação de Exclusão -->
    <ModalDinamico
      :aberto="modalExclusao"
      titulo="Confirmar Exclusão"
      largura="400px"
      @fechar="modalExclusao = false"
    >
      <div class="text-center">
        <p class="text-texto-principal text-sm mb-4">Tem certeza que deseja excluir o usuário <strong>{{ usuarioParaExcluir?.nome }}</strong>?</p>
        <p class="text-texto-secundario text-[13px] italic">Esta ação não pode ser desfeita.</p>

        <div class="flex gap-3 mt-6">
          <button @click="modalExclusao = false" class="flex-1 px-3 py-3 text-sm font-semibold text-texto-principal bg-transparent border border-borda-principal rounded cursor-pointer transition-all hover:bg-hover">
            Cancelar
          </button>
          <button @click="excluirUsuario" class="flex-1 px-3 py-3 text-sm font-semibold text-white bg-[#f44336] border-none rounded cursor-pointer transition-all hover:bg-[#d32f2f]">
            Excluir
          </button>
        </div>
      </div>
    </ModalDinamico>
  </div>
</template>

<style scoped>
</style>
