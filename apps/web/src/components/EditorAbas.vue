<script setup lang="ts">
import { useEditorAbas } from '@/composables/useEditorAbas'
import Icon from '@/assets/icons/Icon.vue'

const { abas, abaAtivaId, ativarAba, fecharAba } = useEditorAbas()

const fecharAbaComEvento = (evento, id) => {
  evento.stopPropagation()
  fecharAba(id)
}

const handleWheel = (evento) => {
  const container = evento.currentTarget
  container.scrollLeft += evento.deltaY
}
</script>

<template>
  <div class="flex h-8.75 bg-secundario border-none border-borda-principal overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:h-0" @wheel.prevent="handleWheel">
    <div v-if="abas.length === 0" class="flex items-center px-4 text-texto-secundario text-[13px]"></div>
    <div v-else class="flex flex-1">
      <div
        v-for="aba in abas"
        :key="aba.id"
        class="flex items-center gap-2 pl-3 pr-1 border-r border-borda-principal text-[13px] cursor-pointer select-none min-w-30 max-w-50 transition-colors"
        :class="[
          aba.id === abaAtivaId 
            ? 'bg-aba-bg text-aba-texto-ativo border-t border-t-aba-borda-ativa' 
            : 'bg-aba-bg-ativa text-aba-texto hover:bg-hover/50'
        ]"
        @click="ativarAba(aba.id)"
      >
        <Icon v-if="aba.icone?.tipo === 'icon'" :name="aba.icone.valor" :size="16" class="shrink-0" />
        <UIcon v-else-if="aba.icone?.tipo === 'uicon'" :name="aba.icone.valor" class="w-4 h-4 shrink-0" />
        <img v-else-if="aba.icone?.tipo === 'img'" :src="aba.icone.valor" :alt="aba.titulo" class="w-4 h-4 shrink-0 object-contain" />
        <span class="flex-1 whitespace-nowrap overflow-hidden text-ellipsis">{{ aba.titulo }}</span>
        <button 
          class="flex items-center justify-center w-5 h-5 border-none text-icone-normal text-xl cursor-pointer rounded p-0 leading-none hover:bg-hover hover:text-icone-hover"
          @click="fecharAbaComEvento($event, aba.id)"
        >
          <UIcon name="lucide-x" class="text-[14px] shrink-0" />
        </button>
      </div>
    </div>
  </div>
</template>
