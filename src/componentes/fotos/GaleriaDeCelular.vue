<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import { enderecoDaFoto } from '@/servicos/fotos'
import type { Foto } from '@/tipos/arquivos'
import type { DefinicaoDeCelular } from '@/tipos/sistema'
import { porAno } from './porAno'

/** Como a galeria do aparelho: quadradinhos quase colados, por ano ou corridos. A mais nova vem primeiro. */
const { fotos, forma } = defineProps<{ fotos: Foto[]; forma: DefinicaoDeCelular['fotos'] }>()
defineEmits<{ abrir: [indice: number] }>()

const grupos = computed(() => porAno(fotos, forma.porAno))
const rolagem = useTemplateRef<HTMLElement>('rolagem')
const botao = (indice: number) => rolagem.value?.querySelector<HTMLElement>(`[data-foto="${indice}"]`)

defineExpose({
  focar(indice: number) {
    botao(indice)?.scrollIntoView({ block: 'nearest' })
    botao(indice)?.focus({ preventScroll: true })
  }
})
</script>

<template>
  <div ref="rolagem" class="rolagem min-h-0 flex-1 pb-4">
    <section v-for="grupo in grupos" :key="grupo.nome" :aria-label="grupo.nome || 'Fotos'">
      <h3 v-if="grupo.nome" class="px-4 pt-4 pb-2 text-corpo font-semibold text-texto-titulo">{{ grupo.nome }}</h3>
      <ul class="grid gap-0.5" :style="{ gridTemplateColumns: `repeat(auto-fill, minmax(max(84px, ${100 / forma.colunas}% - 2px), 1fr))` }">
        <li v-for="{ foto, indice } in grupo.itens" :key="foto.id" class="aspect-square">
          <button
            type="button"
            :data-foto="indice"
            :aria-label="`Abrir a foto ${indice + 1} de ${fotos.length}`"
            class="block size-full bg-campo focus-visible:-outline-offset-2"
            @click="$emit('abrir', indice)"
          >
            <img :src="enderecoDaFoto(foto.id, 'miniatura')" alt="" loading="lazy" decoding="async" class="size-full object-cover">
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
