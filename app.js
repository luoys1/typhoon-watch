"use strict";
const $ = id => document.getElementById(id);
const fmt = t => t ? new Date(t).toLocaleString("zh-CN", {timeZone:"Asia/Shanghai", hour12:false}) : "未提供";
const val = v => v == null || v === "" ? "未提供" : String(v);
let snapshot, selected, nodePoints = [];
function renderRegion() {
  $("warning-title").textContent = $("region").selectedOptions[0].textContent + " · 官方地区预警尚未接入";
  $("warning-summary").textContent = "本站当前只提供台风路径数据，无法确认当地有效预警；未接入不表示没有风险。";
  $("warning-meta").textContent = "预警状态：不可用。请通过当地气象部门核实，不按中心风力推算预警。";
  $("warning-extra").textContent = "浙江路径接口的 warnlevel 未映射为居民所在地的官方预警。本站不发布或推断停课、停航、转移等安排，请查看当地正式公告。";
}
function pointDetail(i) {
  const p = nodePoints[i]; if (!p) return;
  document.querySelectorAll(".track-buttons button").forEach((b,j) => b.setAttribute("aria-pressed", String(i === j)));
  $("point-detail").textContent = `${p.forecast ? "预报（中国）" : selected.active ? "实况记录" : "历史记录"} · ${fmt(p.time)}（北京时间） · ${p.lat}°N / ${p.lon}°E · 风力 ${val(p.power)} 级 · 风速 ${val(p.speed)} m/s。`;
}
function renderTrack() {
  const svg = $("track-svg"); svg.replaceChildren();
  $("track-buttons").replaceChildren(); $("point-detail").textContent = "暂无路径数据。";
  if (!selected) return;
  const past = selected.points;
  const future = $("forecast").checked ? selected.forecast.points.map(p => ({...p, forecast:true})) : [];
  nodePoints = [...past, ...future];
  const xs = nodePoints.map(p=>p.lon), ys = nodePoints.map(p=>p.lat);
  const minX=Math.min(...xs)-2, maxX=Math.max(...xs)+2, minY=Math.min(...ys)-2, maxY=Math.max(...ys)+2;
  const xy = p => [65+(p.lon-minX)/(maxX-minX)*700, 400-(p.lat-minY)/(maxY-minY)*340];
  const add = (tag,attrs,text) => {
    const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
    Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,String(v)));
    if (text) el.textContent=text; svg.append(el); return el;
  };
  add("title",{},"台风经纬度路径图");
  add("desc",{},"实线表示实况或历史，虚线表示中国机构预报。下方节点提供完整文字信息。");
  for(let i=0;i<=4;i++) {
    const x=65+i*175,y=400-i*85;
    add("line",{x1:x,y1:60,x2:x,y2:400,stroke:"#bdd8e4"});
    add("line",{x1:65,y1:y,x2:765,y2:y,stroke:"#bdd8e4"});
    add("text",{x,y:430,class:"svg-small","text-anchor":"middle"},(minX+(maxX-minX)*i/4).toFixed(1)+"°E");
    add("text",{x:55,y:y+5,class:"svg-small","text-anchor":"end"},(minY+(maxY-minY)*i/4).toFixed(1)+"°N");
  }
  const path = (pts,color,dash) => add("polyline",{points:pts.map(p=>xy(p).join(",")).join(" "),fill:"none",stroke:color,"stroke-width":4,...(dash?{"stroke-dasharray":"8 8"}:{})});
  path(past,"#168f94",false);
  if(future.length) path([past[past.length-1],...future],"#b5751e",true);
  nodePoints.forEach((p,i)=>{
    const [cx,cy]=xy(p);
    add("circle",{cx,cy,r:i===past.length-1?9:4,fill:p.forecast?"#fff0cd":"white",stroke:p.forecast?"#b5751e":"#087a83","stroke-width":3});
    const b=document.createElement("button");b.type="button";
    b.textContent=fmt(p.time)+(p.forecast?" · 预报":"");
    b.addEventListener("click",()=>pointDetail(i));$("track-buttons").append(b);
  });
  pointDetail(past.length-1);
}
function renderTyphoon() {
  selected = snapshot?.typhoons.find(t=>t.id===$("typhoon-select").value);
  const last=selected?.points.at(-1);
  const titles = selected ? [selected.name+" "+selected.enname, `${last.lat}°N / ${last.lon}°E`, val(last.direction), `${val(last.power)} 级`] : ["暂无可显示的台风", "—", "—", "—"];
  const notes = selected ? [`编号 ${selected.id} · ${val(last.strength)}`,`记录时间：${fmt(last.time)}`,`移动速度 ${val(last.moveSpeed)} 公里/小时`,`最大风速 ${val(last.speed)} 米/秒`] : ["未获取到活动或历史详情", "等待数据", "等待数据", "等待数据"];
  document.querySelectorAll(".stat").forEach((card,i)=>{card.querySelector("h3").textContent=titles[i];card.querySelector("p").textContent=notes[i]});
  $("overview-title").textContent=selected ? selected.active ? "台风实况记录" : "历史台风记录（已停止编号）" : "台风信息";
  $("observation-time").textContent=last ? `业务时间：${fmt(last.time)}（北京时间）` : "暂无业务时间";
  $("track-caption").textContent=selected ? `${selected.active?"实况":"历史"}轨迹 · 经纬度示意，不按等距比例绘制，不可导航` : "暂无路径 · 不代表没有天气风险";
  $("forecast-time").textContent=selected ? `预报机构：中国；起报点：${fmt(selected.forecast.issuedAt)}` : "尚无预报";
  $("record-status").textContent=selected ? !selected.active ? "正在查看历史记录，不代表当前天气。" : Date.now()-Date.parse(last.time)>24*3600e3 ? "活动标记来自源站，但最近实况已超过24小时，请核实来源。" : "中心风力不等于所在地风力；预报存在不确定性。" : "请查阅官方最新信息。";
  renderTrack();
}
function renderHealth() {
  const age = snapshot?.fetchedAt ? Date.now()-Date.parse(snapshot.fetchedAt) : Infinity;
  const stale = !snapshot || snapshot.status!=="ok" || !Number.isFinite(age) || age>45*60e3 || age < -5*60e3;
  $("data-status").textContent=stale ? "数据同步异常或快照已超过45分钟；以下如有记录为最后已知数据，请核实官方最新信息。" : snapshot.activeCount===0 ? "最近一次成功检查：源站未列出活动台风。不表示沿海地区没有其他天气风险。" : `源站列出 ${snapshot.activeCount} 个活动台风；页面显示定时快照。`;
  $("sync-time").textContent=`最近成功抓取：${fmt(snapshot?.fetchedAt)}；最近尝试：${fmt(snapshot?.attemptedAt)}（北京时间）。`;
}
async function load() {
  try {
    const response=await fetch("./data/latest.json",{cache:"no-store"});
    if(!response.ok) throw Error("HTTP "+response.status);
    const incoming=await response.json();
    if(incoming.schemaVersion!==1 || !Array.isArray(incoming.typhoons)) throw Error("Invalid snapshot");
    snapshot=incoming;
    const previous=$("typhoon-select").value; $("typhoon-select").replaceChildren();
    snapshot.typhoons.forEach(t=>{
      const option=document.createElement("option");option.value=t.id;
      option.textContent=`${t.id} ${t.name} · ${t.active?"活动台风":"历史记录，非当前"}`;
      $("typhoon-select").append(option);
    });
    if(snapshot.typhoons.some(t=>t.id===previous)) $("typhoon-select").value=previous;
    renderHealth();renderTyphoon();
  } catch(error) {
    $("data-status").textContent="无法加载台风快照。以下如有记录为最后已知数据，当前天气无法确认；未使用演示数据填充。请访问官方来源。";
    $("sync-time").textContent="加载失败，请稍后重试。";
  }
}
$("region").addEventListener("change",renderRegion);
$("typhoon-select").addEventListener("change",renderTyphoon);
$("forecast").addEventListener("change",renderTrack);
$("warning-detail").addEventListener("click",()=>{
  const open=$("warning-extra").hidden;$("warning-extra").hidden=!open;
  $("warning-detail").setAttribute("aria-expanded",String(open));
  $("warning-detail").textContent=open?"收起说明":"查看预警接入说明";
});
$("large-text").addEventListener("click",()=>$("large-text").setAttribute("aria-pressed",String(document.documentElement.classList.toggle("large"))));
renderRegion();load();
setInterval(load,5*60e3);
setInterval(()=>{if(snapshot) renderHealth()},60e3);
