<script setup lang="ts">
import Secao from '@/componentes/base/Secao.vue'
import { DADOS } from '@/dados'
import CartaoDeTrabalho from './CartaoDeTrabalho.vue'

/** Os sistemas de clientes e empregadores, por empresa. Não podem ter link nem imagem. */
const { trabalhos } = DADOS
</script>

<template>
  <Secao v-if="trabalhos.length" titulo="Projetos de trabalho">
    <p class="text-pequeno">Sistemas de clientes e empregadores. Por isso, sem link nem imagem: só o que cada um faz e onde atuei.</p>
    <div class="mt-4 flex flex-col gap-6">
      <Secao v-for="{ empresa, projetos } in trabalhos" :key="empresa" :titulo="empresa" :quantidade="projetos.length" :nivel="3" recolhivel>
        <ul class="grid grid-cols-1 gap-3 @3xl:grid-cols-2">
          <CartaoDeTrabalho v-for="trabalho in projetos" :key="trabalho.nome" :trabalho="trabalho" />
        </ul>
      </Secao>
    </div>
  </Secao>
</template>
