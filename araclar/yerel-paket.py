#!/usr/bin/env python3
"""Bilgisayarda çift tıklayınca açılan, internetsiz sürümü üretir: dist/TeXgah.zip
Kullanım: python3 araclar/yerel-paket.py"""
import os,shutil,json,base64,zipfile,glob
K=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
S=K;D=K+'dist/TeXgah/'
shutil.rmtree(K+'dist',ignore_errors=True)
for d in('dosyalar/veri','dosyalar/pdf','sablonlar'):os.makedirs(D+d)
h=open(S+'index.html').read()
a='<script src="uygulama.js"></script>';assert a in h
h=h.replace(a,'<script>window.YEREL = true;</script>\n'+a)
i=h.index('<meta name="claude:search"');h=h[:i]+h[h.index('\n',i)+1:]
h=h.replace('src="uygulama.js"','src="dosyalar/uygulama.js"')
open(D+'TeXgah.html','w').write(h)
j=open(S+'uygulama.js').read()
for x,y,n in(("'veri/' + u","'dosyalar/veri/' + u",1),("'pdf/pdf.","'dosyalar/pdf/pdf.",3),("`onizleme/$","`dosyalar/onizleme/$",1)):
    assert j.count(x)==n,(x,j.count(x));j=j.replace(x,y)
open(D+'dosyalar/uygulama.js','w').write(j)
for f in glob.glob(S+'pdf/*'):shutil.copy(f,D+'dosyalar/pdf/')
shutil.copytree(S+'onizleme',D+'dosyalar/onizleme')
for u in['sablon.json']+['tex/'+f for f in os.listdir(S+'tex')]:
    v=base64.b64encode(open(S+u,'rb').read()).decode() if u.endswith('.wasm') else open(S+u).read()
    open(D+'dosyalar/veri/'+u.replace('/','_')+'.js','w').write('(window.VERI ??= {})[%s] = %s;\n'%(json.dumps(u),json.dumps(v,ensure_ascii=False)))
for s in json.load(open(S+'sablon.json')):open(D+'sablonlar/'+s['id']+'.tex','w').write(s['metin'])
open(D+'BENI-OKU.txt','w',encoding='utf-8-sig',newline='\r\n').write('''TeXgâh: bilgisayarda, internetsiz

1. Zip dosyasını bir klasöre çıkarın. Zip'in içinden açmayın.
2. TeXgah.html dosyasına çift tıklayın. Chrome veya Edge önerilir.
3. Şablon seçin ya da .tex / .zip dosyanızı sayfaya sürükleyin.

- Kurulum ve internet gerekmez. "dosyalar" klasörünü silmeyin, taşımayın.
- "sablonlar" klasöründe şablonların .tex dosyaları ayrıca durur.
- Projeler tarayıcıda saklanır. "Tümünü yedekle" ile zip alın.
- Web sayfasındaki projeleri taşımak için orada "Tümünü yedekle" deyin,
  inen zip'i burada "Tex veya zip yükle" ile açın. Tersi de olur.
- Klasörü başka yere taşırsanız tarayıcı projeleri göstermeyebilir, önce yedek alın.

Lisanslar
Derleyici: SwiftLaTeX pdfTeX, AGPL-3.0 (https://github.com/SwiftLaTeX/SwiftLaTeX), ağ bölümü çıkarıldı.
TeXgâh: AGPL-3.0, kaynak kod https://github.com/pisanzapra/texgah
Paketler ve yazı tipleri: TeX Live 2023, her biri kendi serbest lisansıyla.
PDF görüntüleyici: PDF.js, Apache-2.0.
Bu sayfa bağımsızdır, Overleaf ile ilgisi yoktur.
''')
shutil.copytree(S+'lisanslar',D+'lisanslar');shutil.copy(S+'LICENSE',D+'LICENSE.txt')
Z=K+'dist/TeXgah.zip'
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for r,_,fs in os.walk(D):
        for f in sorted(fs):p=os.path.join(r,f);z.write(p,os.path.relpath(p,os.path.dirname(D[:-1])))
print(round(os.path.getsize(Z)/1e6,1),'MB',len(zipfile.ZipFile(Z).namelist()))
