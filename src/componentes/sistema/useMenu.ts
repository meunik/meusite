import { readonly, ref } from 'vue'

/** Um menu só na página: a barra, a barra superior e o próprio menu olham o mesmo estado. */
const aberto = ref(false)
let origem: HTMLElement | null = null

function alternarMenu(evento: Event): void {
  if (aberto.value) return fecharMenu()
  origem = evento.currentTarget instanceof HTMLElement ? evento.currentTarget : null
  aberto.value = true
}

/** `devolverFoco` põe o foco de volta no botão que abriu. */
function fecharMenu(devolverFoco = true): void {
  if (!aberto.value) return
  aberto.value = false
  if (devolverFoco) origem?.focus()
}

/** Marca os botões que abrem o menu: clicar neles não conta como "clicar fora". */
export const BOTAO_DE_MENU = 'data-abre-menu'

export function useMenu() {
  return { aberto: readonly(aberto), alternarMenu, fecharMenu }
}
