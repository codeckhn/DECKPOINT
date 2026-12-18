// Comunidad: publicaciones con aprobación, personas, rangos, retos con imagen, avisos con iconos, perfil con enlaces y admin ampliado.
const G0=go;go=async v=>{window.CV=v;return G0(v)};
(()=>{const o=[["dash","🏠 Inicio"],["feed","📰 Comunidad"],["people","🔎 Personas"],["missions","🎯 Retos"],["shop","🛒 Tienda"],["redeems","📦 Canjes"],["ranks","🏅 Rangos"],["rank","🏆 Ranking"],["chat","💬 Chat"],["notifs","🔔 Avisos"],["news","📣 Anuncios"],["profile","👤 Perfil"]];Object.keys(VIEWS).forEach(k=>delete VIEWS[k]);o.forEach(([k,v])=>VIEWS[k]=v)})();
// ---- Utilidades ----
const RKS=async()=>(await sb.from("ranks").select("*").order("min_points")).data||[];
const rankOf=(p,rk)=>p.rank_override?(rk.find(r=>r.id==p.rank_override)||rk[0]):([...rk].reverse().find(r=>p.points_total>=r.min_points)||rk[0]);
const rkTag=r=>r&&r.name?`<span class=pill>${r.image_url?`<img src="${esc(r.image_url)}" style="width:22px;height:22px;border-radius:6px;vertical-align:-6px;margin:0 5px 0 0;aspect-ratio:auto;display:inline;object-fit:cover">`:"🏅 "}${esc(r.name)}</span>`:"";
const av=(u,s=40)=>`<img src="${esc(u||"assets/logo-provisional.svg")}" alt="" style="width:${s}px;height:${s}px;border-radius:50%;object-fit:cover;border:2px solid var(--cyan);margin:0;aspect-ratio:auto;flex:none;background:#050a1c">`;
const ph=(e)=>"data:image/svg+xml;utf8,"+encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 320 200'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#1e6bff'/><stop offset='1' stop-color='#22e6ff'/></linearGradient></defs><rect width='320' height='200' fill='#071235'/><rect width='320' height='200' fill='url(#g)' opacity='.35'/><text x='160' y='125' font-size='88' text-anchor='middle'>${e}</text></svg>`);
const cnt=async(t,c,id)=>(await sb.from(t).select("*",{count:"exact",head:true}).eq(c,id)).count||0;
const modal=h=>{document.getElementById("pm")?.remove();const d=document.createElement("div");d.id="pm";d.className="ov";d.innerHTML=`<div class=mbox><button class=x2 onclick="this.closest('.ov').remove()">✕</button>${h}</div>`;d.onclick=e=>{if(e.target===d)d.remove()};document.body.appendChild(d)};
const SOCS=[["tiktok","TikTok","https://www.tiktok.com/@"],["youtube","YouTube","https://www.youtube.com/@"],["kick","Kick","https://kick.com/"],["twitch","Twitch","https://www.twitch.tv/"],["instagram","Instagram","https://www.instagram.com/"],["facebook","Facebook","https://www.facebook.com/"],["whatsapp","WhatsApp","https://wa.me/"],["discord","Discord","https://discord.gg/"]];
const lnk=(k,v)=>{v=(v||"").trim();if(!v)return"";if(/^https?:\/\/\S+$/i.test(v))return v;const b=SOCS.find(s=>s[0]===k)[2];return/^@?[\w.-]{2,40}$/.test(v)?b+v.replace(/^@/,""):""};
const soc=p=>SOCS.map(([k,l])=>{const u=lnk(k,p["social_"+k]);return u?`<a class=soc href="${esc(u)}" target=_blank rel="noopener noreferrer">${IC[k]?`<svg viewBox="0 0 24 24">${IC[k]}</svg>`:({instagram:"📸",facebook:"📘",discord:"🎮"})[k]} ${l}</a>`:""}).join("");
rankInfo=async function(){const rk=await RKS(),cur=rankOf(me,rk),nx=rk.find(r=>r.min_points>Math.max(me.points_total,cur.min_points));return{cur,nx,pct:nx?Math.max(0,Math.min(100,(me.points_total-cur.min_points)/(nx.min_points-cur.min_points)*100)):100}};
// ---- Retos con imagen ----
const mE=m=>{const t=(m.title+" "+(m.description||"")).toLowerCase();return/tiktok/.test(t)?"🎵":/youtube/.test(t)?"▶️":/kick/.test(t)?"🟢":/twitch/.test(t)?"🟣":/whatsapp/.test(t)?"💬":({diaria:"📅",especial:"⭐",evento:"🎉",reto:"⚔️"})[m.kind]||"🎯"};
R.missions=async()=>{const data=await openM();
 V(`<h1>Retos · Gana puntos</h1><p class=mut>Completa retos, envía tu evidencia y recibe puntos cuando un administrador los apruebe.</p><div class=grid>${(data||[]).map(m=>`<div class=card><img src="${esc(m.image_url||ph(mE(m)))}" alt=""><span class=pill>${esc(m.kind)}</span> ${m.requires_image?'<span class=pill>📸 captura</span>':""}<h3>${esc(m.title)}</h3><p class=mut>${esc(m.description)}</p><div class=big style="font-size:1.4rem">+${m.reward} pts</div>${B("Participar",`submitM('${m.id}')`)}</div>`).join("")||"<p class=mut>🎉 Ya completaste todos los retos disponibles. ¡Vuelve pronto!</p>"}</div>`)};
const D0=R.dash;R.dash=async()=>{await D0();const h=[...document.querySelectorAll("#view h3")].find(x=>x.textContent==="Misiones disponibles");if(!h)return;
 const data=(await openM()).slice(0,6);h.textContent="Retos para ganar puntos";
 h.nextElementSibling.innerHTML=(data||[]).map(m=>`<div class=card style="cursor:pointer" onclick="go('missions')"><img src="${esc(m.image_url||ph(mE(m)))}" alt=""><b>${esc(m.title)}</b><p class=mut>+${m.reward} pts</p></div>`).join("")||"<p class=mut>Sin retos</p>"};
// ---- Avisos con icono ----
const nIc=t=>{t=t.toLowerCase();return/like/.test(t)?"❤️":/mensaje/.test(t)?"✉️":/publicaci/.test(t)?"📰":/punto|recib|descont/.test(t)?"💎":/misi|reto/.test(t)?"🎯":/canje|premio/.test(t)?"📦":/insignia|logro/.test(t)?"🏅":/rango/.test(t)?"🏆":/seguidor/.test(t)?"👤":/coment/.test(t)?"💬":/anuncio/.test(t)?"📣":/admin|rol/.test(t)?"👑":/cuenta|aprob|bienvenid/.test(t)?"✅":"🔔"};
R.notifs=async()=>{const{data}=await sb.from("notifications").select("*").eq("user_id",me.id).order("created_at",{ascending:false}).limit(50);
 V(`<h1>Notificaciones</h1>${B("Marcar todas como leídas","readAll()")}<div style="display:grid;gap:10px;margin-top:12px">${(data||[]).map(n=>`<div class=card onclick="openN('${n.id}','${esc(n.link||"")}')" style="display:flex;gap:14px;align-items:center;padding:12px;cursor:pointer;${n.read?"opacity:.6":"border-color:var(--cyan)"}"><div class=tile>${nIc(n.title+" "+(n.body||""))}</div><div><b>${esc(n.title)}</b>${n.read?"":" <span class=pill>nueva</span>"}<div class=mut>${esc(n.body)}</div><small class=mut>${fd(n.created_at)}</small></div></div>`).join("")||"<p class=mut>Sin notificaciones</p>"}</div>`)};
// ---- Rangos y ranking ----
R.ranks=async()=>{const rk=await RKS(),cur=rankOf(me,rk);
 V(`<h1>Rangos</h1><p class=mut>Tus puntos acumulados: <b>${me.points_total.toLocaleString("es")}</b></p><div class=grid>${rk.map(r=>`<div class=card style="${r.id===cur.id?"border-color:var(--cyan);box-shadow:0 0 28px #22e6ff55":""}"><img src="${esc(r.image_url||ph("🏅"))}" alt=""><h3>${esc(r.name)} ${r.id===cur.id?'<span class=pill>Tu rango</span>':""}</h3><p class=mut>${esc(r.description||"")}</p><b>${r.min_points.toLocaleString("es")} pts</b></div>`).join("")}</div>`)};
R.rank=async()=>{const{data}=await sb.from("public_ranking").select("*").limit(100);
 V(`<h1>Ranking</h1><div class=grid style="grid-template-columns:1fr;gap:10px">${(data||[]).map((x,i)=>`<div class=card style="display:flex;gap:12px;align-items:center;padding:12px;cursor:pointer" onclick="viewP('${x.id}')"><b style="width:34px;text-align:center;font-size:1.1rem">${i<3?["🥇","🥈","🥉"][i]:i+1}</b>${av(x.avatar_url,44)}<div style="flex:1;min-width:0"><b>${esc(x.username)}</b> ${rkTag({name:x.rank_name,image_url:x.rank_image})}<div class=mut>${esc(x.country||"")}</div></div><div class=big style="font-size:1.1rem">${x.points_total.toLocaleString("es")}</div></div>`).join("")}</div>`)};
// ---- Personas ----
R.people=async()=>{V(`<h1>Personas</h1><input id=sq placeholder="🔍 Busca por nombre de usuario…" autocomplete=off><div id=sr></div>`);let t;$("#sq").oninput=()=>{clearTimeout(t);t=setTimeout(()=>srch($("#sq").value.trim()),300)};srch("")};
async function srch(q){let s=sb.from("public_ranking").select("*");if(q)s=s.ilike("username","%"+q.replace(/[%_]/g,"")+"%");
 const[{data},{data:fl}]=await Promise.all([s.limit(30),sb.from("follows").select("following_id").eq("follower_id",me.id)]);const fs=new Set((fl||[]).map(x=>x.following_id));
 if(!$("#sr"))return;$("#sr").innerHTML=`<div class=grid>${(data||[]).map(x=>`<div class=card><div style="display:flex;gap:10px;align-items:center">${av(x.avatar_url,48)}<div><b>${esc(x.username)}</b><br>${rkTag({name:x.rank_name,image_url:x.rank_image})}</div></div><p class=mut style="margin:8px 0">📍 ${esc(x.country||"—")} · ${x.points_total.toLocaleString("es")} pts</p><div style="display:flex;gap:6px;flex-wrap:wrap">${B("Ver perfil",`viewP('${x.id}')`)}${x.id!==me.id?B(fs.has(x.id)?"✓ Siguiendo":"+ Seguir",`togF('${x.id}')`):""}</div></div>`).join("")||"<p class=mut>Sin resultados</p>"}</div>`}
window.togF=async(id,reopen)=>{const{data}=await sb.from("follows").select("following_id").eq("follower_id",me.id).eq("following_id",id);
 const{error}=data?.length?await sb.from("follows").delete().eq("follower_id",me.id).eq("following_id",id):await sb.from("follows").insert({follower_id:me.id,following_id:id});
 if(error)return alert(error.message);if(reopen)viewP(id);else if($("#sq"))srch($("#sq").value.trim())};
// ---- Comunidad (feed) ----
const postH=(p,rk)=>{const u=p.profiles||{},lk=(p.post_likes||[]).some(l=>l.user_id===me.id);
 return `<div class=card id="po${p.id}" style="margin:12px 0"><div style="display:flex;gap:10px;align-items:center;cursor:pointer" onclick="viewP('${u.id}')">${av(u.avatar_url)}<div><b>${esc(u.username)}</b> ${rkTag(rankOf(u,rk))}<div class=mut>${fd(p.created_at)}</div></div></div>
 ${p.body?`<p style="margin:10px 0;white-space:pre-wrap;word-break:break-word">${esc(p.body)}</p>`:""}${mediaH(p)}
 <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">${B(`<span id="hr${p.id}">${lk?"❤️":"🤍"}</span> <span id="lk${p.id}">${(p.post_likes||[]).length}</span>`,`likeP('${p.id}')`)}${B(`💬 <span id="cc${p.id}">${(p.post_comments||[]).length}</span>`,`togC('${p.id}')`)}${(u.id===me.id||me.role==="admin")?B("🗑",`delP('${p.id}')`,1):""}</div><div id="cm${p.id}"></div></div>`};
