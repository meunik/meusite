<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import { useCurriculo } from '@/composables/useApi'
import { useAuthStore } from '@/stores/auth'
import axios from 'axios'
import AbaPessoais from './abas/AbaPessoais.vue'
import AbaReadme from './abas/AbaReadme.vue'
import AbaLinks from './abas/AbaLinks.vue'
import AbaHabilidades from './abas/AbaHabilidades.vue'
import AbaExperiencia from './abas/AbaExperiencia.vue'
import AbaFormacao from './abas/AbaFormacao.vue'
import AbaProjetos from './abas/AbaProjetos.vue'
import AbaIdiomas from './abas/AbaIdiomas.vue'
import LoadingMessage from '@/components/common/LoadingMessage.vue'
import ErrorMessage from '@/components/common/ErrorMessage.vue'
import ModalDinamico from '@/components/common/ModalDinamico.vue'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:9101/api'
const authStore = useAuthStore()
const toast = useToast()
const { curriculo, loading, error } = useCurriculo()
const dados = ref(null)
const salvando = ref(false)
const modalResetarAberto = ref(false)

// Garante que todos os campos editáveis existam, mesmo se a API devolver
// um currículo parcial (evita erro ao editar / dar push em array undefined).
const normalizar = (c) => {
  const d = JSON.parse(JSON.stringify(c || {}))
  d.informacoesPessoais = d.informacoesPessoais || {}
  d.readme = d.readme ?? ''
  for (const chave of ['links', 'habilidades', 'experiencia', 'formacao', 'projetos', 'idiomas']) {
    if (!Array.isArray(d[chave])) d[chave] = []
  }
  return d
}

// Carregar dados do currículo
onMounted(() => {
  if (curriculo.value) {
    dados.value = normalizar(curriculo.value)
  }
})

// Watch para atualizar dados quando curriculo carregar
watch(curriculo, (novoValor) => {
  if (novoValor && !dados.value) {
    dados.value = normalizar(novoValor)
  }
})

const abaSelecionada = ref('pessoais')

const abas = [
  { id: 'pessoais', titulo: 'Pessoais', icone: 'line-md:edit' },
  { id: 'readme', titulo: 'README', icone: 'line-md:document-code' },
  { id: 'links', titulo: 'Links', icone: 'line-md:link' },
  { id: 'habilidades', titulo: 'Habilidades', icone: 'line-md:briefcase-check-filled' },
  { id: 'experiencia', titulo: 'Experiência', icone: 'line-md:lightbulb-filled' },
  { id: 'formacao', titulo: 'Formação', icone: 'line-md:clipboard-twotone' },
  { id: 'projetos', titulo: 'Projetos', icone: 'line-md:briefcase-twotone' },
  { id: 'idiomas', titulo: 'Idiomas', icone: 'line-md:chat-round-dots' }
]

// Função para remover propriedades do MongoDB antes de enviar
const limparDadosMongoDB = (obj) => {
  if (!obj) return obj
  
  const objLimpo = JSON.parse(JSON.stringify(obj))
  
  // Remove propriedades do MongoDB
  delete objLimpo._id
  delete objLimpo.createdAt
  delete objLimpo.updatedAt
  delete objLimpo.__v
  
  return objLimpo
}

const salvarDados = async () => {
  if (!dados.value) return
  
  try {
    salvando.value = true
    
    // Limpar dados antes de enviar
    const dadosLimpos = limparDadosMongoDB(dados.value)
    
    await axios.put(`${API_URL}/curriculo`, dadosLimpos, {
      headers: {
        'Authorization': `Bearer ${authStore.token}`
      }
    })
    
    toast.add({
      title: 'Sucesso!',
      description: 'Currículo salvo com sucesso',
      color: 'green',
      icon: 'i-heroicons-check-circle'
    })
  } catch (err) {
    console.error('Erro ao salvar currículo:', err)
    
    toast.add({
      title: 'Erro ao salvar',
      description: err.response?.data?.message || err.message,
      color: 'red',
      icon: 'i-heroicons-x-circle'
    })
  } finally {
    salvando.value = false
  }
}

