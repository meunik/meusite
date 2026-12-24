<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import type { DefinicaoDePele } from '@/tipos/sistema'
import type { Pagina } from '../paginas'

const { pagina, atual, aspecto } = defineProps<{
  pagina: Pagina
  detalhe?: string
  atual: boolean
  aspecto: DefinicaoDePele['ajustes']['lateral']
}>()
defineEmits<{ click: [] }>()

const EM_USO = {
  traco: 'bg-campo text-texto-titulo',
  cheio: 'bg-primario text-primario-texto',
  suave: 'bg-campo font-semibold text-texto-titulo',
  nenhum: 'text-texto-principal hover:bg-campo'
}
const cores = computed(() => (atual ? EM_USO[aspecto.emUso] : 'text-texto-principal hover:bg-campo'))
/** Sobre o fundo cheio, o texto fraco perderia contraste. */
const corDoDetalhe = computed(() => (atual && aspecto.emUso === 'cheio' ? '' : 'text-texto-secundario'))
</script>

<template>
  <button
    type="button"
    class="relative flex min-h-9 w-full items-center gap-3 rounded-medio px-3 py-1 text-left transition-colors duration-(--duracao-rapida)"
    :class="[cores, aspecto.emUso === 'nenhum' && 'min-h-12 text-medio']"
    :aria-current="atual ? 'page' : undefined"
    :data-ir-para="pagina.id"
    @click="$emit('click')"
  >
    <span v-if="atual && aspecto.emUso === 'traco'" class="absolute left-0 h-4 w-0.75 rounded-pilula bg-destaque" aria-hidden="true" />
    <span v-if="aspecto.icones === 'em-quadrados'" class="-ml-1 grid size-6 shrink-0 place-items-center rounded-[6px] text-papel-1" :class="pagina.cor">
      <Icone :nome="pagina.icone" :tamanho="15" />
    </span>
    <Icone v-else :nome="pagina.icone" :tamanho="18" />
    <span class="min-w-0 truncate">
      {{ pagina.titulo }}
      <span v-if="detalhe" class="block truncate text-mini" :class="corDoDetalhe">{{ detalhe }}</span>
    </span>
  </button>
</template>