R.feed=async()=>{const rk=await RKS(),mode=window.FM||"all";let ids=null;
 if(mode==="fol"){ids=((await sb.from("follows").select("following_id").eq("follower_id",me.id)).data||[]).map(x=>x.following_id);ids.push(me.id)}
 let q=sb.from("posts").select("*,profiles(id,username,avatar_url,points_total,rank_override),post_likes(user_id),post_comments(id)").eq("status","aprobada").order("created_at",{ascending:false}).limit(30);if(ids)q=q.in("user_id",ids);
 const[{data:ps},{data:mine}]=await Promise.all([q,sb.from("posts").select("*").eq("user_id",me.id).neq("status","aprobada").order("created_at",{ascending:false}).limit(5)]);
 V(`<h1>Comunidad</h1><div class=card><textarea id=pt rows=3 maxlength=1000 placeholder="¿Qué quieres compartir con la comunidad?"></textarea><input id=pf type=file accept="image/*"><div class=mut>🛡️ Un administrador revisa cada publicación antes de mostrarse.</div><button class=btn id=pbtn onclick="newPost()">Publicar</button></div>
 ${(mine||[]).length?`<h3>Tus publicaciones en revisión</h3>${mine.map(p=>`<div class=card style="margin:8px 0"><span class=pill>${p.status==="pendiente"?"⏳ pendiente":"❌ rechazada"}</span> ${esc(p.body||"(imagen)")}</div>`).join("")}`:""}
 <div class=tabs style="margin-top:16px"><button class="${mode==="all"?"on":""}" onclick="FM='all';go('feed')">Todos</button><button class="${mode==="fol"?"on":""}" onclick="FM='fol';go('feed')">Siguiendo</button></div>
 ${(ps||[]).map(p=>postH(p,rk)).join("")||`<p class=mut>${mode==="fol"?"Aún no sigues a nadie. Búscalos en Personas.":"Todavía no hay publicaciones. ¡Sé el primero!"}</p>`}`)};
