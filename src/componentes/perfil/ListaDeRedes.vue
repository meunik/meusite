<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import { DADOS } from '@/dados'
import type { Link } from '@/tipos/dominio'

const { tipos, soIcones, comCidade } = defineProps<{
  /** Só estes tipos (`'github'`, `'linkedin'`...); sem isto, todos. */
  tipos?: string[]
  soIcones?: boolean
  /** A cidade está na mesma lista dos dados, mas não é link. */
  comCidade?: boolean
}>()
const emit = defineEmits<{ click: [evento: MouseEvent] }>()

const itens = computed(() =>
  DADOS.curriculo.links.filter((link) => (link.url || comCidade) && (!tipos || tipos.includes(link.tipo)))
)

/** 'instagram' vira "Instagram". Cidade não é site; e-mail se explica pelo endereço. */
function siteDe({ tipo, titulo }: Link): string {
  if (tipo === 'cidade' || titulo.toLowerCase() === tipo) return ''
  return tipo === 'email' ? 'E-mail' : tipo.charAt(0).toUpperCase() + tipo.slice(1)
}

/** "Instagram: meunikmp": o título sozinho não diz de qual site é. */
function nomeCompleto(link: Link): string {
  return [siteDe(link), link.titulo].filter(Boolean).join(': ')
}
</script>

<template>
  <ul class="flex flex-wrap items-center gap-x-4 gap-y-2">
    <li v-for="link in itens" :key="link.tipo">
      <!-- O stop impede que abrir uma rede também destrave a tela de bloqueio. -->
      <LinkExterno
        v-if="link.url"
        :endereco="link.url"
        :title="nomeCompleto(link)"
        :aria-label="nomeCompleto(link)"
        tom="herdado"
        class="inline-flex items-center gap-2 no-underline! hover:underline!"
        :class="soIcones && 'size-9 justify-center rounded-pilula hover:bg-hover'"
        @click.stop="emit('click', $event)"
      >
        <Icone :nome="link.icone" :tamanho="18" />
        <span v-if="!soIcones">{{ link.tipo === 'email' ? link.titulo : nomeCompleto(link) }}</span>
      </LinkExterno>
      <span v-else class="inline-flex items-center gap-2">
        <Icone :nome="link.icone" :tamanho="18" />
        {{ link.titulo }}
      </span>
    </li>
  </ul>
</template>
