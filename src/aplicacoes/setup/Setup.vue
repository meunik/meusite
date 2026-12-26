<script setup lang="ts">
import { computed, onMounted, useTemplateRef, watch } from 'vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import Secao from '@/componentes/base/Secao.vue'
import type { ArgsApp } from '@/tipos/sistema'
import CartaoDePeca from './componentes/CartaoDePeca.vue'
import { grupos } from './pecas'

const { args } = defineProps<{ args: ArgsApp }>()

const COLUNAS = { 2: '@xl:grid-cols-2', 3: '@xl:grid-cols-2 @3xl:grid-cols-3' }

const raiz = useTemplateRef<HTMLElement>('raiz')
/** `args.destaque` vem do endereço ou do chat: 'gpu', 'mouse,teclado' ou uma lista. */
const pedidos = computed(() => new Set(String(args.destaque ?? '').split(',').map((pedido) => pedido.trim())))
const destacado = (item?: string) => item !== undefined && pedidos.value.has(item)

/** Rola só a janela: `scrollIntoView` rolaria também o que está em volta. */
function irParaDestaque() {
  if (!raiz.value) return
  const alvo = [...raiz.value.querySelectorAll<HTMLElement>('[data-item]')].find((no) => destacado(no.dataset.item))
  if (alvo) raiz.value.scrollTop = alvo.offsetTop - 16
  else if (pedidos.value.has('tudo')) raiz.value.scrollTop = 0
}

onMounted(irParaDestaque)
watch(() => args, irParaDestaque, { flush: 'post' })
</script>

<template>
  <EstadoVazio v-if="!grupos.length" icone="app:setup" titulo="Os dados do setup não foram carregados." />
  <div
    v-else
    ref="raiz"
    role="region"
    aria-label="Peças do setup"
    tabindex="0"
    data-foco-inicial
    class="rolagem relative min-h-0 flex-1 p-4 focus-visible:-outline-offset-2 @xl:p-6"
  >
    <div class="mx-auto flex max-w-350 flex-col gap-6">
      <Secao v-for="grupo in grupos" :key="grupo.item" :titulo="grupo.titulo" :data-item="grupo.item">
        <ul class="grid grid-cols-1 gap-3" :class="COLUNAS[grupo.colunas]">
          <CartaoDePeca
            v-for="(peca, indice) in grupo.pecas"
            :key="indice"
            :peca="peca"
            :destacada="destacado(grupo.item) || destacado(peca.item)"
          />
        </ul>
      </Secao>
    </div>
  </div>
</template>