window.newPost=async()=>{const body=$("#pt").value.trim(),f=$("#pf").files[0];if(!body&&!f)return alert("Escribe algo o sube una imagen");if(f&&f.size>5e6)return alert("Máximo 5 MB");
 $("#pbtn").disabled=true;let url2=null;
 if(f){const path=`posts/${me.id}/${Date.now()}-${safeN(f.name)}`,{error}=await sb.storage.from("imagenes").upload(path,f);if(error){$("#pbtn").disabled=false;return alert(error.message)}url2=sb.storage.from("imagenes").getPublicUrl(path).data.publicUrl}
 const{error}=await sb.from("posts").insert({user_id:me.id,body:body||null,image_url:url2});$("#pbtn").disabled=false;if(error)return alert(error.message);
 alert("¡Enviada! Aparecerá cuando un administrador la apruebe.");go("feed")};
window.likeP=async id=>{const{data}=await sb.from("post_likes").select("user_id").eq("post_id",id);const has=(data||[]).some(l=>l.user_id===me.id);
 const{error}=has?await sb.from("post_likes").delete().eq("post_id",id).eq("user_id",me.id):await sb.from("post_likes").insert({post_id:id,user_id:me.id});if(error)return alert(error.message);
 const{data:d2}=await sb.from("post_likes").select("user_id").eq("post_id",id);q("#lk"+id).textContent=(d2||[]).length;q("#hr"+id).textContent=has?"🤍":"❤️"};
window.togC=async id=>{const c=q("#cm"+id);if(c.innerHTML){c.innerHTML="";return}await ldC(id)};
async function ldC(id){const{data}=await sb.from("post_comments").select("*,profiles(username,avatar_url)").eq("post_id",id).order("created_at");const c=q("#cm"+id);if(!c)return;
 c.innerHTML=`<div style="margin-top:10px">${(data||[]).map(x=>`<div style="display:flex;gap:8px;margin:8px 0;align-items:flex-start">${av(x.profiles?.avatar_url,30)}<div class=m style="max-width:100%"><b>${esc(x.profiles?.username)}</b> <span class=mut>${fd(x.created_at)}</span>${(x.user_id===me.id||me.role==="admin")?` <a href=# style="color:var(--bad)" onclick="delC('${x.id}','${id}');return false">✕</a>`:""}<br>${esc(x.body)}</div></div>`).join("")}<div style="display:flex;gap:8px"><input id="ci${id}" placeholder="Escribe un comentario…" maxlength=300 style="margin:0"><button class="btn sm" onclick="addC('${id}')">Enviar</button></div></div>`;q("#cc"+id).textContent=(data||[]).length}
