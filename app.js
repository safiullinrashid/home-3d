import {rooms,outer,fixtures,wallsOf,point,blocked,furniture,height,unfinishedHeight} from './house.js';
import {center,previews,walk,textureReady} from './scene.js';

const defaults={
  heights:{socket:30,switch:90},
  colors:{wall:'#d9c9b9',wood:'#ffffff',tile:'#a4a5a2',shower:'#26735a'},
  furniture:{},points:[],furnished:true,layoutVersion:3
};
const storageKey='home-3d-v1';
function createId(){
  return Array.from(crypto.getRandomValues(new Uint8Array(16)),byte=>byte.toString(16).padStart(2,'0')).join('');
}
let storageError=false;
let state=structuredClone(defaults);
try{
  const saved=JSON.parse(localStorage.getItem(storageKey));
  if(saved){
    state={...state,...saved,heights:{...defaults.heights,...saved.heights},colors:{...defaults.colors,...saved.colors}};
    if(state.furniture.shower?.h===.55)state.furniture.shower.h=.63;
    if((saved.layoutVersion??1)<2){
      const resized=new Set(['bed6','bed7','bed9','hall-closet','hall-console','sink','shower','wc10','bath-store']);
      for(const [id,,,,,w,d,h] of furniture){
        if(resized.has(id)&&state.furniture[id])Object.assign(state.furniture[id],{w,d,h});
      }
    }
    if((saved.layoutVersion??1)<3){
      // Upgrade only former defaults. Keep custom finishes and measurements.
      const oldColors={'living-media':'#9b795a','living-coffee':'#8a6c51','living-dining':'#987456',
        'living-cabinets':'#a59a89','living-island':'#a59a89',sink:'#9b795a','bath-store':'#a08467',
        vanity:'#9e7d5e',bench:'#b68b5c','sauna-back':'#ba9568','vestibule-bench':'#a58360'};
      const sizes={bench:[.65,2.38,.72],vanity:[.62,.43,.84],wc4:[.38,.51,.42],'bath-store':[.47,.29,.88]};
      for(const [id,,,,,w,d,h,color] of furniture){
        const item=state.furniture[id];
        if(!item)continue;
        if(item.color===oldColors[id])item.color=color;
        if(sizes[id])['w','d','h'].forEach((key,i)=>{
          if(item[key]===sizes[id][i])item[key]=[w,d,h][i];
        });
      }
      if(state.colors.wall==='#eae4d7')state.colors.wall=defaults.colors.wall;
      state.layoutVersion=3;
      save();
    }
  }
}catch{storageError=true;}
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(state));storageError=false;}
  catch{storageError=true;}
}
const app=document.querySelector('#app');
let roomId=8,wallIndex=0,editId=null,current='home',cleanup=null,images=null;
const byId=id=>rooms.find(room=>room.id===id);
const num=value=>value.toLocaleString('ru-RU',{maximumFractionDigits:2});
const safeColor=value=>/^#[0-9a-f]{6}$/i.test(value)?value:'#777777';
const option=(value,label,selected)=>'<option value="'+value+'" '+(value===selected?'selected':'')+'>'+label+'</option>';
const chooseRoom=(id,street=false)=>rooms.map(r=>option(r.id,r.id+' · '+r.name,id)).join('')+(street?option(0,'Участок',id)+option(-1,'С дороги',id):'');
const message=()=>storageError?'<p class="error">Хранилище браузера недоступно. Изменения действуют до перезагрузки.</p>':'';
function show(view){
  cleanup?.();cleanup=null;current=view;
  document.querySelectorAll('nav button').forEach(button=>{
    if(button.dataset.view===view)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  });
  const selected=byId(roomId)??byId(8);
  if(view==='home') home();
  if(view==='plan') plan(selected);
  if(view==='settings') settings(selected);
  if(view==='schedule') schedule();
  if(view==='walk') {
    app.innerHTML='<div class="walk"><div class="hud"><select aria-label="Перейти в помещение">'+chooseRoom(roomId,true)+
      '</select><label class="mode"><span>Мебель</span><input type="checkbox" '+(state.furnished?'checked':'')+
      '></label></div><button type="button" class="joystick" aria-label="Джойстик движения"><i></i></button></div>';
    const root=app.firstElementChild;
    root.style.setProperty('--header',document.querySelector('.top').offsetHeight+'px');
    textureReady.then(()=>{
      if(!root.isConnected)return;
      try{cleanup=walk(root,state,roomId,id=>{roomId=id;wallIndex=0;editId=null;},value=>{state.furnished=value;save();});}
      catch(error){
        console.error(error);
        app.innerHTML='<div class="wrap"><h1>Прогулка 3D</h1><p class="error">Не удалось запустить WebGL. Откройте приложение в браузере с аппаратным ускорением.</p><button data-view="plan">Открыть план 2D</button></div>';
      }
    });
  }
}

