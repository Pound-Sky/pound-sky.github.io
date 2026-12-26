"""Sampul link event (event/awal.json): info event yang sedang dibuka, dari data yang memang tampil untuk semua orang.

Dijalankan tiap jam oleh .github/workflows/awal.yml, dan oleh apps-script/build-web.py. Tidak memakai PIN atau data peserta.
"""
import json, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

web = Path(__file__).resolve().parent.parent
URL = re.search(r"window\.POUND_API = '([^']+)'", (web / 'event' / 'index.html').read_text(encoding='utf-8')).group(1)
ISI = ['id', 'nama', 'brand', 'ig', 'kalimat', 'gaya', 'sejak', 'lagu', 'ngajar', 'foto']


def api(fn, *args):
    for coba in range(4):
        try:
            r = urllib.request.Request(URL, json.dumps({'fn': fn, 'args': args}).encode(), {'Content-Type': 'text/plain'})
            j = json.loads(urllib.request.urlopen(r, timeout=30).read())
            if j['ok']:
                return j['result']
            raise RuntimeError(j['error'])
        except Exception:
            if coba == 3:
                raise
            time.sleep(3 * (coba + 1))


def main():
    d = api('getFormData')
    ev = [c for c in d['classes'] if c['jenis'] == 'Event' or len(c['pro']) > 1]
    ids = sorted({p['id'] for c in ev for p in c['pro']})
    with ThreadPoolExecutor(3) as ex:
        pro = dict(zip(ids, ex.map(lambda i: api('proProfil', i), ids)))
    # sisa slot dan matras berubah terus: tidak disimpan, halaman mengambilnya langsung dari server
    awal = [{'kelas': dict(c, sisa=None, matrasSisa=None), 'waAdmin': d['waAdmin'],
             'pros': sorted(({k: pro[p['id']][k] for k in ISI if pro[p['id']].get(k)} for p in c['pro']), key=lambda x: x['nama'].lower())}
            for c in ev]
    baru, f = json.dumps(awal, ensure_ascii=False, separators=(',', ':')), web / 'event' / 'awal.json'
    lama = f.read_text(encoding='utf-8') if f.exists() else ''
    if baru != lama:
        f.write_text(baru, encoding='utf-8', newline='')
    print('awal.json', len(awal), 'event,', 'diperbarui' if baru != lama else 'tidak berubah')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        sys.exit('awal.json tidak diperbarui: ' + str(e))
