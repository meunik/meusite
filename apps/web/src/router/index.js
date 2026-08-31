import { createRouter, createWebHistory } from 'vue-router'
import { routes } from './routes'
import Vscode from '@/components/Vscode.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...routes,
    {
      path: '/:pathMatch(.*)*',
      name: 'vscode',
      component: Vscode,
    },
  ],
})

// As telas autenticadas (alterar senha, gerenciar usuários/extensões, editor de
// currículo) não são rotas — abrem como abas do editor. A proteção fica no ponto
// de render: EditorConteudo.vue não monta o componente sem a permissão exigida,
// e o backend rejeita qualquer escrita de não-admin. Ver issue 003.

export default router
