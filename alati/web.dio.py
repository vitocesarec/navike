# verzija koju instalira Chrome (mapa web/), bez osobnih podataka
import hashlib
shutil.rmtree('web',ignore_errors=True); os.makedirs('web')
w=h.replace('</title>','''</title>
<meta name="description" content="Praćenje navika">
<meta name="robots" content="noindex">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#131416">
<link rel="manifest" href="manifest.json">
<link rel="icon" href="ikona-192.png">
<link rel="apple-touch-icon" href="ikona-192.png">''',1)
tag='<script src="icons.js"></script>'; assert tag in w; w=w.replace(tag,'<script src="pin.js"></script>\n'+tag,1)
open('web/index.html','w').write(w)
for f in (R+'icons.js',R+'app.js','most.js','pin.js','ikone/ikona-192.png','ikone/ikona-512.png','ikone/ikona-maska.png'): shutil.copy(f,'web/')
json.dump({'id':'navike','name':'Navike','short_name':'Navike','lang':'hr','start_url':'./','scope':'./','display':'standalone','background_color':'#131416','theme_color':'#131416','icons':[{'src':'ikona-192.png','sizes':'192x192','type':'image/png'},{'src':'ikona-512.png','sizes':'512x512','type':'image/png'},{'src':'ikona-maska.png','sizes':'512x512','type':'image/png','purpose':'maskable'}]},open('web/manifest.json','w'),ensure_ascii=False,indent=1)
fs=sorted(os.listdir('web')); V=hashlib.sha256(b''.join(open('web/'+x,'rb').read() for x in fs)).hexdigest()[:10]
open('web/sw.js','w').write(open('sw.predlozak.js').read().replace('@V',V).replace('@F',json.dumps(['./']+[x for x in fs if x!='index.html'])))

