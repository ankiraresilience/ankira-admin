/* Veille Admin V30.6.0 : diagnostic lisible, aucun secret conservé ou exporté. */
(()=>{'use strict';
const el=id=>document.getElementById(id),escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=s=>s&&Number.isFinite(Date.parse(s))?new Date(s).toLocaleString('fr-FR'):'Non fournie';
const number=v=>Number.isInteger(v)&&v>=0?v:'—';
const names={vigieau:'VigiEau',meteofrance:'Météo-France',ecowatt:'RTE / EcoWatt',enedis:'Coupures locales · Enedis'};
const scopes={vigieau:'Communes / zones de restriction ; adresse à confirmer',meteofrance:'Département ; aucune mesure à une adresse',ecowatt:'Réseau national métropolitain continental',enedis:'Adresse ; consultation manuelle'};
let last=null;
const key='ankira.admin.watch.last-postal';
try{const cp=localStorage.getItem(key);if(/^\d{5}$/.test(cp||''))el('watchZone').value=cp;}catch{}
el('watchZone').addEventListener('input',()=>{if(el('watchScope').value==='postal'&&/^\d{5}$/.test(el('watchZone').value.trim()))try{localStorage.setItem(key,el('watchZone').value.trim());}catch{}});
el('watchScope').addEventListener('change',()=>{if(el('watchScope').value==='postal')try{const cp=localStorage.getItem(key);if(/^\d{5}$/.test(cp||''))el('watchZone').value=cp;}catch{}});
function invalidate(){last=null;el('watchCoverage').hidden=true;}
for(const id of ['watchZone','adminToken','secret'])el(id).addEventListener('input',invalidate);
for(const id of ['watchScope','watchMinimum'])el(id).addEventListener('change',invalidate);
el('clearAdmin').addEventListener('click',invalidate);
function stateText(s,version){
 if(s.state==='manual')return 'Vérification manuelle nécessaire';
 if(s.state==='limited')return 'Hors du périmètre de cette recherche';
 if(s.state==='not_configured')return 'Accès à configurer';
 if(s.state==='error')return 'Vérification en échec — résultat inconnu';
 if(s.state==='partial')return 'Vérification partielle — territoires inconnus';
 if(s.state!=='ok')return 'Vérification non établie';
 if(!version||!s.diagnostics)return 'Consultation déclarée réussie — diagnostic détaillé indisponible';
 return s.diagnostics.retained?'Source vérifiée — alerte(s) retenue(s)':'Source vérifiée — aucune alerte au seuil retenu';
}
function communes(s,area){
 if(s.id!=='vigieau'||area.mode!=='postal')return '';
 const good=new Map((s.commune_checks||[]).map(c=>[c.code,c]));const failed=new Map((s.unverified_communes||[]).map(c=>[c.code,c]));
 return '<details><summary>Vérification des communes : '+good.size+'/'+(area.communes||[]).length+'</summary><ul>'+(area.communes||[]).map(c=>{const ok=good.get(c.code),bad=failed.get(c.code);let detail=bad?'Non vérifiée : '+bad.reason:ok?(Number.isInteger(ok.received)?ok.received+' zone(s) reçue(s), '+ok.retained+' restriction(s) au seuil retenu':'Consultation réussie ; détail quantitatif non disponible'):'Non vérifiée';return '<li><b>'+escape(c.name)+' ('+escape(c.code)+')</b> : '+escape(detail)+'</li>';}).join('')+'</ul><p>Une zone peut ne concerner qu’une partie d’une commune ou un type d’eau. Vérifiez l’adresse sur VigiEau.</p></details>';
}
window.AnkiraWatchCoverage=(data,rows)=>{
 last=data;const area=data.territory||{},sources=data.sources||[],version=data.diagnostics_version==='30.6.0';
 const automatic=sources.filter(s=>s.id!=='enedis'),ok=automatic.filter(s=>s.state==='ok').length,missing=automatic.filter(s=>s.state!=='ok');
 const cp=area.mode==='postal'?String(area.zone):null;
 const heading=cp?'Veille du code postal '+cp:area.label||'Zone choisie';
 const territory=cp?'<p><b>Communes associées :</b> '+escape((area.communes||[]).map(c=>c.name+' ('+c.code+')').join(', '))+'</p><p><b>Département(s) :</b> '+escape((area.departments||[]).join(', '))+'. Météo : bulletin départemental rattaché à ce code postal. EcoWatt : contexte national. Eau : interrogation des communes.</p>':'';
 const table=sources.map(s=>{const d=s.diagnostics,name=names[s.id]||s.label;const verified=['ok','partial'].includes(s.state),count=rows.filter(r=>r.source===name).length;return '<tr><td>'+escape(s.label)+'</td><td>'+escape(stateText(s,version))+'</td><td>'+escape(verified&&version?number(d?.received):'—')+'</td><td>'+escape(verified&&version?number(d?.below_threshold):'—')+'</td><td>'+escape(verified?count:'—')+'</td></tr>';}).join('');
 el('watchCoverage').innerHTML='<h3>'+escape(heading)+'</h3>'+territory+(!version?'<p class="notice"><b>Diagnostic serveur à mettre à jour.</b> La source ne fournit pas encore les compteurs détaillés. Les tirets signifient « inconnu », jamais zéro. Utilisez l’outil de mise à jour serveur livré avec cette version.</p>':'')+'<p>'+ok+'/'+automatic.length+' sources automatiques déclarées vérifiées. Les coupures Enedis restent à vérifier manuellement par adresse.</p><div class="table-scroll"><table><thead><tr><th>Source</th><th>Résultat</th><th>Données analysées</th><th>Sous le seuil</th><th>Fiches affichées</th></tr></thead><tbody>'+table+'</tbody></table></div><p class="helper">Unités : météo = phénomènes par département et période ; EcoWatt = journées ; eau = zones renvoyées par les requêtes (une même zone peut revenir pour plusieurs communes). Les fiches sont regroupées. Ces compteurs ne s’additionnent pas entre sources. Les informations expirées ou hors période sont écartées.</p>'+(area.mode==='all'?'<p class="notice">Recherche nationale partielle : les restrictions d’eau locales ne sont pas interrogées. Pour vérifier un foyer, recherchez son code postal.</p>':'')+'<button type="button" class="secondary" id="watchExportDiagnostics">Exporter le diagnostic de cette recherche</button>';
 el('watchCoverage').hidden=false;
 el('watchSourceStatus').innerHTML=sources.map(s=>{const d=s.diagnostics;const official=/^https:\/\//.test(s.url||'')?'<p><a target="_blank" rel="noopener noreferrer" href="'+escape(s.url)+'">Consulter la source officielle ↗</a></p>':'';return '<div class="box" style="margin:0"><b>'+escape(s.label)+'</b><p><span class="pill">'+escape(stateText(s,version))+'</span></p><p>'+escape(s.message)+'</p><small>'+escape(scopes[s.id]||'Périmètre fourni par la source')+'</small>'+(s.state==='manual'||s.state==='limited'?'':'<p><small>Dernière tentative : '+date(s.checked_at||data.checked_at)+'<br>Réussite pour cette recherche : '+date(s.last_success_at)+'<br>Bulletin / génération : '+date(s.issued_at)+(s.cached_at?'<br>Données EcoWatt reçues : '+date(s.cached_at)+' (cache possible pendant 15 minutes)':'')+'</small></p>')+(d?'<p class="helper">'+(s.id==='meteofrance'?'Phénomènes verts : '+number(d.green)+' ; jaunes : '+number(d.yellow)+' ; orange : '+number(d.orange)+' ; rouges : '+number(d.red)+'.':s.id==='ecowatt'?'Journées sans tension : '+number(d.green)+' ; orange : '+number(d.orange)+' ; rouges : '+number(d.red)+'.':'Restrictions regroupées au seuil : '+number(d.retained)+'.')+' Hors période : '+number(d.expired)+'.'+(d.uncertain_dates?' Dates incomplètes sur '+number(d.uncertain_dates)+' résultat(s) avant regroupement.':'')+'</p>':'')+communes(s,area)+official+'</div>';}).join('');
 const title=rows.length?rows.length+' alerte(s) regroupée(s) à examiner':missing.length?'Aucune alerte affichée — vérification incomplète':'Aucune alerte au seuil retenu dans les sources vérifiées';
 el('watchPlainSummary').innerHTML='<h3>'+escape(title)+'</h3><p>'+escape(heading)+' · recherche du '+date(data.checked_at)+'. '+ok+'/'+automatic.length+' sources automatiques vérifiées.</p><p>Les alertes météo restent départementales et EcoWatt reste national. Une recherche locale limite les destinataires au code postal choisi. Une source absente, un tiret ou une vérification manuelle ne signifie pas « aucun danger ».</p>';
 el('watchPlainSummary').hidden=false;
 el('watchSearchStatus').textContent=heading+' · '+rows.length+' fiche(s) · '+ok+'/'+automatic.length+' sources automatiques vérifiées · coupures locales à vérifier par adresse.';
 if(!rows.length)el('watchSearchResults').innerHTML='<div class="empty">'+escape(title)+'. '+(missing.length?'Relisez les sources non vérifiées et relancez la recherche.':'Les niveaux inférieurs au seuil ne sont pas affichés.')+' Les coupures locales ne sont pas vérifiées automatiquement.</div>';
 el('watchExportDiagnostics').onclick=()=>{if(!last)return;const blob=new Blob([JSON.stringify(last,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Ankira_Diagnostic_Veille_'+(cp||area.zone||'France')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
};
})();
