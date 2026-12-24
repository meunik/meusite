<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Campo from '@/componentes/base/Campo.vue'
import { useMenu } from '@/componentes/sistema/useMenu'
import { useJanelasStore } from '@/stores/janelas'
import { simples } from '@/utilitarios/simples'
import FundoDeCelular from './FundoDeCelular.vue'
import IconeNaTela from './IconeNaTela.vue'
import { itensDaTela } from './naTela'
import { useFecharPuxando } from './useFecharPuxando'

/** Todos em ordem alfabética, com busca: a gaveta que sobe com o dedo ou, na pele com biblioteca, só a busca. */
const { forma } = defineProps<{ forma: 'gaveta' | 'biblioteca' }>()

const todos = [...itensDaTela].sort((a, b) => a.titulo.localeCompare(b.titulo, 'pt-BR'))

const janelas = useJanelasStore()
const { aberto, buscando, puxada, fecharMenu } = useMenu()
const caixa = useTemplateRef<HTMLElement>('caixa')
const campo = useTemplateRef<InstanceType<typeof Campo>>('campo')
const busca = ref('')
const achados = computed(() => todos.filter((app) => simples(app.titulo).includes(simples(busca.value))))
const { aoApertar, aoTocar } = useFecharPuxando(useTemplateRef<HTMLElement>('rolagem'))

/** Fica montada, fora da tela: a primeira puxada não espera a lista nascer. Aparece na hora, senão não receberia o foco. */
const parte = computed(() => puxada.value ?? (aberto.value ? 1 : 0))
const estilo = computed(() => ({
  ...(forma === 'gaveta' ? { translate: `0 ${(1 - parte.value) * 100}%` } : { translate: `0 ${(parte.value - 1) * 6}%`, opacity: parte.value }),
  transitionDuration: puxada.value === null ? undefined : '0s'
}))

/** Fecha antes de abrir, para o aplicativo não nascer por baixo. Site abre em outra aba, e a lista fica. */
function aoEscolher(endereco?: string) {
  if (!endereco) fecharMenu(false)
}
function abrirPrimeiro() {
  const [primeiro] = achados.value
  if (!primeiro || primeiro.endereco) return
  fecharMenu(false)
  janelas.abrir(primeiro.id)
}

/** Aberta com um deslizar, o cursor não vai para a busca: o teclado cobriria metade da lista. */
watch(aberto, async (estaAberto) => {
  if (!estaAberto) return
  busca.value = ''
  await nextTick()
  if (buscando.value) campo.value?.focar()
  else caixa.value?.focus({ preventScroll: true })
})
</script>

<template>
  <div
    ref="caixa"
    role="dialog"
    tabindex="-1"
    aria-label="Aplicativos"
    :inert="!aberto"
    :data-aberta="aberto || undefined"
    class="absolute inset-0 isolate z-(--z-menu) flex touch-pan-y flex-col will-change-transform duration-(--duracao-abrir) ease-entrada"
    :class="parte ? 'transition-[translate,opacity]' : 'invisible transition-[translate,opacity,visibility]'"
    :style="estilo"
    @keydown.esc="fecharMenu()"
    @pointerdown="aoApertar"
    @touchmove="aoTocar"
  >
    <FundoDeCelular />
    <div class="mx-auto flex w-full max-w-180 shrink-0 items-center gap-1 px-4 pt-5 pb-3">
      <Campo
        ref="campo"
        v-model="busca"
        class="min-w-0 flex-1 [&>div]:min-h-12 [&>div]:rounded-pilula [&>div]:px-4 [&>div]:text-medio"
        tipo="search"
        rotulo="Buscar aplicativos"
        dica="Buscar"
        icone="lucide:search"
        @enviar="abrirPrimeiro"
      />
      <Botao v-if="forma === 'biblioteca'" variante="fantasma" class="min-h-11! text-medio! font-normal! text-texto-destaque!" @click="fecharMenu()">Cancelar</Botao>
    </div>
    <div
      ref="rolagem"
      class="rolagem mx-auto grid min-h-0 w-full max-w-180 flex-1 auto-rows-[108px] grid-cols-4 min-[480px]:grid-cols-[repeat(auto-fill,minmax(80px,1fr))] content-start px-4 pt-2 pb-10"
    >
      <IconeNaTela v-for="app in achados" :key="app.id" :item="app" :data-aplicativo="app.id" @click="aoEscolher(app.endereco)" />
      <p v-if="!achados.length" role="status" class="col-span-full py-6 text-center text-texto-secundario">Nenhum aplicativo com esse nome.</p>
    </div>
  </div>
</template>
