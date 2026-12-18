// Ampliación: perfil personalizado, capturas, gestión completa del admin.
const pick=()=>new Promise(r=>{const i=document.createElement("input");i.type="file";i.accept="image/*";i.onchange=()=>r(i.files[0]||null);i.click()});
const safeN=n=>n.replace(/[^\w.]/g,"_");
async function upImg(folder){const f=await pick();if(!f)return null;if(f.size>5e6){alert("Máximo 5 MB");return null}
 const p=`${folder}/${Date.now()}-${safeN(f.name)}`,{error}=await sb.storage.from("imagenes").upload(p,f);if(error){alert(error.message);return null}
 return sb.storage.from("imagenes").getPublicUrl(p).data.publicUrl}
const upd=async(t,id,o)=>{const{error}=await sb.from(t).update(o).eq("id",id);error?alert(error.message):go("admin")};
window.imgSet=async(t,id)=>{const u=await upImg(t);if(u)upd(t,id,{image_url:u})};
window.del=async(t,id)=>{if(!confirm("¿Eliminar definitivamente?"))return;const{error}=await sb.from(t).delete().eq("id",id);error?alert(error.message+"\nSi tiene historial, mejor desactívalo."):go("admin")};
const B=(l,f,red)=>`<button class="btn sm${red?" red":""}" onclick="${f}">${l}</button>`;
const url=u=>/^https?:\/\//i.test(u||"")?esc(u):"";
// ---- Misión con captura ----
window.submitM=async id=>{const{data:m}=await sb.from("missions").select("*").eq("id",id).single();
 const d=document.createElement("div");d.style="position:fixed;inset:0;background:#000b;z-index:99;display:grid;place-items:center;padding:16px";
 d.innerHTML=`<div class=card style="width:min(440px,100%);background:#0a1126"><h3>${esc(m.title)}</h3><p class=mut>${esc(m.instructions||"")}</p><textarea id=sa rows=3 placeholder="Tu respuesta / descripción"></textarea><input id=sl placeholder="Enlace de evidencia (opcional)"><label class=mut>📸 Captura ${m.requires_image?"(obligatoria)":"(opcional)"}</label><input id=sf type=file accept="image/*"><div class="msg e" id=sm></div><button class=btn id=ss>Enviar</button><button class=link id=sc>Cancelar</button></div>`;
 document.body.appendChild(d);$("#sc").onclick=()=>d.remove();
 $("#ss").onclick=async()=>{const f=$("#sf").files[0],e=$("#sm");if(m.requires_image&&!f)return e.textContent="Debes subir una captura";if(f&&f.size>5e6)return e.textContent="Máximo 5 MB";
  $("#ss").disabled=true;let path=null;
  if(f){path=`${me.id}/${Date.now()}-${safeN(f.name)}`;const{error}=await sb.storage.from("evidencias").upload(path,f);if(error){e.textContent=error.message;$("#ss").disabled=false;return}}
  const r=await rpc("submit_mission",{p_mission:id,p_answer:$("#sa").value||"(sin texto)",p_link:$("#sl").value||null,p_image:path});
  $("#ss").disabled=false;if(r){d.remove();alert("¡Enviado! Un administrador lo revisará.");go(window.CV||"missions")}}};
// ---- Ranking con país ----
R.rank=async()=>{const{data}=await sb.from("public_ranking").select("*").limit(100);
 V(`<h1>Ranking</h1>${tbl(["#","Usuario","País","Puntos acumulados"],(data||[]).map((x,i)=>`<tr><td>${i<3?["🥇","🥈","🥉"][i]:i+1}</td><td>${esc(x.username)}</td><td>${esc(x.country||"—")}</td><td>${x.points_total}</td></tr>`))}`)};