window.addC=async id=>{const i=q("#ci"+id),b=i.value.trim();if(!b)return;const{error}=await sb.from("post_comments").insert({post_id:id,user_id:me.id,body:b});error?alert(error.message):ldC(id)};
window.delC=async(cid,pid)=>{await sb.from("post_comments").delete().eq("id",cid);ldC(pid)};
window.delP=async id=>{if(!confirm("¿Eliminar esta publicación?"))return;const{error}=await sb.from("posts").delete().eq("id",id);error?alert(error.message):(document.getElementById("pm")?.remove(),go(window.CV||"feed"))};
// ---- Perfil público (y completo para el admin) ----
window.viewP=async id=>{const rk=await RKS(),isA=me.role==="admin";
 const[{data:p},{data:ub},{data:bg},{data:ps},fr,fg,{data:fl}]=await Promise.all([sb.from("profiles").select("*").eq("id",id).single(),sb.from("user_badges").select("badge_id").eq("user_id",id),sb.from("badges").select("*").order("id"),sb.from("posts").select("*,post_likes(user_id),post_comments(id)").eq("user_id",id).eq("status","aprobada").order("created_at",{ascending:false}).limit(30),cnt("follows","following_id",id),cnt("follows","follower_id",id),sb.from("follows").select("following_id").eq("follower_id",me.id).eq("following_id",id)]);
 if(!p)return alert("Perfil no disponible");const has=new Set((ub||[]).map(x=>x.badge_id)),r=rankOf(p,rk);let ad="";
 if(isA){const[{data:em},{data:mv},{data:rd},{data:sm}]=await Promise.all([sb.rpc("admin_user_email",{p_user:id}),sb.from("point_movements").select("*").eq("user_id",id).order("created_at",{ascending:false}).limit(10),sb.from("redemptions").select("*,rewards(name)").eq("user_id",id).order("created_at",{ascending:false}).limit(10),sb.from("submissions").select("*,missions(title)").eq("user_id",id).order("created_at",{ascending:false}).limit(10)]);
  ad=`<h2>🛡️ Datos de administrador</h2><div class=card><p>✉️ ${esc(em)}</p><p>${p.approved?"✅ aprobada":"⏳ pendiente"} ${p.blocked?"· 🚫 baneada":""} · Rol: ${esc(p.role)}</p><p>💎 Disponibles: <b>${p.points}</b> · Acumulados: <b>${p.points_total}</b></p>
  <div style="display:flex;gap:6px;flex-wrap:wrap">${p.approved?"":B("Aprobar",`admDo('admin_approve_user',{p_user:'${id}'},'${id}')`)}${B("± Puntos",`admPts('${id}')`)}${B(p.blocked?"Quitar ban":"🚫 Banear",`admDo('admin_set_blocked',{p_user:'${id}',p_blocked:${!p.blocked}},'${id}')`,!p.blocked)}${B("➖ Retirar acumulados",`admTot('${id}')`)}${B("✉️ Escribir",`admMsg('${id}')`)}${B("🗑 Eliminar cuenta",`admDel('${id}')`,1)}</div>
  <h3>Rango</h3><select id=rkSel>${rk.map(x=>`<option value="${x.id}" ${p.rank_override==x.id?"selected":""}>${esc(x.name)}</option>`).join("")}</select>
  <div style="display:flex;gap:6px;flex-wrap:wrap">${B("Asignar este rango",`admRank('${id}',document.getElementById('rkSel').value)`)}${B("Rango automático (por puntos)",`admRank('${id}',null)`)}</div><p class=mut>${p.rank_override?"Rango asignado a mano":"Rango automático por puntos"}</p></div>
  <h3>Movimientos</h3>${tbl(["Fecha","Pts","Motivo"],(mv||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${x.amount}</td><td>${esc(x.reason)}</td></tr>`))}
  <h3>Canjes</h3>${tbl(["Fecha","Premio","Estado"],(rd||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${esc(x.rewards?.name)}</td><td>${x.status}</td></tr>`))}
  <h3>Participaciones en retos</h3>${tbl(["Fecha","Reto","Estado"],(sm||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${esc(x.missions?.title)}</td><td>${x.status}</td></tr>`))}`}
 modal(`<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${av(p.avatar_url,84)}${rkBig(r)}<div><h1 style="margin:0">${esc(p.username)}</h1>${rkTag(r)}<div class=mut>DECK: ${esc(p.deck_code)} · Desde ${fd(p.created_at)}</div><div class=mut>📍 ${esc([p.city,p.country].filter(Boolean).join(", ")||"—")} · 🚗 ${esc(p.favorite_car||"—")}</div></div></div>
 <p style="margin:10px 0;white-space:pre-wrap">${esc(p.bio||"")}</p><div>${soc(p)}</div>
 <div class=grid style="grid-template-columns:repeat(3,1fr)"><div class=card><div class=mut>Puntos</div><div class=big style="font-size:1.2rem">${p.points_total.toLocaleString("es")}</div></div><div class=card style="cursor:pointer" onclick="listF('${id}','followers')"><div class=mut>Seguidores</div><div class=big style="font-size:1.2rem">${fr}</div></div><div class=card style="cursor:pointer" onclick="listF('${id}','following')"><div class=mut>Siguiendo</div><div class=big style="font-size:1.2rem">${fg}</div></div></div>
 ${id!==me.id?`<div>${B((fl||[]).length?"✓ Siguiendo":"+ Seguir",`togF('${id}',1)`)}</div>`:""}
 <h3>🏅 Logros (${[...has].length}/${(bg||[]).length})</h3><div class=grid style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${(bg||[]).map(x=>`<div class=card style="padding:10px;text-align:center;${has.has(x.id)?"border-color:var(--cyan)":"opacity:.35;filter:grayscale(1)"}"><div class=tile style="margin:0 auto 6px">${x.image_url?`<img src="${esc(x.image_url)}" alt="" style="width:100%;height:100%;object-fit:cover;aspect-ratio:auto;margin:0;border-radius:12px">`:"🏅"}</div><b style="font-size:.85rem">${esc(x.name)}</b><div class=mut style="font-size:.72rem">${esc(x.description||"")}</div></div>`).join("")||"<p class=mut>Sin logros</p>"}</div>
 <h3>📱 Publicaciones</h3>${ttGrid(ps)}${ad}`)};
window.admDo=async(f,a,id)=>{if(await rpc(f,a))viewP(id)};
window.admPts=async id=>{const n=parseInt(prompt("Cantidad (negativa para quitar):"));if(!n)return;const r=prompt("Motivo:");if(!r)return;admDo("admin_adjust_points",{p_user:id,p_amount:n,p_reason:r},id)};
window.admRank=async(id,v)=>admDo("admin_set_user_rank",{p_user:id,p_rank:v?+v:null},id);
// ---- Mi perfil con enlaces de redes ----
R.profile=async()=>{const ri=await rankInfo();const[{data:b},{data:ub},{data:mv},fr,fg]=await Promise.all([sb.from("badges").select("*"),sb.from("user_badges").select("badge_id").eq("user_id",me.id),sb.from("point_movements").select("*").eq("user_id",me.id).order("created_at",{ascending:false}).limit(20),cnt("follows","following_id",me.id),cnt("follows","follower_id",me.id)]);
 const has=new Set((ub||[]).map(x=>x.badge_id)),f=(id,ph2,v,ml)=>`<input id=${id} placeholder="${ph2}" value="${esc(v||"")}" maxlength=${ml||60}>`;
 V(`<div class=card style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">${av(me.avatar_url,100)}${rkBig(ri.cur)}<div><h1>${esc(me.username)}</h1>${rkTag(ri.cur)}<p class=mut>📍 ${esc([me.city,me.country].filter(Boolean).join(", ")||"Sin ubicación")} · 🚗 ${esc(me.favorite_car||"—")}</p><p class=mut>DECK: ${esc(me.deck_code)} · Desde ${fd(me.created_at)} · <a href=# style="color:var(--cyan)" onclick="listF('${me.id}','followers');return false">${fr} seguidores</a> · <a href=# style="color:var(--cyan)" onclick="listF('${me.id}','following');return false">${fg} siguiendo</a></p><p>${esc(me.bio||"")}</p><div>${soc(me)}</div></div></div>
 <div class=grid><div class=card><div class=mut>Disponibles</div><div class=big>${me.points.toLocaleString("es")}</div></div><div class=card><div class=mut>Acumulados</div><div class=big>${me.points_total.toLocaleString("es")}</div></div>
 <div class=card><div class=mut>Rango</div><div class=big style="font-size:1.4rem">${esc(ri.cur.name)}</div><div class=bar><i style="width:${ri.pct}%"></i></div><div class=mut>${ri.nx?`Faltan ${Math.max(0,ri.nx.min_points-me.points_total)} pts para ${esc(ri.nx.name)}`:"¡Rango máximo!"}</div></div></div>
 <div class=card style="max-width:480px"><h3>Personaliza tu perfil</h3>${f("pu","Nombre de usuario",me.username,24)}
 <input id=pc list=cl2 placeholder="País" value="${esc(me.country||"")}"><datalist id=cl2>${["Honduras","México","Guatemala","El Salvador","Nicaragua","Costa Rica","Panamá","Colombia","Venezuela","Perú","Ecuador","Chile","Argentina","Brasil","España","Estados Unidos","Otro"].map(c=>`<option>${c}</option>`).join("")}</datalist>
 ${f("pci","Ciudad",me.city)}${f("pcar","Auto favorito",me.favorite_car)}<textarea id=pb rows=3 maxlength=200 placeholder="Sobre mí (máx. 200)">${esc(me.bio||"")}</textarea>
 <h3>Tus redes (pega el enlace)</h3>${SOCS.map(([k,l])=>`<input id="s_${k}" type=url placeholder="Enlace de ${l} (https://…)" value="${esc(me["social_"+k]||"")}" maxlength=200>`).join("")}
 <button class="btn sm" onclick="saveP()">Guardar</button> <button class="btn sm" onclick="setAv()">📷 Cambiar avatar</button>
 <h3 style="margin-top:14px">Cambiar contraseña</h3><input id=np type=password placeholder="Nueva contraseña"><button class="btn sm" onclick="chgP()">Cambiar</button></div>
 <h3>🏅 Logros</h3><div class=grid>${(b||[]).map(x=>`<div class=card style="${has.has(x.id)?"":"opacity:.35;filter:grayscale(1)"}">${x.image_url?(x.media_type==="video"?`<video src="${esc(x.image_url)}#t=0.1" muted playsinline preload="metadata"></video><span class=pill style="position:absolute;top:6px;right:6px">▶</span>`:`<img src="${esc(x.image_url)}" alt="">`):""}<b>${has.has(x.id)?"🏅":"🔒"} ${esc(x.name)}</b><p class=mut>${esc(x.description)}</p></div>`).join("")}</div>
 <h3>Historial de puntos</h3>${tbl(["Fecha","Puntos","Motivo"],(mv||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${x.amount}</td><td>${esc(x.reason)}</td></tr>`))}`)};
window.saveP=async()=>{const o={username:$("#pu").value.trim(),country:$("#pc").value,city:$("#pci").value,favorite_car:$("#pcar").value,bio:$("#pb").value.slice(0,200)};
 for(const[k,l]of SOCS){const v=$("#s_"+k).value.trim();if(v&&!/^https?:\/\/\S+$/i.test(v))return alert(`El enlace de ${l} debe empezar con https://`);o["social_"+k]=v||null}
 const{error}=await sb.from("profiles").update(o).eq("id",me.id);error?alert(error.message):go("profile")};
// ---- Admin ampliado ----
const A2=R.admin;
R.admin=async()=>{await A2();if(me.role!=="admin")return;
 const uid=s=>(s.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/)||[])[0];
 document.querySelectorAll("#view table").forEach(t=>{const hs=t.querySelectorAll("th"),h=hs[0]?.textContent;
  t.querySelectorAll("tr").forEach((r,i)=>{if(!i)return;const id=uid(r.innerHTML);if(!id)return;
   if(h==="Usuario")r.lastElementChild.insertAdjacentHTML("afterbegin",B("Ver perfil",`viewP('${id}')`)+" "+B("🗑 Eliminar",`admDel('${id}')`,1)+" ");
   if(h==="Misión"&&hs[1]?.textContent==="Tipo")r.lastElementChild.insertAdjacentHTML("beforeend"," "+B("Imagen",`imgSet('missions','${id}')`))})});
 const{data:pp}=await sb.from("posts").select("*,profiles(username)").eq("status","pendiente").order("created_at");
 const g=document.querySelector("#view .grid");
 if(g)g.insertAdjacentHTML("afterend",`<h2>📰 Publicaciones por aprobar (${(pp||[]).length})</h2><div class=grid>${(pp||[]).map(p=>`<div class=card><b>${esc(p.profiles?.username)}</b><p style="white-space:pre-wrap;word-break:break-word">${esc(p.body||"")}</p>${p.image_url?(p.media_type==="video"?`<video src="${esc(p.image_url)}" controls playsinline preload="metadata" style="width:100%;border-radius:12px"></video>`:`<a href="${esc(p.image_url)}" target=_blank><img src="${esc(p.image_url)}" alt=""></a>`):""}<div style="display:flex;gap:6px;margin-top:8px">${B("Aprobar",`adm('admin_review_post',{p_id:'${p.id}',p_approve:true})`)}${B("Rechazar",`adm('admin_review_post',{p_id:'${p.id}',p_approve:false})`,1)}</div></div>`).join("")||"<p class=mut>Nada pendiente 🎉</p>"}</div>`)};

