import { abrirSecao } from '../vocabulario/registro'

const grupo = abrirSecao('situacoes')

/** Conversa que não pergunta nada. Quem responde é `agradecer`, em uma frase. */
export const AGRADECE = grupo('obrigado|obrigada|valeu|vlw|brigado|brigada|agradeco|grato|grata|thanks|thank you|thx')

export const DESPEDE = grupo('tchau|ate mais|ate logo|ate breve|ate a proxima|ate depois|ate amanha|falou|adeus|bye|fui|abraco|abracos')

export const COMENTA = grupo(
  'legal|massa|show|top|bacana|interessante|nossa|uau|entendi|saquei|ok|maneiro|maneira|dahora|da hora|gostei|adorei|perfeito|otimo|otima|incrivel|sensacional|parabens|muito bom|joia|certo|blz entao|k|ks|rs|wow|caramba|impressionante|excelente'
)

/** Palavras que podem acompanhar uma das de cima sem virar pergunta. */
export const ENFEITA = grupo(
  'muito|mais|demais|mesmo|pela|pelo|pelas|por|ajuda|atencao|informacao|informacoes|resposta|respostas|conversa|dica|dicas|tudo|isso|era|so|viu|hein|ai|cara|mano|moco|voce|bom|boa|noite|dia|tarde|ne|entao|e|foi|a|o|um|eu|que|ja|de|da|do|gente|galera|beleza|blz|site|pagina|portfolio|esse|este|seu|ficou|achei'
)

/** Pedem que o chat escolha: os dados listam, mas não dizem qual é o melhor. */
export const PREFERENCIA = grupo(
  'melhor|melhores|principal|principais|preferido|preferida|preferidos|preferidas|favorito|favorita|favoritos|favoritas|mais legal|mais importante|mais famoso|mais usa|mais usada|mais usado|mais gosta|mais sabe|mais domina|mais manja|usa mais|gosta mais|sabe mais|domina mais|manja mais|mais forte|destaque'
)

export const FREELA = grupo('freela|freelas|freelance|freelancer|freelancers')

export const FORMATO = grupo('formato|formatos|modelo|modelos|layout|layouts|template|templates|estilo|estilos')
