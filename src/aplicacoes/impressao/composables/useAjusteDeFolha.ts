import { onMounted, ref, watch, type Ref } from 'vue'

const ZOOM_MINIMO = 0.45
/** A impressora arredonda diferente da tela; sem folga a última linha poderia ser cortada. */
const FOLGA_PX = 6

/**
 * O maior zoom (de 0,45 a 1) em que o conteúdo cabe. Encolher também alarga a linha (o texto quebra menos),
 * então a conta direta "área / altura" deixaria a letra menor do que precisa: por isso a busca.
 */
export function maiorZoom(cabe: (zoom: number) => boolean): number {
  if (cabe(1)) return 1
  let menor = ZOOM_MINIMO
  let maior = 1
  for (let passo = 0; passo < 8; passo++) {
    const meio = (menor + maior) / 2
    if (cabe(meio)) menor = meio
    else maior = meio
  }
  return Math.floor(menor * 1000) / 1000
}

/** Uma página garantida: mede a folha que vai para o papel sempre que `gatilho` muda e devolve o zoom dela. */
export function useAjusteDeFolha(folha: Readonly<Ref<{ $el: HTMLElement } | null>>, gatilho: () => unknown) {
  const zoom = ref(1)

  function ajustar() {
    const papel = folha.value?.$el
    const conteudo = papel?.firstElementChild
    if (!papel || !(conteudo instanceof HTMLElement)) return
    const limite = papel.getBoundingClientRect().height - FOLGA_PX
    const aplicar = (valor: number) => { conteudo.style.zoom = String(valor) }
    zoom.value = maiorZoom((valor) => {
      aplicar(valor)
      return conteudo.getBoundingClientRect().height <= limite
    })
    // Se o zoom não mudou, o Vue não reescreve o estilo que a busca deixou para trás.
    aplicar(zoom.value)
  }

  onMounted(ajustar)
  watch(gatilho, ajustar, { flush: 'post' })
  return zoom
}