// ================= Ampliación 10: retos ocultos al completarlos, rango grande, seguidores, ranking por puntos, chat privado, admin =================
const rkBig=r=>r?`<div style="text-align:center;flex:none"><img src="${esc(r.image_url||ph("🏅"))}" alt="" style="width:68px;height:68px;border-radius:16px;object-fit:cover;aspect-ratio:auto;margin:0;border:1px solid var(--cyan);box-shadow:0 0 18px #22e6ff55"><div class=mut style="font-size:.72rem;margin-top:2px">${esc(r.name)}</div></div>`:"";
const openM=async()=>{const[{data:ms},{data:sm}]=await Promise.all([sb.from("missions").select("*").eq("active",true).order("created_at",{ascending:false}),sb.from("submissions").select("mission_id,status,created_at").eq("user_id",me.id)]);
 const M=ms||[],today=new Date().toDateString(),daily=new Set(M.filter(m=>m.kind==="diaria").map(m=>m.id));
 const done=new Set((sm||[]).filter(x=>x.status!=="rechazada"&&(!daily.has(x.mission_id)||new Date(x.created_at).toDateString()===today)).map(x=>x.mission_id));
 return M.filter(m=>!done.has(m.id))};
window.listF=async(id,kind)=>{const a=kind==="followers"?"following_id":"follower_id",b=kind==="followers"?"follower_id":"following_id";
 const{data}=await sb.from("follows").select(b).eq(a,id).limit(100);const ids=(data||[]).map(x=>x[b]);
 const{data:us}=ids.length?await sb.from("public_ranking").select("*").in("id",ids):{data:[]};
 modal(`<h2>${kind==="followers"?"Seguidores":"Siguiendo"}</h2><div style="display:grid;gap:10px">${(us||[]).map(x=>`<div class=card style="display:flex;gap:12px;align-items:center;padding:10px;cursor:pointer" onclick="viewP('${x.id}')">${av(x.avatar_url,44)}<div><b>${esc(x.username)}</b> ${rkTag({name:x.rank_name,image_url:x.rank_image})}<div class=mut>${esc(x.country||"")}</div></div></div>`).join("")||"<p class=mut>Nadie por ahora</p>"}</div>`)};
