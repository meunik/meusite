<script setup lang="ts">
import type { Curriculo } from '@/types/dominio'
import { formatarCurriculo, mdInline } from '@/composables/useCurriculoImpressao'
import BlocoMarkdown from '../BlocoMarkdown.vue'

const props = defineProps<{ dados: Curriculo }>()
const { nomeCompleto, cargo, contato, web } = formatarCurriculo(props.dados)
</script>

<template>
  <div class="dc">
    <aside class="dc-lado">
      <h1 class="dc-nome">{{ nomeCompleto }}</h1>
      <p v-if="cargo" class="dc-sub">{{ cargo }}</p>

      <section class="dc-bloco">
        <h2>Contato</h2>
        <p v-for="(c, i) in contato" :key="i" class="dc-item">{{ c }}</p>
        <p v-for="(w, i) in web" :key="'w' + i" class="dc-item">{{ w }}</p>
      </section>

      <section v-if="dados.habilidades?.length" class="dc-bloco">
        <h2>Competências</h2>
        <div v-for="cat in dados.habilidades" :key="cat.categoria" class="dc-hab">
          <p class="dc-hab-cat">{{ cat.categoria }}</p>
          <p class="dc-item">{{ (cat.itens || []).map((i) => i.nome).join(', ') }}</p>
        </div>
      </section>

      <section v-if="dados.formacao?.length" class="dc-bloco">
        <h2>Formação</h2>
        <div v-for="(f, i) in dados.formacao" :key="i" class="dc-hab">
          <p class="dc-hab-cat">{{ f.curso }}</p>
          <p class="dc-item">{{ f.instituicao }}</p>
          <p class="dc-item dc-meta">{{ f.periodo }}</p>
        </div>
      </section>

      <section v-if="dados.idiomas?.length" class="dc-bloco">
        <h2>Idiomas</h2>
        <p v-for="(idi, i) in dados.idiomas" :key="i" class="dc-item">{{ idi.idioma }} — {{ idi.nivel }}</p>
      </section>
    </aside>

    <main class="dc-main">
      <section v-if="dados.readme" class="dc-sec dc-readme">
        <BlocoMarkdown :texto="dados.readme" />
      </section>
      <section v-if="dados.experiencia?.length" class="dc-sec">
        <h2>Experiência Profissional</h2>
        <div v-for="(exp, i) in dados.experiencia" :key="i" class="dc-exp">
          <p class="dc-exp-cargo">{{ exp.cargo }}</p>
          <p class="dc-exp-emp">{{ exp.empresa }}</p>
          <p class="dc-exp-meta">{{ exp.periodo }}</p>
          <ul v-if="exp.realizacoes?.length" class="dc-lista">
            <li v-for="(r, j) in exp.realizacoes" :key="j" v-html="mdInline(r)"></li>
          </ul>
          <p v-if="exp.stacks?.length" class="dc-stack">
            Stack: {{ exp.stacks.map((s) => s.replace(/^.*[:/]/, '')).join(' · ') }}
          </p>
        </div>
      </section>

      <section v-if="dados.projetos?.length" class="dc-sec">
        <h2>Projetos</h2>
        <div v-for="(pr, i) in dados.projetos" :key="i" class="dc-exp">
          <p class="dc-exp-cargo">{{ pr.nome }}</p>
          <p v-if="pr.descricao" class="dc-p">{{ pr.descricao }}</p>
          <p v-if="pr.tecnologias?.length" class="dc-stack">Stack: {{ pr.tecnologias.join(' · ') }}</p>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.dc {
  display: grid;
  grid-template-columns: 34% 1fr;
  align-items: stretch;
  min-height: 100%;
  font-family: 'Calibri', 'Carlito', 'Segoe UI', system-ui, sans-serif;
  color: #1a1a1a;
  font-size: 9pt;
  line-height: 1.3;
}
.dc-lado {
  position: relative;
  padding: 0 10pt 0 0;
  /* conteúdo encosta na borda esquerda da folha (padding da folha = 12mm) */
  margin-left: -12mm;
  padding-left: 12mm;
}
/* faixa de fundo que sangra até as 4 bordas da folha; folga generosa (o `zoom`
   pode encolher isto, e o .folha com overflow:hidden corta o excesso) */
.dc-lado::before {
  content: '';
  position: absolute;
  top: -40mm;
  height: 420mm;
  left: 0;
  right: 0;
  background: #eef2f6;
  z-index: 0;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.dc-lado > * {
  position: relative;
  z-index: 1;
}
.dc-nome { font-size: 15pt; font-weight: 700; margin: 0; line-height: 1.12; }
.dc-sub { font-size: 8.8pt; color: #12406b; margin: 2pt 0 0; }
.dc-bloco { margin-top: 9pt; }
.dc-bloco h2 { font-size: 8.4pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5pt; color: #12406b; margin: 0 0 2pt; border-bottom: 0.75pt solid #c3d0dc; padding-bottom: 1.5pt; }
.dc-item { margin: 0 0 1pt; word-break: break-word; }
.dc-meta { color: #5a6b7a; }
.dc-hab { margin-bottom: 3pt; }
.dc-hab-cat { font-weight: 700; margin: 0; }
.dc-main { padding: 0 0 0 14pt; }
.dc-sec { margin-bottom: 7pt; }
.dc-readme { margin-bottom: 6pt; }
.dc-readme :deep(h3) { font-size: 10.5pt; }
.dc-sec h2 { font-size: 10pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4pt; color: #1a1a1a; margin: 0 0 3pt; border-bottom: 1pt solid #1a1a1a; padding-bottom: 1.5pt; }
.dc-p { margin: 0 0 2pt; }
.dc-exp { margin-bottom: 5pt; break-inside: avoid; }
.dc-exp-cargo { font-weight: 700; margin: 0; }
.dc-exp-emp { color: #12406b; margin: 0; }
.dc-exp-meta { color: #5a6b7a; font-size: 8pt; margin: 0 0 1pt; }
.dc-lista { margin: 1pt 0 0; padding-left: 11pt; }
.dc-lista li { margin-bottom: 1pt; }
.dc-stack { font-style: italic; color: #5a6b7a; font-size: 8pt; margin: 2pt 0 0; }
</style>
