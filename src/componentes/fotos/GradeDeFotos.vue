<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { enderecoDaFoto } from '@/servicos/fotos'
import type { Foto } from '@/tipos/arquivos'

/** Linhas de mesma altura, sem cortar foto: cada uma cresce na medida da própria proporção. */
defineProps<{ fotos: Foto[] }>()
defineEmits<{ abrir: [indice: number] }>()

const botoes = useTemplateRef<HTMLButtonElement[]>('botoes')
defineExpose({ focar: (indice: number) => botoes.value?.[indice]?.focus() })

// Vezes cem: com a soma abaixo de 1, uma foto em pé sozinha na linha não chegaria até o fim dela.
const medida = ({ proporcao }: Foto) => ({ flexGrow: proporcao * 100, flexBasis: `calc(var(--linha) * ${proporcao})`, aspectRatio: proporcao })
</script>

<template>
  <!-- O último item ocupa a sobra da linha final, para as fotos dela não esticarem. -->
  <ul class="rolagem flex min-h-0 flex-1 flex-wrap content-start gap-2 p-3 [--linha:120px] after:grow-[99999] after:content-[''] @lg:[--linha:200px]">
    <li v-for="(foto, indice) in fotos" :key="foto.id" class="max-w-full" :style="medida(foto)">
      <button
        ref="botoes"
        type="button"
        :aria-label="`Abrir a foto ${indice + 1} de ${fotos.length}`"
        class="block size-full cursor-zoom-in overflow-hidden rounded-medio bg-campo"
        @click="$emit('abrir', indice)"
      >
        <img
          :src="enderecoDaFoto(foto.id, 'miniatura')"
          alt=""
          loading="lazy"
          decoding="async"
          class="size-full object-cover transition-transform duration-(--duracao-media) ease-suave hover:scale-103"
        />
      </button>
    </li>
  </ul>
</template>