R.rank=async()=>{const{data}=await sb.from("public_ranking").select("*").limit(100);
 V(`<h1>Ranking</h1><p class=mut>Ordenado por los puntos que cada jugador tiene ahora.</p>${me.role==="admin"?B("🔄 Reiniciar ranking","resetRank()",1):""}<div class=grid style="grid-template-columns:1fr;gap:10px;margin-top:12px">${(data||[]).map((x,i)=>`<div class=card style="display:flex;gap:12px;align-items:center;padding:12px;cursor:pointer" onclick="viewP('${x.id}')"><b style="width:34px;text-align:center;font-size:1.1rem">${i<3?["🥇","🥈","🥉"][i]:i+1}</b>${av(x.avatar_url,44)}<div style="flex:1;min-width:0"><b>${esc(x.username)}</b> ${rkTag({name:x.rank_name,image_url:x.rank_image})}<div class=mut>${esc(x.country||"")}</div></div><div class=big style="font-size:1.1rem">💎 ${(x.points||0).toLocaleString("es")}</div></div>`).join("")}</div>`)};
window.resetRank=async()=>{if(me.role!=="admin")return;if(prompt("⚠️ Esto pone en 0 los puntos DISPONIBLES de TODOS los jugadores.\nEscribe REINICIAR para continuar:")!=="REINICIAR")return;
 const tot=confirm("¿Reiniciar también los puntos ACUMULADOS (los rangos volverán a empezar)?\n\nAceptar = sí, también acumulados\nCancelar = solo el ranking (puntos disponibles)");
 if(await rpc("admin_reset_ranking",{p_reset_total:tot})){alert("Ranking reiniciado");go("rank")}};
window.admTot=async id=>{const n=parseInt(prompt("¿Cuántos puntos ACUMULADOS retirar? (número positivo)"));if(!n||n<=0)return;const r=prompt("Motivo:");if(!r)return;admDo("admin_adjust_total",{p_user:id,p_amount:-n,p_reason:r},id)};
window.admMsg=id=>{document.getElementById("pm")?.remove();window.CM="pm";window.CT=id;go("chat")};
window.admDel=async id=>{const{data:p}=await sb.from("profiles").select("username").eq("id",id).single();if(!p)return;
 const t=prompt(`⚠️ Se eliminará PARA SIEMPRE la cuenta de "${p.username}" con todo su historial.\nEscribe su nombre de usuario para confirmar:`);if(t===null)return;if(t!==p.username)return alert("El nombre no coincide");
 if(await rpc("admin_delete_user",{p_user:id})){document.getElementById("pm")?.remove();alert("Cuenta eliminada");go("admin")}};
// ---- Chat: comunitario + privado con el admin ----
const C0=R.chat;
const chatTabs=m=>`<div class=tabs><button class="${m==="com"?"on":""}" onclick="CM='com';CT=null;go('chat')">💬 Comunitario</button><button class="${m==="pm"?"on":""}" onclick="CM='pm';CT=null;go('chat')">${me.role==="admin"?"📥 Mensajes privados":"🛡️ Admin"}</button></div>`;
R.chat=async()=>{const m=window.CM||"com";
 if(m==="com"){await C0();document.getElementById("view").insertAdjacentHTML("afterbegin",chatTabs("com"));return}
 if(me.role==="admin"&&!window.CT)return inbox();
 return thread(me.role==="admin"?window.CT:me.id)};
