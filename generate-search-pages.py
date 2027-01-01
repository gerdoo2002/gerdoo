"""Generate public, indexable guide pages from the published Gerdoo catalogue only.
Run from the repo after updating tripData/photoCredits; do not consume account data."""
from pathlib import Path
from html import escape
import json,re,xml.etree.ElementTree as ET
ROOT=Path(__file__).resolve().parent
BASE='https://gerdoo2002.github.io/gerdoo/'
s=(ROOT/'app.js').read_text()
def read(name): return json.JSONDecoder().raw_decode(s[s.index('const '+name+'=')+len('const '+name+'='):])[0]
places=read('tripData'); credits=read('photoCredits')
langs=('fa','en','ar')
cities={'yazd':('یزد','Yazd','يزد'),'ahvaz':('اهواز','Ahvaz','الأهواز'),'isfahan':('اصفهان','Isfahan','أصفهان')}
words={
 'fa':('راهنمای سفر به','تاریخچه','پیشنهاد گردو','نشانی','باز کردن در گردو','منبع عکس','راهنمای شهر','گردو | تجربه‌های بومی ایران','مکان‌های دیدنی و تجربه‌های بومی','برای ساعت، هزینه و امکان بازدید، اطلاعات به‌روز را بررسی کنید.'),
 'en':('Travel guide to','History','Gerdoo tip','Address','Open in Gerdoo','Photo credit','City guide','Gerdoo | Local experiences in Iran','Places and local experiences','Check current hours, fees and access before visiting.'),
 'ar':('دليل السفر إلى','التاريخ','اقتراح گردو','العنوان','افتح في گردو','مصدر الصورة','دليل المدينة','گردو | تجارب محلية في إيران','أماكن وتجارب محلية','تحقق من ساعات العمل والأسعار وإمكانية الزيارة قبل الذهاب.')}
def esc(v): return escape(str(v or ''),quote=True)
def field(p,k,i): 
 a=p.get(k); return a[i] if isinstance(a,list) and len(a)==3 and isinstance(a[i],str) else ''
def placefile(p,l): return 'guide-'+l+'-'+p['id']+'.html'
def cityfile(c,l): return 'travel-'+l+'-'+c+'.html'
def safeurl(x): return x if isinstance(x,str) and re.match(r'^https://[^\s"<>]+$',x) else ''
def appurl(c,l,p=''): return './?city='+c+'&lang='+l+('&place='+p if p else '')
def anchor(h,t,cls=''): return '<a'+(' class="'+esc(cls)+'"' if cls else '')+' href="'+esc(h)+'">'+esc(t)+'</a>'
def section(t,v): return '<section><h2>'+esc(t)+'</h2><p>'+esc(v)+'</p></section>' if v else ''
def page(l,title,summary,filename,alternates,body,city):
 traffic_page="city_guide" if filename.startswith("travel-") else "place_guide"
 links=''.join('<link rel="alternate" hreflang="'+a+'" href="'+BASE+f+'">\n' for a,f in alternates.items())
 nav=' '.join(anchor(f,{'fa':'فارسی','en':'English','ar':'العربية'}[a]) for a,f in alternates.items())
 doc=f'''<!doctype html>
<html lang="{l}" dir="{'ltr' if l=='en' else 'rtl'}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(summary)}"><link rel="canonical" href="{BASE+filename}">
{links}<link rel="icon" href="gerdoo-brand-mark-v3.png"><link rel="stylesheet" href="search-guide.css"><script src="gerdoo-analytics.js" defer></script></head>
<body data-traffic-page="{traffic_page}" data-traffic-city="{city}"><header><a href="./"><img width="40" height="40" src="gerdoo-brand-mark-v3.png" alt="Gerdoo"></a><nav aria-label="Language">{nav}</nav></header><main>{body}</main><footer>{esc(words[l][7])}</footer></body></html>'''
 (ROOT/filename).write_text(doc)
 urls.append(BASE+filename)
