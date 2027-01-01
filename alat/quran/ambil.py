"""Ambil teks KFGQPC Hafs, nombor juzuk dan warna tajwid kedua daripada Quran.com untuk semakan. Guna: python3 alat/quran/ambil.py semakan.json"""
import json,sys,time,urllib.request,concurrent.futures as c
def J(u):
    for k in range(6):
        try:return json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=40))
        except Exception as e:ralat=e;time.sleep(2+3*k)
    raise ralat
def surah(n):
    o=[];p=1
    while p:
        d=J(f'https://api.quran.com/api/v4/verses/by_chapter/{n}?words=true&word_fields=text_qpc_hafs,text_uthmani_tajweed,line_number,page_number&per_page=50&page={p}&mushaf=19')
        o+=[(v['verse_key'],v['juz_number'],v['hizb_number'],v['rub_el_hizb_number'],v['sajdah_number'],[(w['text_qpc_hafs'],w['text_uthmani_tajweed'],w['page_number'],w['line_number'],w['char_type_name']) for w in v['words']]) for v in d['verses']];p=d['pagination']['next_page']
    return o
with c.ThreadPoolExecutor(4) as e:R=sum(e.map(surah,range(1,115)),[])
json.dump(R,open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False);print(len(R),'ayat')
