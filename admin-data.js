/* Data stays in memory until the administrator explicitly downloads it. */
(()=>{'use strict';
const $=id=>document.getElementById(id),host=$('usageAdmin')||$('devices');if(!host)return;
const box=document.createElement('section');box.className='box';box.innerHTML='<h3>Actions prioritaires et dossiers des foyers</h3><p class="helper">Uniquement les appareils ayant activé le partage complet. Identités déclarées, non vérifiées. Les dates indiquent la dernière copie reçue pour chaque application ; un module absent ne signifie pas un inventaire vide.</p><div class="actions"><button type="button" class="secondary" data-full-load>Charger les dossiers partagés</button><button type="button" class="secondary" data-full-next hidden>Page suivante</button></div><p data-full-status role="status"></p><div data-full-list></div>';host.append(box);
const el=k=>box.querySelector('[data-full-'+k+']');let cursor=null,epoch=0;
async function call(action,extra={}){
 const token=$('secret')?.value.trim();if(!token)throw Error('Renseignez le jeton administrateur.');
 const api=new URL($('api').value);api.pathname=api.pathname.replace(/\/[^/]+\/?$/,'/ankira-data-sync');api.search='';api.hash='';
 const r=await fetch(api.href,{method:'POST',headers:{'Content-Type':'application/json','x-ankira-admin':token},cache:'no-store',signal:AbortSignal.timeout(25000),body:JSON.stringify({action,...extra})});const j=await r.json();if(token!==$('secret').value.trim())throw Error('Accès administrateur modifié.');if(!r.ok)throw Error(j.error||'Dossiers indisponibles.');return j;
}
async function load(next=false){const stamp=epoch;el('load').disabled=true;el('next').disabled=true;el('status').textContent='Chargement des dossiers…';try{
 const j=await call('admin_list',{cursor:next?cursor:null});if(stamp!==epoch)return;
 if(!Array.isArray(j.devices))throw Error('Liste incomplète.');if(!next)el('list').replaceChildren();
 for(const d of j.devices){
  const row=document.createElement('article');row.className='box';
  const p=d.modules.find(m=>m.profile?.email||m.profile?.display_name)?.profile||d.modules[0]?.profile||{};
  const title=document.createElement('strong');title.textContent=p.display_name||p.email||'Appareil '+d.id;
  const desc=document.createElement('p');desc.textContent='Réf. '+d.id+' · CP '+(p.postal_code||'non renseigné')+(p.email?' · '+p.email:'');
  const detail=document.createElement('p');detail.textContent=d.modules.length?d.modules.map(m=>m.application+' : '+new Date(m.received_at).toLocaleString('fr-FR')).join(' · '):'Aucune copie reçue / dossier supprimé.';
  const actions=document.createElement('section'),heading=document.createElement('h4');heading.textContent='Accompagnement demandé — trois actions prioritaires';actions.append(heading);const selection=AnkiraAccompaniment.selection(d.modules.find(m=>m.application==='mon-ankira')?.profile?.accompaniment),list=document.createElement('ol');for(let i=0;i<3;i++){const li=document.createElement('li'),p=selection.selected[i];li.textContent=p?p.title+' — '+p.transmission:'Action à choisir';list.append(li)}actions.append(list);
  const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Récupérer les informations de ce foyer et des actions sélectionnées';b.disabled=!d.modules.length;
  b.onclick=async()=>{const stamp=epoch;b.disabled=true;try{if(stamp!==epoch)return;
   const apiURL=new URL($('api').value),apiBase=apiURL.origin;
   const token=$('secret').value.trim(),result=await AnkiraAccompaniment.fetchBundle({base:apiBase,token,deviceId:d.id,guard:()=>stamp===epoch&&token===$('secret').value.trim()&&apiURL.href===$('api').value});if(stamp!==epoch)return;
   const next=AnkiraAccompaniment.selection(AnkiraAccompaniment.snapshot(result.dossier),result.confirmed);list.replaceChildren(...[0,1,2].map(i=>{const li=document.createElement('li'),p=next.selected[i];li.textContent=p?p.title+' — '+p.transmission:'Action à choisir';return li}));AnkiraAccompaniment.download(result.export);el('status').textContent='Fichier du foyer téléchargé : actions et données reçues des applications. '+result.export.avertissements.join(' ');

  }catch(e){if(stamp===epoch)el('status').textContent='Téléchargement impossible : '+e.message;}finally{b.disabled=false;}};
  row.append(title,desc,detail,actions,b);el('list').append(row);
 }
 cursor=j.next_cursor;el('next').hidden=!cursor;el('status').textContent='Dossiers chargés. Consultez la date de chaque module avant votre analyse.';
 }catch(e){if(stamp===epoch)el('status').textContent='Dossiers indisponibles : '+e.message;}finally{el('load').disabled=false;el('next').disabled=false;}}
el('load').onclick=()=>load();el('next').onclick=()=>load(true);
function clear(){epoch++;cursor=null;el('list').replaceChildren();el('next').hidden=true;el('status').textContent='Accès modifié : rechargez les dossiers.';}
$('clearAdmin')?.addEventListener('click',clear);$('secret')?.addEventListener('input',clear);$('api')?.addEventListener('input',clear);
$('adminIdentity')?.addEventListener('change',clear);$('adminToken')?.addEventListener('input',clear);
document.querySelectorAll('input[name="adminRole"],select#adminRole').forEach(n=>n.addEventListener('change',clear));
})();
