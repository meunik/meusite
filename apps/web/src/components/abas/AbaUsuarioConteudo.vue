<script setup lang="ts">
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useEditorAbas } from '@/composables/useEditorAbas'
import LoginConteudo from '@/components/auth/LoginConteudo.vue'
import Icon from '@/assets/icons/Icon.vue'

const authStore = useAuthStore()
const { adicionarAba } = useEditorAbas()

const estaAutenticado = computed(() => authStore.estaAutenticado)
const nomeUsuario = computed(() => authStore.usuario?.nome || '')
const eAdmin = computed(() => authStore.eAdmin)

const abrirAlterarSenha = () => {
  adicionarAba('Alterar Senha', '', 'componente', 'alterar-senha', {
    componente: 'auth/AlterarSenhaConteudo',
    icone: {
      tipo: 'icon',
      valor: 'auth/chave'
    }
  })
}

const abrirGerenciarUsuarios = () => {
  adicionarAba('Gerenciar Usuários', '', 'componente', 'gerenciar-usuarios', {
    componente: 'auth/GerenciarUsuariosConteudo',
    icone: {
      tipo: 'icon',
      valor: 'auth/usuarios'
    }
  })
}

const abrirEditarCurriculo = () => {
  adicionarAba('Editor de Currículo', '', 'componente', 'curriculo-editor', {
    componente: 'curriculo/editor/EditorCurriculoConteudo',
    icone: {
      tipo: 'uicon',
      valor: 'line-md:file-document-filled'
    }
  })
}

const abrirGerenciarExtensoes = () => {
  adicionarAba('Gerenciar Extensões', '', 'componente', 'gerenciar-extensoes', {
    componente: 'auth/GerenciarExtensoesConteudo',
    icone: {
      tipo: 'icon',
      valor: 'extensoes'
    }
  })
}

const logout = () => {
  authStore.logout()
}
</script>

<template>
  <div class="text-texto-principal text-[13px] h-full overflow-hidden flex flex-col">
    <!-- Se não estiver autenticado, mostra o login -->
    <div v-if="!estaAutenticado" class="h-full overflow-auto sm-scrollbar">
      <LoginConteudo />
    </div>

    <!-- Se estiver autenticado, mostra menu de opções -->
    <div v-else class="h-full overflow-auto sm-scrollbar flex flex-col">
      <div class="px-3 py-4 border-b border-borda-principal">
        <div class="flex items-center gap-3 mb-2">
          <div class="flex items-center justify-center w-10 h-10 rounded-full bg-botao text-white text-base font-bold shrink-0">
            {{ nomeUsuario.charAt(0).toUpperCase() }}
          </div>
          <div class="flex-1 min-w-0">
            <div class="text-sm font-semibold text-texto-principal truncate">{{ nomeUsuario }}</div>
            <div class="text-xs text-texto-secundario">{{ eAdmin ? 'Administrador' : 'Usuário' }}</div>
          </div>
        </div>
      </div>

      <div class="flex-1 py-2">
        <div class="px-2 py-1 text-[11px] font-semibold text-texto-secundario uppercase tracking-wider">
          Menu
        </div>

        <button
          @click="abrirAlterarSenha"
          class="w-full flex items-center gap-3 px-3 py-2 cursor-pointer text-texto-principal text-[13px] transition-colors hover:bg-hover"
          title="Alterar Senha"
        >
          <Icon name="auth/chave" :size="16" class="shrink-0" />
          <span class="flex-1 text-left">Alterar Senha</span>
        </button>

        <template v-if="eAdmin">
          <div class="h-px bg-borda-principal my-2 mx-2"></div>
          
          <div class="px-2 py-1 text-[11px] font-semibold text-texto-secundario uppercase tracking-wider">
            Administração
          </div>

          <button
            @click="abrirGerenciarUsuarios"
            class="w-full flex items-center gap-3 px-3 py-2 cursor-pointer text-texto-principal text-[13px] transition-colors hover:bg-hover"
            title="Gerenciar Usuários"
          >
            <Icon name="auth/usuarios" :size="16" class="shrink-0" />
            <span class="flex-1 text-left">Gerenciar Usuários</span>
          </button>

          <button
            @click="abrirEditarCurriculo"
            class="w-full flex items-center gap-3 px-3 py-2 cursor-pointer text-texto-principal text-[13px] transition-colors hover:bg-hover"
            title="Editar Currículo"
          >
            <Icon name="auth/documento" :size="16" class="shrink-0" />
            <span class="flex-1 text-left">Editar Currículo</span>
          </button>

          <button
            @click="abrirGerenciarExtensoes"
            class="w-full flex items-center gap-3 px-3 py-2 cursor-pointer text-texto-principal text-[13px] transition-colors hover:bg-hover"
            title="Gerenciar Extensões"
          >
            <Icon name="extensoes" :size="16" class="shrink-0" />
            <span class="flex-1 text-left">Gerenciar Extensões</span>
          </button>
        </template>

        <div class="h-px bg-borda-principal my-2 mx-2"></div>

        <button
          @click="logout"
          class="w-full flex items-center gap-3 px-3 py-2 cursor-pointer text-texto-principal text-[13px] transition-colors hover:bg-hover"
          title="Sair"
        >
          <Icon name="auth/sair" :size="16" class="shrink-0" />
          <span class="flex-1 text-left">Sair</span>
        </button>
      </div>
    </div>
  </div>
</template>
