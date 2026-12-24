import { readonly, ref } from 'vue'

/** Um menu só na página: a barra, a barra superior e o próprio menu olham o mesmo estado. */
const aberto = ref(false)
/** Abriu para procurar: o cursor já nasce na busca. */
const buscando = ref(false)
/** Quanto da lista o dedo já puxou para a tela, de 0 a 1; nulo sem dedo nela. Só nas peles de celular. */
const puxada = ref<number | null>(null)
let origem: HTMLElement | null = null

function alternarMenu(evento: Event): void {
  if (aberto.value) return fecharMenu()
  abrirMenu(evento.currentTarget, evento.type === 'click')
}

function abrirMenu(quem: EventTarget | null = null, paraBuscar = false): void {
  origem = quem instanceof HTMLElement ? quem : null
  buscando.value = paraBuscar
  aberto.value = true
}

/** `devolverFoco` põe o foco de volta no botão que abriu. */
function fecharMenu(devolverFoco = true): void {
  if (!aberto.value) return
  aberto.value = false
  if (devolverFoco) origem?.focus()
}

function puxarMenu(parte: number | null): void {
  puxada.value = parte === null ? null : Math.min(1, Math.max(0, parte))
}

/** Marca os botões que abrem o menu: clicar neles não conta como "clicar fora". */
export const BOTAO_DE_MENU = 'data-abre-menu'

export function useMenu() {
  return { aberto: readonly(aberto), buscando: readonly(buscando), puxada: readonly(puxada), puxarMenu, alternarMenu, abrirMenu, fecharMenu }
}
