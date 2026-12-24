<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Carregando from '@/componentes/base/Carregando.vue'
import { enderecoDaFoto } from '@/servicos/fotos'
import type { Foto } from '@/tipos/arquivos'

/** Uma foto por vez, no tamanho da janela. Setas trocam e Esc fecha. */
const { fotos } = defineProps<{ fotos: Foto[] }>()
const emit = defineEmits<{ fechar: [] }>()
const indice = defineModel<number>({ required: true })

const foto = computed(() => fotos[indice.value])
const estado = ref<'carregando' | 'ok' | 'erro'>('carregando')
watch(foto, () => { estado.value = 'carregando' })

const visor = useTemplateRef('visor')
onMounted(() => visor.value?.focus())

const trocar = (passo: number) => { indice.value = (indice.value + passo + fotos.length) % fotos.length }

/** A próxima já vem baixada: a troca não espera a rede. */
function aoCarregar() {
  estado.value = 'ok'
  const proxima = fotos[(indice.value + 1) % fotos.length]
  new Image().src = enderecoDaFoto(proxima.id, 'previa')
}

const TECLAS = new Map([['ArrowLeft', () => trocar(-1)], ['ArrowRight', () => trocar(1)], ['Escape', () => emit('fechar')]])
function aoTeclar(evento: KeyboardEvent) {
  const acao = evento.ctrlKey || evento.metaKey || evento.altKey ? undefined : TECLAS.get(evento.key)
  if (!acao) return
  evento.preventDefault()
  evento.stopPropagation()
  acao()
}
</script>

<template>
  <div
    ref="visor"
    role="dialog"
    :aria-label="`Foto ${indice + 1} de ${fotos.length}`"
    tabindex="-1"
    class="absolute inset-0 flex flex-col"
    @keydown="aoTeclar"
  >
    <div class="flex items-center justify-between gap-2 p-2">
      <p class="px-2 text-pequeno text-texto-secundario" aria-live="polite">{{ indice + 1 }} de {{ fotos.length }}</p>
      <Botao variante="fantasma" icone="lucide:x" rotulo="Fechar a foto" @click="$emit('fechar')" />
    </div>
    <div class="flex min-h-0 flex-1 items-center gap-2 px-2 pb-4">
      <Botao variante="fantasma" icone="lucide:chevron-left" rotulo="Foto anterior" @click="trocar(-1)" />
      <div class="relative h-full min-w-0 flex-1">
        <img
          :key="foto.id"
          :src="enderecoDaFoto(foto.id, 'previa')"
          :alt="`Foto ${indice + 1} de ${fotos.length}`"
          class="absolute inset-0 size-full object-contain transition-opacity duration-(--duracao-media) ease-suave"
          :class="{ 'opacity-0': estado !== 'ok' }"
          @load="aoCarregar"
          @error="estado = 'erro'"
        />
        <Carregando v-if="estado === 'carregando'" texto="Carregando a foto…" class="absolute inset-0" />
        <p v-else-if="estado === 'erro'" role="status" class="absolute inset-0 flex items-center justify-center text-texto-secundario">
          Não foi possível carregar esta foto.
        </p>
      </div>
      <Botao variante="fantasma" icone="lucide:chevron-right" rotulo="Próxima foto" @click="trocar(1)" />
    </div>
  </div>
</template>
