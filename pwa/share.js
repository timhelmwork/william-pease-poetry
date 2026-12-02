(()=>{
'use strict';
const status=document.getElementById('status');
const title=()=>document.getElementById('poem-title').textContent;
const url=()=>{const canonical=document.querySelector('link[rel="canonical"]');return canonical?.href||(location.protocol==='file:'?'':location.origin+location.pathname.replace(/index\.html$/,''));};
const invitation=()=>`Enjoy a new original poem by William Pease every Monday. Always free.${url()?'\n\n'+url():''}`;
const prelaunch=document.body.dataset.prelaunch==='true';
const full=()=>`${title()} — ${prelaunch?'Sample text (not by William Pease)':'William Pease'}\n\n${document.querySelector('.verses').textContent.trim()}${url()?'\n\n'+url():''}`;
async function copy(text){try{await navigator.clipboard.writeText(text);}catch{const field=document.createElement('textarea');field.value=text;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();let ok=false;try{ok=document.execCommand('copy');}catch{}field.remove();if(!ok){status.textContent='Copy unavailable. Select and copy the poem manually.';return;}}status.textContent='Copied to clipboard.';}
async function share(text,heading){if(navigator.share){try{await navigator.share({title:heading,text});status.textContent='Share completed.';return;}catch(e){if(e.name==='AbortError')return;}}await copy(text);}
document.getElementById('share').addEventListener('click',()=>share(`${title()} — ${prelaunch?'temporary website test':'this week’s poem by William Pease'}.${url()?'\n\n'+url():''}`,title()));
document.getElementById('copy').addEventListener('click',()=>copy(full()));
document.getElementById('invite').addEventListener('click',()=>share(invitation(),'Poetry by William Pease'));
})();
