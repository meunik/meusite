<script setup lang="ts">
import { computed } from 'vue'
import FotoDoMarcos from '@/componentes/perfil/FotoDoMarcos.vue'
import ListaDeRedes from '@/componentes/perfil/ListaDeRedes.vue'
import ListaDeTecnologias from '@/componentes/perfil/ListaDeTecnologias.vue'
import TempoDeProfissao from '@/componentes/perfil/TempoDeProfissao.vue'
import { useAmbiente } from '@/composables/useAmbiente'
import { usePele } from '@/composables/usePele'
import { DADOS } from '@/dados'

/** `lado`: foto à esquerda do texto; `centro`: empilhado; `cartao`: empilhado sobre fundo próprio, com a foto saindo por cima. */
const { disposicao } = defineProps<{ disposicao: 'lado' | 'centro' | 'cartao' }>()

const { ehCelular } = useAmbiente()
const pele = usePele()
const { informacoesPessoais: pessoa, habilidades } = DADOS.curriculo
const stacks = habilidades.flatMap((categoria) => categoria.itens).flatMap((item) => item.icone ?? [])

const tamanhoDaFoto = computed(() => (ehCelular.value ? 112 : disposicao === 'lado' ? 208 : 136))
/** O cargo é rosa e o papel também: um halo da cor do fundo, só atrás do texto, garante a leitura sem apagar o papel. */
const HALO = 'relative isolate before:absolute before:-inset-6 before:-z-1 before:rounded-[4rem] before:bg-papel-1/75 before:blur-2xl'
const CLASSES = {
  lado: 'sobre-papel md:flex-row md:items-center md:gap-12 md:text-left',
  centro: 'sobre-papel',
  cartao: 'text-texto-titulo md:before:hidden md:rounded-grande md:bg-cartao md:vidro md:px-16 md:py-12 md:shadow-janela'
}
const centrado = computed(() => ['justify-center', disposicao === 'lado' && 'md:justify-start'])
</script>

<template>
  <div class="flex flex-col items-center gap-6 text-center" :class="[HALO, CLASSES[disposicao]]">
    <FotoDoMarcos :tamanho="tamanhoDaFoto" class="shadow-flutuante" :class="[disposicao === 'cartao' && 'md:-mt-29', pele.celular && '[@media(height<560px)]:hidden']" />
    <div class="flex flex-col gap-5">
      <div>
        <h1 class="text-[2.5rem] leading-tight tracking-tight text-inherit md:text-[4rem]">{{ pessoa.nome }}</h1>
        <p class="text-medio text-destaque-claro md:text-grande claro:text-destaque-escuro">{{ pessoa.cargo }}</p>
      </div>
      <TempoDeProfissao :class="[centrado, pele.celular ? 'text-mini opacity-75' : 'text-corpo md:text-medio']" />
      <ListaDeTecnologias v-if="!pele.celular" :icones="stacks" :so-icones="ehCelular" :tamanho="26" class="mx-auto max-w-80 md:max-w-2xl" :class="centrado" />
      <ListaDeRedes :so-icones="ehCelular" :class="centrado" />
    </div>
  </div>
</template>
