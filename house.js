// Plan, pages 8–9. Coordinates in metres, clockwise from above.
const rect = (x,z,w,d) => [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
const room = (id,name,area,shape,finish,doors=[],windows={}) => ({
  id,name,area,shape,finish,doors,windows,outside:id>=12
});
// Door openings: wall index, distance to centre, width.
export const rooms = [
  room(1,'Предбанник',5.5,rect(5.96,.5,2.01,2.75),'tile',[[3,2,.9],[1,2.1,.85]],{0:[.8,.85]}),
  room(2,'Баня',8.1,rect(8.09,.5,2.95,2.75),'tile',[[3,.65,.85]]),
  room(3,'Котельная',6.3,rect(7.48,3.43,3.56,1.81),'tile',[[3,.72,.85]],{1:[.9,1]}),
  room(4,'Малый санузел',2.4,rect(7.48,5.36,1.72,1.50),'tile',[[2,1.04,.76]]),
  room(5,'Гардеробная',2.6,rect(9.32,5.36,1.71,1.50),'wood',[[2,.63,.76]]),
  room(6,'Спальня',13.6,rect(7.48,6.98,3.54,3.85),'wood',[[0,.68,.76],[0,2.92,.76],[3,1.15,.88]],{1:[1.95,1.85]}),
  room(7,'Спальня',12.5,rect(7.48,10.95,3.54,3.54),'wood',[[3,2.30,.88]],{2:[1.62,1.85]}),
  room(8,'Холл',17.3,[[2.99,8.33],[7.36,8.33],[7.36,13],[4.62,13],[4.62,10.73],[2.99,10.73]],'wood',[[0,1.59,1.55],[1,1.35,.88],[1,3.86,.88],[2,1.65,1],[4,1.04,.86],[5,1.39,.86]]),
  room(9,'Спальня',14.1,[[.5,10.85],[4.5,10.85],[4.5,13],[4.04,13],[4.04,14.56],[.5,14.56]],'wood',[[0,3.08,.86]],{4:[1.70,1.85]}),
  room(10,'Санузел с душем',5.8,rect(.57,8.33,2.30,2.40),'tile',[[1,1.01,.86]],{3:[1.58,.85]}),
  room(11,'Кухня-гостиная',31.5,rect(.49,3.62,6.87,4.59),'wood',[[0,3.32,1.9],[1,.90,.85],[2,2.78,1.55]],{3:[2.25,1.9]}),
  room(12,'Терраса',16,rect(0,.15,5.46,2.98),'tile'),
  room(13,'Входная группа',3.7,rect(4.72,13.50,2.50,1.46),'tile')
];
export const outer = [0,0,11.44,15.02];
export const plot = [-10,-8,30,1000/30];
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
    const openings=window ? [...door,{center:window[0],width:window[1],bottom:.85,top:2.35}] : door;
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
  ['bed6',6,'Кровать',9.72,8.56,1.62,2.06,.56,'#ac9781','bed'],
  ['bed7',7,'Кровать',9.73,12.33,1.62,2.06,.56,'#a49d88','bed'],
  ['bed9',9,'Кровать',2.12,12.8,1.62,2.06,.56,'#ac8c75','bed'],
  ['living-sofa',11,'Угловой диван',2.03,7.63,2.85,.94,.79,'#cdc0a9','sectional'],
  ['living-media',11,'ТВ и навесная тумба',1.60,3.83,1.75,.39,1.62,'#9b795a','media'],
  ['living-coffee',11,'Журнальный стол',2.07,6.51,.71,.71,.40,'#8a6c51','round'],
  ['living-dining',11,'Стол и стулья',4.33,5.22,1.20,1.20,.76,'#987456','dining'],
  ['living-cabinets',11,'Кухонный гарнитур',7.06,6.64,.60,3.00,.91,'#a59a89','fitted'],
  ['living-island',11,'Кухонный полуостров',5.72,7.60,.54,1.22,.91,'#a59a89','island'],
  ['wardrobe',5,'Шкаф',10.15,5.69,1.60,.55,2.24,'#c7af94','box'],
  ['bench',2,'Полок',10.67,1.78,.65,2.38,.72,'#b68b5c','box'],
  ['sink',10,'Тумба с раковиной',.91,8.76,.58,.64,.85,'#d7c6ae','sink'],
  ['shower',10,'Поддон душа',1.13,10.22,.96,.90,.10,'#deded6','box'],
  ['vanity',4,'Тумба с раковиной',8.2,5.68,.64,.46,.85,'#d7c6ae','sink'],
  ['terrace',12,'Стол на террасе',2,1.5,1.38,.81,.76,'#87664c','table']
];
