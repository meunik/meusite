import store from '@/store/store'
import axios from 'axios'
// import { getGithubContributions } from 'github-contributions-counter'

/**
 */
export async function contributions() {

  let tok = 'TOKEN_REMOVIDO'
  let en = 'TOKEN_REMOVIDO'
  
  const headers = {
    headers: {
      Authorization: `Bearer ${tok}${en}`,
      "Content-Type": "application/json"
    }
  };

  const body = JSON.stringify({
    "query": "{\r\n  user(login: \"meunik\") {\r\n    name\r\n    contributionsCollection {\r\n      contributionCalendar {\r\n        colors\r\n        totalContributions\r\n        weeks {\r\n          contributionDays {\r\n            color\r\n            contributionCount\r\n            date\r\n            weekday\r\n          }\r\n          firstDay\r\n        }\r\n      }\r\n    }\r\n  }\r\n}",
    "variables": {}
  })

  const response = await axios.post('https://api.github.com/graphql', body, headers)

  store.commit('Git/contributions', response.data.data.user.contributionsCollection.contributionCalendar);
  console.log(response.data.data.user.contributionsCollection.contributionCalendar);


  // getGithubContributions({
  //   username: 'meunik',
  //   token: 'TOKEN_REMOVIDO' // secret
  // }).then((r) => {
  //   // console.log(r.data)
  //   store.commit('Git/contributions', r.data.data.user.contributionsCollection.contributionCalendar);
  //   console.log(r.data.data.user.contributionsCollection.contributionCalendar);
  // })
}