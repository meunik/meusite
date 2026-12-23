import { computed } from 'vue'
import type { ComputedRef } from 'vue'
import { usePreferenciasStore } from '@/stores/preferencias'
import { peles } from '@/sistema/peles'
import type { DefinicaoDePele } from '@/tipos/sistema'

/** Definição da pele atual. Em `<script setup>`, desestruturar perde a reatividade: use `pele.value`. */
export function usePele(): ComputedRef<DefinicaoDePele> {
  const preferencias = usePreferenciasStore()
  return computed(() => peles[preferencias.pele])
}
