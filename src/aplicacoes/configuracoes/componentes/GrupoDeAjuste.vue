<script setup lang="ts" generic="Id extends string">
import { computed } from 'vue'
import CartaoDeOpcao from '@/componentes/base/CartaoDeOpcao.vue'
import GrupoDeOpcoes from '@/componentes/base/GrupoDeOpcoes.vue'
import Icone from '@/componentes/base/Icone.vue'
import { usePele } from '@/composables/usePele'
import type { Opcao } from '@/tipos/opcoes'
import TelaAtual from './TelaAtual.vue'

/** Uma página de aparência inteira: a tela como está (onde o sistema mostra) e um painel de escolha única. */
const { colunas = 3 } = defineProps<{
  titulo: string
  detalhe: string
  icone: string
  opcoes: Opcao<Id>[]
  atual: Id
  colunas?: number
}>()
defineEmits<{ escolher: [id: Id] }>()
defineSlots<{ previa(props: { id: Id }): unknown }>()

const pele = usePele()
const ajustes = computed(() => pele.value.ajustes)
const dentro = computed(() => ajustes.value.grupo === 'titulo-dentro')
</script>

<template>
  <div class="rolagem relative min-h-0 flex-1 p-4 @min-[640px]:px-6">
    <div class="mx-auto flex max-w-350 flex-col gap-5">
      <TelaAtual v-if="ajustes.comTelaAtual" />

      <section :aria-label="titulo" class="flex flex-col gap-2" :class="{ 'gap-4 rounded-medio bg-cartao p-4': dentro }">
        <header class="flex items-center gap-4" :class="{ 'px-1': !dentro }">
          <Icone v-if="dentro" :nome="icone" :tamanho="20" class="text-icone-normal" />
          <div class="min-w-0">
            <h3 :class="dentro ? 'text-corpo font-normal' : 'text-corpo'">{{ titulo }}</h3>
            <p class="text-mini text-texto-secundario">{{ detalhe }}</p>
          </div>
        </header>
        <div :class="{ 'rounded-grande bg-cartao p-3': !dentro }">
          <GrupoDeOpcoes :rotulo="titulo" :colunas="colunas">
            <CartaoDeOpcao
              v-for="opcao in opcoes"
              :key="opcao.id"
              :formato="ajustes.opcao"
              :titulo="opcao.titulo"
              :descricao="opcao.descricao"
              :selecionado="opcao.id === atual"
              :data-foco-inicial="opcao.id === atual || undefined"
              @escolher="$emit('escolher', opcao.id)"
            >
              <template #previa><slot name="previa" :id="opcao.id" /></template>
            </CartaoDeOpcao>
          </GrupoDeOpcoes>
        </div>
      </section>

      <p class="px-1 text-mini text-texto-secundario">As escolhas ficam guardadas neste navegador.</p>
    </div>
  </div>
</template>