async function thread(uid){const isA=me.role==="admin";let tg=null;if(isA)tg=(await sb.from("profiles").select("username").eq("id",uid).single()).data;
 const{data}=await sb.from("private_messages").select("*").eq("user_id",uid).order("created_at").limit(200);
 V(`${chatTabs("pm")}<h1>${isA?"Chat con "+esc(tg?.username):"Chat con el administrador"}</h1>${isA?B("⬅ Bandeja","CT=null;go('chat')"):'<p class=mut>Solo tú y los administradores pueden ver esta conversación.</p>'}<div class=card style="margin-top:10px"><div class=chat id=pl></div><form id=pf2 style="display:flex;gap:8px"><input id=pi placeholder="Escribe tu mensaje…" maxlength=1000 required><button class="btn sm">Enviar</button></form></div>`);
 const add=x=>{if(document.getElementById("pmx"+x.id))return;const mine=x.sender_id===me.id,d=document.createElement("div");d.id="pmx"+x.id;d.className="m";d.style.alignSelf=mine?"flex-end":"flex-start";d.style.background=mine?"#1e6bff55":"#0a1a44";
  d.innerHTML=`<b>${mine?"Tú":(isA?esc(tg?.username):"🛡️ Administrador")}</b> <span class=mut>${fd(x.created_at)}</span><br>${esc(x.body)}`;$("#pl").appendChild(d);$("#pl").scrollTop=1e9};
 (data||[]).forEach(add);
 ch=sb.channel("pm"+uid).on("postgres_changes",{event:"INSERT",schema:"public",table:"private_messages",filter:`user_id=eq.${uid}`},p=>add(p.new)).subscribe();
 $("#pf2").onsubmit=async e=>{e.preventDefault();const b=$("#pi").value.trim();if(!b)return;$("#pi").value="";const{data:r,error}=await sb.from("private_messages").insert({user_id:uid,sender_id:me.id,body:b}).select().single();error?alert(error.message):add(r)}}
async function inbox(){const{data}=await sb.from("private_messages").select("user_id,sender_id,body,created_at").order("created_at",{ascending:false}).limit(300);
 const seen=new Map();(data||[]).forEach(x=>{if(!seen.has(x.user_id))seen.set(x.user_id,x)});const ids=[...seen.keys()];
 const{data:us}=ids.length?await sb.from("profiles").select("id,username,avatar_url").in("id",ids):{data:[]};
 V(`${chatTabs("pm")}<h1>Mensajes privados</h1><div style="display:grid;gap:10px">${(us||[]).map(u=>{const m=seen.get(u.id);return`<div class=card style="display:flex;gap:12px;align-items:center;cursor:pointer;padding:12px" onclick="CT='${u.id}';go('chat')">${av(u.avatar_url,44)}<div style="flex:1;min-width:0"><b>${esc(u.username)}</b>${m.sender_id===u.id?' <span class=pill>nuevo</span>':""}<div class=mut style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(m.body)}</div></div><small class=mut>${fd(m.created_at)}</small></div>`}).join("")||"<p class=mut>Aún nadie te ha escrito.</p>"}</div><p class=mut>Para escribirle tú primero a alguien, abre su perfil (Personas o Admin) y pulsa ✉️ Escribir.</p>`)}

// ================= Ampliación 11: perfil estilo TikTok, visor de publicaciones y avisos en vivo =================
const q=s=>document.querySelector("#pm "+s)||document.querySelector(s);
const ttGrid=ps=>(ps||[]).length?`<div class=tt>${ps.map(x=>`<div onclick="viewPost('${x.id}')">${x.image_url?(x.media_type==="video"?`<video src="${esc(x.image_url)}#t=0.1" muted playsinline preload="metadata"></video><span class=pill style="position:absolute;top:6px;right:6px">▶</span>`:`<img src="${esc(x.image_url)}" alt="">`):`<div class=txt>${esc((x.body||"").slice(0,90))}</div>`}${x.status&&x.status!=="aprobada"?'<span class=pill style="position:absolute;top:6px;left:6px">⏳</span>':""}<span class=st>❤️ ${(x.post_likes||[]).length} · 💬 ${(x.post_comments||[]).length}</span></div>`).join("")}</div>`:"<p class=mut>Sin publicaciones</p>";
window.viewPost=async id=>{const rk=await RKS();const{data:p}=await sb.from("posts").select("*,profiles(id,username,avatar_url,points_total,rank_override),post_likes(user_id),post_comments(id)").eq("id",id).single();
 if(!p)return alert("Publicación no disponible");modal(postH(p,rk));await ldC(id)};
const P0=R.profile;
R.profile=async()=>{await P0();const{data}=await sb.from("posts").select("*,post_likes(user_id),post_comments(id)").eq("user_id",me.id).neq("status","rechazada").order("created_at",{ascending:false}).limit(30);
 document.getElementById("view").insertAdjacentHTML("beforeend",`<h3>📱 Mis publicaciones</h3>${ttGrid(data)}`)};
window.openN=async(id,l)=>{await sb.from("notifications").update({read:true}).eq("id",id);
 if(!l)return go("notifs");const[t,v]=l.split(":");
 if(t==="post")viewPost(v);else if(t==="profile")viewP(v);else if(t==="pm"){window.CM="pm";window.CT=v==="me"?null:v;go("chat")}else go(t)};
async function refreshN(){const{count}=await sb.from("notifications").select("*",{count:"exact",head:true}).eq("user_id",me.id).eq("read",false);
 const ic=document.querySelector('.nav[data-v="notifs"] .ic');if(!ic)return;ic.querySelector(".dot")?.remove();if(count>0)ic.insertAdjacentHTML("beforeend",`<span class=dot>${count>9?"9+":count}</span>`)}
