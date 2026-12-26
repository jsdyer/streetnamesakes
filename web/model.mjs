export function fold(value) {
  return String(value).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('fr-CA').replace(/[’‘]/g,"'").trim();
}
export const typeLabel = {voie:'Street', parc:'Park', voieparc:'Street and park'};
export function searchRecords(rows, {query='',borough='',topic='',type='',id='',former=false,origin=''} = {}) {
  const words = fold(query).split(/\s+/u).filter(Boolean);
  const matches = rows.filter(r => (!id || r.id === id) && (!former || (origin==='city'?r.former:origin==='history'?r.rename:r.former||r.rename)) && (!borough || r.boroughs.includes(borough)) &&
    (!topic || r.topics.includes(topic)) && (!type || r.type === type) &&
    (!words.length || words.every(w => r.searchText.includes(w))));
  if (words.length) {
    const rank = r => words.every(w=>r.titleSearch.includes(w)) ? 2 : words.every(w=>r.formerSearch.includes(w)) ? 1 : 0;
    matches.sort((a, b) => rank(b)-rank(a));
  }
  return matches;
}
export function prepare(rows,renames=[]) {
  const notes=new Map(renames.map(n=>[n.id,n]));
  return rows.map(r=>{
    const rename=notes.get(r.id);
    return {...r,rename,titleSearch:fold(r.title),formerSearch:fold(r.former || rename?.names.join(' ') || ''),
      searchText:fold([r.title,r.former,r.history,...r.boroughs,...r.topics].join(' '))};
  });
}

// A reviewed account only travels with the municipal entries that support it.
// If the publisher revises a clue, keep the directory usable without that story.
export function resolveTrails(trails, rows) {
  const byId = new Map(rows.map(row => [row.id, row]));
  return trails.flatMap(trail => {
    const records = trail.records.map(({id}) => byId.get(id));
    const verified = trail.records.every(({title,date,former,clues}, i) => {
      const row = records[i];
      return row && row.title === title && (!date || date === row.date) &&
        (former === undefined || former === row.former) &&
        clues.every(clue => row.history.includes(clue));
    });
    return verified && records.length && trail.steps.length ? [{...trail, records}] : [];
  });
}

export function trailState(trails, hash) {
  const [key, step] = new URLSearchParams(hash.slice(1)).get('sign')?.split('.') || [];
  const current = trails.find(t => t.id === key) || trails[0];
  return {current, index:Math.max(0, current.steps.findIndex(s => s.id === step))};
}
