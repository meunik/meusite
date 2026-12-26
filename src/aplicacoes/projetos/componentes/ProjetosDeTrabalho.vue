<script setup lang="ts">
import Secao from '@/componentes/base/Secao.vue'
import { DADOS } from '@/dados'
import CartaoDeTrabalho from './CartaoDeTrabalho.vue'

/** Os sistemas de clientes e empregadores, por empresa. Não podem ter link nem imagem. */
const { trabalhos } = DADOS
const recolhidas = defineModel<Set<string>>('recolhidas', { required: true })

function mudar(empresa: string, aberta: boolean) {
  if (aberta) recolhidas.value.delete(empresa)
  else recolhidas.value.add(empresa)
}
</script>

<template>
  <Secao v-if="trabalhos.length" titulo="Projetos de trabalho">
    <p class="text-pequeno">Sistemas de clientes e empregadores. Por isso, sem link nem imagem: só o que cada um faz e onde atuei.</p>
    <div class="mt-4 flex flex-col gap-6">
      <!-- tabindex -1: recebe o foco quando o Currículo ou um link pede esta empresa. -->
      <Secao
        v-for="{ empresa, projetos } in trabalhos"
        :key="empresa"
        :titulo="empresa"
        :quantidade="projetos.length"
        :nivel="3"
        recolhivel
        :aberta="!recolhidas.has(empresa)"
        :data-empresa="empresa"
        tabindex="-1"
        class="rounded-medio"
        @update:aberta="mudar(empresa, $event)"
      >
        <ul class="grid grid-cols-[repeat(auto-fill,minmax(min(100%,22rem),1fr))] gap-3">
          <CartaoDeTrabalho v-for="trabalho in projetos" :key="trabalho.nome" :trabalho="trabalho" />
        </ul>
      </Secao>
    </div>
  </Secao>
</template>
