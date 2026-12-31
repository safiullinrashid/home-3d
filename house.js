// Plan, pages 8–9. Coordinates in metres, clockwise from above.
const rect = (x,z,w,d) => [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const room = (id,name,area,shape,finish,doors=[],windows={}) => ({
  id,name,area,shape,finish,doors,windows,outside:id>=12
});
// Door openings: wall index, distance to centre, width.
export const rooms = [
  room(1,'Предбанник',5.5,rect(5.96,.5,2.01,2.75),'tile',[[3,2,.9],[1,2.1,.85]],{0:[.8,.85]}),
  room(2,'Баня',8.1,rect(8.09,.5,2.95,2.75),'tile',[[3,.65,.85]]),
  room(3,'Котельная',6.3,rect(7.48,3.43,3.56,1.81),'tile',[[3,1.12,.85]],{1:[.9,1]}),
  room(4,'Санузел родителей',2.4,rect(7.48,5.36,1.72,1.50),'tile',[[2,1.04,.76]]),
  room(5,'Гардеробная',2.6,rect(9.32,5.36,1.71,1.50),'wood',[[2,.63,.76]]),
  room(6,'Спальня родителей',13.6,rect(7.48,6.98,3.54,3.85),'wood',[[0,.68,.76],[0,2.92,.76],[3,1.15,.88]],{1:[1.95,1.85]}),
  room(7,'Спальня',12.5,rect(7.48,10.95,3.54,3.54),'wood',[[3,2.30,.88]],{2:[1.62,1.85]}),
  room(8,'Холл',17.3,[[2.99,8.33],[7.36,8.33],[7.36,13],[4.62,13],[4.62,10.73],[2.99,10.73]],'wood',[[0,1.59,1.55],[1,1.35,.88],[1,3.86,.88],[2,1.65,1],[4,1.04,.86],[5,1.39,.86]]),
  room(9,'Спальня',14.1,[[.5,10.85],[4.5,10.85],[4.5,13],[4.04,13],[4.04,14.56],[.5,14.56]],'wood',[[0,3.08,.86]],{4:[1.70,1.85]}),
  room(10,'Ванная',5.8,rect(.57,8.33,2.30,2.40),'tile',[[1,1.01,.86]],{3:[1.58,.85]}),
  room(11,'Кухня-гостиная',31.5,rect(.49,3.62,6.87,4.59),'wood',[[0,3.85,.84],[1,.50,.85],[2,2.78,1.55]],{0:[2.90,1.06,.82,2.14],3:[2.25,1.9]}),
  room(12,'Терраса',16,rect(0,.15,5.46,2.98),'tile'),
  room(13,'Входная группа',3.7,rect(4.72,13.50,2.50,1.46),'tile')
];
export const outer = [0,0,11.44,15.02];
// Approximate offsets scaled from the situational plan.
export const frontage=20.2;
export const plot=[-17.5,frontage-1000/32.5,32.5,1000/32.5];
export const garage={x:-7.45,width:4.5,depth:7};
export const height = 2.70;
export const unfinishedHeight = 2.80;
export const fixtures = {socket:'Розетка',switch:'Выключатель'};
export const length = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);