function toast(n){const d=document.createElement("div");d.className="toast";d.innerHTML=`<div class=tile style="width:42px;height:42px;font-size:1.3rem">${nIc(n.title+" "+(n.body||""))}</div><div><b>${esc(n.title)}</b><div class=mut>${esc(n.body)}</div></div>`;d.onclick=()=>{d.remove();openN(n.id,n.link||"")};document.body.appendChild(d);setTimeout(()=>d.remove(),6000)}
function startN(){refreshN();sb.channel("nt-"+me.id).on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:`user_id=eq.${me.id}`},p=>{toast(p.new);refreshN()}).subscribe()}
const G1=go;go=async v=>{if(!window.NS){window.NS=1;startN()}await G1(v);refreshN()};

// ================= Ampliación 12: publicar en ventana aparte, videos, todas las publicaciones para el admin =================
const mediaH=p=>p.image_url?(p.media_type==="video"?`<video src="${esc(p.image_url)}" controls playsinline preload="metadata" style="width:100%;max-height:560px;border-radius:12px;margin-top:8px;background:#000"></video>`:`<img src="${esc(p.image_url)}" alt="" style="aspect-ratio:auto;max-height:520px;object-fit:contain;margin-top:8px;width:100%">`):"";
window.openComposer=()=>modal(`<h2>Crear publicación</h2><textarea id=pt rows=4 maxlength=1000 placeholder="¿Qué quieres compartir con la comunidad?"></textarea><label class=mut>📷 Imagen o 🎬 video (opcional)</label><input id=pf type=file accept="image/*,video/*"><div class=mut style="margin:6px 0">🛡️ Un administrador revisa cada publicación antes de mostrarse.<br>Imagen máx. 5 MB · video máx. 45 MB.</div><button class=btn id=pbtn onclick="newPost()">Publicar</button>`);
window.newPost=async()=>{const body=$("#pt").value.trim(),f=$("#pf").files[0];if(!body&&!f)return alert("Escribe algo o sube una imagen o video");
 const vid=!!f&&f.type.startsWith("video/");if(f&&!vid&&!f.type.startsWith("image/"))return alert("Solo imágenes o videos");
 if(f&&f.size>(vid?45e6:5e6))return alert(vid?"El video pesa más de 45 MB":"La imagen pesa más de 5 MB");
 const b=$("#pbtn");b.disabled=true;b.textContent="Subiendo…";let u=null;
 if(f){const path=`posts/${me.id}/${Date.now()}-${safeN(f.name)}`,{error}=await sb.storage.from("imagenes").upload(path,f,{contentType:f.type});if(error){b.disabled=false;b.textContent="Publicar";return alert(error.message)}u=sb.storage.from("imagenes").getPublicUrl(path).data.publicUrl}
 const{error}=await sb.from("posts").insert({user_id:me.id,body:body||null,image_url:u,media_type:vid?"video":"image"});b.disabled=false;b.textContent="Publicar";if(error)return alert(error.message);
 document.getElementById("pm")?.remove();alert("¡Enviada! Aparecerá cuando un administrador la apruebe.");go("feed")};
R.feed=async()=>{const rk=await RKS(),mode=window.FM||"all";let ids=null;
 if(mode==="fol"){ids=((await sb.from("follows").select("following_id").eq("follower_id",me.id)).data||[]).map(x=>x.following_id);ids.push(me.id)}
 let qy=sb.from("posts").select("*,profiles(id,username,avatar_url,points_total,rank_override),post_likes(user_id),post_comments(id)").eq("status","aprobada").order("created_at",{ascending:false}).limit(30);if(ids)qy=qy.in("user_id",ids);
 const[{data:ps},{data:mine}]=await Promise.all([qy,sb.from("posts").select("*").eq("user_id",me.id).neq("status","aprobada").order("created_at",{ascending:false}).limit(5)]);
 V(`<div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><h1>Comunidad</h1>${B("➕ Publicar","openComposer()")}</div>
 <div class=tabs><button class="${mode==="all"?"on":""}" onclick="FM='all';go('feed')">Todos</button><button class="${mode==="fol"?"on":""}" onclick="FM='fol';go('feed')">Siguiendo</button></div>
 ${(mine||[]).length?`<div class=card style="padding:10px;margin-bottom:6px"><b class=mut>⏳ Tus publicaciones en revisión</b>${mine.map(p=>`<div class=mut style="margin-top:4px">${p.status==="pendiente"?"⏳":"❌"} ${esc((p.body||(p.media_type==="video"?"(video)":"(imagen)")).slice(0,80))}</div>`).join("")}</div>`:""}
 ${(ps||[]).map(p=>postH(p,rk)).join("")||`<p class=mut>${mode==="fol"?"Aún no sigues a nadie. Búscalos en Personas.":"Todavía no hay publicaciones. ¡Sé el primero con el botón ➕!"}</p>`}`);
 const f=document.createElement("button");f.id="fab";f.className="fab";f.textContent="➕";f.title="Crear publicación";f.onclick=openComposer;document.body.appendChild(f)};
const G2=go;go=async v=>{document.getElementById("fab")?.remove();return G2(v)};
const A3=R.admin;
R.admin=async()=>{await A3();if(me.role!=="admin")return;
 const{data}=await sb.from("posts").select("*,profiles(username)").order("created_at",{ascending:false}).limit(40);
 document.getElementById("view").insertAdjacentHTML("beforeend",`<h2 style="margin-top:36px">📰 Todas las publicaciones</h2>${tbl(["Autor","Contenido","Estado","Acciones"],(data||[]).map(p=>`<tr><td>${esc(p.profiles?.username)}</td><td>${p.media_type==="video"?"🎬 ":p.image_url?"🖼️ ":""}${esc((p.body||"").slice(0,60))}</td><td>${p.status}</td><td>${B("Ver",`viewPost('${p.id}')`)} ${B("🗑 Eliminar",`del('posts','${p.id}')`,1)}</td></tr>`))}`)};
document.getElementById("gateRe").onclick=boot;
