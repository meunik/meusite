<script setup lang="ts">
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import { DADOS } from '@/dados'
import { useJanelasStore } from '@/stores/janelas'

/** O cartão da primeira tela: quem é o Marcos e com o que ele trabalha. Tocar abre o currículo. */
const janelas = useJanelasStore()
const { informacoesPessoais: pessoa, habilidades } = DADOS.curriculo
const stacks = habilidades.flatMap((categoria) => categoria.itens).flatMap((item) => item.icone ?? [])
</script>

<template>
  <section
    aria-label="Sobre mim"
    class="relative mx-auto flex w-full max-w-110 flex-col gap-5 rounded-barra bg-(--fundo-widget) p-6 text-texto-titulo shadow-flutuante transition-[scale] duration-(--duracao-media) ease-suave active:scale-98 [@media(height<500px)]:max-w-180 [@media(height<500px)]:gap-3 [@media(height<500px)]:p-4"
  >
    <div>
      <h1 class="text-[2rem]/[1.15] font-semibold tracking-tight">{{ pessoa.nome }}</h1>
      <p class="mt-1 text-medio text-destaque-claro claro:text-destaque-escuro">{{ pessoa.cargo }}</p>
    </div>
    <ListaDeTecnologias :icones="stacks" so-icones :tamanho="26" />
    <button type="button" aria-label="Abrir o currículo" class="absolute inset-0 rounded-[inherit]" @click="janelas.abrir('curriculo')" />
  </section>
</template>
