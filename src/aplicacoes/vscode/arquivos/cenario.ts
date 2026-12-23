/** Cenário: código genérico, para a árvore parecer a de um projeto. Não diz nada sobre o Marcos. */
export const CENARIO: Record<string, string> = {
  'package.json': `{
  "name": "area-de-trabalho",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build"
  },
  "dependencies": {
    "vue": "^3.5.0"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^6.0.0",
    "vite": "^7.0.0"
  }
}
`,
  'public/index.html': `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Área de trabalho</title>
</head>
<body>
  <div id="app"></div>
  <script type="module" src="/src/main.ts"></script>
</body>
</html>
`,
  'src/main.ts': `import { createApp } from 'vue'
import App from './App.vue'
import './estilos/principal.css'

createApp(App).mount('#app')
`,
  'src/App.vue': `<script setup lang="ts">
import Header from './components/layout/Header.vue'
import Footer from './components/layout/Footer.vue'
import NavBar from './components/NavBar.vue'
import Main from './components/Main.vue'
</script>

<template>
  <Header />
  <NavBar />
  <Main />
  <Footer />
</template>
`,
  'src/components/NavBar.vue': `<script setup lang="ts">
defineProps<{ itens: string[] }>()
defineEmits<{ escolher: [item: string] }>()
</script>

<template>
  <nav aria-label="Principal">
    <button v-for="item in itens" :key="item" @click="$emit('escolher', item)">
      {{ item }}
    </button>
  </nav>
</template>
`,
  'src/components/Main.vue': `<script setup lang="ts">
import { useAbas } from '../composables/useAbas'

const { abas, ativa, ativar } = useAbas()
</script>

<template>
  <main>
    <button v-for="aba in abas" :key="aba" :aria-current="aba === ativa" @click="ativar(aba)">
      {{ aba }}
    </button>
  </main>
</template>
`,
  'src/components/layout/Header.vue': `<script setup lang="ts">
defineProps<{ titulo?: string }>()
</script>

<template>
  <header>
    <h1>{{ titulo ?? 'Área de trabalho' }}</h1>
  </header>
</template>
`,
  'src/components/layout/Footer.vue': `<template>
  <footer>
    <slot>Pronto</slot>
  </footer>
</template>
`,
  'src/composables/useAbas.ts': `import { ref } from 'vue'

const abas = ref<string[]>([])
const ativa = ref<string | null>(null)

export function useAbas() {
  function ativar(aba: string) {
    if (!abas.value.includes(aba)) abas.value.push(aba)
    ativa.value = aba
  }

  function fechar(aba: string) {
    abas.value = abas.value.filter((outra) => outra !== aba)
    if (ativa.value === aba) ativa.value = abas.value.at(-1) ?? null
  }

  return { abas, ativa, ativar, fechar }
}
`,
  'src/composables/useRelogio.ts': `import { onUnmounted, ref } from 'vue'

export function useRelogio() {
  const agora = ref(new Date())
  const relogio = setInterval(() => (agora.value = new Date()), 1000)

  onUnmounted(() => clearInterval(relogio))
  return agora
}
`,
  'src/estilos/principal.css': `body {
  margin: 0;
  min-height: 100vh;
  font-family: system-ui, sans-serif;
}

button {
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  cursor: pointer;
}
`
}
