<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Campo from '@/componentes/base/Campo.vue'
import { MAXIMO_DO_NOME } from '@/utilitarios/arquivoSalvo'
import { useMenuStore } from '../stores/menu'
import type { ItemDaArvore } from '../tipos'
import Dialogo from './Dialogo.vue'

const { item } = defineProps<{ item: ItemDaArvore }>()

const menu = useMenuStore()
const campo = useTemplateRef('campo')
// O item troca de caminho assim que o servidor aceita, com a pergunta ainda na tela.
const { caminho, tipo, nome: antes } = item
const nome = ref(antes)
const mudando = ref(false)
const doServidor = ref<string | null>(null)
const recusa = computed(() => doServidor.value ?? (nome.value.trim() && !mudando.value ? menu.recusaDoNovoNome(item, nome.value) : null))

async function confirmar() {
  if (mudando.value || !nome.value.trim() || recusa.value) return
  mudando.value = true
  doServidor.value = await menu.renomear(caminho, nome.value)
  mudando.value = false
  if (doServidor.value) campo.value?.focar()
  else menu.dialogo = null
}

/** Como no VSCode, a extensão fica fora da seleção: quase sempre é só o nome que muda. */
onMounted(() => campo.value?.selecionar(antes.lastIndexOf('.') > 0 && tipo === 'arquivo' ? antes.lastIndexOf('.') : antes.length))
</script>

<template>
  <Dialogo :titulo="tipo === 'pasta' ? `Renomear a pasta ${antes}` : `Renomear ${antes}`">
    <Campo ref="campo" v-model="nome" rotulo="Nome novo" :maximo="MAXIMO_DO_NOME" @update:model-value="doServidor = null" @enviar="confirmar" />
    <p v-if="recusa" role="alert" class="text-mini text-erro">{{ recusa }}</p>
    <p v-if="tipo === 'arquivo'" class="text-mini text-texto-secundario">O endereço do arquivo muda junto: links antigos deixam de abrir.</p>
    <template #botoes>
      <Botao @click="menu.dialogo = null">Cancelar</Botao>
      <Botao variante="primario" :desativado="mudando || !nome.trim() || Boolean(recusa)" @click="confirmar">{{ mudando ? 'Renomeando…' : 'Renomear' }}</Botao>
    </template>
  </Dialogo>
</template>
