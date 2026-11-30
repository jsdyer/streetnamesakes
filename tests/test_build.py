from pathlib import Path
import io
import json
import sys
import unittest
from xml.etree import ElementTree
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build import ROOT,build,pages
from refresh import convert

class StreetTests(unittest.TestCase):
    def test_partial_dates_and_duplicate_source_ids_are_preserved(self):
        f=io.StringIO('id_rire,types,title,designation_date,history,history_source,former_name,borough_codes,borough_names,topic_names\n1,voie,A,Vers 1900,Un <i>nom</i>.,Source,X,A,First,\n1,voie,B,1978,Un nom.,Source,,B,Second,\n,parc,C,,Historique.,,,C,Third,\n')
        rows=convert(f)
        self.assertEqual(len({r['id'] for r in rows}),3)
        self.assertEqual(rows[0]['history'],'Un nom.')
        self.assertEqual(rows[0]['date'],'Vers 1900')
        self.assertEqual(rows[1]['sourceId'],'1')
        self.assertEqual(rows[2]['sourceId'],'')

    def test_result_pages_and_configurable_topics(self):
        config=json.loads((ROOT/'web/config.json').read_text())
        idx=json.loads((ROOT/'web/data/index.json').read_text())
        config['pages']=[{'slug':'additional-topic','topic':idx['topics'][0],'title':'Another municipal topic'}]
        self.assertIn('Montréal tags',next(pages(config,idx))[1])
        build()
        target=ROOT/'dist/results/rue-de-meaux/index.html'
        url='https://coolcode.ca/streetnamesakes/results/rue-de-meaux/'
        self.assertIn(f'rel="canonical" href="{url}"',target.read_text())
        self.assertIn('Saint-Léonard',target.read_text())
        self.assertIn(url,[e.text for e in ElementTree.parse(ROOT/'dist/sitemap.xml').findall('.//{*}loc')])
