"use strict";
// Fictional fixtures only. No requests to real weather services.
const regions = {
  ningbo: {name: "宁波市", level: "橙色", color: "#9e4d13", bg: "#fff4e9", time: "13:30", summary: "演示场景：宁波地区显示橙色预警样式。此信息不是气象部门发布的公告。"},
  wenzhou: {name: "温州市", level: "红色", color: "#a52d3b", bg: "#fff0f1", time: "13:45", summary: "演示场景：温州地区显示红色预警样式。此信息不代表当地真实风险或应急安排。"},
  xiamen: {name: "厦门市", level: "黄色", color: "#775c09", bg: "#fff9e6", time: "12:50", summary: "演示场景：厦门地区显示黄色预警样式。请通过当地官方渠道查询真实预警。"},
  shenzhen: {name: "深圳市", level: "蓝色", color: "#245a9d", bg: "#edf5ff", time: "12:00", summary: "演示场景：深圳地区显示蓝色预警样式。此示例不表示当地正在受台风影响。"},
  other: {name: "其他地区", level: null, color: "#526879", bg: "#edf2f5", summary: "该地区暂未接入演示样例。未接入不表示没有预警或没有风险。"}
};
const points = [
  {label:"18日02时", type:"模拟历史", lat:"21.4°N", lon:"130.8°E", wind:10},
  {label:"18日08时", type:"模拟历史", lat:"22.7°N", lon:"128.4°E", wind:11},
  {label:"18日14时", type:"当前模拟位置", lat:"24.0°N", lon:"126.0°E", wind:12},
  {label:"19日02时", type:"模拟预报 +12h", lat:"25.8°N", lon:"123.6°E", wind:12},
  {label:"19日14时", type:"模拟预报 +24h", lat:"27.2°N", lon:"121.4°E", wind:11}
];
const $ = id => document.getElementById(id);
function renderRegion() {
  const r = regions[$("region").value];
  $("warnings").style.setProperty("--tone", r.color);
  $("warnings").style.background = r.bg;
  $("warning-title").textContent = r.level ? `${r.name} · 台风${r.level}预警（演示）` : `${r.name} · 暂未接入演示`;
  $("warning-summary").textContent = r.summary;
  $("warning-meta").textContent = r.level ? `发布主体：虚构演示机构 ｜ 样例时间：2026-08-18 ${r.time}（北京时间）` : "数据状态：未覆盖 ｜ 本站未连接真实预警服务";
  $("warning-extra").textContent = r.level ? `适用区域：${r.name}（模拟）。样例状态：模拟有效；有效期：样例未提供。来源：项目内置虚构数据。此内容不是官方公告，没有对应的官方原文；预警等级不由页面的台风中心风力计算。真实防御指南与停课、停航等安排，请查阅当地正式通知。` : "未提供该地区的台风预警样例。请访问当地气象或应急部门的官方渠道核实天气与预警信息。";
  $("warning-extra").hidden = true;
  $("warning-detail").setAttribute("aria-expanded", "false");
  $("warning-detail").textContent = "展开示例详情";
}
function selectPoint(index) {
  const p = points[index];
  document.querySelectorAll(".track-buttons button").forEach((b,i) => b.setAttribute("aria-pressed", String(i === index)));
  $("point-detail").textContent = `2026年08月${p.label}（北京时间） · ${p.type} · ${p.lat} / ${p.lon} · 中心风力 ${p.wind} 级。来源：虚构演示样例。`;
}
points.forEach((p,i) => {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = p.label + (i > 2 ? " · 预报" : "");
  b.addEventListener("click", () => selectPoint(i));
  $("track-buttons").append(b);
});
$("region").addEventListener("change", renderRegion);
$("warning-detail").addEventListener("click", () => {
  const open = $("warning-extra").hidden;
  $("warning-extra").hidden = !open;
  $("warning-detail").setAttribute("aria-expanded", String(open));
  $("warning-detail").textContent = open ? "收起示例详情" : "展开示例详情";
});
$("forecast").addEventListener("change", () => {
  $("forecast-path").style.display = $("forecast").checked ? "" : "none";
  document.querySelectorAll(".track-buttons button").forEach((b,i) => { if (i > 2) b.hidden = !$("forecast").checked; });
  if (!$("forecast").checked) selectPoint(2);
});
$("large-text").addEventListener("click", () => {
  const enabled = document.documentElement.classList.toggle("large");
  $("large-text").setAttribute("aria-pressed", String(enabled));
});
renderRegion();
selectPoint(2);
