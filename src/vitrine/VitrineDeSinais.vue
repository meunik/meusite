<script setup lang="ts">
import Aviso from '@/componentes/base/Aviso.vue'
import Botao from '@/componentes/base/Botao.vue'
import Carregando from '@/componentes/base/Carregando.vue'
import Cartao from '@/componentes/base/Cartao.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import Etiqueta from '@/componentes/base/Etiqueta.vue'
import LinkExterno from '@/componentes/base/LinkExterno.vue'
import Secao from '@/componentes/base/Secao.vue'

const tipos = ['info', 'sucesso', 'aviso', 'erro'] as const
</script>

<template>
  <Secao titulo="Etiqueta, Aviso e estados" icone="lucide:tag">
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap gap-2">
        <Etiqueta>Neutra</Etiqueta>
        <Etiqueta tom="destaque" icone="lucide:git-fork">Destaque</Etiqueta>
        <Etiqueta tom="aviso">Aviso</Etiqueta>
        <Etiqueta clicavel>Clicável</Etiqueta>
      </div>
      <Aviso v-for="tipo in tipos" :key="tipo" :tipo="tipo" :texto="`Aviso do tipo ${tipo}`">
        <Botao tamanho="pequeno" variante="fantasma" icone="lucide:x" rotulo="Dispensar" />
      </Aviso>
      <p>
        <LinkExterno endereco="https://github.com/meunik" rotulo="Link externo" />,
        <LinkExterno endereco="https://github.com/meunik" rotulo="tom cartão" tom="cartao" />,
        <LinkExterno endereco="https://github.com/meunik" rotulo="tom herdado" tom="herdado" />,
        <LinkExterno endereco="javascript:alert(1)" rotulo="link recusado" />
      </p>
      <Carregando texto="Carregando com texto" />
      <Cartao espaco="nenhum">
        <EstadoVazio icone="lucide:cloud-off" titulo="Não carregou" texto="O texto explica o que houve e o que dá para fazer.">
          <Botao>Tentar de novo</Botao>
        </EstadoVazio>
      </Cartao>
    </div>
  </Secao>
</template>
