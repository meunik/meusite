<script setup lang="ts">
import Cartao from '@/componentes/base/Cartao.vue'
import FotoDoMarcos from '@/componentes/perfil/FotoDoMarcos.vue'
import ListaDeRedes from '@/componentes/perfil/ListaDeRedes.vue'
import TempoDeProfissao from '@/componentes/perfil/TempoDeProfissao.vue'
import { DADOS } from '@/dados'

const { informacoesPessoais: pessoa, configuracoes } = DADOS.curriculo
const nomeCompleto = [pessoa.nome, pessoa.sobreNome].filter(Boolean).join(' ')
</script>

<template>
  <Cartao marca="header" espaco="grande" class="@lg:flex-row @lg:items-center @lg:gap-6">
    <FotoDoMarcos v-if="configuracoes?.mostrarFoto && pessoa.foto" :tamanho="104" />
    <div class="flex min-w-0 flex-col gap-1">
      <h2 class="text-enorme font-bold tracking-tight text-balance">{{ nomeCompleto }}</h2>
      <p class="text-medio font-semibold text-destaque-claro claro:text-destaque-escuro">{{ pessoa.cargo }}</p>
      <TempoDeProfissao class="text-pequeno [&_strong]:text-texto-titulo" />
      <ListaDeRedes com-cidade aria-label="Contato e links" class="mt-3 text-pequeno" />
    </div>
  </Cartao>
</template>
