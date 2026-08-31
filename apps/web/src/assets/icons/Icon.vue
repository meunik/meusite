<template>
  <svg
    :width="size || iconData?.size || 24"
    :height="size || iconData?.size || 24"
    :viewBox="iconData?.viewBox || '0 0 24 24'"
    :fill="iconData?.fill || 'currentColor'"
    :stroke="iconData?.stroke ? 'currentColor' : 'none'"
    :stroke-width="iconData?.stroke ? 2 : 0"
    :stroke-linecap="iconData?.stroke ? 'round' : undefined"
    :stroke-linejoin="iconData?.stroke ? 'round' : undefined"
    :class="['icon', { active: ativo }, props.class]"
    :style="{ transform: `rotate(${rotate}deg)`, ...parseEstilo }"
    v-html="iconData?.content || ''"
  ></svg>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import iconsData from './icons.json';

const props = defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: null },
  rotate: { type: Number, default: 0 },
  ativo: { type: Boolean, default: false },
  estilo: { type: [String, Object], default: '' },
  class: { type: String, default: '' },
});

const iconData = computed(() => {
  const iconName = iconsData.aliases?.[props.name] || props.name;

  // Forma namespaced: "categoria/chave" resolve direto na categoria indicada,
  // evitando colisão de nomes genéricos entre categorias (issue 005).
  if (iconName.includes('/')) {
    const [categoria, chave] = iconName.split('/');
    return iconsData[categoria]?.[chave] || null;
  }

  // Forma legada: varre as categorias e devolve a primeira ocorrência.
  const encontradas = [];
  for (const [nomeCategoria, category] of Object.entries(iconsData)) {
    if (nomeCategoria === 'aliases') continue;
    if (typeof category === 'object' && category[iconName]) {
      encontradas.push({ nomeCategoria, icone: category[iconName] });
    }
  }

  if (encontradas.length === 0) return null;
  if (encontradas.length > 1 && import.meta.env.DEV) {
    console.warn(
      `[Icon] "${iconName}" existe em várias categorias (${encontradas
        .map((e) => e.nomeCategoria)
        .join(', ')}). Use a forma "categoria/${iconName}".`,
    );
  }
  return encontradas[0].icone;
});

const parseEstilo = computed(() => {
  if (typeof props.estilo === 'object') return props.estilo;
  return {};
});
</script>

<style scoped>
.icon {
  display: inline-block;
  vertical-align: middle;
  transition: opacity 0.2s;
}

.icon.active {
  opacity: 1;
}
</style>
