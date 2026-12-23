import { reactive } from 'vue'

/** O que a prova conta: um iframe que recarrega ou uma aplicação remontada aparece aqui. */
export const contagem = reactive({ cargas: 0, montagens: 0, desmontagens: 0, consertada: false })
