import { abrirSecao } from './registro'
import { tabela } from '../texto/normalizar'

const grupo = abrirSecao('tecnologias')

/** Tecnologias que não constam mas que se perguntam: só para reconhecer o termo e a grafia. */
export const OUTRAS_TECNOLOGIAS = grupo(
  'java|kubernetes|k8s|angular|svelte|nextjs|nuxt|nuxtjs|nestjs|reactjs|flutter|kotlin|django|flask|fastapi|spring boot|springboot|golang|go|rust|ruby on rails|ruby|rails|c++|c#|.net|asp.net|dotnet|aws|azure|google cloud|gcp|mongodb|mongo|postgres|postgresql|oracle|sqlite|sql server|redis|elasticsearch|kafka|rabbitmq|graphql|jenkins|terraform|ansible|wordpress|symfony|codeigniter|elixir|scala|cobol|delphi|photoshop|power bi|machine learning|blockchain|cypress|jest|selenium|scrum|kanban|windows|ubuntu|nginx|apache|firebase|supabase|webpack|vite|sass|chatgpt|gemini|cursor|devops|lgpd|seo|ci cd|ios|android|mobile|frontend|backend|fullstack|app store|google play|play store|api|apis'
)

/** Abreviações de uso geral, nome por nome. */
export const ABREVIACOES = tabela({
  js: 'javascript',
  ts: 'typescript',
  mac: 'macos',
  'play store': 'google play',
  front: 'frontend',
  back: 'backend'
})

/** Outro nome do que o currículo cita, sem "de" nem "da". Fora de ABREVIACOES porque não é palavra do vocabulário do esboço. */
export const SINONIMOS = tabela({
  'integracao continua': 'ci cd',
  'protecao dados': 'lgpd',
  'lei geral protecao dados': 'lgpd',
  'seguranca informacao': 'lgpd',
  'seguranca dados': 'lgpd',
  'privacidade dados': 'lgpd'
})

/** Só para escrever bonito o termo que o visitante digitou. */
export const GRAFIA = tabela({
  go: 'Go',
  apis: 'APIs',
  'ci cd': 'CI/CD',
  lgpd: 'LGPD',
  ios: 'iOS',
  'app store': 'App Store',
  'microsoft store': 'Microsoft Store',
  'google play': 'Google Play',
  devops: 'DevOps',
  mongodb: 'MongoDB',
  postgresql: 'PostgreSQL',
  graphql: 'GraphQL',
  '.net': '.NET',
  nextjs: 'Next.js',
  nestjs: 'NestJS',
  certificacao: 'Certificação',
  certificacoes: 'Certificações',
  'pos graduacao': 'Pós-graduação',
  frances: 'Francês',
  alemao: 'Alemão',
  japones: 'Japonês',
  chines: 'Chinês',
  arabe: 'Árabe'
})
