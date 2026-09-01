<script setup lang="ts">
import type { Curriculo } from '@/types/dominio'
import { formatarCurriculo, mdInline } from '@/composables/useCurriculoImpressao'
import BlocoMarkdown from '../BlocoMarkdown.vue'

const props = defineProps<{ dados: Curriculo }>()
const { nomeCompleto, cargo, contato, web } = formatarCurriculo(props.dados)
</script>

<template>
  <div class="cl">
    <header class="cl-cab">
      <h1 class="cl-nome">{{ nomeCompleto }}</h1>
      <p v-if="cargo" class="cl-sub">{{ cargo }}</p>
      <p class="cl-contato">{{ [...contato, ...web].join('  ·  ') }}</p>
    </header>

    <section v-if="dados.readme" class="cl-sec cl-readme">
      <BlocoMarkdown :texto="dados.readme" />
    </section>
    <section v-if="dados.habilidades?.length" class="cl-sec">
      <h2>Competências Técnicas</h2>
      <p v-for="cat in dados.habilidades" :key="cat.categoria" class="cl-p cl-hab">
        <strong>{{ cat.categoria }}:</strong>
        {{ (cat.itens || []).map((i) => i.nome).join(', ') }}
      </p>
    </section>

    <section v-if="dados.experiencia?.length" class="cl-sec">
      <h2>Experiência Profissional</h2>
      <div v-for="(exp, i) in dados.experiencia" :key="i" class="cl-exp">
        <p class="cl-exp-cargo">{{ exp.cargo }}<span v-if="exp.empresa"> — {{ exp.empresa }}</span></p>
        <p class="cl-exp-meta">{{ exp.periodo }}</p>
        <p v-if="exp.descricao" class="cl-p" v-html="mdInline(exp.descricao)"></p>
        <ul v-if="exp.realizacoes?.length" class="cl-lista">
          <li v-for="(r, j) in exp.realizacoes" :key="j" v-html="mdInline(r)"></li>
        </ul>
        <p v-if="exp.stacks?.length" class="cl-stack">
          Stack: {{ exp.stacks.map((s) => s.replace(/^.*[:/]/, '')).join(' · ') }}
        </p>
      </div>
    </section>

    <section v-if="dados.projetos?.length" class="cl-sec">
      <h2>Projetos</h2>
      <div v-for="(pr, i) in dados.projetos" :key="i" class="cl-exp">
        <p class="cl-exp-cargo">{{ pr.nome }}</p>
        <p v-if="pr.descricao" class="cl-p">{{ pr.descricao }}</p>
        <p v-if="pr.tecnologias?.length" class="cl-stack">Stack: {{ pr.tecnologias.join(' · ') }}</p>
      </div>
    </section>

    <section v-if="dados.formacao?.length" class="cl-sec">
      <h2>Formação Acadêmica</h2>
      <p v-for="(f, i) in dados.formacao" :key="i" class="cl-p">
        <strong>{{ f.curso }}</strong> — {{ f.instituicao }}
        <span class="cl-exp-meta"> · {{ f.periodo }}</span>
      </p>
    </section>

    <section v-if="dados.idiomas?.length" class="cl-sec">
      <h2>Idiomas</h2>
      <p class="cl-p">{{ dados.idiomas.map((i) => `${i.idioma} (${i.nivel})`).join('  ·  ') }}</p>
    </section>
  </div>
</template>

<style scoped>
.cl {
  font-family: 'Calibri', 'Carlito', 'Segoe UI', system-ui, -apple-system, sans-serif;
  color: #1a1a1a;
  font-size: 9.3pt;
  line-height: 1.42;
}
.cl-cab { margin-bottom: 6pt; }
.cl-nome { font-size: 20pt; font-weight: 700; margin: 0; }
.cl-sub { font-size: 11pt; margin: 2pt 0 0; }
.cl-contato { font-size: 8.6pt; color: #4a4a4a; margin: 3pt 0 0; }
.cl-sec { margin-top: 11pt; }
.cl-sec h2 {
  font-size: 10.3pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4pt;
  margin: 0 0 4pt;
  padding-bottom: 2pt;
  border-bottom: 0.75pt solid #b8c4cf;
}
.cl-p { margin: 0 0 3pt; }
.cl-readme { margin-top: 8pt; }
.cl-hab { margin-bottom: 1.5pt; }
.cl-exp { margin-bottom: 7pt; break-inside: avoid; }
.cl-exp-cargo { font-weight: 700; margin: 0; }
.cl-exp-meta { color: #4a4a4a; font-size: 8.5pt; margin: 0 0 2pt; }
.cl-lista { margin: 2pt 0 0; padding: 0; list-style: none; }
.cl-lista li { position: relative; padding-left: 12pt; margin-bottom: 2pt; }
.cl-lista li::before { content: '▪'; position: absolute; left: 0; color: #4a4a4a; }
.cl-stack { font-style: italic; color: #4a4a4a; font-size: 8.6pt; margin: 3pt 0 0; }
</style>
