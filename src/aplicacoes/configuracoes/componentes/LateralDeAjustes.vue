<script setup lang="ts">
import { computed, ref } from 'vue'
import Campo from '@/componentes/base/Campo.vue'
import { usePele } from '@/composables/usePele'
import { buscar } from '../paginas'
import ItemDaLateral from './ItemDaLateral.vue'
import PerfilDaLateral from './PerfilDaLateral.vue'

/** A coluna da esquerda: perfil, busca e páginas, na ordem e com a forma do sistema em uso. */
defineProps<{ atual: string }>()
const emit = defineEmits<{ escolher: [id: string] }>()

const pele = usePele()
const aspecto = computed(() => pele.value.ajustes.lateral)
const busca = ref('')
const achados = computed(() => buscar(busca.value))

/** Enter na busca abre a primeira. */
function abrirPrimeira() {
  if (busca.value.trim() && achados.value.length) emit('escolher', achados.value[0].pagina.id)
}
</script>

<template>
  <div class="flex-col gap-2 pt-(--altura-titulo)" :class="{ 'bg-navbar': aspecto.destacada }">
    <!-- Na altura da barra da janela, que passa por cima e recebe o arraste. -->
    <p v-if="aspecto.comTitulo" class="absolute top-0 flex h-(--altura-titulo) w-[inherit] items-center justify-center font-semibold text-texto-titulo" aria-hidden="true">
      Configurações
    </p>
    <div class="flex flex-col gap-2 px-3">
      <PerfilDaLateral v-if="aspecto.perfil === 'antes-da-busca'" />
      <Campo v-model="busca" tipo="search" rotulo="Buscar em Configurações" dica="Buscar" icone="lucide:search" @enviar="abrirPrimeira" @cancelar="busca = ''" />
      <PerfilDaLateral v-if="aspecto.perfil === 'depois-da-busca'" />
    </div>
    <nav aria-label="Páginas de Configurações" class="rolagem min-h-0 flex-1 px-3 pb-3">
      <ul class="flex flex-col gap-0.5">
        <li v-for="{ pagina, detalhe } in achados" :key="pagina.id">
          <ItemDaLateral :pagina="pagina" :detalhe="detalhe" :atual="pagina.id === atual" :aspecto="aspecto" @click="$emit('escolher', pagina.id)" />
        </li>
      </ul>
      <p v-if="!achados.length" role="status" class="px-3 py-2 text-pequeno text-texto-secundario">Nada encontrado.</p>
    </nav>
  </div>
</template>
