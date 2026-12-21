(function(root){'use strict';
const $=id=>document.getElementById(id);let epoch=0;
const token=()=>($('secret')?.value||$('adminToken')?.value||'').trim();
function identity(){return [token(),$('api')?.value].join('\n')}
async function call(name,body,binary=false){const stamp=epoch,access=identity(),t=token();if(!t)throw Error('Renseignez le token administrateur.');
 const url=new URL($('api').value);url.pathname=url.pathname.replace(/\/[^/]+\/?$/,'/'+name);url.search='';url.hash='';
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',apikey:$('anon').value,'x-ankira-admin':t},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(35000)});
 if(stamp!==epoch||access!==identity())throw Error('Accès modifié : rechargez les informations.');
 if(binary&&r.ok)return r;const x=await r.json();if(!r.ok)throw Object.assign(new Error(x.error||'Service indisponible'),{status:r.status});return x;
}
function clear(){epoch++;if(typeof clearRemoteContacts==='function')clearRemoteContacts();root.dispatchEvent(new Event('ankira-admin-access-changed'))}
for(const id of ['secret','adminToken','api','adminIdentity']){$(id)?.addEventListener('input',clear);$(id)?.addEventListener('change',clear)}$('clearAdmin')?.addEventListener('click',clear);
function latest(records){const rows=new Map();for(const r of records||[]){const old=rows.get(r.application);if(!old||(Date.parse(r.received_at)||0)>(Date.parse(old.received_at)||0))rows.set(r.application,r)}return [...rows.values()]}
function key(p,events=[]){const e=events.find(e=>e.id===p.event_id);let reference=p.event_id||null;try{const body=typeof e?.body==='string'?JSON.parse(e.body):e?.body;if(e?.source==='vigieau'&&body?.arrete?.id)reference='arrete:'+body.arrete.id+':'+(body.type_eau||'')}catch{}
return JSON.stringify([p.rule_key,p.kind,p.evidence?.module||p.module,reference,e?.source||p.evidence?.source||null,e?.type||null,e?.severity??null,e?.valid_from||null,e?.valid_until||p.expires_at||null,p.title,p.message])}
function groupKey(p,events=[]){if(p.event_id)return key(p,events);return JSON.stringify([p.rule_key,p.kind,p.evidence?.module||p.module,p.title,/^monthly_/.test(p.rule_key||'')?String(p.created_at||'').slice(0,7):null])}
function groups(rows,events){const map=new Map();for(const p of rows){const k=groupKey(p,events);if(!map.has(k))map.set(k,{key:k,title:p.title,rows:[],postals:[]});const g=map.get(k);g.rows.push(p);if(p.recipient?.postal&&!g.postals.includes(p.recipient.postal))g.postals.push(p.recipient.postal)}return [...map.values()]}
root.AnkiraAdminUnified={call,latest,groups,key,get epoch(){return epoch},identity};
})(globalThis);
