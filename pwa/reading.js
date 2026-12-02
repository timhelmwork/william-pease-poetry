(()=>{
'use strict';
const key='pease-poetry-reading-size';
const root=document.documentElement;
const status=document.getElementById('reading-status');
const smaller=document.getElementById('reading-smaller');
const larger=document.getElementById('reading-larger');
let size=100;
try {const saved=Number(localStorage.getItem(key));if([100,115,130,145,160].includes(saved))size=saved;} catch{}
function apply(save=false){root.style.setProperty('--reading-scale',size/100);status.textContent=`Poem text size: ${size}%`;smaller.disabled=size===100;larger.disabled=size===160;if(save)try{localStorage.setItem(key,String(size));}catch{}}
smaller.addEventListener('click',()=>{size=Math.max(100,size-15);apply(true);});
larger.addEventListener('click',()=>{size=Math.min(160,size+15);apply(true);});
document.getElementById('reading-reset').addEventListener('click',()=>{size=100;try{localStorage.removeItem(key);}catch{}apply();});
apply();
})();
