import store from '../store/store'
import { getGithubContributions } from 'github-contributions-counter'

/**
 */
export function contributions() {
  getGithubContributions({
    username: 'meunik',
    token: 'TOKEN_REMOVIDO' // secret
  }).then((r) => {
    console.log(r)
  })
}