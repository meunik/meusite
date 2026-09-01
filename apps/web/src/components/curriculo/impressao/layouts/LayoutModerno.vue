<script setup lang="ts">
import type { Curriculo } from '@/types/dominio'
import { formatarCurriculo, mdInline } from '@/composables/useCurriculoImpressao'
import BlocoMarkdown from '../BlocoMarkdown.vue'

const props = defineProps<{ dados: Curriculo }>()
const { nomeCompleto, cargo, contato, web } = formatarCurriculo(props.dados)
</script>

<template>
  <div class="mo">
    <header class="mo-faixa">
      <h1 class="mo-nome">{{ nomeCompleto }}</h1>
      <p v-if="cargo" class="mo-sub">{{ cargo }}</p>
      <p class="mo-contato">{{ [...contato, ...web].join('   ·   ') }}</p>
    </header>

    <div class="mo-corpo">
      <section v-if="dados.readme" class="mo-sec mo-readme">
        <BlocoMarkdown :texto="dados.readme" />
      </section>
      <section v-if="dados.habilidades?.length" class="mo-sec">
        <h2>Competências</h2>
        <div class="mo-hab-grid">
          <div v-for="cat in dados.habilidades" :key="cat.categoria">
            <p class="mo-hab-cat">{{ cat.categoria }}</p>
            <p class="mo-p">{{ (cat.itens || []).map((i) => i.nome).join(' · ') }}</p>
          </div>
        </div>
      </section>

      <section v-if="dados.experiencia?.length" class="mo-sec">
        <h2>Experiência</h2>
        <div v-for="(exp, i) in dados.experiencia" :key="i" class="mo-exp">
          <div class="mo-exp-topo">
            <span class="mo-exp-cargo">{{ exp.cargo }}</span>
            <span class="mo-exp-periodo">{{ exp.periodo }}</span>
          </div>
          <p class="mo-exp-emp">{{ exp.empresa }}</p>
          <ul v-if="exp.realizacoes?.length" class="mo-lista">
            <li v-for="(r, j) in exp.realizacoes" :key="j" v-html="mdInline(r)"></li>
          </ul>
          <p v-if="exp.stacks?.length" class="mo-stack">
            {{ exp.stacks.map((s) => s.replace(/^.*[:/]/, '')).join(' · ') }}
          </p>
        </div>
      </section>

      <div class="mo-grid">
        <section v-if="dados.formacao?.length" class="mo-sec">
          <h2>Formação</h2>
          <p v-for="(f, i) in dados.formacao" :key="i" class="mo-p">
            <strong>{{ f.curso }}</strong><br />{{ f.instituicao }}<br /><span class="mo-meta">{{ f.periodo }}</span>
          </p>
        </section>
        <section v-if="dados.idiomas?.length || dados.projetos?.length" class="mo-sec">
          <h2>{{ dados.projetos?.length ? 'Projetos & Idiomas' : 'Idiomas' }}</h2>
          <p v-for="(pr, i) in dados.projetos" :key="i" class="mo-p">
            <strong>{{ pr.nome }}</strong> — {{ pr.tecnologias?.join(' · ') }}
          </p>
          <p v-if="dados.idiomas?.length" class="mo-p">
            {{ dados.idiomas.map((idi) => `${idi.idioma} (${idi.nivel})`).join(' · ') }}
          </p>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.mo {
  font-family: 'Segoe UI', 'Calibri', system-ui, sans-serif;
  color: #1a1a1a;
  font-size: 9pt;
  line-height: 1.3;
}
.mo-faixa {
  background: #12406b;
  color: #fff;
  padding: 9mm 12mm 11pt;
  /* sangra de ponta a ponta (padding da folha: 9mm topo, 12mm lados) */
  margin: -9mm -12mm 0;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.mo-nome { font-size: 19pt; font-weight: 700; margin: 0; }
.mo-sub { font-size: 10pt; margin: 1pt 0 0; color: #d6e4f0; }
.mo-contato { font-size: 8.3pt; margin: 4pt 0 0; color: #bcd3e6; }
.mo-corpo { padding-top: 9pt; }
.mo-sec { margin-bottom: 7pt; }
.mo-sec h2 {
  font-size: 10pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.6pt;
  color: #12406b; margin: 0 0 3pt;
}
.mo-p { margin: 0 0 2pt; }
.mo-readme :deep(h3) { font-size: 11pt; color: #12406b; }
.mo-hab-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 2pt 16pt; }
.mo-hab-cat { font-weight: 700; margin: 0; }
.mo-exp { margin-bottom: 5pt; break-inside: avoid; }
.mo-exp-topo { display: flex; justify-content: space-between; gap: 8pt; }
.mo-exp-cargo { font-weight: 700; }
.mo-exp-periodo { color: #52606d; font-size: 8pt; white-space: nowrap; }
.mo-exp-emp { color: #12406b; margin: 0 0 1pt; }
.mo-lista { margin: 1pt 0 0; padding-left: 11pt; }
.mo-lista li { margin-bottom: 1pt; }
.mo-stack { font-style: italic; color: #52606d; font-size: 8.2pt; margin: 2pt 0 0; }
.mo-meta { color: #52606d; }
.mo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14pt; }
</style>
