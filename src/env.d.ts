/// <reference types="vite/client" />

declare module 'virtual:icones' {
  /** Ícones usados em `src/`, publicados por `ferramentas/plugin-icones.ts`. */
  const icones: Record<string, { corpo: string; largura: number; altura: number }>
  export default icones
}