const resetarParaPadrao = () => {
  modalResetarAberto.value = true
}

const confirmarResetar = () => {
  if (curriculo.value) {
    dados.value = normalizar(curriculo.value)

    toast.add({
      title: 'Dados resetados',
      description: 'Clique em "Salvar" para confirmar as alterações',
      color: 'blue',
      icon: 'i-heroicons-arrow-path'
    })
  }
  modalResetarAberto.value = false
}

const cancelarResetar = () => {
  modalResetarAberto.value = false
}

const gerarMarkdown = () => {
  if (!dados.value) return ''
  const d = dados.value
  let md = `# ${d.informacoesPessoais.nome}\n## ${d.informacoesPessoais.cargo}\n\n`
  
  if (d.links.length > 0) {
    d.links.forEach(link => md += `[![${link.titulo}](https://img.shields.io/badge/${link.titulo}-${link.tipo}-blue)](${link.url}) `)
    md += '\n\n---\n\n'
  }
  
  md += `## 👤 Sobre Mim\n\n📧 ${d.informacoesPessoais.email}  \n`
  if (d.informacoesPessoais.telefone) md += `📱 ${d.informacoesPessoais.telefone}  \n`
  if (d.informacoesPessoais.localizacao) md += `📍 ${d.informacoesPessoais.localizacao}  \n`
  md += `\n${d.informacoesPessoais.resumo}\n\n---\n\n## 💻 Habilidades\n\n`
  
  d.habilidades.forEach(cat => {
    md += `### ${cat.categoria}\n`
    cat.itens.forEach(item => md += `- **${item.nome}** ${'█'.repeat(Math.floor(item.nivel / 5))} ${item.nivel}%\n`)
    md += '\n'
  })
  md += '---\n\n## 💼 Experiência Profissional\n\n'
  
  d.experiencia.forEach(exp => {
    md += `### ${exp.cargo}\n**${exp.empresa}** • ${exp.periodo}\n\n${exp.descricao}\n\n`
    if (exp.realizacoes.length > 0) {
      exp.realizacoes.forEach(r => md += `- ${r}\n`)
      md += '\n'
    }
  })
  
  md += '---\n\n## 🎓 Educação\n\n'
  d.formacao.forEach(edu => md += `### ${edu.curso}\n**${edu.instituicao}** • ${edu.periodo} • ${edu.status}\n\n`)
  
  if (d.projetos.length > 0) {
    md += '---\n\n## 🚀 Projetos\n\n'
    d.projetos.forEach(proj => {
      md += `### [${proj.nome}](${proj.url})\n${proj.descricao}\n\n`
      if (proj.tecnologias.length > 0) {
        proj.tecnologias.forEach(tech => md += `\`${tech}\` `)
        md += '\n\n'
      }
    })
  }
  
  if (d.idiomas.length > 0) {
    md += '---\n\n## 🌐 Idiomas\n\n'
    d.idiomas.forEach(idioma => md += `- **${idioma.idioma}**: ${idioma.nivel}\n`)
  }
  
  md += `\n---\n\n*Currículo atualizado em ${new Date().toLocaleDateString('pt-BR')}*\n`
  return md
}

// Manipuladores de Links
const adicionarLink = () => {
  if (!dados.value) return
  dados.value.links.push({ tipo: 'novo', titulo: 'Novo Link', url: 'https://', icone: 'mdi:link' })
}
const removerLink = (index) => {
  if (!dados.value) return
  dados.value.links.splice(index, 1)
}

// Manipuladores de Habilidades
const adicionarHabilidadeCategoria = () => {
  if (!dados.value) return
  dados.value.habilidades.push({ categoria: 'Nova Categoria', itens: [] })
}
const removerHabilidadeCategoria = (index) => {
  if (!dados.value) return
  dados.value.habilidades.splice(index, 1)
}
const adicionarHabilidadeItem = (catIndex) => {
  if (!dados.value) return
  dados.value.habilidades[catIndex].itens.push({ nome: 'Nova Habilidade', nivel: 50 })
}
const removerHabilidadeItem = (catIndex, itemIndex) => {
  if (!dados.value) return
  dados.value.habilidades[catIndex].itens.splice(itemIndex, 1)
}

