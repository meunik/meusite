<script setup lang="ts">
import type { Curriculo } from '@/types/dominio'
import { formatarCurriculo, mdInline } from '@/composables/useCurriculoImpressao'
import BlocoMarkdown from '../BlocoMarkdown.vue'

const props = defineProps<{ dados: Curriculo }>()
const { nomeCompleto, cargo, contato, web } = formatarCurriculo(props.dados)
</script>

<template>
  <div class="mi">
    <header class="mi-cab">
      <h1 class="mi-nome">{{ nomeCompleto }}</h1>
      <p v-if="cargo" class="mi-sub">{{ cargo }}</p>
      <p class="mi-contato">{{ [...contato, ...web].join('   ·   ') }}</p>
    </header>

    <section v-if="dados.readme" class="mi-sec mi-readme">
      <BlocoMarkdown :texto="dados.readme" />
    </section>
    <section v-if="dados.experiencia?.length" class="mi-sec">
      <h2>Experiência</h2>
      <div v-for="(exp, i) in dados.experiencia" :key="i" class="mi-exp">
        <div class="mi-exp-cab">
          <span class="mi-exp-cargo">{{ exp.cargo }}</span>
          <span class="mi-exp-per">{{ exp.periodo }}</span>
        </div>
        <p class="mi-exp-emp">{{ exp.empresa }}</p>
        <ul v-if="exp.realizacoes?.length" class="mi-lista">
          <li v-for="(r, j) in exp.realizacoes" :key="j" v-html="mdInline(r)"></li>
        </ul>
        <p v-if="exp.stacks?.length" class="mi-stack">
          {{ exp.stacks.map((s) => s.replace(/^.*[:/]/, '')).join(', ') }}
        </p>
      </div>
    </section>

    <section v-if="dados.habilidades?.length" class="mi-sec">
      <h2>Competências</h2>
      <p v-for="cat in dados.habilidades" :key="cat.categoria" class="mi-hab">
        <span class="mi-hab-cat">{{ cat.categoria }}</span>
        {{ (cat.itens || []).map((i) => i.nome).join(', ') }}
      </p>
    </section>

    <div class="mi-grid">
      <section v-if="dados.formacao?.length" class="mi-sec">
        <h2>Formação</h2>
        <p v-for="(f, i) in dados.formacao" :key="i" class="mi-p">
          {{ f.curso }}<br /><span class="mi-meta">{{ f.instituicao }} · {{ f.periodo }}</span>
        </p>
      </section>
      <section v-if="dados.idiomas?.length" class="mi-sec">
        <h2>Idiomas</h2>
        <p v-for="(idi, i) in dados.idiomas" :key="i" class="mi-p">
          {{ idi.idioma }} <span class="mi-meta">— {{ idi.nivel }}</span>
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.mi {
  font-family: 'Georgia', 'Times New Roman', 'Cambria', serif;
  color: #262626;
  font-size: 9.5pt;
  line-height: 1.5;
}
.mi-cab { text-align: center; padding-bottom: 8pt; border-bottom: 0.5pt solid #262626; }
.mi-nome { font-size: 21pt; font-weight: 400; letter-spacing: 0.5pt; margin: 0; }
.mi-sub { font-size: 10pt; font-style: italic; color: #555; margin: 3pt 0 0; }
.mi-contato { font-size: 8.4pt; color: #555; margin: 5pt 0 0; }
.mi-sec { margin-top: 13pt; }
.mi-sec h2 {
  font-size: 9pt; font-weight: 400; font-style: italic; letter-spacing: 1pt;
  color: #555; margin: 0 0 5pt;
}
.mi-resumo { margin: 13pt 0 0; text-align: justify; }
.mi-readme { margin-top: 13pt; }
.mi-readme :deep(h3) { font-size: 11pt; font-weight: 400; font-style: italic; }
.mi-p { margin: 0 0 3pt; }
.mi-hab { margin: 0 0 3pt; }
.mi-hab-cat { font-weight: 700; }
.mi-exp { margin-bottom: 9pt; break-inside: avoid; }
.mi-exp-cab { display: flex; justify-content: space-between; gap: 8pt; align-items: baseline; }
.mi-exp-cargo { font-weight: 700; }
.mi-exp-per { font-size: 8.4pt; color: #555; white-space: nowrap; }
.mi-exp-emp { font-style: italic; color: #555; margin: 0 0 2pt; }
.mi-lista { margin: 3pt 0 0; padding-left: 14pt; }
.mi-lista li { margin-bottom: 2pt; }
.mi-stack { font-size: 8.4pt; color: #555; margin: 3pt 0 0; }
.mi-meta { color: #555; }
.mi-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 16pt; }
</style>
