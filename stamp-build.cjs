const fs=require('node:fs'),crypto=require('node:crypto');
const files=['gerdoo-local-experiences-cover.jpg','gerdoo-analytics.js','gerdoo-weather.css','gerdoo-weather.js','gerdoo-mascot.css','gerdoo-mascot.js','social-memories.css','social-memories.js','public-reviews.css','public-reviews.js','admin.css','admin.js','gerdoo-brand-mark-v3.png','cloud.js','app.js','style.css','manifest.webmanifest','banner-trip.webp','banner-season.webp','banner-guide.webp','banner-trip-fa.webp','banner-season-fa.webp','banner-guide-fa.webp','hero-yazd-fa-wide.webp','hero-ahvaz-fa-wide.webp','hero-yazd-fa-mobile.webp','hero-ahvaz-fa-mobile.webp','gerdoo-arabic-bold.woff','gerdoo-arabic-regular.woff',...['yazd','ahvaz','isfahan'].flatMap(city=>['trip','season','guide'].map(kind=>'banner-'+kind+'-'+city+'-fa.webp')),...['yazd','ahvaz','isfahan'].flatMap(city=>['en','ar'].flatMap(lang=>[...['trip','season','guide'].map(kind=>'banner-'+kind+'-'+city+'-'+lang+'.webp'),...['wide','mobile'].map(size=>'hero-'+city+'-'+lang+'-'+size+'.webp')])),'hero-isfahan-fa-wide.webp','hero-isfahan-fa-mobile.webp','ui-profile.webp','ui-passport-v2.webp',...fs.readdirSync('assets').sort().map(f=>'assets/'+f),...fs.readdirSync('.').filter(f=>/^doc-.*\.webp$/.test(f)).sort()];
const hash=crypto.createHash('sha256');for(const f of files){hash.update(f);hash.update(fs.readFileSync(f))}
const build=hash.digest('hex').slice(0,12);
for(const f of ['index.html','sw.js']){
 let src=fs.readFileSync(f,'utf8').replace(/(style\.css|app\.js|cloud\.js|(?:social-memories|public-reviews|admin|gerdoo-mascot|gerdoo-weather|gerdoo-analytics)\.(?:js|css))\?v=[\w-]+/g,'$1?v='+build).replace(/const VERSION='[^']+'/,"const VERSION='"+build+"'");
 fs.writeFileSync(f,src);
}
console.log('Cache build:',build);