// Manipuladores de Experiência
const adicionarExperiencia = () => {
  if (!dados.value) return
  dados.value.experiencia.push({ cargo: 'Novo Cargo', empresa: 'Nova Empresa', periodo: 'Mês Ano - Mês Ano', descricao: 'Descrição', realizacoes: [], stacks: [] })
}
const removerExperiencia = (index) => {
  if (!dados.value) return
  dados.value.experiencia.splice(index, 1)
}
const adicionarRealizacao = (expIndex) => {
  if (!dados.value) return
  dados.value.experiencia[expIndex].realizacoes.push('Nova realização')
}
const removerRealizacao = (expIndex, realIndex) => {
  if (!dados.value) return
  dados.value.experiencia[expIndex].realizacoes.splice(realIndex, 1)
}
const adicionarStack = (expIndex) => {
  if (!dados.value) return
  if (!dados.value.experiencia[expIndex].stacks) {
    dados.value.experiencia[expIndex].stacks = []
  }
  dados.value.experiencia[expIndex].stacks.push('devicon:laravel')
}
const removerStack = (expIndex, stackIndex) => {
  if (!dados.value) return
  dados.value.experiencia[expIndex].stacks.splice(stackIndex, 1)
}

// Manipuladores de Formação
const adicionarFormacao = () => {
  if (!dados.value) return
  dados.value.formacao.push({ curso: 'Novo Curso', instituicao: 'Nova Instituição', periodo: 'Ano - Ano', status: 'Em andamento' })
}
const removerFormacao = (index) => {
  if (!dados.value) return
  dados.value.formacao.splice(index, 1)
}

// Manipuladores de Projetos
const adicionarProjeto = () => {
  if (!dados.value) return
  dados.value.projetos.push({ nome: 'Novo Projeto', descricao: 'Descrição do projeto', tecnologias: [], url: 'https://' })
}
const removerProjeto = (index) => {
  if (!dados.value) return
  dados.value.projetos.splice(index, 1)
}
const adicionarTecnologia = (projIndex) => {
  if (!dados.value) return
  dados.value.projetos[projIndex].tecnologias.push('Nova Tecnologia')
}
const removerTecnologia = (projIndex, techIndex) => {
  if (!dados.value) return
  dados.value.projetos[projIndex].tecnologias.splice(techIndex, 1)
}

// Manipuladores de Idiomas
const adicionarIdioma = () => {
  if (!dados.value) return
  dados.value.idiomas.push({ idioma: 'Novo Idioma', nivel: 'Básico' })
}
const removerIdioma = (index) => {
  if (!dados.value) return
  dados.value.idiomas.splice(index, 1)
}
</script>