// ---- Perfil personalizado ----
R.profile=async()=>{const ri=await rankInfo(me.points_total);
 const[{data:b},{data:ub},{data:mv}]=await Promise.all([sb.from("badges").select("*"),sb.from("user_badges").select("badge_id").eq("user_id",me.id),sb.from("point_movements").select("*").eq("user_id",me.id).order("created_at",{ascending:false}).limit(20)]);
 const has=new Set((ub||[]).map(x=>x.badge_id)),f=(id,ph,v,ml)=>`<input id=${id} placeholder="${ph}" value="${esc(v||"")}" maxlength=${ml||60}>`;
 const so=[["tiktok","TikTok"],["youtube","YouTube"],["kick","Kick"],["twitch","Twitch"]].filter(s=>me["social_"+s[0]]).map(s=>`<span class=pill>${s[1]}: ${esc(me["social_"+s[0]])}</span>`).join(" ");
 V(`<div class=card style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><img src="${esc(me.avatar_url||"assets/logo-provisional.svg")}" style="width:100px;height:100px;border-radius:50%;object-fit:cover;border:2px solid var(--cyan);margin:0">
 <div><h1>${esc(me.username)}</h1><p class=mut>📍 ${esc([me.city,me.country].filter(Boolean).join(", ")||"Sin ubicación")} · 🚗 ${esc(me.favorite_car||"—")}</p><p class=mut>DECK: ${esc(me.deck_code)} · Desde ${fd(me.created_at)}</p><p>${esc(me.bio||"")}</p><p>${so}</p></div></div>
 <div class=grid><div class=card><div class=mut>Disponibles</div><div class=big>${me.points}</div></div><div class=card><div class=mut>Acumulados</div><div class=big>${me.points_total}</div></div>
 <div class=card><div class=mut>Rango</div><div class=big style="font-size:1.4rem">${esc(ri.cur.name)}</div><div class=bar><i style="width:${ri.pct}%"></i></div><div class=mut>${ri.nx?`Faltan ${ri.nx.min_points-me.points_total} pts para ${esc(ri.nx.name)}`:"¡Rango máximo!"}</div></div></div>
 <div class=card style="max-width:460px"><h3>Personaliza tu perfil</h3>${f("pu","Nombre de usuario",me.username,24)}
 <input id=pc list=cl2 placeholder="País" value="${esc(me.country||"")}"><datalist id=cl2>${["Honduras","México","Guatemala","El Salvador","Nicaragua","Costa Rica","Panamá","Colombia","Venezuela","Perú","Ecuador","Chile","Argentina","Brasil","España","Estados Unidos","Otro"].map(c=>`<option>${c}</option>`).join("")}</datalist>
 ${f("pci","Ciudad",me.city)}${f("pcar","Auto favorito",me.favorite_car)}<textarea id=pb rows=3 maxlength=200 placeholder="Sobre mí (máx. 200)">${esc(me.bio||"")}</textarea>
 ${f("pst","TikTok (@usuario)",me.social_tiktok)}${f("psy","YouTube (canal)",me.social_youtube)}${f("psk","Kick (usuario)",me.social_kick)}${f("pstw","Twitch (usuario)",me.social_twitch)}
 <button class="btn sm" onclick="saveP()">Guardar</button> <button class="btn sm" onclick="setAv()">📷 Cambiar avatar</button>
 <h3 style="margin-top:14px">Cambiar contraseña</h3><input id=np type=password placeholder="Nueva contraseña"><button class="btn sm" onclick="chgP()">Cambiar</button></div>
 <h3>Insignias</h3><div class=grid>${(b||[]).map(x=>`<div class=card style="${has.has(x.id)?"":"opacity:.35;filter:grayscale(1)"}">${x.image_url?`<img src="${esc(x.image_url)}">`:""}<b>${has.has(x.id)?"🏅":"🔒"} ${esc(x.name)}</b><p class=mut>${esc(x.description)}</p></div>`).join("")}</div>
 <h3>Historial de puntos</h3>${tbl(["Fecha","Puntos","Motivo"],(mv||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${x.amount}</td><td>${esc(x.reason)}</td></tr>`))}`)};
window.saveP=async()=>{const{error}=await sb.from("profiles").update({username:$("#pu").value.trim(),country:$("#pc").value,city:$("#pci").value,favorite_car:$("#pcar").value,bio:$("#pb").value.slice(0,200),social_tiktok:$("#pst").value,social_youtube:$("#psy").value,social_kick:$("#psk").value,social_twitch:$("#pstw").value}).eq("id",me.id);error?alert(error.message):go("profile")};
window.setAv=async()=>{const u=await upImg("avatars/"+me.id);if(!u)return;const{error}=await sb.from("profiles").update({avatar_url:u}).eq("id",me.id);error?alert(error.message):go("profile")};
// ---- Admin ampliado ----
const A0=R.admin;
R.admin=async()=>{await A0();if(me.role!=="admin")return;
 document.querySelectorAll("#view h3").forEach(h=>{if(h.textContent==="Participaciones pendientes"){h.nextElementSibling.remove();h.remove()}});
 const[rk,bg,rw,ms,sb2,us]=await Promise.all([sb.from("ranks").select("*").order("min_points"),sb.from("badges").select("*").order("id"),sb.from("rewards").select("*").order("category").order("price"),sb.from("missions").select("*").order("created_at",{ascending:false}),sb.from("submissions").select("*,missions(title,reward),profiles(username)").eq("status","pendiente").order("created_at"),sb.from("profiles").select("id,username").order("username")]);
 const sub=sb2.data||[];await Promise.all(sub.map(async s=>{if(s.image_url){const{data}=await sb.storage.from("evidencias").createSignedUrl(s.image_url,3600);s.u=data?.signedUrl}}));
 const im=u=>u?`<img src="${esc(u)}" style="width:36px;height:36px;object-fit:cover;border-radius:6px">`:"—";
 const H=(t,h)=>`<h2 style="margin-top:36px">${t}</h2>${h}`;
 $("#view").insertAdjacentHTML("beforeend",
 H("📸 Evidencias pendientes",`<div class=grid>${sub.map(s=>`<div class=card><b>${esc(s.profiles?.username)}</b><div class=mut>${esc(s.missions?.title)} · +${s.missions?.reward} pts</div>${s.u?`<a href="${s.u}" target=_blank><img src="${s.u}"></a>`:"<p class=mut>Sin captura</p>"}<p>${esc(s.answer)}</p>${url(s.link)?`<a class=mut href="${url(s.link)}" target=_blank rel=noopener>🔗 Enlace</a>`:""}<div style="display:flex;gap:6px;margin-top:8px">${B("Aprobar",`adm('admin_review_submission',{p_id:'${s.id}',p_approve:true})`)}${B("Rechazar",`adm('admin_review_submission',{p_id:'${s.id}',p_approve:false})`,1)}</div></div>`).join("")||"<p class=mut>Nada pendiente 🎉</p>"}</div>`)+
 H("🏅 Rangos",tbl(["Nombre","Desde (pts)","Imagen","Acciones"],(rk.data||[]).map(r=>`<tr><td>${esc(r.name)}</td><td>${r.min_points}</td><td>${im(r.image_url)}</td><td>${B("Editar",`rkEdit('${r.id}')`)} ${B("Imagen",`imgSet('ranks','${r.id}')`)} ${B("Eliminar",`del('ranks','${r.id}')`,1)}</td></tr>`))+`<p>${B("+ Nuevo rango","rkNew()")}</p>`)+
 H("🎖️ Logros e insignias",tbl(["Nombre","Condición","Imagen","Acciones"],(bg.data||[]).map(r=>`<tr><td>${esc(r.name)}<br><small class=mut>${esc(r.description)}</small></td><td>${esc(r.kind)} ${r.kind==="manual"||r.kind==="registro"?"":"≥ "+r.threshold}</td><td>${im(r.image_url)}</td><td>${B("Editar",`bgEdit('${r.id}')`)} ${B("Imagen",`imgSet('badges','${r.id}')`)} ${B("Eliminar",`del('badges','${r.id}')`,1)}</td></tr>`))+`<p>${B("+ Nueva insignia","bgNew()")}</p><div class=card style="max-width:460px"><b>Otorgar insignia a mano</b><select id=awu>${(us.data||[]).map(u=>`<option value="${u.id}">${esc(u.username)}</option>`).join("")}</select><select id=awb>${(bg.data||[]).map(x=>`<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>${B("Otorgar","award()")}</div>`)+
 H("🛒 Premios de la tienda",tbl(["Premio","Categoría","Precio","Stock","Estado","Acciones"],(rw.data||[]).map(r=>`<tr><td>${im(r.image_url)} ${esc(r.name)}</td><td>${esc(r.category)}</td><td>${r.price}</td><td>${r.stock}</td><td>${r.active?"✅":"⛔"}</td><td>${B("Editar",`rwEdit('${r.id}')`)} ${B("Imagen",`imgSet('rewards','${r.id}')`)} ${B(r.active?"Ocultar":"Activar",`upd('rewards','${r.id}',{active:${!r.active}})`)} ${B("Eliminar",`del('rewards','${r.id}')`,1)}</td></tr>`)))+
 H("🎯 Misiones",tbl(["Misión","Tipo","Pts","Captura","Estado","Acciones"],(ms.data||[]).map(r=>`<tr><td>${esc(r.title)}</td><td>${esc(r.kind)}</td><td>${r.reward}</td><td>${r.requires_image?"📸":"—"}</td><td>${r.active?"✅":"⛔"}</td><td>${B("Editar",`msEdit('${r.id}')`)} ${B("Captura "+(r.requires_image?"off":"on"),`upd('missions','${r.id}',{requires_image:${!r.requires_image}})`)} ${B(r.active?"Ocultar":"Activar",`upd('missions','${r.id}',{active:${!r.active}})`)} ${B("Eliminar",`del('missions','${r.id}')`,1)}</td></tr>`))))};
