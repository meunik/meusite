import { defineStore } from 'pinia'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:9101/api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    usuario: null,
    token: null,
    carregando: false,
    erro: null,
    verificandoToken: false,
    inicializado: false,
  }),

  getters: {
    estaAutenticado: (state) => !!state.token,
    eAdmin: (state) => state.usuario?.admin || false,
    nomeUsuario: (state) => state.usuario?.nome || '',
  },

  actions: {
    async login(email, senha) {
      this.carregando = true
      this.erro = null

      try {
        const response = await axios.post(`${API_URL}/auth/login`, { email, senha })
        
        this.token = response.data.accessToken
        this.usuario = response.data.usuario

        // Salvar no localStorage
        localStorage.setItem('token', this.token)
        localStorage.setItem('usuario', JSON.stringify(this.usuario))

        // Configurar axios para usar o token
        axios.defaults.headers.common['Authorization'] = `Bearer ${this.token}`

        return true
      } catch (error) {
        this.erro = error.response?.data?.message || 'Erro ao fazer login'
        return false
      } finally {
        this.carregando = false
      }
    },

    async logout() {
      this.usuario = null
      this.token = null
      
      localStorage.removeItem('token')
      localStorage.removeItem('usuario')
      
      delete axios.defaults.headers.common['Authorization']
    },

    inicializar() {
      const token = localStorage.getItem('token')
      const usuario = localStorage.getItem('usuario')

      if (token && usuario) {
        // Verificar se o token está expirado antes de usar
        try {
          // Decodificar o payload do JWT
          const payloadBase64 = token.split('.')[1]
          const payload = JSON.parse(atob(payloadBase64))
          
          // Verificar se expirou
          const agora = Math.floor(Date.now() / 1000)
          if (payload.exp && payload.exp < agora) {
            console.log('Token expirado detectado. Limpando...')
            localStorage.removeItem('token')
            localStorage.removeItem('usuario')
            this.inicializado = true
            return
          }
        } catch (e) {
          console.log('Token inválido detectado. Limpando...')
          localStorage.removeItem('token')
          localStorage.removeItem('usuario')
          this.inicializado = true
          return
        }

        this.token = token
        this.usuario = JSON.parse(usuario)
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
      }
      this.inicializado = true
    },

    async carregarUsuarioSalvo() {
      const token = localStorage.getItem('token')
      const usuario = localStorage.getItem('usuario')

      if (token && usuario) {
        this.token = token
        this.usuario = JSON.parse(usuario)
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`

        // Verificar se o token ainda é válido
        this.verificandoToken = true
        try {
          const response = await axios.get(`${API_URL}/auth/perfil`)
          this.usuario = response.data
          localStorage.setItem('usuario', JSON.stringify(this.usuario))
        } catch (error) {
          // Token inválido - limpar tudo COMPLETAMENTE
          console.log('Token expirado ou inválido. Limpando sessão...')
          this.token = null
          this.usuario = null
          localStorage.removeItem('token')
          localStorage.removeItem('usuario')
          delete axios.defaults.headers.common['Authorization']
        } finally {
          this.verificandoToken = false
        }
      }
    },

    async obterPerfil() {
      try {
        const response = await axios.get(`${API_URL}/auth/perfil`)
        this.usuario = response.data
        localStorage.setItem('usuario', JSON.stringify(this.usuario))
        return response.data
      } catch (error) {
        this.erro = error.response?.data?.message || 'Erro ao carregar perfil'
        throw error
      }
    },

    async alterarSenha(senhaAtual, novaSenha) {
      this.carregando = true
      this.erro = null

      try {
        await axios.put(`${API_URL}/auth/alterar-senha`, { senhaAtual, novaSenha })
        return true
      } catch (error) {
        this.erro = error.response?.data?.message || 'Erro ao alterar senha'
        return false
      } finally {
        this.carregando = false
      }
    },

    async listarUsuarios() {
      try {
        const response = await axios.get(`${API_URL}/auth/usuarios`)
        return response.data
      } catch (error) {
        this.erro = error.response?.data?.message || 'Erro ao listar usuários'
        throw error
      }
    },

    async criarUsuario(email, senha, nome, admin = false) {
      try {
        const response = await axios.post(`${API_URL}/auth/registrar`, { email, senha, nome, admin })
        return response.data
      } catch (error) {
        this.erro = error.response?.data?.message || 'Erro ao criar usuário'
        throw error
      }
    },

    async atualizarUsuario(id, dados) {
      try {
        const response = await axios.put(`${API_URL}/auth/usuarios/${id}`, dados)
        return response.data
      } catch (error) {
        this.erro = error.response?.data?.message || 'Erro ao atualizar usuário'
        throw error
      }
    },

    async excluirUsuario(id) {
      try {
        const response = await axios.delete(`${API_URL}/auth/usuarios/${id}`)
        return response.data
      } catch (error) {
        this.erro = error.response?.data?.message || 'Erro ao excluir usuário'
        throw error
      }
    },
  },
})
