/* 街道あるき手帳 - Leaflet map */
(() => {
  'use strict';
  // このJSファイルの配置場所を基準にデータフォルダを特定する。
  // これにより localhost と GitHub Pages のどちらでも相対パスが安定する。
  const SCRIPT_URL = document.currentScript && document.currentScript.src
    ? document.currentScript.src : window.location.href;
  const APP_BASE_URL = new URL('../', SCRIPT_URL);
  const DATA_URL = new URL('data/', APP_BASE_URL);
  const OSM_LAYERS = [{"key": "osm_bus_stop", "label": "バス停", "emoji": "🚌", "description": "交通の便。路線・事業者・名称などが登録されている場合はポップアップに表示します。", "count": 6450}, {"key": "osm_station", "label": "駅", "emoji": "🚉", "description": "鉄道駅。名称・路線・事業者などを確認できます。", "count": 408}, {"key": "osm_cafe", "label": "カフェ", "emoji": "☕", "description": "休憩・飲食に利用できるカフェ。", "count": 2109}, {"key": "osm_fast_food", "label": "ファストフード", "emoji": "🍔", "description": "ファストフード店。", "count": 1483}, {"key": "osm_convenience", "label": "コンビニ", "emoji": "🏪", "description": "コンビニエンスストア。", "count": 2291}, {"key": "osm_pharmacy", "label": "ドラッグストア", "emoji": "💊", "description": "薬局・ドラッグストア。", "count": 228}, {"key": "osm_supermarket", "label": "スーパー", "emoji": "🛒", "description": "スーパーマーケット。", "count": 726}, {"key": "osm_toilets", "label": "トイレ", "emoji": "🚻", "description": "トイレ。利用条件や設備情報がある場合はポップアップに表示します。", "count": 1401}, {"key": "osm_yado", "label": "宿泊施設", "emoji": "🏨", "description": "ホテル・旅館・ゲストハウス等の宿泊施設。", "count": 953}, {"key": "osm_park", "label": "公園", "emoji": "🌳", "description": "参考レイヤー。利便性指標の計算対象には含めていません。", "count": 2}, {"key": "osm_restaurant", "label": "飲食店", "emoji": "🍽️", "description": "参考レイヤー。今回確定した「食べる・休む」指標（カフェ・ファストフード）には含めていません。", "count": 7210}];
  const CATEGORY = {
    travel: { label:'行き帰り', description:'駅を重視し、バス停を加味した交通の利便性。', fields:[['station_n','駅',8],['busstop_n','バス停',1]] },
    eat: { label:'食べる・休む', description:'カフェとファストフードの件数から算出。', fields:[['cafe_n','カフェ',1],['fastfood_n','ファストフード',1]] },
    buy: { label:'買う', description:'ドラッグストア・スーパー・コンビニの件数から算出。', fields:[['pharmacy_n','ドラッグストア',1],['supermarket_n','スーパー',1],['convenience_n','コンビニ',1]] },
    toilet: { label:'もよおす', description:'トイレの件数から算出。', fields:[['toilets_n','トイレ',1]] },
    stay: { label:'泊まる', description:'宿泊施設の件数から算出。', fields:[['accommodation_n','宿泊施設',1]] }
  };
  const BASEMAPS = {
    '地理院地図（標準地図）': L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png',{maxZoom:18,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'}),
    'OpenStreetMap': L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>',referrerPolicy:'strict-origin-when-cross-origin'}),
    '数値地図25000（土地条件）': L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/lcm25k_2012/{z}/{x}/{y}.png',{maxZoom:16,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'}),
    '全国最新写真（シームレス）': L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg',{maxZoom:18,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'}),
    '1961～1969年の写真': L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/ort_old10/{z}/{x}/{y}.png',{maxZoom:17,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'}),
    '色別標高図': L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/relief/{z}/{x}/{y}.png',{maxZoom:15,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a>'})
  };
  if (typeof L.maplibreGL === 'function') {
    BASEMAPS['れきちず'] = L.maplibreGL({style:'https://rekichizu.jp/api/data/styles/street/style.json', attribution:'<a href="https://rekichizu.jp/" target="_blank" rel="noopener">れきちず</a> / <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/">CC BY-NC-ND 4.0</a>', interactive:false});
  }
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const map = L.map('map',{preferCanvas:true,scrollWheelZoom:true}).setView([35.2,137.5],7);
  BASEMAPS['地理院地図（標準地図）'].addTo(map);
  L.control.layers(BASEMAPS,null,{position:'topright',collapsed:true}).addTo(map);
  map.attributionControl.addAttribution('© OpenStreetMap contributors');
  const BASEMAP_DESCRIPTIONS = {
    '地理院地図（標準地図）':'道路・地名などを確認する標準地図です。',
    'OpenStreetMap':'道路・施設などを確認できるOpenStreetMapです。',
    '数値地図25000（土地条件）':'地形分類など、土地の成り立ちを確認する地図です。',
    '全国最新写真（シームレス）':'全国の空中写真をシームレスに表示します。',
    '1961～1969年の写真':'1961年から1969年の空中写真です。',
    '色別標高図':'標高を色で表現した地図です。'
  };
  map.on('baselayerchange', e => toast(`${e.name}：${BASEMAP_DESCRIPTIONS[e.name] || '背景地図を切り替えました。'}`));
  const canvasRenderer = L.canvas({padding:0.5});
  const routeGroup = L.layerGroup().addTo(map);
  const memoGroup = L.layerGroup().addTo(map);
  let routeData=null,memoData=null,bufferData={ '300m':null,'1km':null }, bufferLayer=null;
  let activeOSM = new Map();
  let activeIndicator='travel', activeRange='300m';
  let measureMode=false, measurePoints=[], measureLine=null, measureMarkers=[];
  let searchMarker=null;
  let toastTimer=null;

  function toast(message){
    let el=$('map-toast');
    if(!el){el=document.createElement('div');el.id='map-toast';el.className='map-toast';$('map').appendChild(el);}
    el.textContent=message;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2600);
  }
  function niceNumber(v){ const n=Number(v);return Number.isFinite(n)?n.toLocaleString('ja-JP'):'—'; }
  async function loadJSON(fileName){
    const url = new URL(fileName, DATA_URL).href;
    let res;
    try {
      res = await fetch(url, {cache:'no-store'});
    } catch (cause) {
      const error = new Error(`データを取得できませんでした。\nURL: ${url}\nローカルWebサーバーから開いているか、dataフォルダがHTMLと同じ階層にあるか確認してください。`);
      error.cause = cause;
      throw error;
    }
    if(!res.ok) throw new Error(`データの読み込みに失敗しました（HTTP ${res.status}）。\nURL: ${url}`);
    try { return await res.json(); }
    catch (cause) { throw new Error(`GeoJSONの形式を読み取れませんでした。\nURL: ${url}`); }
  }
  function popupLink(url,label){
    if(!url || !/^https?:\/\//i.test(url)) return '';
    return `<p><a class="popup-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a></p>`;
  }
  let photoIndex = {};
  function memoPopup(p){
    const title=p['メモ_mem'] || '思い出メモ';
    return `<div class="popup-title">${esc(title.split('。')[0] || '思い出メモ')}</div><div class="popup-date">歩いた日：${esc(p['日付'] || '日付未登録')}</div><div>${esc(title)}</div>${popupLink(p['メモ_url'],'Google Mapsで場所を見る')}`;
  }
  function memoWithPhotos(p){
    const root=document.createElement('div'); root.innerHTML=memoPopup(p);
    const id=String(p.fid ?? p.IID ?? '');
    const paths=photoIndex[id]; if(!Array.isArray(paths)||!paths.length)return root;
    const gallery=document.createElement('div');gallery.className='memo-gallery';
    const img=document.createElement('img');img.alt='道中の写真';img.tabIndex=0;img.setAttribute('role','button');gallery.append(img);
    let i=0;const counter=document.createElement('span');
    const render=()=>{img.src=new URL(paths[i],APP_BASE_URL).href;counter.textContent=`${i+1} / ${paths.length}`;};
    const enlarge=()=>{const d=document.createElement('dialog');d.className='memo-photo-dialog';const close=document.createElement('button');close.textContent='閉じる';close.onclick=()=>d.close();const big=document.createElement('img');big.src=img.src;big.alt=img.alt;d.append(close,big);document.body.append(d);d.addEventListener('close',()=>d.remove());d.showModal();};
    img.onclick=enlarge;img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();enlarge();}};
    if(paths.length>1){const nav=document.createElement('div');nav.className='memo-photo-nav';for(const [label,step] of [['前の写真',-1],['次の写真',1]]){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{i=(i+step+paths.length)%paths.length;render();};nav.append(b);if(step===-1)nav.append(counter);}gallery.append(nav);}
    root.append(gallery);render();return root;
  }
  function routePopup(p){
    const id=p.IID ?? p.order ?? '';
    const len=Number(p.nagsa);
    const lenText=Number.isFinite(len)?`${(len/1000).toFixed(2)} km`:'—';
    return `<div class="popup-title">東海道・区間 ${esc(id)}</div><table class="popup-table"><tr><td>区間長</td><td>${esc(lenText)}</td></tr><tr><td>順序</td><td>${esc(p.order ?? '—')}</td></tr></table>`;
  }
  async function loadCore(){
    try{
      [routeData,memoData]=await Promise.all([loadJSON('tokaido_route.geojson'),loadJSON('omoide_memo.geojson')]);
      const route=L.geoJSON(routeData,{style:()=>({color:'#8b4934',weight:6,opacity:.92,lineCap:'round',lineJoin:'round'}),onEachFeature:(f,l)=>l.bindPopup(routePopup(f.properties||{}))});
      route.addTo(routeGroup);
      photoIndex = await loadJSON("photo_index.json").catch(e=>{console.warn(e);return {};});
      const memo=L.geoJSON(memoData,{
        pointToLayer:(f,latlng)=>L.marker(latlng,{icon:L.divIcon({className:'',html:'<div class="memo-icon"><span>記</span></div>',iconSize:[23,23],iconAnchor:[11,22]})}),
        onEachFeature:(f,l)=>l.bindPopup(()=>memoWithPhotos(f.properties||{}),{maxWidth:340})
      }).addTo(memoGroup);
      const b=route.getBounds(); if(b.isValid() && !selectedWalk) map.fitBounds(b.pad(.04));
      $('show-route').checked=true; $('show-memo').checked=true;
      updateBuffer();
      toast('東海道ルートと歩行メモを読み込みました');
    }catch(e){console.error(e);toast(e.message);}
  }
  function percentile(values,p){
    const a=values.map(v=>Number(v)||0).sort((x,y)=>x-y);
    if(!a.length) return 0;
    return a[Math.min(a.length-1,Math.max(0,Math.ceil(p*a.length)-1))];
  }
  function facilityScore(n, reference){
    n=Number(n)||0; reference=Number(reference)||0;
    if(reference<=0) return 0;
    return Math.max(0,Math.min(100,100*Math.log1p(n)/Math.log1p(reference)));
  }
  function createScoreModel(data,category){
    const cfg=CATEGORY[category];
    const refs={};
    cfg.fields.forEach(([field])=>refs[field]=percentile(data.features.map(f=>(f.properties||{})[field]),.95));
    return {refs,score(p){
      const parts=cfg.fields.map(([field,label,weight])=>({field,label,weight,count:Number(p[field])||0,score:facilityScore(p[field],refs[field])}));
      const totalWeight=parts.reduce((s,x)=>s+x.weight,0)||1;
      const score=parts.reduce((s,x)=>s+x.score*x.weight,0)/totalWeight;
      return {score,parts};
    }};
  }
  function scoreColor(s){
    if(s<20)return '#eee7d5'; if(s<40)return '#d7d7ae'; if(s<60)return '#aebe8b'; if(s<80)return '#78986f'; return '#3e6952';
  }
  async function updateBuffer(){
    const show=$('show-buffer').checked;
    activeRange=$('buffer-range').value; activeIndicator=$('indicator-select').value;
    const file=activeRange==='300m'?'tokaido_buf300m.geojson':'tokaido_buf1km.geojson';
    try{
      if(!bufferData[activeRange]) bufferData[activeRange]=await loadJSON(file);
      const data=bufferData[activeRange];
      const model=createScoreModel(data,activeIndicator);
      if(bufferLayer){map.removeLayer(bufferLayer);bufferLayer=null;}
      if(show){
        bufferLayer=L.geoJSON(data,{
          renderer:canvasRenderer,
          style:f=>{const r=model.score(f.properties||{});return {color:'#716a58',weight:.7,opacity:.8,fillColor:scoreColor(r.score),fillOpacity:.68};},
          onEachFeature:(f,l)=>{
            const p=f.properties||{},r=model.score(p);
            const rows=r.parts.map(x=>`<tr><td>${esc(x.label)}</td><td>${niceNumber(x.count)}件</td><td>${x.score.toFixed(0)}</td></tr>`).join('');
            const popup=`<div class="popup-title">区間 ${esc(p.IID ?? p.order ?? '')}｜${esc(CATEGORY[activeIndicator].label)}</div><div>評価スコア：<b>${r.score.toFixed(1)} / 100</b></div><div>範囲：${esc(activeRange)}（施設数による相対評価）</div><table class="popup-table"><tr><td>施設</td><td>件数</td><td>点</td></tr>${rows}</table>`;
            l.bindPopup(popup);
          }
        }).addTo(map);
      }
      $('indicator-description').textContent=CATEGORY[activeIndicator].description+' 各施設件数を95パーセンタイル基準で対数スコア化し、設定した重みで平均しています。';
    }catch(e){console.error(e);toast(e.message);}
  }
  function getDisplayName(p){return p.display_name||p['name:ja']||p.name||p.brand||p.operator||'名称未登録';}
  function osmPopup(p,latlng){
    const name=getDisplayName(p);
    const rows=[];
    if(p.operator) rows.push(['事業者',p.operator]);
    if(p.brand) rows.push(['ブランド',p.brand]);
    if(p.cuisine) rows.push(['料理',p.cuisine]);
    if(p.network) rows.push(['路線・ネットワーク',p.network]);
    if(p.ref) rows.push(['番号',p.ref]);
    if(p.opening_hours) rows.push(['営業時間',p.opening_hours]);
    if(p.addr_full||p['addr:full']) rows.push(['住所',p.addr_full||p['addr:full']]);
    if(p.wheelchair) rows.push(['車いす対応',p.wheelchair]);
    const table=rows.map(x=>`<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('');
    const website=p.website||p['contact:website'];
    const google=`https://www.google.com/maps/search/?api=1&query=${latlng.lat},${latlng.lng}`;
    return `<div class="popup-title">${esc(name)}</div>${table?`<table class="popup-table">${table}</table>`:''}${popupLink(website,'公式サイト等')}${popupLink(google,'地図で確認')}<p class="status-text">© OpenStreetMap contributors</p>`;
  }
  const OSM_COLORS = {osm_bus_stop:'#b47a43',osm_station:'#4f7898',osm_cafe:'#98754c',osm_fast_food:'#c86d3e',osm_convenience:'#6e9658',osm_pharmacy:'#8d72a5',osm_supermarket:'#5f927c',osm_toilets:'#478b98',osm_yado:'#8c5c70',osm_park:'#6f8e52',osm_restaurant:'#ad684b'};
  function renderOsmControls(){
    const target=$('osm-layers');
    const groups=[
      ['交通',['osm_station','osm_bus_stop']],
      ['食べる・休む',['osm_cafe','osm_fast_food','osm_restaurant']],
      ['買う',['osm_convenience','osm_supermarket','osm_pharmacy']],
      ['もよおす・泊まる',['osm_toilets','osm_yado']],
      ['その他',['osm_park']]
    ];
    groups.forEach(([group,keys])=>{
      const wrap=document.createElement('details');wrap.className='osm-group';wrap.open=true;
      const sum=document.createElement('summary');sum.className='field-label'; const title=document.createElement('span');title.textContent=group;const names=document.createElement('small');names.textContent=keys.map(k=>OSM_LAYERS.find(x=>x.key===k).label).join('・');sum.append(title,names);wrap.appendChild(sum);
      const list=document.createElement('div');list.className='osm-layer-list';
      keys.forEach(key=>{
        const def=OSM_LAYERS.find(x=>x.key===key);if(!def)return;
        const item=document.createElement('div');item.className='osm-layer-item';
        const label=document.createElement('label');label.className='check-row';
        const cb=document.createElement('input');cb.type='checkbox';cb.dataset.layer=key;
        const span=document.createElement('span');span.textContent=`${def.emoji} ${def.label}（${def.count.toLocaleString('ja-JP')}件）`;
        label.append(cb,span);item.appendChild(label);
        const help=document.createElement('div');help.className='osm-layer-help';help.textContent=def.description;item.appendChild(help);
        cb.addEventListener('change',()=>toggleOsmLayer(def,cb.checked));list.appendChild(item);
      });
      wrap.appendChild(list);target.appendChild(wrap);
    });
  }
  async function toggleOsmLayer(def,enabled){
    if(!enabled){const layer=activeOSM.get(def.key);if(layer)map.removeLayer(layer);toast(`${def.label}：非表示にしました。${def.description}`);return;}
    let layer=activeOSM.get(def.key);
    if(!layer){
      toast(`${def.label}を読み込んでいます…`);
      try{
        const data=await loadJSON(def.key+'.geojson');
        layer=L.geoJSON(data,{
          renderer:canvasRenderer,
          pointToLayer:(f,ll)=>L.circleMarker(ll,{renderer:canvasRenderer,radius:4.5,color:'#fffdf7',weight:1,fillColor:OSM_COLORS[def.key] || '#756b5c',fillOpacity:.96}),
          onEachFeature:(f,l)=>{
            const p=f.properties||{},ll=f.geometry?.coordinates;
            if(ll) l.bindPopup(osmPopup(p,{lat:ll[1],lng:ll[0]}));
          }
        });
        activeOSM.set(def.key,layer);
      }catch(e){console.error(e);toast(`${def.label}：${e.message}`);return;}
    }
    layer.addTo(map);toast(`${def.label}（${def.count.toLocaleString('ja-JP')}件）：${def.description}`);
  }
  function bindControls(){
    $('show-route').addEventListener('change',e=>{e.target.checked?routeGroup.addTo(map):map.removeLayer(routeGroup);toast(e.target.checked?'東海道ルート：自作した138区間の街道ラインを表示します。':'東海道ルートを非表示にしました。');});
    $('show-memo').addEventListener('change',e=>{e.target.checked?memoGroup.addTo(map):map.removeLayer(memoGroup);toast(e.target.checked?'思い出メモ：歩行日とコメントを記録した78地点を表示します。':'思い出メモを非表示にしました。');});
    $('buffer-range').addEventListener('change',()=>{updateBuffer();toast($('buffer-range').value==='300m'?'300mバッファ：街道から近い範囲の施設数を使った相対評価です。':'1kmバッファ：街道周辺を広く含む範囲の施設数を使った相対評価です。');});
    $('indicator-select').addEventListener('change',()=>{updateBuffer();toast(`便利指標「${CATEGORY[$('indicator-select').value].label}」に切り替えました。`);});
    $('show-buffer').addEventListener('change',()=>{updateBuffer();toast($('show-buffer').checked?'バッファ指標を表示します。':'バッファ指標を非表示にしました。');});
    $('measure-toggle').addEventListener('click',()=>{
      measureMode=!measureMode;$('measure-toggle').classList.toggle('is-active',measureMode);$('measure-toggle').textContent=measureMode?'計測を終了':'距離を測る';
      map.getContainer().style.cursor=measureMode?'crosshair':'';toast(measureMode?'地図をクリックして計測点を追加':'距離計測を終了しました');
    });
    $('measure-clear').addEventListener('click',clearMeasure);
    map.on('click',e=>{if(measureMode)addMeasurePoint(e.latlng);});
    $('search-button').addEventListener('click',searchPlace);
    $('address-query').addEventListener('keydown',e=>{if(e.key==='Enter')searchPlace();});
  }
  function addMeasurePoint(ll){
    measurePoints.push(ll);measureMarkers.push(L.circleMarker(ll,{radius:4,color:'#fff',weight:2,fillColor:'#8b4934',fillOpacity:1}).addTo(map));
    if(measureLine) map.removeLayer(measureLine);
    if(measurePoints.length>1) measureLine=L.polyline(measurePoints,{color:'#8b4934',weight:3,dashArray:'6 5'}).addTo(map);
    let total=0;for(let i=1;i<measurePoints.length;i++)total+=map.distance(measurePoints[i-1],measurePoints[i]);
    $('measure-status').textContent=`${measurePoints.length}点／合計 ${total>=1000?(total/1000).toFixed(2)+' km':Math.round(total)+' m'}`;
  }
  function clearMeasure(){measurePoints=[];measureMarkers.forEach(x=>map.removeLayer(x));measureMarkers=[];if(measureLine){map.removeLayer(measureLine);measureLine=null;}$('measure-status').textContent='地図上をクリックして計測点を追加します。';}
  async function searchPlace(){
    const q=$('address-query').value.trim();if(!q){$('search-status').textContent='住所・地名を入力してください。';return;}
    $('search-status').textContent='検索しています…';
    try{
      const url='https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&accept-language=ja&q='+encodeURIComponent(q);
      const res=await fetch(url,{headers:{'Accept':'application/json'}});if(!res.ok)throw new Error(`検索に失敗しました（${res.status}）`);
      const results=await res.json();
      const status=$('search-status');status.innerHTML='';
      if(!results.length){status.textContent='該当する場所が見つかりませんでした。';return;}
      const list=document.createElement('div');list.className='search-results';
      results.forEach(r=>{const b=document.createElement('button');b.className='search-result';b.textContent=r.display_name;b.addEventListener('click',()=>{
        const ll=[Number(r.lat),Number(r.lon)];map.flyTo(ll,16);if(searchMarker)map.removeLayer(searchMarker);searchMarker=L.marker(ll).addTo(map).bindPopup(esc(r.display_name)).openPopup();status.textContent='検索地点を表示しました。';
      });list.appendChild(b);});status.appendChild(list);
    }catch(e){console.error(e);$('search-status').textContent=e.message;}
  }
  let datedPromise, selectedWalk, walkBounds, walkRequest=0;
  const walkPane=map.createPane('walkHighlight');walkPane.style.zIndex=450;walkPane.style.pointerEvents='none';
  function resetWalk(){walkRequest++;if(selectedWalk)map.removeLayer(selectedWalk);selectedWalk=null;$('walk-selection').hidden=true;document.querySelectorAll('.walk-date').forEach(b=>b.setAttribute('aria-pressed','false'));if(walkBounds)map.fitBounds(walkBounds,{padding:[20,20]});}
  async function jumpWalk(button){
    const token=++walkRequest;
    try{
      if(!datedPromise)datedPromise=loadJSON('tokaido_route_hizuke.geojson').catch(e=>{datedPromise=null;throw e;});
      const data=await datedPromise;if(token!==walkRequest)return;
      const features=data.features.filter(f=>String(f.properties['日付']).trim()===button.dataset.date);
      if(!features.length)throw Error('該当する日付のルートがありません');
      if(selectedWalk)map.removeLayer(selectedWalk);
      walkBounds=L.geoJSON(data).getBounds();
      selectedWalk=L.geoJSON({type:'FeatureCollection',features},{pane:'walkHighlight',renderer:L.svg({pane:'walkHighlight'}),interactive:false,style:{color:'#e56b25',weight:9,opacity:1}}).addTo(map);
      document.querySelectorAll('.walk-date').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
      $('walk-selected-date').textContent=button.textContent+' の歩行区間';$('walk-selection').hidden=false;
      $('map').scrollIntoView({behavior:'smooth',block:'center'});map.invalidateSize();map.fitBounds(selectedWalk.getBounds(),{padding:[32,32],maxZoom:15});
    }catch(e){toast(e.message);alert(e.message);}
  }
  renderOsmControls();bindControls();loadCore();
  $('osm-expand').onclick=()=>document.querySelectorAll('.osm-group').forEach(x=>x.open=true);
  $('osm-collapse').onclick=()=>document.querySelectorAll('.osm-group').forEach(x=>x.open=false);
  document.querySelectorAll('.walk-date').forEach(b=>b.onclick=()=>jumpWalk(b));$('walk-reset').onclick=resetWalk;
})();