const ask=(t,v)=>prompt(t,v??"");
window.rkNew=async()=>{const n=ask("Nombre del rango:");if(!n)return;const p=parseInt(ask("Puntos mínimos:"));if(isNaN(p))return;const{error}=await sb.from("ranks").insert({name:n,min_points:p,sort_order:p});error?alert(error.message):go("admin")};
window.rkEdit=async id=>{const{data:r}=await sb.from("ranks").select("*").eq("id",id).single();const n=ask("Nombre:",r.name),p=parseInt(ask("Puntos mínimos:",r.min_points));if(n&&!isNaN(p))upd("ranks",id,{name:n,min_points:p,sort_order:p})};
window.bgNew=async()=>{const n=ask("Nombre:");if(!n)return;const d=ask("Descripción:"),k=ask("Condición: registro / puntos / misiones / canjes / manual","puntos"),t=parseInt(ask("Cantidad requerida (0 si es manual):","0"))||0;const{error}=await sb.from("badges").insert({name:n,description:d,kind:k,threshold:t});error?alert(error.message):go("admin")};
window.bgEdit=async id=>{const{data:r}=await sb.from("badges").select("*").eq("id",id).single();const n=ask("Nombre:",r.name);if(!n)return;upd("badges",id,{name:n,description:ask("Descripción:",r.description),kind:ask("Condición: registro / puntos / misiones / canjes / manual",r.kind),threshold:parseInt(ask("Cantidad requerida:",r.threshold))||0})};
window.award=()=>adm("admin_award_badge",{p_user:$("#awu").value,p_badge:parseInt($("#awb").value)});
window.rwEdit=async id=>{const{data:r}=await sb.from("rewards").select("*").eq("id",id).single();const n=ask("Nombre:",r.name);if(!n)return;upd("rewards",id,{name:n,description:ask("Descripción:",r.description),category:ask("Categoría:",r.category),price:parseInt(ask("Precio en puntos:",r.price))||r.price,stock:parseInt(ask("Stock:",r.stock))||0})};
window.msEdit=async id=>{const{data:r}=await sb.from("missions").select("*").eq("id",id).single();const n=ask("Título:",r.title);if(!n)return;upd("missions",id,{title:n,description:ask("Descripción:",r.description),instructions:ask("Instrucciones:",r.instructions),reward:parseInt(ask("Recompensa (pts):",r.reward))||r.reward})};
// ---- Admin: buscador, roles, notificaciones, anuncios y moderación de chat ----
const A1=R.admin;
R.admin=async()=>{await A1();if(me.role!=="admin")return;
 const[an,cm,us]=await Promise.all([sb.from("announcements").select("*").order("created_at",{ascending:false}),sb.from("chat_messages").select("id,body,created_at,profiles(username)").order("created_at",{ascending:false}).limit(30),sb.from("profiles").select("id,username,role").order("username")]);
 const h=[...document.querySelectorAll("#view h3")].find(x=>x.textContent==="Usuarios");
 if(h){h.insertAdjacentHTML("afterend",'<input id=us placeholder="🔍 Buscar usuario o código DECK…">');
  $("#us").oninput=e=>{const q=e.target.value.toLowerCase();h.nextElementSibling.nextElementSibling.querySelectorAll("tr").forEach((r,i)=>{if(i)r.style.display=r.textContent.toLowerCase().includes(q)?"":"none"})}}
 const opts=(us.data||[]).map(u=>`<option value="${u.id}">${esc(u.username)}${u.role==="admin"?" (admin)":""}</option>`).join("");
 const H=(t,x)=>`<h2 style="margin-top:36px">${t}</h2>${x}`;
 $("#view").insertAdjacentHTML("beforeend",
 H("👑 Administradores",`<div class=card style="max-width:460px"><select id=ru>${opts}</select>${B("Hacer admin","setRole('admin')")} ${B("Quitar admin","setRole('user')",1)}</div>`)+
 H("🔔 Enviar notificación",`<div class=card style="max-width:460px"><select id=nu><option value="all">Todos los usuarios aprobados</option>${opts}</select><input id=nt placeholder="Título" maxlength=80><textarea id=nb rows=2 placeholder="Mensaje" maxlength=300></textarea>${B("Enviar","sendN()")}</div>`)+
 H("📣 Anuncios publicados",tbl(["Título","Fecha","Acciones"],(an.data||[]).map(a=>`<tr><td>${esc(a.title)}</td><td>${fd(a.created_at)}</td><td>${B("Editar",`anEdit('${a.id}')`)} ${B("Imagen",`imgSet('announcements','${a.id}')`)} ${B("Eliminar",`del('announcements','${a.id}')`,1)}</td></tr>`)))+
 H("💬 Moderar chat (últimos 30)",tbl(["Usuario","Mensaje","Fecha",""],(cm.data||[]).map(m=>`<tr><td>${esc(m.profiles?.username)}</td><td>${esc(m.body)}</td><td>${fd(m.created_at)}</td><td>${B("Eliminar",`del('chat_messages','${m.id}')`,1)}</td></tr>`))))};
window.setRole=r=>adm("admin_set_role",{p_user:$("#ru").value,p_role:r});
window.sendN=async()=>{const t=$("#nt").value.trim(),b=$("#nb").value.trim();if(!t)return alert("Escribe un título");
 const ids=$("#nu").value==="all"?((await sb.from("profiles").select("id").eq("approved",true)).data||[]).map(x=>x.id):[$("#nu").value];
 const{error}=await sb.from("notifications").insert(ids.map(id=>({user_id:id,title:t,body:b})));error?alert(error.message):(alert("Enviada a "+ids.length+" usuario(s)"),go("admin"))};
window.anEdit=async id=>{const{data:a}=await sb.from("announcements").select("*").eq("id",id).single();const t=ask("Título:",a.title);if(!t)return;upd("announcements",id,{title:t,body:ask("Texto:",a.body)})};

$("#lo2").onclick=out;
