<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import Campo from '@/componentes/base/Campo.vue'
import Icone from '@/componentes/base/Icone.vue'
import { iconeDaPasta, iconeDoArquivo } from '@/icones/arquivos'
import { useArquivosStore } from '../../stores/arquivos'
import GuiasDeRecuo from './GuiasDeRecuo.vue'
import type { TipoDeItem } from './linhas'

/** O nome do arquivo ou da pasta, escrito na própria árvore. Enter ou sair do campo cria; Esc ou vazio cancela. */
const { novo } = defineProps<{ novo: TipoDeItem; nivel: number }>()
const emit = defineEmits<{ fim: [] }>()

const arquivos = useArquivosStore()
const campo = useTemplateRef('campo')
const moldura = useTemplateRef('moldura')
const nome = ref('')
const recusa = computed(() => (nome.value.trim() ? arquivos.recusa(nome.value) : null))
let encerrado = false

function encerrar() {
  if (encerrado) return
  encerrado = true
  emit('fim')
}

function confirmar() {
  if (encerrado || recusa.value) return
  if (nome.value.trim()) arquivos.criar(novo, nome.value)
  encerrar()
}

/** Trocar de janela do sistema também tira o foco, mas não é desistir. */
function aoSair() {
  if (!document.hasFocus()) return
  if (recusa.value) encerrar()
  else confirmar()
}

onMounted(() => {
  moldura.value?.scrollIntoView({ block: 'nearest' })
  campo.value?.focar()
})
</script>

<template>
  <div ref="moldura" role="none" class="relative py-0.5 pr-2" :style="{ paddingLeft: `${26 + nivel * 12}px` }" @keydown.stop @focusout="aoSair">
    <GuiasDeRecuo :nivel="nivel" />
    <div class="flex items-center gap-1.5">
      <Icone :nome="novo === 'pasta' ? iconeDaPasta(nome) : iconeDoArquivo(nome)" />
      <Campo
        ref="campo"
        v-model="nome"
        :rotulo="novo === 'pasta' ? 'Nome da nova pasta' : 'Nome do novo arquivo'"
        :dica="novo === 'pasta' ? 'nova-pasta' : 'novo-arquivo.txt'"
        densidade="compacta"
        class="min-w-0 flex-1"
        @enviar="confirmar"
        @cancelar="encerrar"
      />
    </div>
    <p v-if="recusa" role="alert" class="mt-1 rounded-pequeno bg-campo px-2 py-1 text-mini text-erro">{{ recusa }}</p>
  </div>
</template>
