<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue'

const props = defineProps({
  aberto: {
    type: Boolean,
    default: false
  },
  titulo: {
    type: String,
    default: ''
  },
  largura: {
    type: String,
    default: '500px'
  },
  altura: {
    type: String,
    default: 'auto'
  },
  mostrarFechar: {
    type: Boolean,
    default: true
  },
  mostrarFooter: {
    type: Boolean,
    default: false
  },
  // Quando true, clicar no backdrop e pressionar Esc NÃO fecham o modal
  // (só o botão X, os botões do footer ou o pai setando :aberto="false").
  // Default false: o comportamento menos surpreendente é clicar fora fechar.
  bloqueioFundo: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['fechar', 'confirmar', 'cancelar'])

// Backdrop e Esc compartilham a mesma regra.
const fecharPorFundo = () => {
  if (props.bloqueioFundo) return
  emit('fechar')
}

const confirmar = () => emit('confirmar')
const cancelar = () => emit('cancelar')

const aoPressionarTecla = (evento) => {
  if (evento.key === 'Escape' && props.aberto) fecharPorFundo()
}

onMounted(() => {
  window.addEventListener('keydown', aoPressionarTecla)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', aoPressionarTecla)
})
</script>

<template>
  <Transition name="modal">
    <div v-if="aberto" class="fixed inset-0 bg-black/70 flex items-center justify-center z-9999 backdrop-blur-sm" @click.self="fecharPorFundo">
      <div class="bg-secundario border border-borda-principal rounded-md shadow-[0_8px_32px_rgba(0,0,0,0.4)] flex flex-col max-h-[90vh] max-w-[90vw] overflow-hidden" :style="{ width: largura, height: altura }">
        <div class="flex items-center justify-between px-5 py-4 border-b border-borda-principal bg-principal">
          <h2 class="text-base font-semibold text-texto-principal m-0">{{ titulo }}</h2>
          <button v-if="mostrarFechar" @click="emit('fechar')" class="bg-transparent border-none cursor-pointer text-icone-normal p-1 flex items-center justify-center rounded transition-all hover:text-icone-hover hover:bg-hover">
            <UIcon name="line-md:close" class="w-5 h-5" />
          </button>
        </div>
        
        <div class="flex-1 px-5 py-5 overflow-y-auto text-texto-principal sm-scrollbar">
          <slot></slot>
        </div>
        
        <div v-if="mostrarFooter || $slots.footer" class="flex items-center justify-end gap-3 px-5 py-4 border-t border-borda-principal bg-principal">
          <slot name="footer">
            <button @click="cancelar" class="px-4 py-2 rounded text-sm font-medium cursor-pointer transition-all border-none outline-none bg-transparent text-texto-principal border border-borda-principal hover:bg-hover">
              Cancelar
            </button>
            <button @click="confirmar" class="px-4 py-2 rounded text-sm font-medium cursor-pointer transition-all border-none outline-none bg-botao text-white hover:bg-botao-hover">
              Confirmar
            </button>
          </slot>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .bg-secundario,
.modal-leave-active .bg-secundario {
  transition: transform 0.2s ease;
}

.modal-enter-from .bg-secundario,
.modal-leave-to .bg-secundario {
  transform: scale(0.95);
}
</style>
