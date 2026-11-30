"""Preserve Montréal's source IDs, historical wording and level of date precision."""
from collections import Counter
from hashlib import sha256
import csv
from html.parser import HTMLParser
import json
import re
from capture import ROOT, capture, write_json


class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)

    def handle_starttag(self, tag, attrs):
        if tag in ('br', 'p', 'div'):
            self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag in ('p', 'div'):
            self.parts.append(' ')


def text(value):
    parser = PlainText()
    parser.feed(value)
    parser.close()
    return re.sub(r'\s+', ' ', ''.join(parser.parts)).strip()


def labels(value):
    return sorted({text(part) for part in value.split(';') if part.strip()})


def convert(stream):
    result = {}
    source_rows = list(csv.DictReader(stream))
    ids = Counter(row['id_rire'].strip() for row in source_rows)
    for r in source_rows:
        official = r['id_rire'].strip()
        ident = official
        if not official or ids[official] > 1:
            identity = '|'.join(r[k] for k in ('id_rire', 'title', 'types', 'borough_codes'))
            ident = (official or 'place') + '-' + sha256(identity.encode()).hexdigest()[:16]
        if ident in result or not r['title'].strip() or not r['history'].strip():
            raise ValueError('Missing or duplicated official toponym')
        result[ident] = {'id':ident, 'sourceId':official, 'title':text(r['title']), 'type':r['types'],
                    'date':text(r['designation_date']), 'history':text(r['history']),
                    'reference':text(r['history_source']), 'former':text(r['former_name']),
                    'boroughs':labels(r['borough_names']), 'topics':labels(r['topic_names'])}
    return sorted(result.values(), key=lambda row: (row['title'].casefold(), row['id']))


def refresh():
    cfg=json.loads((ROOT/'web/config.json').read_text())
    with capture(cfg) as (stage, sources, checked):
        with sources['municipal.csv'].open(encoding='utf-8-sig', newline='') as f:
            rows=convert(f)
        if not rows or not all(any(r['id']==p['id'] for r in rows) for p in cfg['pages'] if 'id' in p):
            raise ValueError('The download is incomplete or saved examples have moved')
        write_json(stage/'records.json',rows)
        write_json(stage/'index.json',{'checked_at':checked, 'count':len(rows),
            'boroughs':sorted({b for r in rows for b in r['boroughs']}),
            'topics':sorted({t for r in rows for t in r['topics']}),
            'types':sorted({r['type'] for r in rows})})

if __name__=='__main__':
    refresh()
