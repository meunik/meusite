<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Carregando from '@/componentes/base/Carregando.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import { DADOS } from '@/dados'
import { useFotosStore } from '@/stores/fotos'
import GradeDeFotos from './GradeDeFotos.vue'
import VisorDeFoto from './VisorDeFoto.vue'

/** O álbum público do Marcos: a grade e, no lugar dela, a foto aberta. */
const fotos = useFotosStore()
void fotos.buscar()

const lista = computed(() => fotos.album?.fotos ?? [])
const quantas = computed(() => `${lista.value.length} ${lista.value.length === 1 ? 'foto' : 'fotos'}`)
const aberta = ref<number | null>(null)
const grade = useTemplateRef('grade')

/** O foco volta para a miniatura da última foto vista. */
async function fechar() {
  const indice = aberta.value
  aberta.value = null
  await nextTick()
  if (indice !== null) grade.value?.focar(indice)
}
</script>

<template>
  <div class="@container relative flex min-h-0 min-w-0 flex-1 flex-col">
    <!-- Some por inteiro com a foto aberta: o fundo da janela pode ser vidro, e a grade apareceria por trás. -->
    <div class="flex min-h-0 flex-1 flex-col" :class="{ invisible: aberta !== null }">
      <header class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-cartao px-4 py-3">
        <div class="min-w-0">
          <h2 class="text-medio font-semibold text-texto-titulo">{{ fotos.album?.titulo ?? DADOS.fotos.titulo }}</h2>
          <p v-if="fotos.album" class="text-pequeno whitespace-pre-line text-texto-secundario">{{ fotos.album.descricao || quantas }}</p>
        </div>
        <Botao :href="DADOS.fotos.url" icone="lucide:external-link">Abrir em outra aba</Botao>
      </header>
      <Carregando v-if="fotos.estado === 'carregando'" texto="Carregando as fotos…" class="flex-1" />
      <EstadoVazio
        v-else-if="fotos.estado === 'erro'"
        icone="lucide:image-off"
        titulo="Não foi possível carregar as fotos"
        texto="O servidor de fotos não respondeu. Tente de novo ou abra o álbum em outra aba."
      >
        <Botao icone="lucide:rotate-cw" @click="fotos.buscar">Tentar de novo</Botao>
      </EstadoVazio>
      <EstadoVazio v-else-if="!lista.length" icone="lucide:image" titulo="Nenhuma foto no álbum por enquanto" />
      <GradeDeFotos v-else ref="grade" :fotos="lista" @abrir="aberta = $event" />
    </div>
    <VisorDeFoto v-if="aberta !== null" v-model="aberta" :fotos="lista" @fechar="fechar" />
  </div>
</template>
