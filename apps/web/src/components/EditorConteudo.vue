<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { useEditorAbas } from '@/composables/useEditorAbas'
import { useGithubStore } from '@/stores/github'
import { useAuthStore } from '@/stores/auth'

const { abas, abaAtivaId } = useEditorAbas()
const githubStore = useGithubStore()
const authStore = useAuthStore()

// Permissão exigida para montar cada componente sensível (issue 003).
// 'admin' → precisa estar autenticado e ser admin; 'autenticado' → só logado.
const permissoesComponente = {
  'curriculo/editor/EditorCurriculoConteudo': 'admin',
  'auth/GerenciarUsuariosConteudo': 'admin',
  'auth/GerenciarExtensoesConteudo': 'admin',
  'auth/AlterarSenhaConteudo': 'autenticado',
}

// Componentes especiais carregados dinamicamente apenas quando necessários
const MarkdownViewer = defineAsyncComponent(() => import('@/components/MarkdownViewer.vue'))
const IframeViewer = defineAsyncComponent(() => import('@/components/IframeViewer.vue'))

// Mapa de componentes que podem ser carregados dinamicamente
const componentesDisponiveis = {
  'bemVindo/BemVindo': () => import('@/components/bemVindo/BemVindo.vue'),
  'bemVindo/Readme': () => import('@/components/bemVindo/Readme.vue'),
  'bemVindo/Setup': () => import('@/components/bemVindo/Setup.vue'),
  'curriculo/Curriculo': () => import('@/components/curriculo/Curriculo.vue'),
  'curriculo/editor/EditorCurriculoConteudo': () => import('@/components/curriculo/editor/EditorCurriculoConteudo.vue'),
  'auth/AlterarSenhaConteudo': () => import('@/components/auth/AlterarSenhaConteudo.vue'),
  'auth/GerenciarUsuariosConteudo': () => import('@/components/auth/GerenciarUsuariosConteudo.vue'),
  'auth/GerenciarExtensoesConteudo': () => import('@/components/auth/GerenciarExtensoesConteudo.vue'),
  'Fotos': () => import('@/components/Fotos.vue'),
}

const abaAtual = computed(() => {
  return abas.value.find(aba => aba.id === abaAtivaId.value)
})

// true quando a aba atual pede um componente cuja permissão o usuário não tem.
const semPermissao = computed(() => {
  const nome = abaAtual.value?.componente
  const exigida = nome && permissoesComponente[nome]
  if (!exigida) return false
  if (exigida === 'admin') return !(authStore.estaAutenticado && authStore.eAdmin)
  if (exigida === 'autenticado') return !authStore.estaAutenticado
  return false
})

const componenteDinamico = computed(() => {
  if (!abaAtual.value || !abaAtual.value.componente) return null
  if (semPermissao.value) return null

  const componenteLoader = componentesDisponiveis[abaAtual.value.componente]

  if (!componenteLoader) {
    console.warn(`Componente não encontrado no mapa: ${abaAtual.value.componente}`)
    return null
  }

  return defineAsyncComponent(componenteLoader)
})

const estaCarregandoConteudo = computed(() => {
  if (!abaAtual.value || !abaAtual.value.isGithubRepo || !abaAtual.value.repoData) return false
  const chave = `${abaAtual.value.repoData.owner.login}/${abaAtual.value.repoData.name}`
  return githubStore.carregandoReadme[chave] || false
})

const caminhoDaAba = computed(() => {
  return abaAtual.value?.caminho || abaAtual.value?.titulo || ''
})

const ehUrl = computed(() => {
  return caminhoDaAba.value.startsWith('http://') || caminhoDaAba.value.startsWith('https://')
})
</script>

<template>
  <div class="flex-1 flex flex-col bg-principal overflow-hidden">
    <div v-if="!abaAtual" class="flex items-center justify-center w-full h-full text-texto-secundario">
      <div class="text-center">
        <h2 class="text-2xl font-normal m-0 mb-3 text-texto-principal">Bem-vindo ao site do Marcos</h2>
        <p class="text-sm m-0">Abra um arquivo para começar a editar</p>
      </div>
    </div>
    <div v-else class="flex flex-col h-full">
      <div class="px-4 pt-2 pb-0.5 bg-principal border-b border-borda-secundaria text-texto-principal text-xs">
        <a 
          v-if="ehUrl" 
          :href="caminhoDaAba" 
          target="_blank" 
          rel="noopener noreferrer"
          class="font-mono text-texto-destaque hover:underline"
        >
          {{ caminhoDaAba }}
        </a>
        <span v-else class="font-mono">{{ caminhoDaAba }}</span>
      </div>
      <div class="flex-1" :class="['markdown', 'componente', 'iframe'].includes(abaAtual.tipoEditor) ? 'overflow-auto' : 'overflow-hidden'">
        <div v-if="estaCarregandoConteudo" class="flex items-center justify-center h-full">
          <div class="flex flex-col items-center gap-2 text-texto-secundario">
            <UIcon name="line-md:loading-twotone-loop" class="text-[32px]" />
            <span class="text-sm">Carregando conteúdo...</span>
          </div>
        </div>
        <IframeViewer
          v-else-if="abaAtual.tipoEditor === 'iframe'"
          :url="abaAtual.url"
          :passar-tema="abaAtual.passarTema || false"
        />
        <div
          v-else-if="semPermissao"
          class="flex items-center justify-center h-full text-texto-secundario"
        >
          <div class="text-center max-w-sm px-6">
            <UIcon name="line-md:alert-circle" class="text-3xl mb-3 text-yellow-500" />
            <p class="text-sm">Você não tem permissão para acessar este conteúdo.</p>
          </div>
        </div>
        <component
          v-else-if="componenteDinamico"
          :is="componenteDinamico"
          v-bind="abaAtual.componenteProps || {}"
        />
        <MarkdownViewer v-else-if="abaAtual.tipoEditor === 'markdown'" :conteudo="abaAtual.conteudo" class="p-6 text-texto-principal leading-relaxed" />
        <textarea
          v-else
          v-model="abaAtual.conteudo"
          class="w-full h-full p-4 bg-principal border-none text-texto-principal font-mono text-sm leading-relaxed resize-none outline-none overflow-auto placeholder:text-texto-secundario"
          placeholder="Digite seu código aqui..."
          spellcheck="false"
        ></textarea>
      </div>
    </div>
  </div>
</template>
