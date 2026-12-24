<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watchEffect } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Carregando from '@/componentes/base/Carregando.vue'
import EstadoVazio from '@/componentes/base/EstadoVazio.vue'
import { useJanelaAtual } from '@/composables/useJanelaAtual'
import { usePele } from '@/composables/usePele'
import { DADOS } from '@/dados'
import { useFotosStore } from '@/stores/fotos'
import GaleriaDeCelular from './GaleriaDeCelular.vue'
import GradeDeFotos from './GradeDeFotos.vue'
import VisorDeFoto from './VisorDeFoto.vue'

/**
 * O álbum público do Marcos: a grade e, no lugar dela, a foto aberta. `embutida`: numa aba do VSCode, que não tem o alto
 * de um aplicativo de celular.
 */
const { embutida } = defineProps<{ embutida?: boolean }>()

const fotos = useFotosStore()
void fotos.buscar()

const lista = computed(() => fotos.album?.fotos ?? [])
const quantas = computed(() => `${lista.value.length} ${lista.value.length === 1 ? 'foto' : 'fotos'}`)
const aberta = ref<number | null>(null)
const grade = useTemplateRef<{ focar(indice: number): void }>('grade')
const janela = useJanelaAtual()
const pele = usePele()
const celular = computed(() => (embutida ? null : pele.value.celular))

/** O foco volta para a miniatura da última foto vista. */
async function fechar() {
  const indice = aberta.value
  aberta.value = null
  await nextTick()
  if (indice !== null) grade.value?.focar(indice)
}

/** No celular a descrição e o botão vão para o alto do aplicativo, e a foto aberta é uma página de dentro. */
if (!embutida) {
  watchEffect(() => janela.definirNoAlto({
    detalhe: fotos.album?.descricao.replaceAll(/\s*\n\s*/g, ' ') || (fotos.album ? quantas.value : undefined),
    acoes: [{ icone: 'lucide:external-link', rotulo: 'Abrir em outra aba', endereco: DADOS.fotos.url }]
  }))
  watchEffect(() => janela.definirInterna(aberta.value === null
    ? undefined
    : { titulo: `${aberta.value + 1} de ${lista.value.length}`, voltar: fechar, tituloPequeno: true }))
}
</script>

<template>
  <div class="@container relative flex min-h-0 min-w-0 flex-1 flex-col">
    <!-- Some por inteiro com a foto aberta: o fundo da janela pode ser vidro, e a grade apareceria por trás. -->
    <div class="flex min-h-0 flex-1 flex-col" :class="{ invisible: aberta !== null }">
      <header v-if="!celular" class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-cartao px-4 py-3">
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
      <GaleriaDeCelular v-else-if="celular" ref="grade" :fotos="lista" :forma="celular.fotos" @abrir="aberta = $event" />
      <GradeDeFotos v-else ref="grade" :fotos="lista" @abrir="aberta = $event" />
    </div>
    <VisorDeFoto v-if="aberta !== null" v-model="aberta" :fotos="lista" :de-celular="celular !== null" @fechar="fechar" />
  </div>
</template>
