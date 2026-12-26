<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Campo from '@/componentes/base/Campo.vue'
import { MAXIMO_DO_NOME, recusaDoNomeSalvo } from '@/utilitarios/arquivoSalvo'
import { useArquivosStore } from '../stores/arquivos'
import { useSalvamentoStore, type PedidoDeNome } from '../stores/salvamento'

/** Pede o nome antes de salvar, ou pergunta o que fazer com o texto de uma aba que vai fechar. */
const { pedido } = defineProps<{ pedido: PedidoDeNome }>()

const salvamento = useSalvamentoStore()
const arquivos = useArquivosStore()
const titulo = arquivos.achar(pedido.caminho)?.nome ?? ''
const campo = useTemplateRef('campo')
const caixa = useTemplateRef<HTMLElement>('caixa')
const nome = ref(pedido.sugestao)
const salvando = ref(false)
const doServidor = ref<string | null>(null)
const recusa = computed(() => doServidor.value ?? (nome.value.trim() ? recusaDoNomeSalvo(nome.value) : null))

async function confirmar() {
  if (salvando.value || (!pedido.comNome && !nome.value.trim())) return
  salvando.value = true
  doServidor.value = await salvamento.confirmar(nome.value)
  salvando.value = false
  if (doServidor.value) campo.value?.focar()
}

onMounted(() => (pedido.comNome ? [...caixa.value!.querySelectorAll('button')].at(-1)?.focus() : campo.value?.focar()))
</script>

<template>
  <div
    ref="caixa"
    role="dialog"
    :aria-label="pedido.fechando ? 'Salvar antes de fechar' : 'Salvar arquivo'"
    class="absolute inset-x-3 top-3 z-2 mx-auto flex max-w-md flex-col gap-3 rounded-medio bg-papel-2 p-4 shadow-flutuante"
    @keydown.stop.esc="salvamento.cancelar()"
  >
    <p v-if="pedido.fechando" class="font-semibold text-texto-titulo">Salvar "{{ titulo }}" antes de fechar?</p>
    <template v-if="!pedido.comNome">
      <Campo ref="campo" v-model="nome" rotulo="Nome do arquivo" :maximo="MAXIMO_DO_NOME" @update:model-value="doServidor = null" @enviar="confirmar" />
      <p v-if="recusa" role="alert" class="text-mini text-erro">{{ recusa }}</p>
      <p class="text-mini text-texto-secundario">
        Vai para a pasta <strong class="text-texto-principal">{{ arquivos.pastaPara(arquivos.achar(pedido.caminho) ?? undefined) }}</strong>. Para usar outra, crie ou escolha a pasta no Diretório.
      </p>
      <p class="text-mini text-texto-secundario">
        O arquivo fica no ar por 24 horas, e qualquer pessoa pode ler, mudar e excluir: ele ganha um endereço próprio e aparece no chat. Não escreva senhas nem dados pessoais.
      </p>
    </template>
    <div class="flex flex-wrap justify-end gap-2">
      <Botao v-if="pedido.fechando" variante="fantasma" class="mr-auto" @click="salvamento.fecharSemSalvar()">Fechar sem salvar</Botao>
      <Botao @click="salvamento.cancelar()">Cancelar</Botao>
      <Botao variante="primario" :desativado="salvando || (!pedido.comNome && (!nome.trim() || Boolean(recusa)))" @click="confirmar">
        {{ salvando ? 'Salvando…' : 'Salvar' }}
      </Botao>
    </div>
  </div>
</template>
