<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import { abaDaExtensao, type Extensao } from '../../arquivos/extensoes'
import { useEditorStore } from '../../stores/editor'

/** Uma aplicação publicada; clicar a abre numa aba. Usada em Extensões e na Pesquisa. */
const { extensao } = defineProps<{ extensao: Extensao }>()

const editor = useEditorStore()
const aba = computed(() => abaDaExtensao(extensao))
</script>

<template>
  <ItemDeLista :titulo="extensao.nome" :detalhe="extensao.hostname" :ativo="editor.ativa === aba.caminho" :title="extensao.endereco" class="py-1.5" @click="editor.abrir(aba)">
    <template #antes>
      <img v-if="aba.imagem" :src="aba.icone" alt="" class="size-10 shrink-0 rounded-medio bg-campo object-contain p-1" />
      <span v-else class="grid size-10 shrink-0 place-items-center rounded-medio bg-campo"><Icone :nome="aba.icone" :tamanho="28" /></span>
    </template>
  </ItemDeLista>
</template>