export function wallsOf(room) {
  if(room.outside) return [];
  return room.shape.map((start,index) => {
    const end=room.shape[(index+1)%room.shape.length];
    const size=length(start,end);
    const dx=(end[0]-start[0])/size, dz=(end[1]-start[1])/size;
    const shared=rooms.some(other=>other!==room && !other.outside && other.shape.some(([x,z],i)=>{
      const [x2,z2]=other.shape[(i+1)%other.shape.length];
      if(dx===0 && x===x2 && Math.abs(x-start[0]+dz*.12)<.02)
        return Math.min(Math.max(z,z2),Math.max(start[1],end[1]))>Math.max(Math.min(z,z2),Math.min(start[1],end[1]))+.05;
      if(dz===0 && z===z2 && Math.abs(z-start[1]-dx*.12)<.02)
        return Math.min(Math.max(x,x2),Math.max(start[0],end[0]))>Math.max(Math.min(x,x2),Math.min(start[0],end[0]))+.05;
      return false;
    }));
    const door=room.doors.filter(d=>d[0]===index).map(([,center,width])=>({center,width,bottom:0,top:2.14}));
    const window=room.windows[index];
    const openings=window ? [...door,{center:window[0],width:window[1],bottom:window[2]??.85,top:window[3]??2.35}] : door;
    let depth=.06;
    if(!shared){
      if(dx===0 && dz<0 && start[0]<.65) depth=start[0];
      if(dx===0 && dz>0 && start[0]>10.9) depth=outer[2]-start[0];
      if(dz===0 && dx>0 && start[1]<.6) depth=start[1];
      if(dz===0 && dx<0 && start[1]>14.4) depth=outer[3]-start[1];
      if(room.id===11 && index===0) depth=.49;
      if(room.id===8 && index===2) depth=.50;
      if(room.id===1 && index===3) depth=.5;
    }
    return {start,end,size,dx,dz,depth,openings,index};
  });
}
export const point = (wall,distance,inset=0) => [
  wall.start[0]+wall.dx*distance-wall.dz*inset,
  wall.start[1]+wall.dz*distance+wall.dx*inset
];
export const blocked = (wall,cm) => wall.openings.some(({center,width})=>Math.abs(cm/100-center)<width/2+.045);
export const furniture = [
  ['makeup',6,'Туалетный столик',8.09,10.59,1.10,.46,.78,'#dfd2c2','desk-south'],
  ['study7',7,'Письменный стол',7.765,13.55,1.22,.55,.76,'#eadcca','desk-east'],
  ['study9',9,'Письменный стол',4.215,12.31,1.34,.55,.76,'#ded3c7','desk-west'],
  ['linen',10,'Пенал у ванны',2.62,10.48,.39,.45,2.60,'#d7c9b8','cabinet-south'],
  ['bed6',6,'Родительская кровать',9.87,9.77,1.80,2.06,.55,'#b3a08d','bed'],
  ['bed7',7,'Кровать справа от входа',9.96,13.19,1.60,2.06,.55,'#ad9d8b','bed-east'],
  ['bed9',9,'Кровать слева от входа',1.56,13.26,1.60,2.06,.55,'#b4a08c','bed-west'],
  ['closet7',7,'Шкаф',8.49,11.27,1.70,.57,2.52,'#b9ad9c','cabinet'],
  ['closet9',9,'Шкаф',1.54,11.18,1.78,.57,2.52,'#b9ad9c','cabinet'],
  ['hall-closet',8,'Шкаф слева от входа',4.92,11.865,2.27,.60,2.53,'#c2b5a3','cabinet-east'],
  ['hall-console',8,'Светлый комод',6.40,8.56,1.72,.44,.74,'#f3eee6','console'],
  ['living-sofa',11,'Угловой диван',2.03,7.63,2.85,.94,.79,'#cdc0a9','sectional'],
  ['living-media',11,'ТВ и навесная тумба',1.60,3.83,1.75,.39,1.62,'#baa992','media'],
  ['living-coffee',11,'Журнальный стол',2.07,6.51,.71,.71,.40,'#bda48a','round'],
  ['living-dining',11,'Стол и стулья',4.33,5.22,1.20,1.20,.76,'#bc9f81','dining'],
  ['living-cabinets',11,'Кухонный гарнитур',7.06,6.64,.60,3.00,.91,'#c3b6a5','fitted'],
  ['living-island',11,'Кухонный полуостров',5.72,7.60,.54,1.22,.91,'#c3b6a5','island'],
  ['wardrobe-open',5,'Открытая П-образная система',10.175,6.11,1.69,1.48,2.51,'#aa8d73','dressing'],
  ['bench',2,'Полок',10.67,2.05,.65,1.72,.72,'#d7c6a9','bench'],
  ['sink',10,'Тумба с раковиной',2.19,8.61,.91,.53,.85,'#cbb699','vanity'],
  ['shower',10,'Ванна со стеклом',1.41,10.32,1.64,.77,.63,'#f8f2e7','bath'],
  ['wc10',10,'Унитаз',1.12,8.65,.39,.58,.42,'#fff8ed','wc'],
  ['bath-store',10,'Навесной шкаф',1.12,8.49,.60,.28,1.14,'#c7b9a2','high-cabinet'],
  ['vanity',4,'Тумба с раковиной',7.94,5.60,.70,.46,.85,'#d7c6ae','vanity'],
  ['wc4',4,'Унитаз',8.80,5.68,.39,.57,.42,'#fff8ed','wc'],
  ['sauna-back',2,'Верхний полок',9.60,.86,2.46,.65,1.04,'#d7c2a8','sauna'],
  ['washer',3,'Стиральная машина со столешницей',7.89,4.92,.66,.62,.91,'#f1ede5','laundry-south'],
  ['utility-tall',3,'Шкаф до потолка',9.09,4.93,1.70,.60,2.60,'#c7beb0','cabinet-south'],
  ['manifold',3,'Шкаф под окном',10.87,4.33,1.20,.32,.71,'#e4ded5','cabinet-west'],
  ['vestibule-bench',1,'Скамья предбанника',6.92,2.95,1.35,.40,.48,'#d4c5aa','bench'],

  ['terrace',12,'Стол на террасе',2,1.5,1.38,.81,.76,'#87664c','table']
];

// The door leaf belongs to one side of each shared opening.
export const doorStyle=(room,index,center)=>{
  if(room===1&&index===3)return 'outside';
  if(room===1&&index===1)return 'swing';
  if(room===11&&index===0)return 'terrace';
  if(room===11&&index===1)return 'flush';
  if(room===6&&index===0)return center>2?'slide':'out-swing';
  if(room===8&&index===5)return 'out-swing';
  if(room===8&&(index===1||index===4))return 'swing';
  return null;
};
