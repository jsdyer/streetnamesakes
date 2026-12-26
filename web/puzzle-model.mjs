// Reviewed names never overwrite the municipality's dedicated former_name field.
export function resolveRenames(records,notes) {
  if(!Array.isArray(notes))return [];
  const byId=new Map(records.map(r=>[r.id,r]));
  return notes.flatMap(n=>{
    const row=byId.get(n?.id);
    if(!row || row.former || row.title!==n.title || row.date!==n.date ||
      !Array.isArray(n.names) || !n.names.length || !n.names.every(name=>name&&row.history.includes(name)) ||
      !n.clue || !row.history.includes(n.clue))return [];
    return [{...n,row}];
  });
}

export const entryLink=(slug,shown=false)=>'#puzzle='+slug+'&view='+(shown?'answer':'play');

export function pickEntry(list,hash){
  const q=new URLSearchParams(hash.slice(1));
  const i=list.findIndex(r=>r.slug===q.get('puzzle'));
  const valid=i>=0 && q.getAll('puzzle').length===1;
  return {index:valid?i:0,shown:valid&&q.get('view')==='answer',missing:q.has('puzzle')&&!valid};
}

// Insert the chosen tile at the final index, shifting intervening letters one place.
export function shiftTile(word,from,to) {
  const chars=Array.from(word);
  if([from,to].some(i=>!Number.isInteger(i)||i<0||i>=chars.length))return word;
  const [tile]=chars.splice(from,1);
  chars.splice(to,0,tile);
  return chars.join('');
}

// Keep alternatives stable on copied links. Every name is a real current title.
export function alternatives(list,entry) {
  const decoys=[...new Set(list.map(item=>item.title))].filter(t=>t!==entry.title);
  const seed=Number(entry.id);
  const answers=[];
  if(decoys.length)answers.push(decoys.splice(seed%decoys.length,1)[0]);
  if(decoys.length)answers.push(decoys[(seed+5)%decoys.length]);
  answers.splice(seed%(answers.length+1),0,entry.title);
  return answers;
}
