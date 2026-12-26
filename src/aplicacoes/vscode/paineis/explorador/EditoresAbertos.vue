<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import Botao from '@/componentes/base/Botao.vue'
import Icone from '@/componentes/base/Icone.vue'
import ItemDeLista from '@/componentes/base/ItemDeLista.vue'
import Divisor from '@/componentes/gestos/Divisor.vue'
import { gravar, ler } from '@/utilitarios/armazenar'
import { dicaDaAba } from '../../editor/abas'
import IconeDaAba from '../../editor/IconeDaAba.vue'
import { useArquivosStore } from '../../stores/arquivos'
import { useEditorStore } from '../../stores/editor'
import { useMenuStore } from '../../stores/menu'
import { useSalvamentoStore } from '../../stores/salvamento'
import SecaoDoPainel from '../comum/SecaoDoPainel.vue'

/** `disponivel`: a altura do painel todo, para a lista nunca espremer a árvore. */
const { disponivel } = defineProps<{ disponivel: number }>()

const ALTURA_DA_LINHA = 24
const LINHAS_SEM_DIVISOR = 5
const RESERVA_DA_ARVORE = 180
const CHAVE = 'vscode.alturaEditores'

const editor = useEditorStore()
const arquivos = useArquivosStore()
const salvamento = useSalvamentoStore()
const menu = useMenuStore()

const lista = useTemplateRef<HTMLElement>('lista')

const minimo = LINHAS_SEM_DIVISOR * ALTURA_DA_LINHA
const maximo = computed(() => Math.max(minimo, Math.min(editor.abas.length * ALTURA_DA_LINHA, disponivel - RESERVA_DA_ARVORE)))
const escolhida = ref(ler(CHAVE, (valor): valor is number => Number.isFinite(valor), minimo))
const altura = computed({
  get: () => Math.min(maximo.value, Math.max(minimo, escolhida.value)),
  set: (valor) => { escolhida.value = valor }
})
const temDivisor = computed(() => editor.abas.length > LINHAS_SEM_DIVISOR)

// `post`: a linha da aba recém-aberta já precisa estar na tela.
watch(() => editor.ativa, () => {
  lista.value?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
}, { flush: 'post' })

function ativar(caminho: string) {
  editor.ativar(caminho)
  arquivos.revelar(caminho)
}
</script>

<template>
  <SecaoDoPainel v-if="editor.abas.length" titulo="Editores abertos" class="shrink-0">
    <template #acoes>
      <Botao variante="fantasma" tamanho="pequeno" icone="mdi:close-box-multiple-outline" rotulo="Fechar todos os editores" @click="salvamento.fecharTodas()" />
    </template>
    <div ref="lista" class="rolagem px-1" :style="{ height: temDivisor ? `${altura}px` : undefined }">
      <ItemDeLista
        v-for="aba in editor.abas"
        :key="aba.caminho"
        :titulo="aba.titulo"
        :ativo="editor.ativa === aba.caminho"
        :title="dicaDaAba(aba)"
        densidade="compacta"
        class="-outline-offset-2!"
        @click="ativar(aba.caminho)"
        @contextmenu="menu.abrir(aba.caminho, $event)"
        @auxclick.middle.prevent="salvamento.fechar(aba.caminho)"
      >
        <template #antes>
          <IconeDaAba :aba="aba" />
        </template>
        <template #depois>
          <span v-if="arquivos.pendente(aba.caminho)" class="size-2 rounded-full bg-texto-principal" title="Não salvo" />
          <button
            type="button"
            :aria-label="`Fechar ${aba.titulo}`"
            class="grid size-5 place-items-center rounded-pequeno opacity-0 group-hover:opacity-100 hover:bg-campo focus-visible:opacity-100 pointer-coarse:opacity-100"
            :class="{ 'opacity-100': editor.ativa === aba.caminho }"
            @click="salvamento.fechar(aba.caminho)"
          >
            <Icone nome="lucide:x" :tamanho="14" />
          </button>
        </template>
      </ItemDeLista>
    </div>
    <Divisor
      v-if="temDivisor"
      v-model="altura"
      eixo="vertical"
      :minimo="minimo"
      :maximo="maximo"
      :padrao="minimo"
      rotulo="Altura dos editores abertos"
      @terminar="(valor) => gravar(CHAVE, valor)"
    />
  </SecaoDoPainel>
</template>
