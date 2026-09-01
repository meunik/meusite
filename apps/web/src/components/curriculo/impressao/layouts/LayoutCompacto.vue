<script setup lang="ts">
import type { Curriculo } from '@/types/dominio'
import { formatarCurriculo, mdInline } from '@/composables/useCurriculoImpressao'
import BlocoMarkdown from '../BlocoMarkdown.vue'

const props = defineProps<{ dados: Curriculo }>()
const { nomeCompleto, cargo, contato, web } = formatarCurriculo(props.dados)
</script>

<template>
  <div class="cp">
    <header class="cp-cab">
      <div>
        <h1 class="cp-nome">{{ nomeCompleto }}</h1>
        <p v-if="cargo" class="cp-sub">{{ cargo }}</p>
      </div>
      <p class="cp-contato">{{ [...contato, ...web].join('\n') }}</p>
    </header>

    <section v-if="dados.readme" class="cp-sec cp-readme">
      <BlocoMarkdown :texto="dados.readme" />
    </section>
    <section v-if="dados.habilidades?.length" class="cp-sec">
      <h2>Competências</h2>
      <div class="cp-hab-grid">
        <p v-for="cat in dados.habilidades" :key="cat.categoria" class="cp-p">
          <strong>{{ cat.categoria }}:</strong> {{ (cat.itens || []).map((i) => i.nome).join(', ') }}
        </p>
      </div>
    </section>

    <section v-if="dados.experiencia?.length" class="cp-sec">
      <h2>Experiência</h2>
      <div v-for="(exp, i) in dados.experiencia" :key="i" class="cp-exp">
        <p class="cp-exp-linha">
          <strong>{{ exp.cargo }}</strong><span v-if="exp.empresa"> · {{ exp.empresa }}</span>
          <span class="cp-meta"> — {{ exp.periodo }}</span>
        </p>
        <ul v-if="exp.realizacoes?.length" class="cp-lista">
          <li v-for="(r, j) in exp.realizacoes" :key="j" v-html="mdInline(r)"></li>
        </ul>
        <p v-if="exp.stacks?.length" class="cp-stack">
          {{ exp.stacks.map((s) => s.replace(/^.*[:/]/, '')).join(' · ') }}
        </p>
      </div>
    </section>

    <div class="cp-rodape">
      <section v-if="dados.formacao?.length" class="cp-sec">
        <h2>Formação</h2>
        <p v-for="(f, i) in dados.formacao" :key="i" class="cp-p">
          <strong>{{ f.curso }}</strong> — {{ f.instituicao }} <span class="cp-meta">· {{ f.periodo }}</span>
        </p>
      </section>
      <section v-if="dados.idiomas?.length" class="cp-sec">
        <h2>Idiomas</h2>
        <p class="cp-p">{{ dados.idiomas.map((i) => `${i.idioma} (${i.nivel})`).join(' · ') }}</p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.cp {
  font-family: 'Calibri', 'Carlito', 'Segoe UI', system-ui, sans-serif;
  color: #1a1a1a;
  font-size: 8.4pt;
  line-height: 1.32;
}
.cp-cab { display: flex; justify-content: space-between; align-items: flex-start; gap: 12pt; border-bottom: 1.5pt solid #1a1a1a; padding-bottom: 4pt; }
.cp-nome { font-size: 15pt; font-weight: 700; margin: 0; }
.cp-sub { font-size: 9pt; margin: 1pt 0 0; }
.cp-contato { white-space: pre-line; text-align: right; font-size: 7.6pt; color: #4a4a4a; margin: 0; }
.cp-sec { margin-top: 7pt; }
.cp-sec h2 { font-size: 8.6pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4pt; color: #2b2b2b; margin: 0 0 2.5pt; }
.cp-readme { margin-top: 5pt; }
.cp-readme :deep(h3) { font-size: 9.5pt; }
.cp-readme :deep(p), .cp-readme :deep(li) { margin-bottom: 1pt; }
.cp-p { margin: 0 0 1.5pt; }
.cp-hab-grid { column-count: 2; column-gap: 14pt; }
.cp-exp { margin-bottom: 4.5pt; break-inside: avoid; }
.cp-exp-linha { margin: 0; }
.cp-meta { color: #4a4a4a; }
.cp-lista { margin: 1pt 0 0; padding-left: 12pt; }
.cp-lista li { margin-bottom: 1pt; }
.cp-stack { font-style: italic; color: #4a4a4a; font-size: 7.8pt; margin: 1.5pt 0 0; }
.cp-rodape { display: grid; grid-template-columns: 2fr 1fr; gap: 12pt; }
</style>