urls=[BASE]; published=[p for p in places if p.get('city') in cities and re.fullmatch('[a-z0-9-]+',p['id'])]
# Start with complete, illustrated editorial records; the city guides cover the whole public list.
detail=[p for p in published if p['id'] in credits and all(field(p,k,i) for k in ('introDescription','historyDetails','gerdooTip') for i in range(3)) and (ROOT/credits[p['id']]['photo']).is_file()]
detail_ids={p['id'] for p in detail}
for c,cn in cities.items():
 ps=[p for p in published if p['city']==c]
 if not ps: continue
 for i,l in enumerate(langs):
  w=words[l]; title=w[0]+' '+cn[i]+' | گردو'
  body='<h1>'+esc(w[0]+' '+cn[i])+'</h1><p>'+esc(w[8])+'</p>'+anchor(appurl(c,l),w[4],'cta')+'<ul class="places">'
  for p in ps:
   url=placefile(p,l) if p['id'] in detail_ids else appurl(c,l,p['id'])
   body+='<li><h2>'+anchor(url,field(p,'nom',i))+'</h2><p>'+esc(field(p,'introDescription',i) or field(p,'desc',i))+'</p></li>'
  body+='</ul>'
  page(l,title,w[8]+' | '+cn[i],cityfile(c,l),{a:cityfile(c,a) for a in langs},body,c)
for p in detail:
 c=p['city']; cr=credits[p['id']]; pc=cr['photoCredit']
 for i,l in enumerate(langs):
  w=words[l]; name=field(p,'nom',i); summary=field(p,'introDescription',i)
  credit=' · '.join(anchor(safeurl(pc[k]),pc.get('label') if k=='license' else pc.get('author')) for k in ('source','license') if safeurl(pc.get(k)))
  image='<figure><img class="hero" src="'+esc(cr['photo'])+'" alt="'+esc(name)+'"><figcaption>'+esc(w[5])+': '+credit+'</figcaption></figure>'
  body=anchor(cityfile(c,l),w[6]+' '+cities[c][i])+'<h1>'+esc(name)+'</h1><p>'+esc(summary)+'</p>'+image+section(w[2],field(p,'gerdooTip',i))+section(w[1],field(p,'historyDetails',i))+section(w[3],field(p,'address',i))+anchor(appurl(c,l,p['id']),w[4],'cta')+'<p>'+esc(w[9])+'</p>'
  page(l,name+' | '+cities[c][i]+' | گردو',summary,placefile(p,l),{a:placefile(p,a) for a in langs},body,c)
ns='http://www.sitemaps.org/schemas/sitemap/0.9'
image_ns='http://www.google.com/schemas/sitemap-image/1.1'
ET.register_namespace('',ns); ET.register_namespace('image',image_ns)
tree=ET.Element('{'+ns+'}urlset')
media='gerdoo-media.html'
cover='gerdoo-local-experiences-cover.jpg'
media_images=[cover,'gerdoo-experience-kalamkari.webp','gerdoo-experience-palangan-daf.webp','gerdoo-experience-khaf-dotar.webp','gerdoo-experience-isfahan-beryani.webp']
if (ROOT/media).is_file(): urls.append(BASE+media)
for u in urls:
 node=ET.SubElement(tree,'{'+ns+'}url')
 ET.SubElement(node,'{'+ns+'}loc').text=u
 imgs=[cover] if u==BASE else media_images if u==BASE+media else []
 for image in imgs:
  if (ROOT/image).is_file(): ET.SubElement(ET.SubElement(node,'{'+image_ns+'}image'),'{'+image_ns+'}loc').text=BASE+image
ET.ElementTree(tree).write(ROOT/'sitemap.xml',encoding='utf-8',xml_declaration=True)
print('Generated',len(urls),'URLs;',len(detail),'illustrated places; all',len(published),'in city directories')
