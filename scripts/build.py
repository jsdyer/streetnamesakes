"""Generate place histories and topic pages from Montréal's municipal catalogue."""
from urllib.parse import urlencode
from publication import ROOT, SLUG, esc, link, load, publish


def article(row):
    metadata = ' · '.join(x for x in (', '.join(row['boroughs']),row['date']) if x)
    fields = '<p class="meta" lang="fr">' + esc(metadata) + '</p>'
    if row['former']:
        fields += '<p>Former name: <span lang="fr">' + esc(row['former']) + '</span></p>'
    fields += '<p lang="fr">' + esc(row['history']) + '</p>'
    if row['reference']:
        fields += '<p class="meta">City’s reference: <span lang="fr">' + esc(row['reference']) + '</span></p>'
    return '<article class="history"><h3 lang="fr">' + esc(row['title']) + '</h3>' + fields + '</article>'


def pages(config, index):
    all_rows = load(ROOT/'web/data/records.json')
    for preset in config['pages']:
        if 'id' in preset:
            rows = [r for r in all_rows if r['id'] == preset['id']]
            if len(rows) != 1:
                raise ValueError('Expected one distinct named record')
            item = rows[0]
            intro = item['history'].split('. ')[0].rstrip('.') + '.'
            query = {'id':item['id']}
        else:
            rows = [r for r in all_rows if preset['topic'] in r['topics']]
            if not rows:
                raise ValueError('Empty topic')
            boroughs = {b for r in rows for b in r['boroughs']}
            intro = f'Montréal tags {len(rows):,} streets and places with this theme across {len(boroughs)} boroughs. Explore the city’s French-language histories and documented former names.'
            query = {'topic':preset['topic']}
        content = '<p>' + link('../../?' + urlencode(query), 'Open this selection in Street Namesakes') + '</p>'
        content += '<p class="meta">Municipal records checked ' + esc(index['checked_at'][:10]) + ' · ' + link(config['sources'][0]['url'],'Ville de Montréal open data') + '</p>'
        if len(rows)>1:
            content += f'<p>Showing {min(15,len(rows))} of {len(rows):,} records. Open the selection to browse the full list.</p>'
        content += ''.join(article(row) for row in rows[:15])
        yield preset,intro,content

def build():
    publish(pages)

if __name__=='__main__':
    build()
