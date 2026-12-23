<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue'
import SecaoDeOpcoes from '@/componentes/base/SecaoDeOpcoes.vue'
import CaixaDeMarcar from '@/componentes/base/CaixaDeMarcar.vue'
import Secao from '@/componentes/base/Secao.vue'
import { DADOS } from '@/dados'
import type { Escolha } from '../escolha'
import { quantoRolar } from '../rolagem'
import MiniaturaDoModelo from './MiniaturaDoModelo.vue'

const { escolha } = defineProps<{ escolha: Escolha }>()
defineEmits<{ modelo: [id: string]; secao: [id: string, mostrar: boolean] }>()

const modelos = DADOS.layoutsImpressao.map(({ id, nome, descricao }) => ({ id, titulo: nome, descricao }))
const painel = useTemplateRef<HTMLElement>('painel')

/** O chat pode pedir um modelo que está fora da vista. Quem rola é este painel ou, na janela estreita, o que o contém. */
function mostrarEscolhido() {
  const cartao = painel.value?.querySelector('[aria-checked="true"]')
  const rolagem = painel.value?.closest<HTMLElement>('[data-estreita]')
  const alvo = rolagem && rolagem.scrollHeight > rolagem.clientHeight ? rolagem : painel.value
  if (cartao && alvo) alvo.scrollTop += quantoRolar(cartao.getBoundingClientRect(), alvo.getBoundingClientRect(), alvo.offsetHeight)
}
onMounted(mostrarEscolhido)
watch(() => escolha.layout, mostrarEscolhido, { flush: 'post' })
defineExpose({ mostrarEscolhido })
</script>

<template>
  <div ref="painel" class="flex flex-col gap-5 p-4 @min-[720px]:rolagem">
    <Secao titulo="Seções" icone="lucide:list-checks">
      <div role="group" aria-label="Seções" class="grid grid-cols-2 gap-x-3">
        <CaixaDeMarcar
          v-for="secao in DADOS.secoesCurriculo"
          :key="secao.id"
          class="min-h-10 @min-[720px]:min-h-7"
          :rotulo="secao.nome"
          :model-value="!escolha.ocultar.includes(secao.id)"
          @update:model-value="$emit('secao', secao.id, $event)"
        />
      </div>
      <p class="mt-2 text-mini text-texto-secundario">Nome, cargo e contato sempre entram.</p>
    </Secao>

    <SecaoDeOpcoes
      titulo="Modelo"
      icone="lucide:layout-template"
      foco-inicial
      :opcoes="modelos"
      :atual="escolha.layout"
      @escolher="$emit('modelo', $event)"
    >
      <template #previa="{ id }"><MiniaturaDoModelo :id="id" /></template>
    </SecaoDeOpcoes>
  </div>
</template>
