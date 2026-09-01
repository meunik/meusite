<script setup lang="ts">
import type { Curriculo } from '@/types/dominio'
import { formatarCurriculo, mdInline } from '@/composables/useCurriculoImpressao'
import BlocoMarkdown from '../BlocoMarkdown.vue'

const props = defineProps<{ dados: Curriculo }>()
const { nomeCompleto, cargo, contato, web } = formatarCurriculo(props.dados)
</script>

<template>
  <div class="tl">
    <header class="tl-cab">
      <h1 class="tl-nome">{{ nomeCompleto }}</h1>
      <p v-if="cargo" class="tl-sub">{{ cargo }}</p>
      <p class="tl-contato">{{ [...contato, ...web].join('  ·  ') }}</p>
    </header>

    <section v-if="dados.readme" class="tl-sec tl-readme">
      <BlocoMarkdown :texto="dados.readme" />
    </section>
    <section v-if="dados.experiencia?.length" class="tl-sec">
      <h2>Trajetória</h2>
      <div class="tl-linha">
        <div v-for="(exp, i) in dados.experiencia" :key="i" class="tl-item">
          <span class="tl-ponto"></span>
          <p class="tl-periodo">{{ exp.periodo }}</p>
          <p class="tl-cargo">{{ exp.cargo }}</p>
          <p class="tl-emp">{{ exp.empresa }}</p>
          <ul v-if="exp.realizacoes?.length" class="tl-lista">
            <li v-for="(r, j) in exp.realizacoes" :key="j" v-html="mdInline(r)"></li>
          </ul>
          <p v-if="exp.stacks?.length" class="tl-stack">
            {{ exp.stacks.map((s) => s.replace(/^.*[:/]/, '')).join(' · ') }}
          </p>
        </div>
      </div>
    </section>

    <div class="tl-grid">
      <section v-if="dados.habilidades?.length" class="tl-sec">
        <h2>Competências</h2>
        <p v-for="cat in dados.habilidades" :key="cat.categoria" class="tl-p tl-hab">
          <strong>{{ cat.categoria }}:</strong> {{ (cat.itens || []).map((i) => i.nome).join(', ') }}
        </p>
      </section>
      <section v-if="dados.formacao?.length || dados.idiomas?.length" class="tl-sec">
        <h2>Formação &amp; Idiomas</h2>
        <p v-for="(f, i) in dados.formacao" :key="i" class="tl-p">
          <strong>{{ f.curso }}</strong><br />{{ f.instituicao }} · {{ f.periodo }}
        </p>
        <p v-if="dados.idiomas?.length" class="tl-p">
          {{ dados.idiomas.map((idi) => `${idi.idioma} (${idi.nivel})`).join(' · ') }}
        </p>
      </section>
    </div>
  </div>
</template>

<style scoped>
.tl {
  font-family: 'Segoe UI', 'Calibri', system-ui, sans-serif;
  color: #1f2933;
  font-size: 9pt;
  line-height: 1.42;
}
.tl-cab { border-left: 3pt solid #0f766e; padding-left: 10pt; margin-bottom: 10pt; }
.tl-nome { font-size: 19pt; font-weight: 700; margin: 0; }
.tl-sub { font-size: 10.5pt; color: #0f766e; margin: 1pt 0 0; }
.tl-contato { font-size: 8.4pt; color: #52606d; margin: 3pt 0 0; }
.tl-sec { margin-top: 11pt; }
.tl-sec h2 {
  font-size: 10pt; font-weight: 700; letter-spacing: 0.5pt; text-transform: uppercase;
  color: #0f766e; margin: 0 0 5pt;
}
.tl-p { margin: 0 0 3pt; }
.tl-hab { margin-bottom: 2pt; }
.tl-readme { margin-top: 8pt; }
.tl-readme :deep(h3) { font-size: 10.5pt; color: #0f766e; }
.tl-linha { position: relative; padding-left: 16pt; }
.tl-linha::before { content: ''; position: absolute; left: 3.5pt; top: 3pt; bottom: 3pt; width: 1.2pt; background: #c7d2cf; }
.tl-item { position: relative; margin-bottom: 8pt; break-inside: avoid; }
.tl-ponto { position: absolute; left: -16pt; top: 2.5pt; width: 7pt; height: 7pt; border-radius: 50%; background: #0f766e; box-shadow: 0 0 0 2pt #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.tl-periodo { font-size: 8pt; color: #52606d; text-transform: uppercase; letter-spacing: 0.3pt; margin: 0; }
.tl-cargo { font-weight: 700; margin: 1pt 0 0; }
.tl-emp { color: #0f766e; margin: 0 0 2pt; }
.tl-lista { margin: 2pt 0 0; padding-left: 12pt; }
.tl-lista li { margin-bottom: 2pt; }
.tl-stack { font-style: italic; color: #52606d; font-size: 8.2pt; margin: 3pt 0 0; }
.tl-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14pt; }
</style>