function home(){
  const tour=[11,6,10,8,7,9,4,5,1,2,3,12,13].map(byId);
  app.innerHTML='<div class="wrap"><div class="gallery-head"><h1>Комнаты дома</h1><p class="intro">1 этаж ・ 13 помещений ・ 10 соток</p></div><div class="cards">'+tour.map(room=>
    '<article class="card"><div class="preview" data-preview="'+room.id+'"></div><section><small class="meta">№ '+room.id+' · '+num(room.area)+' м²</small><h2>'+room.name+
    '</h2><div class="actions"><button data-room="'+room.id+'" data-view="plan">План 2D</button><button class="primary" data-room="'+room.id+'" data-view="walk">Войти в 3D</button></div></section></article>').join('')+
    '</div></div>';
  const grid=app.querySelector('.cards');
  requestAnimationFrame(async()=>{
    await textureReady;
    if(!grid.isConnected)return;
    if(!images){
      try{
        const renders=await previews(state,grid,tour);
        if(renders)images=renders;
      }catch(error){console.error(error);}
      return;
    }
    app.querySelectorAll('[data-preview]').forEach(node=>{
      const img=new Image();
      img.src=images[node.dataset.preview];img.alt='Вид комнаты из 3D-модели';node.replaceWith(img);
    });
  });
}
function line(a,b,attrs){
  return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" '+attrs+'/>';
}
function drawing(selected,wall){
  const marks=wallsOf(selected).flatMap(w=>state.points.filter(item=>item.room===selected.id&&item.wall===w.index).map(item=>{
    const [x,z]=point(w,item.offset/100,.18);
    return '<circle cx="'+x+'" cy="'+z+'" r=".10" fill="'+(item.type==='socket'?'#235d53':'#a66c3a')+'"/>';
  })).join('');
  return '<svg class="plan" viewBox="-.65 -.7 12.74 16.4" aria-label="Поэтажный план">'+
    '<rect x="0" y="0" width="'+outer[2]+'" height="'+outer[3]+'" fill="#56594e"/>'+
    rooms.map(room=>{
      const [x,z]=center(room);
      const points=room.shape.map(pair=>pair.join(',')).join(' ');
      return '<polygon role="button" tabindex="0" aria-label="'+room.name+' '+room.id+'" data-select="'+room.id+'" points="'+points+'" fill="'+(room.id===selected.id?'#c5d3b9':room.outside?'#d8dcc7':'#f9f5e8')+'"/>'+
        '<text x="'+x+'" y="'+z+'" text-anchor="middle" fill="#343a30" font-size=".32">'+room.id+'</text>'+
        '<text x="'+x+'" y="'+(z+.37)+'" text-anchor="middle" fill="#555d50" font-size=".24">'+num(room.area)+' м²</text>';
    }).join('')+
    rooms.flatMap(room=>wallsOf(room).flatMap(w=>w.openings.map(o=>line(point(w,o.center-o.width/2),point(w,o.center+o.width/2),
      'stroke="'+(o.bottom?'#81aeb6':'#f9f5e8')+'" stroke-width=".15" pointer-events="none"')))).join('')+
    (wall?line(wall.start,wall.end,'stroke="#26735a" stroke-width=".075" pointer-events="none"')+
      '<circle cx="'+wall.start[0]+'" cy="'+wall.start[1]+'" r=".125" fill="#26735a" pointer-events="none"/>'+
      '<text x="'+point(wall,.18,.27)[0]+'" y="'+point(wall,.18,.27)[1]+'" fill="#18563e" font-size=".25">0</text>'+
      wallsOf(selected).map(w=>line(w.start,w.end,'class="wall-hit" role="button" tabindex="0" aria-label="Стена '+(w.index+1)+'" data-wall="'+w.index+'"')).join(''):'')+marks+'</svg>';
}
function plan(room){
  roomId=room.id;
  const walls=wallsOf(room),wall=walls[wallIndex]??walls[0];
  const entry=state.points.find(item=>item.id===editId);
  const type=entry?.type??'socket';
  const list=state.points.filter(item=>item.room===room.id);
  app.innerHTML='<div class="wrap"><h1>План и электрика</h1><p class="intro">Выберите помещение и стену. Зелёная точка отмечает начало отсчёта.</p><div class="columns">'+drawing(room,wall)+
    '<aside class="panel stack"><label>Помещение<select id="room">'+chooseRoom(room.id)+'</select></label>'+
    '<button data-view="walk">Войти в 3D</button>'+
    (wall?'<label>Стена<select id="wall">'+walls.map(w=>option(w.index,'Стена '+(w.index+1)+' · '+num(w.size*100)+' см',wall.index)).join('')+'</select></label>'+
      '<form id="point-form" class="stack"><label>Устройство<select name="type">'+Object.entries(fixtures).map(([v,n])=>option(v,n,type)).join('')+
      '</select></label><div class="fields"><label>От начала, см<input type="number" step=".1" name="offset" required min="0" max="'+Math.round(wall.size*1000)/10+'" value="'+(entry?.offset??'')+
      '"></label><label>Высота, см<input name="height" type="number" step=".1" required min="0" max="'+Math.round(height*100-5)+'" value="'+(entry?.custom??state.heights[type])+'"></label></div>'+
      '<label>Источник высоты<select name="source">'+option('default','Из настроек',entry?.custom!=null?'custom':'default')+
      option('custom','Своя',entry?.custom!=null?'custom':'default')+'</select></label><div class="actions"><button class="primary">'+(entry?'Сохранить':'Добавить')+
      '</button>'+(entry?'<button type="button" data-cancel>Отмена</button>':'')+'</div><small class="error" id="form-error" role="status"></small></form>':
      '<p>Открытая площадка.</p>')+
    (list.length?'<h2>Точки в помещении</h2>'+list.map(item=>'<div class="actions"><button data-edit="'+item.id+'">'+fixtures[item.type]+' · стена '+(item.wall+1)+' · '+num(item.offset)+' см</button><button aria-label="Удалить точку" data-remove="'+item.id+'">Удалить</button></div>').join(''):'')+message()+'</aside></div></div>';
  const form=document.querySelector('#point-form');
  if(!form)return;
  const fields=form.elements;
  function sync(){
    fields.height.readOnly=fields.source.value==='default';
    if(fields.height.readOnly)fields.height.value=state.heights[fields.type.value];
  }
  sync();
  fields.source.onchange=sync;
  fields.type.onchange=sync;
  form.onsubmit=event=>{
    event.preventDefault();
    const offset=fields.offset.valueAsNumber,custom=fields.source.value==='custom'?fields.height.valueAsNumber:null;
    if(blocked(wall,offset)){
      document.querySelector('#form-error').textContent='Точка попадает в проём. Выберите другой отступ.';
      return;
    }
    const item={id:entry?.id??createId(),room:room.id,wall:wall.index,type:fields.type.value,offset,custom};
    state.points=[...state.points.filter(old=>old.id!==item.id),item];
    save();editId=null;show('plan');
  };
}

