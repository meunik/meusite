<script setup lang="ts">
defineProps({
  dados: {
    type: Object,
    required: true
  }
})
</script>

<template>
  <div class="space-y-3">
    <div>
      <label class="block text-xs font-medium text-texto-secundario mb-1.5">
        README (Markdown)
      </label>
      <p class="text-xs text-texto-secundario mb-2">
        Texto livre em Markdown exibido no bloco "meunik / README .md" do currículo.
        Deixe vazio para esconder o bloco.
      </p>
      <textarea
        v-model="dados.readme"
        rows="16"
        placeholder="## Olá, sou Marcos Paulo 👋&#10;&#10;- 💻 Atualmente trabalho como Full Stack (Vue + Laravel)."
        class="w-full px-3 py-2 bg-secundario border border-borda-principal rounded text-sm font-mono text-texto-principal focus:outline-none focus:border-borda-destaque transition-colors sm-scrollbar"
      ></textarea>
    </div>
  </div>
</template>
