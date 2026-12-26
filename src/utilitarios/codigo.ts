/** Um código sorteado, só com letras e números. O `randomUUID` não existe em página sem HTTPS, como a da rede de casa. */
export const sortearCodigo = (): string => Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('')
