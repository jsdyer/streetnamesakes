export function fold(value) {
  return String(value).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr-CA').replace(/[’‘]/g,"'").trim();
}
export const typeLabel = {voie:'Street', parc:'Park', voieparc:'Street and park'};
export function searchRecords(rows, {query='',borough='',topic='',type='',id='',former=false} = {}) {
  const words = fold(query).split(/\s+/u).filter(Boolean);
  const matches = rows.filter(r => (!id || r.id === id) && (!former || Boolean(r.former)) && (!borough || r.boroughs.includes(borough)) &&
    (!topic || r.topics.includes(topic)) && (!type || r.type === type) &&
    (!words.length || words.every(w => r.searchText.includes(w))));
  if (words.length) {
    const titleMatch = r => words.every(w => r.titleSearch.includes(w));
    matches.sort((a, b) => Number(titleMatch(b)) - Number(titleMatch(a)));
  }
  return matches;
}
export function prepare(rows) {
  return rows.map(r => ({...r,titleSearch:fold(r.title),searchText:fold([r.title,r.former,r.history,...r.boroughs,...r.topics].join(' '))}));
}