function settings(room){
  roomId=room.id;
  const colors={wall:'Обои',wood:'Тон кварцвинила',tile:'Камень 60 × 60 см',shower:'Зелёная плитка 8 × 25 см'};
  const titles={w:'Ширина, см',d:'Глубина, см',h:'Высота, см'};
  const kitchenLimits={study7:{w:170},'living-cabinets':{w:75,d:312},'living-island':{w:64,d:155},'wardrobe-open':{w:169,d:148},'hall-closet':{w:227,d:60}};
  app.innerHTML='<div class="wrap"><h1>Настройки дома</h1><p class="intro">Изменения сохраняются в этом браузере после нажатия кнопки.</p><form id="settings" class="stack">'+
    '<div class="panel"><h2>Высота от чистого пола</h2><div class="fields">'+Object.entries(fixtures).map(([key,title])=>
      '<label>'+title+', см<input type="number" min="0" max="'+Math.round(height*100-5)+'" step=".1" required name="'+key+'" value="'+state.heights[key]+'"></label>').join('')+
    '</div></div><div class="panel"><h2>Отделка</h2><div class="fields">'+Object.entries(colors).map(([key,title])=>
      '<label>'+title+'<input type="color" name="'+key+'" value="'+safeColor(state.colors[key])+'"></label>').join('')+
    '</div></div><div class="panel stack"><h2>Мебель</h2><small>Потолок в модели — '+num(height)+' м. До натяжного потолка — '+num(unfinishedHeight)+' м.</small><label>Помещение<select id="room">'+chooseRoom(room.id)+'</select></label>'+
    furniture.filter(item=>item[1]===room.id).map(([id,,name,,,w,d,h,color])=>{
      const f=state.furniture[id]??{w,d,h,color};
      return '<fieldset><legend>'+name+'</legend><div class="fields">'+Object.entries(titles).map(([key,title])=>
        '<label>'+title+'<input type="number" required min="5" max="'+(key==='h'?Math.round(height*100):(kitchenLimits[id]?.[key]??450))+'" step="1" name="'+id+'-'+key+'" value="'+Math.round(f[key]*100)+'"></label>').join('')+
        '<label>Цвет<input type="color" name="'+id+'-color" value="'+safeColor(f.color)+'"></label></div></fieldset>';
    }).join('')+
    (furniture.some(item=>item[1]===room.id)?'':'<small>В этом помещении пока нет мебели.</small>')+
    '</div><div class="actions"><button class="primary">Сохранить настройки</button></div><p class="status" role="status"></p></form>'+message()+'</div>';
  document.querySelector('#settings').onsubmit=event=>{
    event.preventDefault();const fields=new FormData(event.currentTarget);
    for(const key of Object.keys(state.heights))state.heights[key]=Number(fields.get(key));
    for(const key of Object.keys(colors))state.colors[key]=fields.get(key);
    for(const [id] of furniture.filter(item=>item[1]===room.id)){
      const [w,d,h]=['w','d','h'].map(key=>Number(fields.get(id+'-'+key))/100);
      state.furniture[id]={w,d,h,color:fields.get(id+'-color')};
    }
    save();images=null;
    app.querySelector('.status').textContent=storageError?'Изменено до перезагрузки. Хранилище браузера недоступно.':'Настройки сохранены.';
  };
}
function rows(){
  return [...state.points].sort((a,b)=>a.room-b.room||a.wall-b.wall||a.offset-b.offset).map(item=>{
    const room=byId(item.room),wall=wallsOf(room)[item.wall];
    const start=wall.start.map(x=>num(x*100)).join(' / ');
    return [room.id+' · '+room.name,item.wall+1,start,fixtures[item.type],item.offset,item.custom??state.heights[item.type]];
  });
}
const columns=['Помещение','Стена','Начало X / Y, см','Устройство','От начала, см','Высота, см'];
function schedule(){
  const data=rows();
  app.innerHTML='<div class="wrap"><h1>Ведомость электрики</h1><p class="intro">Розетки и выключатели по помещениям. Начало координат — верхний левый угол дома на плане.</p>'+
    (data.length?'<div class="actions"><button data-csv>Скачать CSV</button><button data-print>Распечатать</button></div><div class="panel table-wrap"><table><thead><tr>'+
      columns.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+data.map(row=>'<tr>'+row.map(value=>
        '<td>'+(typeof value==='number'?num(value):value)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':
      '<p>На плане пока нет розеток или выключателей.</p><button data-view="plan">Добавить на плане</button>')+message()+'</div>';
}
document.addEventListener('change',event=>{
  if(event.target.id==='room'){
    roomId=Number(event.target.value);wallIndex=0;editId=null;show(current);
  }
  if(event.target.id==='wall'){wallIndex=Number(event.target.value);editId=null;show('plan');}
});
document.addEventListener('keydown',event=>{
  if(event.target.matches('svg [role=button]')&&['Enter',' '].includes(event.key)){
    event.preventDefault();event.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
});
document.addEventListener('click',event=>{
  const el=event.target.closest('button,[data-wall],[data-select]');
  if(!el)return;
  if(el.dataset.room){roomId=Number(el.dataset.room);wallIndex=0;editId=null;}
  if(el.dataset.view){show(el.dataset.view);window.scrollTo(0,0);}
  if(el.dataset.select){roomId=Number(el.dataset.select);wallIndex=0;editId=null;show('plan');}
  if(el.dataset.wall!=null){wallIndex=Number(el.dataset.wall);editId=null;show('plan');}
  if(el.dataset.edit){
    const entry=state.points.find(item=>item.id===el.dataset.edit);
    editId=entry.id;wallIndex=entry.wall;show('plan');
  }
  if(el.hasAttribute('data-cancel')){editId=null;show('plan');}
  if(el.dataset.remove){
    state.points=state.points.filter(item=>item.id!==el.dataset.remove);
    editId=null;save();show('plan');
  }
  if(el.hasAttribute('data-print'))window.print();
  if(el.hasAttribute('data-csv')){
    const csv=[columns,...rows()].map(row=>row.map(cell=>'"'+String(typeof cell==='number'?num(cell):cell).replaceAll('"','""')+'"').join(';')).join('\r\n');
    const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='Ведомость электрики.csv';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
});
show('home');
