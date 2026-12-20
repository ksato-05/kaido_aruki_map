(() => {
 const map=L.map('home-map',{scrollWheelZoom:false}).setView([35.2,137.5],7);
 L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxZoom:18,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html">地理院タイル</a>'}).addTo(map);
 const normal={color:'#8b4934',weight:4,opacity:.9}; const highlight={color:'#d15a24',weight:8,opacity:1};
 const card=document.querySelector('.road-card.available'); let route;
 const set=()=>{if(route)route.setStyle(card.matches(':hover,:focus-visible')?highlight:normal);};
 ['mouseenter','mouseleave','focus','blur'].forEach(e=>card.addEventListener(e,set));
 fetch('./data/tokaido_route_hizuke.geojson').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(d=>{route=L.geoJSON(d,{style:normal,onEachFeature:(f,l)=>l.on('click',()=>location.href='tokaido.html')}).addTo(map);map.fitBounds(route.getBounds(),{padding:[24,24]});set();}).catch(e=>document.getElementById('home-map-status').textContent='ルートを読み込めません：'+e.message);
})();