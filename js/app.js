const $=s=>document.querySelector(s),sb=supabase.createClient(DP.SUPABASE_URL,DP.SUPABASE_KEY);
const esc=t=>String(t??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const IC={tiktok:'<path d="M16 3c.3 2.6 1.9 4.2 4.5 4.4v3.2c-1.6 0-3-.5-4.4-1.4v6.3c0 3.4-2.8 6-6.1 5.5C7 20.700 5 18.400 5 15.700c0-3.100 2.800-5.500 6-4.900v3.300c-1.500-.5-2.800.5-2.800 1.800 0 1.200 1 2.200 2.300 2.100 1.200-.1 2-1 2-2.300V3z"/>',youtube:'<path d="M21.600 7.200a2.500 2.500 0 0 0-1.800-1.800C18.200 5 12 5 12 5s-6.200 0-7.800.4A2.500 2.500 0 0 0 2.400 7.200C2 8.800 2 12 2 12s0 3.200.4 4.800a2.500 2.500 0 0 0 1.800 1.800C5.800 19 12 19 12 19s6.200 0 7.800-.4a2.500 2.500 0 0 0 1.800-1.800C22 15.200 22 12 22 12s0-3.200-.4-4.800zM10 15V9l5.200 3z"/>',kick:'<path d="M4 3h5v6h2l3-6h5l-4.500 8L19 21h-5l-3-6H9v6H4z"/>',twitch:'<path d="M4 3 3 7v13h5v3h3l3-3h4l5-5V3zm16 11-3 3h-5l-3 3v-3H6V5h14zm-4-6h2v5h-2zm-5 0h2v5h-2z"/>',whatsapp:'<path d="M12 2a10 10 0 0 0-8.600 15L2 22l5.200-1.400A10 10 0 1 0 12 2zm5.400 14c-.2.600-1.300 1.200-1.800 1.200-.5.100-1 .2-3.200-.7-2.700-1.100-4.400-3.800-4.600-4-.1-.2-1.100-1.500-1.100-2.800s.7-2 1-2.300c.2-.3.500-.3.700-.3h.5c.2 0 .4 0 .6.500l.8 1.900c.1.200.1.400 0 .5l-.4.600c-.1.200-.3.300-.1.600.7 1.100 1.500 1.800 2.600 2.400.3.200.5.100.7-.1l.8-1c.2-.3.400-.2.600-.1l1.800.9c.3.100.4.200.5.300.1.300.1.800-.1 1.400z"/>'};
const socials=()=>Object.keys(IC).map(k=>`<a href="${esc(DP.SOCIAL[k])}" target="_blank" rel="noopener" title="${k}"><svg viewBox="0 0 24 24">${IC[k]}</svg></a>`).join("");
$("#socialLogin").innerHTML=socials();
const msg=(t,ok)=>{$("#aMsg").textContent=t;$("#aMsg").className="msg "+(ok?"o":"e")};
let me=null,ch=null;
// ---------- AUTH ----------
$("#tLogin").onclick=()=>{$("#fLogin").classList.remove("hide");$("#fReg").classList.add("hide");$("#tLogin").classList.add("on");$("#tReg").classList.remove("on")};
$("#tReg").onclick=()=>{$("#fReg").classList.remove("hide");$("#fLogin").classList.add("hide");$("#tReg").classList.add("on");$("#tLogin").classList.remove("on")};
$("#fLogin").onsubmit=async e=>{e.preventDefault();const{error}=await sb.auth.signInWithPassword({email:$("#lEmail").value.trim(),password:$("#lPass").value});if(error)return msg(/confirm/i.test(error.message)?"Falta desactivar «Confirm email» en Supabase (Authentication › Email).":"Correo o contraseña incorrectos");boot()};
$("#fReg").onsubmit=async e=>{e.preventDefault();if($("#rPass").value!==$("#rPass2").value)return msg("Las contraseñas no coinciden");
 const{data:sd,error}=await sb.auth.signUp({email:$("#rEmail").value.trim(),password:$("#rPass").value,options:{data:{username:$("#rUser").value.trim()},emailRedirectTo:DP.SITE_URL}});
 if(error)return msg(error.message);if(sd.session)boot();else msg("¡Cuenta creada! Espera la aprobación del administrador y vuelve a entrar más tarde.",1)};
$("#forgot").onclick=async()=>{const m=$("#lEmail").value.trim();if(!m)return msg("Escribe tu correo arriba primero");const{error}=await sb.auth.resetPasswordForEmail(m,{redirectTo:DP.SITE_URL});error?msg(error.message):msg("Te enviamos el enlace de recuperación",1)};
$("#gateOut").onclick=out;async function out(){if(ch)sb.removeChannel(ch);await sb.auth.signOut();location.reload()}
sb.auth.onAuthStateChange(ev=>{if(ev==="PASSWORD_RECOVERY"){const p=prompt("Nueva contraseña (mín. 8):");if(p&&p.length>=8)sb.auth.updateUser({password:p}).then(()=>alert("Contraseña actualizada"))}});
async function boot(){
 const{data:{session}}=await sb.auth.getSession();
 ["auth","app","gate"].forEach(i=>$("#"+i).classList.add("hide"));
 if(!session){$("#auth").classList.remove("hide");return}
 const u=session.user,{data:p}=await sb.from("profiles").select("*").eq("id",u.id).single();me=p;
 const gate=(t,m)=>{$("#gate").classList.remove("hide");$("#gateT").textContent=t;$("#gateP").textContent=m};
 
 if(!p||p.blocked)return gate("Cuenta baneada","Un administrador suspendió tu cuenta. Si crees que es un error, escríbenos por WhatsApp.");
 if(!p.approved)return gate("Cuenta pendiente de aprobación","Un administrador revisará tu cuenta pronto.");
 $("#app").classList.remove("hide");buildNav();go("dash");
}
// ---------- NAV ----------
const VIEWS={dash:"🏠 Inicio",missions:"🎯 Misiones",shop:"🛒 Tienda",redeems:"📦 Canjes",rank:"🏆 Ranking",chat:"💬 Chat",notifs:"🔔 Avisos",news:"📣 Anuncios",profile:"👤 Perfil"};
function buildNav(){let h=Object.entries(VIEWS).map(([k,v])=>`<button class="nav" data-v="${k}"><span class=ic>${v.split(" ")[0]}</span><span class=lb>${v.split(" ").slice(1).join(" ")}</span></button>`).join("");
 if(me.role==="admin")h+=`<button class="nav" data-v="admin"><span class=ic>🛡️</span><span class=lb>Admin</span></button>`;
 h+=`<button class="nav x" id="lo">⏻ Salir</button><div class="social x" style="margin-top:auto;justify-content:flex-start">${socials()}</div>`;
 $("#nav").innerHTML=h;document.querySelectorAll(".nav[data-v]").forEach(b=>b.onclick=()=>go(b.dataset.v));$("#lo").onclick=out}
async function go(v){document.querySelectorAll(".nav[data-v]").forEach(b=>b.classList.toggle("on",b.dataset.v===v));if(ch){sb.removeChannel(ch);ch=null}
 const{data:p}=await sb.from("profiles").select("*").eq("id",me.id).single();me=p;if($("#chip"))$("#chip").textContent="💎 "+me.points.toLocaleString("es");$("#view").innerHTML="<p class=mut>Cargando…</p>";await R[v]()}
const V=h=>$("#view").innerHTML=h,fd=d=>new Date(d).toLocaleString("es");
const tbl=(h,rows)=>`<table><tr>${h.map(x=>`<th>${x}</th>`).join("")}</tr>${rows.join("")||`<tr><td colspan=${h.length} class=mut>Sin datos</td></tr>`}</table>`;
async function rpc(fn,args){const{data,error}=await sb.rpc(fn,args);if(error){alert(error.message);return null}return data??true}
async function rankInfo(pts){const{data}=await sb.from("ranks").select("*").order("sort_order");const cur=[...data].reverse().find(r=>pts>=r.min_points)||data[0],nx=data.find(r=>r.min_points>pts);return{cur,nx,pct:nx?Math.min(100,(pts-cur.min_points)/(nx.min_points-cur.min_points)*100):100}}
const R={
async dash(){const ri=await rankInfo(me.points_total);const[{data:mv},{data:an},{data:ms}]=await Promise.all([sb.from("point_movements").select("*").eq("user_id",me.id).order("created_at",{ascending:false}).limit(5),sb.from("announcements").select("*").order("created_at",{ascending:false}).limit(3),sb.from("missions").select("*").eq("active",true).limit(3)]);
 V(`<h1>Bienvenido, ${esc(me.username)} 👋</h1><p class=mut>Código DECK: <b>${esc(me.deck_code)}</b></p><div class=grid>
 <div class=card><div class=mut>Puntos disponibles</div><div class=big>${me.points}</div></div><div class=card><div class=mut>Puntos acumulados</div><div class=big>${me.points_total}</div></div>
 <div class=card><div class=mut>Rango</div><div class=big style="font-size:1.4rem">${esc(ri.cur.name)}</div><div class=bar><i style="width:${ri.pct}%"></i></div><div class=mut>${ri.nx?`Faltan ${ri.nx.min_points-me.points_total} pts para ${esc(ri.nx.name)}`:"¡Rango máximo!"}</div></div></div>
 <h3>Anuncios</h3><div class=grid>${(an||[]).map(a=>`<div class=card><b>${esc(a.title)}</b><p class=mut>${esc(a.body)}</p></div>`).join("")||"<p class=mut>Sin anuncios</p>"}</div>
 <h3>Misiones disponibles</h3><div class=grid>${(ms||[]).map(m=>`<div class=card><b>${esc(m.title)}</b><p class=mut>+${m.reward} pts</p></div>`).join("")}</div>
 <h3>Últimos movimientos</h3>${tbl(["Fecha","Puntos","Motivo"],(mv||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${x.amount>0?"+":""}${x.amount}</td><td>${esc(x.reason)}</td></tr>`))}`)},
async missions(){const{data}=await sb.from("missions").select("*").eq("active",true).order("created_at",{ascending:false});
 V(`<h1>Misiones</h1><div class=grid>${(data||[]).map(m=>`<div class=card><span class=pill>${esc(m.kind)}</span><h3>${esc(m.title)}</h3><p class=mut>${esc(m.description)}</p><p>${esc(m.instructions||"")}</p><div class=big style="font-size:1.4rem">+${m.reward} pts</div><button class="btn sm" onclick="submitM('${m.id}')">Participar</button></div>`).join("")||"<p class=mut>No hay misiones</p>"}</div>`)},
async shop(){const{data}=await sb.from("rewards").select("*").eq("active",true).order("category");
 V(`<h1>Tienda</h1><p class=mut>Tienes <b>${me.points}</b> puntos</p><div class=grid>${(data||[]).map(r=>`<div class=card><img src="${esc(r.image_url||"assets/logo-provisional.svg")}" alt=""><span class=pill>${esc(r.category)}</span><h3>${esc(r.name)}</h3><p class=mut>${esc(r.description)}</p><div class=big style="font-size:1.4rem">${r.price} pts</div><p class=mut>${r.stock>0?"Stock: "+r.stock:"Agotado"}</p>${r.stock>0?`<button class="btn sm" onclick="redeem('${r.id}')">Canjear</button>`:""}</div>`).join("")}</div>`)},
async redeems(){const{data}=await sb.from("redemptions").select("*,rewards(name)").eq("user_id",me.id).order("created_at",{ascending:false});
 V(`<h1>Mis canjes</h1>${tbl(["Fecha","Premio","Puntos","Estado"],(data||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${esc(x.rewards?.name)}</td><td>${x.cost}</td><td><span class=pill>${x.status}</span></td></tr>`))}`)},
async rank(){const{data}=await sb.from("public_ranking").select("*").limit(100);
 V(`<h1>Ranking</h1>${tbl(["#","Usuario","Puntos acumulados"],(data||[]).map((x,i)=>`<tr><td>${i+1}</td><td>${esc(x.username)}</td><td>${x.points_total}</td></tr>`))}`)},
async chat(){const{data}=await sb.from("chat_messages").select("*,profiles(username)").order("created_at",{ascending:false}).limit(60);
 V(`<h1>Chat comunitario</h1><div class="card"><div class=chat id=cl></div><form id=cf style="display:flex;gap:8px"><input id=ci placeholder="Escribe un mensaje…" maxlength=500 required><button class="btn sm">Enviar</button></form></div>`);
 const add=m=>{const d=document.createElement("div");d.className="m";d.innerHTML=`<b>${esc(m.profiles?.username||m.username||"")}</b> <span class=mut>${fd(m.created_at)}</span><br>${esc(m.body)}${(m.user_id===me.id||me.role==="admin")?` <a href=# data-id="${m.id}" style="color:var(--bad)">🗑</a>`:""}`;d.id="m"+m.id;$("#cl").appendChild(d);$("#cl").scrollTop=1e9;const a=d.querySelector("a");if(a)a.onclick=async e=>{e.preventDefault();await sb.from("chat_messages").delete().eq("id",m.id)}};
 (data||[]).reverse().forEach(add);
 ch=sb.channel("chat").on("postgres_changes",{event:"INSERT",schema:"public",table:"chat_messages"},async p=>{const{data:u}=await sb.from("profiles").select("username").eq("id",p.new.user_id).single();add({...p.new,profiles:u})}).on("postgres_changes",{event:"DELETE",schema:"public",table:"chat_messages"},p=>{$("#m"+p.old.id)?.remove()}).subscribe();
 $("#cf").onsubmit=async e=>{e.preventDefault();const b=$("#ci").value.trim();if(!b)return;$("#ci").value="";const{error}=await sb.from("chat_messages").insert({user_id:me.id,body:b});if(error)alert(error.message)}},
async notifs(){const{data}=await sb.from("notifications").select("*").eq("user_id",me.id).order("created_at",{ascending:false}).limit(50);
 V(`<h1>Notificaciones</h1><button class="btn sm" onclick="readAll()">Marcar todas como leídas</button><div class=grid>${(data||[]).map(n=>`<div class=card style="${n.read?"opacity:.6":""}"><b>${esc(n.title)}</b><p class=mut>${esc(n.body)}</p><small class=mut>${fd(n.created_at)}</small></div>`).join("")}</div>`)},
async news(){const{data}=await sb.from("announcements").select("*").order("created_at",{ascending:false});
 V(`<h1>Anuncios oficiales</h1><div class=grid>${(data||[]).map(a=>`<div class=card>${a.image_url?`<img src="${esc(a.image_url)}">`:""}<b>${esc(a.title)}</b><p class=mut>${esc(a.body)}</p><small class=mut>${fd(a.created_at)}</small></div>`).join("")}</div>`)},
async profile(){const ri=await rankInfo(me.points_total);const[{data:b},{data:ub},{data:mv}]=await Promise.all([sb.from("badges").select("*"),sb.from("user_badges").select("badge_id").eq("user_id",me.id),sb.from("point_movements").select("*").eq("user_id",me.id).order("created_at",{ascending:false}).limit(20)]);const has=new Set((ub||[]).map(x=>x.badge_id));
 V(`<h1>${esc(me.username)}</h1><p class=mut>DECK: ${esc(me.deck_code)} · Registro: ${fd(me.created_at)} · Rango: <b>${esc(ri.cur.name)}</b></p><div class=bar><i style="width:${ri.pct}%"></i></div>
 <div class=card style="max-width:420px"><h3>Datos personales</h3><input id=pu value="${esc(me.username)}"><input id=pa placeholder="URL de avatar (opcional)" value="${esc(me.avatar_url||"")}"><button class="btn sm" onclick="saveP()">Guardar</button><h3 style="margin-top:14px">Cambiar contraseña</h3><input id=np type=password placeholder="Nueva contraseña"><button class="btn sm" onclick="chgP()">Cambiar</button></div>
 <h3>Insignias</h3><div class=grid>${(b||[]).map(x=>`<div class=card style="${has.has(x.id)?"":"opacity:.35;filter:grayscale(1)"}"><b>${esc(x.name)}</b><p class=mut>${esc(x.description)}</p></div>`).join("")}</div>
 <h3>Historial de puntos</h3>${tbl(["Fecha","Puntos","Motivo"],(mv||[]).map(x=>`<tr><td>${fd(x.created_at)}</td><td>${x.amount}</td><td>${esc(x.reason)}</td></tr>`))}`)},
async admin(){if(me.role!=="admin")return V("Sin permiso");
 const[{data:us},{data:rd},{data:sub},{data:st}]=await Promise.all([sb.from("profiles").select("*").order("created_at",{ascending:false}),sb.from("redemptions").select("*,rewards(name),profiles(username)").neq("status","Entregado").neq("status","Rechazado").order("created_at"),sb.from("submissions").select("*,missions(title,reward),profiles(username)").eq("status","pendiente"),sb.rpc("admin_stats")]);
 const S=st||{};V(`<h1>Panel administrativo</h1><div class=grid>${Object.entries(S).map(([k,v])=>`<div class=card><div class=mut>${k}</div><div class=big>${v}</div></div>`).join("")}</div>
 <h3>Usuarios</h3>${tbl(["Usuario","Estado","Puntos","Acciones"],(us||[]).map(u=>`<tr><td>${esc(u.username)}<br><small class=mut>${esc(u.deck_code)}</small></td><td>${u.approved?"✅":"⏳"} ${u.blocked?"🚫":""}</td><td>${u.points}</td><td>${u.approved?"":`<button class="btn sm" onclick="adm('admin_approve_user',{p_user:'${u.id}'})">Aprobar</button> `}<button class="btn sm" onclick="pts('${u.id}')">± Puntos</button> <button class="btn sm red" onclick="adm('admin_set_blocked',{p_user:'${u.id}',p_blocked:${!u.blocked}})">${u.blocked?"Quitar ban":"🚫 Banear"}</button></td></tr>`))}
 <h3>Canjes activos</h3>${tbl(["Usuario","Premio","Estado","Cambiar"],(rd||[]).map(r=>`<tr><td>${esc(r.profiles?.username)}</td><td>${esc(r.rewards?.name)}</td><td>${r.status}</td><td>${["Preparando","Listo","Entregado","Rechazado"].map(s=>`<button class="btn sm ${s==="Rechazado"?"red":""}" onclick="adm('admin_set_redemption',{p_id:'${r.id}',p_status:'${s}'})">${s}</button>`).join(" ")}</td></tr>`))}
 <h3>Participaciones pendientes</h3>${tbl(["Usuario","Misión","Evidencia","Acción"],(sub||[]).map(s=>`<tr><td>${esc(s.profiles?.username)}</td><td>${esc(s.missions?.title)} (+${s.missions?.reward})</td><td>${esc(s.answer)} ${esc(s.link||"")}</td><td><button class="btn sm" onclick="adm('admin_review_submission',{p_id:'${s.id}',p_approve:true})">Aprobar</button> <button class="btn sm red" onclick="adm('admin_review_submission',{p_id:'${s.id}',p_approve:false})">Rechazar</button></td></tr>`))}
 <h3>Crear premio</h3><div class=card style="max-width:420px"><input id=rn placeholder=Nombre><input id=rd2 placeholder=Descripción><input id=rc placeholder=Categoría><input id=rp type=number placeholder="Precio en puntos"><input id=rs type=number placeholder=Stock><input id=ri placeholder="Imagen (ej: images/premios/x.png)"><button class="btn sm" onclick="newR()">Crear</button></div>
 <h3>Crear misión</h3><div class=card style="max-width:420px"><input id=mt placeholder=Título><input id=md placeholder=Descripción><input id=mi placeholder=Instrucciones><input id=mr type=number placeholder=Recompensa><select id=mk><option>diaria</option><option>especial</option><option>evento</option><option>reto</option></select><button class="btn sm" onclick="newM()">Crear</button></div>
 <h3>Publicar anuncio</h3><div class=card style="max-width:420px"><input id=at placeholder=Título><textarea id=ab placeholder=Texto></textarea><button class="btn sm" onclick="newA()">Publicar</button></div>`)}
};
// ---------- ACCIONES ----------
window.redeem=async id=>{if(!confirm("¿Canjear este premio?"))return;if(await rpc("redeem_reward",{p_reward:id}))go("redeems")};
window.submitM=async id=>{const a=prompt("Tu respuesta / descripción:");if(!a)return;const l=prompt("Enlace de evidencia (opcional):")||null;if(await rpc("submit_mission",{p_mission:id,p_answer:a,p_link:l}))alert("Participación enviada")};
window.readAll=async()=>{await sb.from("notifications").update({read:true}).eq("user_id",me.id);go("notifs")};
window.saveP=async()=>{const{error}=await sb.from("profiles").update({username:$("#pu").value,avatar_url:$("#pa").value||null}).eq("id",me.id);error?alert(error.message):go("profile")};
window.chgP=async()=>{const{error}=await sb.auth.updateUser({password:$("#np").value});alert(error?error.message:"Contraseña cambiada")};
window.adm=async(f,a)=>{if(await rpc(f,a))go("admin")};
window.pts=async id=>{const n=parseInt(prompt("Cantidad (negativa para quitar):"));if(!n)return;const r=prompt("Motivo:");if(!r)return;adm("admin_adjust_points",{p_user:id,p_amount:n,p_reason:r})};
window.newR=async()=>{const{error}=await sb.from("rewards").insert({name:$("#rn").value,description:$("#rd2").value,category:$("#rc").value||"General",price:+$("#rp").value,stock:+$("#rs").value,image_url:$("#ri").value||null});error?alert(error.message):go("admin")};
window.newM=async()=>{const{error}=await sb.from("missions").insert({title:$("#mt").value,description:$("#md").value,instructions:$("#mi").value,reward:+$("#mr").value,kind:$("#mk").value});error?alert(error.message):go("admin")};
window.newA=async()=>{const{error}=await sb.from("announcements").insert({title:$("#at").value,body:$("#ab").value});error?alert(error.message):go("admin")};
// ---------- BOT ----------
const bb=$("#botBody");function botHome(q=""){const l=FAQ.filter(f=>f[0].toLowerCase().includes(q.toLowerCase())||f[1].toLowerCase().includes(q.toLowerCase()));bb.innerHTML=`<div class=a>¡Hola! Soy el asistente de DECK POINT. Elige una pregunta o escribe tu duda 👇</div>`+(l.length?l:FAQ).map((f,i)=>`<button class=q data-i="${FAQ.indexOf(f)}">${esc(f[0])}</button>`).join("");bb.querySelectorAll(".q").forEach(b=>b.onclick=()=>{const f=FAQ[b.dataset.i];bb.innerHTML=`<div class=a><b>${esc(f[0])}</b><br>${esc(f[1])}</div><button class=q id=back>⬅ Más preguntas</button><a class=q style="text-decoration:none;display:block" href="${esc(DP.SOCIAL.whatsapp)}" target=_blank>💬 Hablar por WhatsApp</a>`;$("#back").onclick=()=>botHome()})}
$("#botBtn").onclick=()=>{$("#bot").classList.toggle("hide");botHome()};$("#botX").onclick=()=>$("#bot").classList.add("hide");$("#botIn").oninput=e=>botHome(e.target.value);
boot();
