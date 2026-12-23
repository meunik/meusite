<script setup lang="ts">
import { computed } from 'vue'
import Icone from '@/componentes/base/Icone.vue'
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import { iconeDoArquivo } from '@/icones/arquivos'
import { nomeDe, paiDe } from '../../arquivos/arvore'
import { useArquivosStore } from '../../stores/arquivos'
import SecaoDoPainel from '../comum/SecaoDoPainel.vue'

/** Ilustrativo, e diz isso na tela: três alterações de exemplo mais o que o visitante criou ou editou. */
const EXEMPLOS = [
  { caminho: 'src/components/Main.vue', tipo: 'M' },
  { caminho: 'src/composables/useAbas.ts', tipo: 'M' },
  { caminho: 'src/composables/useRelogio.ts', tipo: 'U' }
] as const
const SINAIS = {
  M: { nome: 'Modificado', cor: 'text-aviso' },
  U: { nome: 'Novo', cor: 'text-sucesso' }
}

const arquivos = useArquivosStore()
const alteracoes = computed(() => {
  const exemplos = EXEMPLOS.filter(({ caminho }) => !arquivos.alteracoes.some((alteracao) => alteracao.caminho === caminho))
  return [...arquivos.alteracoes, ...exemplos]
})
</script>

<template>
  <div class="flex h-full min-h-0 flex-col text-pequeno">
    <p class="mx-2 mb-1 flex shrink-0 gap-2 rounded-medio bg-campo px-3 py-2 text-mini text-texto-principal">
      <Icone nome="lucide:info" :tamanho="14" class="mt-0.5 text-info" />
      Painel ilustrativo: não faz git de verdade. O que você criar ou editar aqui aparece na lista.
    </p>
    <SecaoDoPainel titulo="Alterações" :contagem="alteracoes.length" preenche class="flex-1">
      <div class="px-1 pb-6">
        <ItemDeLista
          v-for="{ caminho, tipo } in alteracoes"
          :key="caminho"
          :titulo="nomeDe(caminho)"
          :detalhe="paiDe(caminho)"
          :icone="iconeDoArquivo(nomeDe(caminho))"
          :title="caminho"
          densidade="compacta"
          @click="arquivos.abrirArquivo(caminho)"
        >
          <template #depois>
            <abbr :title="SINAIS[tipo].nome" class="px-1 font-semibold no-underline" :class="SINAIS[tipo].cor">{{ tipo }}</abbr>
          </template>
        </ItemDeLista>
      </div>
    </SecaoDoPainel>
  </div>
</template>
