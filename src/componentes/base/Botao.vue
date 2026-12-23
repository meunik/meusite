<script setup lang="ts">
import { computed } from 'vue'
import Icone from './Icone.vue'
import { enderecoSeguro } from '@/utilitarios/endereco'

const { variante = 'neutro', tamanho = 'medio', icone, rotulo, href, ativo = undefined, desativado } = defineProps<{
  variante?: 'neutro' | 'primario' | 'fantasma'
  tamanho?: 'pequeno' | 'medio'
  icone?: string
  /** Para botão só de ícone: vira `aria-label` e `title`. */
  rotulo?: string
  /** Vira `<a>` em outra aba; endereço recusado deixa o botão desativado. */
  href?: string
  /** Botão de liga e desliga: vira `aria-pressed`. */
  ativo?: boolean
  desativado?: boolean
}>()
const slots = defineSlots<{ default?(): unknown }>()

const VARIANTES = {
  neutro: 'bg-campo shadow-brilho text-texto-principal hover:bg-hover hover:text-texto-titulo',
  primario: 'bg-primario shadow-brilho text-primario-texto hover:bg-primario-hover',
  fantasma: 'text-texto-principal hover:bg-hover hover:text-texto-titulo'
}
const TAMANHOS = {
  medio: { comTexto: 'min-h-9 px-4 gap-2 text-pequeno', soIcone: 'size-9', icone: 18 },
  pequeno: { comTexto: 'min-h-7 px-2.5 gap-1.5 text-mini', soIcone: 'size-7', icone: 14 }
}

const endereco = computed(() => (href ? enderecoSeguro(href) : ''))
const inativo = computed(() => desativado || (Boolean(href) && !endereco.value))
const atributos = computed(() =>
  endereco.value && !inativo.value
    ? { href: endereco.value, target: '_blank', rel: 'noopener noreferrer' }
    : { type: 'button', disabled: inativo.value, 'aria-pressed': ativo }
)
</script>

<template>
  <component
    :is="endereco && !inativo ? 'a' : 'button'"
    v-bind="atributos"
    class="inline-flex shrink-0 items-center justify-center rounded-botao font-semibold no-underline transition-colors duration-(--duracao-rapida) ease-suave disabled:pointer-events-none disabled:opacity-55"
    :class="[
      ativo ? 'bg-ativo text-texto-titulo hover:bg-hover' : VARIANTES[variante],
      slots.default ? TAMANHOS[tamanho].comTexto : TAMANHOS[tamanho].soIcone
    ]"
    :aria-label="rotulo"
    :title="rotulo"
  >
    <Icone v-if="icone" :nome="icone" :tamanho="TAMANHOS[tamanho].icone" />
    <slot />
  </component>
</template>
