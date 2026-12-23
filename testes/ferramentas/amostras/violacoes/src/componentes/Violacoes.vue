<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ ativo: boolean }>()
const dado: any = null // espera: any
const lista = [] as Array<any> // espera: any
// @ts-ignore espera: any
const classes = computed(() => (props.ativo ? 'border-b p-2' : 'p-2')) // espera: borda
const cor = '#ff189a' // espera: cor
const fundo = `linear-gradient(rgb(0 0 0), ${cor})` // espera: cor
const estilo = { color: 'red' } // espera: cor
const mover = (el: HTMLElement) => el.animate([{ opacity: 0 }], { duration: 300 }) // espera: duracao
const escrever = (el: HTMLElement) => { el.innerHTML = 'x' } // espera: v-html
</script>

<template>
  <section class="bg-white p-4"><!-- espera: cor -->
    <p class="text-[#123]">um</p><!-- espera: cor -->
    <p class="hover:bg-red-500/50">dois</p><!-- espera: cor -->
    <p class="bg-[red]">três</p><!-- espera: cor -->
    <p class="md:hover:border-t">quatro</p><!-- espera: borda -->
    <p class="ring">cinco</p><!-- espera: borda -->
    <p class="divide-y">seis</p><!-- espera: borda -->
    <p :class="{ border: ativo }">sete</p><!-- espera: borda -->
    <p :class="['p-2', ativo && 'outline-1']">oito</p><!-- espera: borda -->
    <p class="h-px bg-campo" /><!-- espera: borda -->
    <p class="shadow-[0_0_0_1px_var(--foco)]">nove</p><!-- espera: borda -->
    <button class="outline-none">dez</button><!-- espera: foco -->
    <p class="transition duration-300">onze</p><!-- espera: duracao -->
    <p class="animate-[girar_1s_linear]">doze</p><!-- espera: duracao -->
    <p style="color: red">treze</p><!-- espera: cor -->
    <svg fill="#fff" stroke="black" /><!-- espera: cor -->
    <hr><!-- espera: borda -->
    <div v-html="dado" /><!-- espera: v-html -->
    <p>{{ (lista as any).length }}</p><!-- espera: any -->
    <p :style="[estilo, fundo]" :class="classes" @click="mover($el), escrever($el)" />
  </section>
</template>

<style>/* espera: estilo */
.a { color: #abc; } /* espera: cor */
.b { background: hotpink; } /* espera: cor */
.c { border-top: 1px solid var(--foco); } /* espera: borda */
.d { box-shadow: inset 0 -1px 0 var(--foco); } /* espera: borda */
.e { outline: none; } /* espera: foco */
.f { transition: opacity 200ms; } /* espera: duracao */
.g { @apply p-2; } /* espera: estilo */
.h {
  height: 1px; /* espera: borda */
  background: var(--foco);
}
@media (prefers-reduced-motion: reduce) { .i { opacity: 1; } } /* espera: duracao */
</style>