<template>
  <div class="h-full flex flex-col bg-principal text-texto-principal">
    
    <div v-if="loading" class="h-full flex items-center justify-center">
      <LoadingMessage message="Carregando currículo..." />
    </div>

    <div v-else-if="error" class="h-full flex items-center justify-center">
      <ErrorMessage message="Erro ao carregar currículo" />
    </div>

    <template v-else-if="dados">
      <div class="flex items-center justify-between px-4 py-3 bg-secundario border-b border-borda-principal">
      <div class="flex items-center gap-2 text-sm font-semibold">
        <UIcon name="line-md:file-document-filled" class="text-[18px]" />
        <span>Editor de Currículo</span>
      </div>
      <div class="flex gap-2">
        <button 
          @click="salvarDados" 
          :disabled="salvando"
          class="flex items-center gap-1 px-3 py-1.5 bg-destaque text-white rounded text-xs font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <UIcon :name="salvando ? 'line-md:loading-loop' : 'line-md:edit'" class="text-[16px]" />
          {{ salvando ? 'Salvando...' : 'Salvar' }}
        </button>
        <button 
          @click="resetarParaPadrao" 
          :disabled="salvando"
          class="flex items-center gap-1 px-3 py-1.5 bg-hover text-texto-principal rounded text-xs font-medium hover:bg-borda-principal transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <UIcon name="line-md:rotate-180" class="text-[16px]" />
          Resetar
        </button>
      </div>
    </div>

    <!-- Abas de navegação -->
    <div class="flex gap-0.5 px-4 bg-secundario border-b border-borda-principal overflow-x-auto">
      <button 
        v-for="aba in abas" 
        :key="aba.id" 
        @click="abaSelecionada = aba.id" 
        :class="[
          'flex items-center gap-2 px-4 py-2 text-xs whitespace-nowrap transition-colors border-b-2', 
          abaSelecionada === aba.id 
            ? 'text-destaque border-destaque' 
            : 'text-texto-secundario border-transparent hover:text-texto-principal'
        ]"
      >
        <UIcon :name="aba.icone" class="text-[14px]" />
        <span>{{ aba.titulo }}</span>
      </button>
    </div>

    <!-- Conteúdo das abas -->
    <div class="flex-1 overflow-y-auto p-6">
      <div class="max-w-3xl mx-auto">
        <AbaPessoais
          v-show="abaSelecionada === 'pessoais'"
          :dados="dados.informacoesPessoais"
        />

        <AbaReadme
          v-show="abaSelecionada === 'readme'"
          :dados="dados"
        />

        <AbaLinks
          v-show="abaSelecionada === 'links'" 
          :links="dados.links"
          @adicionar="adicionarLink"
          @remover="removerLink"
        />
        
        <AbaHabilidades 
          v-show="abaSelecionada === 'habilidades'" 
          :habilidades="dados.habilidades"
          @adicionar-categoria="adicionarHabilidadeCategoria"
          @remover-categoria="removerHabilidadeCategoria"
          @adicionar-item="adicionarHabilidadeItem"
          @remover-item="removerHabilidadeItem"
        />
        
        <AbaExperiencia 
          v-show="abaSelecionada === 'experiencia'" 
          :experiencias="dados.experiencia"
          @adicionar="adicionarExperiencia"
          @remover="removerExperiencia"
          @adicionar-realizacao="adicionarRealizacao"
          @remover-realizacao="removerRealizacao"
          @adicionar-stack="adicionarStack"
          @remover-stack="removerStack"
        />
        
        <AbaFormacao 
          v-show="abaSelecionada === 'formacao'" 
          :formacoes="dados.formacao"
          @adicionar="adicionarFormacao"
          @remover="removerFormacao"
        />
        
        <AbaProjetos 
          v-show="abaSelecionada === 'projetos'" 
          :projetos="dados.projetos"
          @adicionar="adicionarProjeto"
          @remover="removerProjeto"
          @adicionar-tecnologia="adicionarTecnologia"
          @remover-tecnologia="removerTecnologia"
        />
        
        <AbaIdiomas 
          v-show="abaSelecionada === 'idiomas'" 
          :idiomas="dados.idiomas"
          @adicionar="adicionarIdioma"
          @remover="removerIdioma"
        />
      </div>
    </div>
    </template>

    <!-- Modal de Confirmação de Reset -->
    <ModalDinamico
      :aberto="modalResetarAberto"
      titulo="Resetar Currículo"
      largura="450px"
      :mostrar-footer="true"
      @fechar="cancelarResetar"
      @confirmar="confirmarResetar"
      @cancelar="cancelarResetar"
    >
      <div class="flex flex-col gap-4">
        <div class="flex items-start gap-3">
          <UIcon name="line-md:alert-circle" class="text-yellow-500 text-2xl flex-shrink-0 mt-0.5" />
          <div class="flex-1">
            <p class="text-texto-principal text-sm leading-relaxed mb-2">
              Tem certeza que deseja <strong>resetar todos os dados</strong> para o padrão?
            </p>
            <p class="text-texto-secundario text-xs">
              Esta ação irá desfazer todas as alterações não salvas.
            </p>
          </div>
        </div>
      </div>
    </ModalDinamico>
  </div>
</template>
