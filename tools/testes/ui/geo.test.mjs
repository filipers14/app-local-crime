import { solve, distances } from '../../../js/geo.js';
const P = [{id:'A',rotulo:'PR-A',papel:'Origem (PR-A)'},{id:'B',rotulo:'PR-B',papel:'Eixo (PR-B)',dist_origem_m:'10'},{id:'C',rotulo:'PR-C',papel:'Controle'}];
// true point (4,3): dA=5, dB=sqrt(36+9)=6.7082
const t={x:4,y:3}; const d=(c)=>Math.hypot(t.x-c.x,t.y-c.y);
// C at (5,-6): from A: sqrt(61), from B: sqrt(61)
const M=[
 {metodo:'Trilateração',alvo_id:'C',ref1_id:'A',dist1_m:String(Math.sqrt(61)),ref2_id:'B',dist2_m:String(Math.sqrt(61)),lado:'Direita da linha Ref1 → Ref2'},
 {metodo:'Trilateração',alvo_id:'V1',ref1_id:'A',dist1_m:'5',ref2_id:'B',dist2_m:d({x:10,y:0}).toFixed(4).replace('.',','),ref3_id:'C',dist3_m:String(d({x:5,y:-6})+0.03),lado:'Esquerda da linha Ref1 → Ref2'},
 {metodo:'Cartesiano',alvo_id:'V2',x_m:'7',y_m:'-1'},
 {metodo:'Trilateração',alvo_id:'V3',ref1_id:'A',dist1_m:'2',ref2_id:'B',dist2_m:'3',lado:'Esquerda da linha Ref1 → Ref2'},
];
const r=solve(P,M,{A:'PR-A',B:'PR-B',C:'PR-C',V1:'V1',V2:'V2',V3:'V3'});
console.log(JSON.stringify(r,null,1));
console.log(distances(r.pos,{A:'PR-A',B:'PR-B',C:'PR-C',V1:'V1',V2:'V2'}).slice(0,4));
