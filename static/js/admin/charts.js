document.addEventListener('DOMContentLoaded',()=>{
  if(typeof Chart==='undefined'){ loadChartJs(initAll); } else initAll();
});
function loadChartJs(cb){
  const s=document.createElement('script');
  s.src='https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
  s.onload=cb; document.head.appendChild(s);
}
function baseOpts(){ return {responsive:true, maintainAspectRatio:false, animation:{duration:900, easing:'easeOutQuart'}, plugins:{legend:{display:false}, tooltip:{backgroundColor:'#1a1c1d', titleFont:{family:'Inter'}, bodyFont:{family:'Inter'}, padding:10, cornerRadius:8, displayColors:false}}, scales:{x:{grid:{display:false}, ticks:{font:{family:'Inter', size:10}, color:'#887367'}}, y:{grid:{color:'#e2e2e3'}, ticks:{font:{family:'Inter', size:10}, color:'#887367'}}}}; }
function gradient(ctx, c1, c2){
  const g=ctx.createLinearGradient(0,0,0,220); g.addColorStop(0,c1); g.addColorStop(1,c2); return g;
}
function initAll(){
  initMainLine(); initDonut(); initBar(); initArea(); initSparks(); initLiveUpdates();
}
function parseJson(id){
  try{ const el=document.getElementById(id); if(!el) return null; return JSON.parse(el.textContent); }catch(e){ return null; }
}
function initMainLine(){
  const el=document.getElementById('chart-main-line'); if(!el) return;
  const ctx=el.getContext('2d');
  const g=gradient(ctx,'rgba(249,150,82,0.28)','rgba(249,150,82,0)');
  const j=parseJson('weekly-data');
  const labels=j?.labels || ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const data=j?.data || [12,19,14,22,18,27,24];
  new Chart(ctx, {type:'line', data:{labels: labels, datasets:[{data: data, borderColor:'#F99652', backgroundColor:g, borderWidth:2.5, tension:0.4, fill:true, pointRadius:0, pointHoverRadius:6}]}, options:{...baseOpts(), scales:{x:{grid:{display:false}}, y:{grid:{color:'#e8e8e9'}}}}});
}
function initDonut(){
  const el=document.getElementById('chart-donut'); if(!el) return;
  const j=parseJson('donut-data');
  const labels=j?.labels || ['Active','Inactive','Staff'];
  const data=j?.data || [42,18,16];
  new Chart(el.getContext('2d'), {type:'doughnut', data:{labels: labels, datasets:[{data: data, backgroundColor:['#F99652','#964905','#554339','#887367'], borderWidth:0, hoverOffset:6}]}, options:{responsive:true, maintainAspectRatio:false, cutout:'68%', animation:{animateRotate:true, duration:1100}, plugins:{legend:{position:'bottom', labels:{usePointStyle:true, font:{family:'Inter', size:11}, color:'#1a1c1d', padding:14}}, tooltip:{backgroundColor:'#1a1c1d'}}}});
}
function initBar(){
  const el=document.getElementById('chart-bar'); if(!el) return;
  const j=parseJson('bar-data');
  const labels=j?.labels || ['Users','Groups','Profiles'];
  const data=j?.data || [34,12,28];
  new Chart(el.getContext('2d'), {type:'bar', data:{labels: labels, datasets:[{data: data, backgroundColor:['#F99652','#964905','#554339'], borderColor:'#1A1A1A', borderWidth:1.2, borderRadius:6, borderSkipped:false}]}, options:{...baseOpts(), scales:{x:{grid:{display:false}}, y:{beginAtZero:true}}}});
}
function initArea(){
  const el=document.getElementById('chart-area'); if(!el) return;
  const ctx=el.getContext('2d'); const g=gradient(ctx,'rgba(85,67,57,0.22)','rgba(85,67,57,0)');
  new Chart(ctx,{type:'line', data:{labels:Array.from({length:20},(_,i)=>i+1), datasets:[{data:Array.from({length:20},()=> 60+Math.random()*30), borderColor:'#554339', backgroundColor:g, borderWidth:2, tension:0.35, fill:true, pointRadius:0}]}, options:{...baseOpts(), scales:{x:{display:false}, y:{display:false}}, plugins:{legend:{display:false}}}});
}
function initSparks(){
  document.querySelectorAll('.mini-spark, .stat-spark, .module-spark').forEach(c=>{
    const ctx=c.getContext('2d'); const vals=(c.dataset.values||'5,8,6,10,7,12,9').split(',').map(Number);
    const g=gradient(ctx,'rgba(249,150,82,0.32)','rgba(249,150,82,0)');
    new Chart(ctx,{type:'line', data:{labels: vals.map((_,i)=>i), datasets:[{data: vals, borderColor:'#F99652', backgroundColor:g, borderWidth:1.6, tension:0.4, fill:true, pointRadius:0}]}, options:{responsive:true, maintainAspectRatio:false, animation:false, plugins:{legend:{display:false}, tooltip:{enabled:false}}, scales:{x:{display:false}, y:{display:false}}, elements:{line:{capBezierPoints:false}}});
  });
  // live pulse on stat values
  setInterval(()=>{
    document.querySelectorAll('.stat-spark').forEach(c=>{
      const ch=Chart.getChart(c); if(!ch) return;
      const d=ch.data.datasets[0].data; d.shift(); d.push(4+Math.random()*10); ch.update('none');
    });
  }, 1800);
}
function initLiveUpdates(){
  const el=document.getElementById('chart-area');
  if(!el) return;
  const chart=Chart.getChart(el);
  if(!chart) return;
  setInterval(()=>{
    const d=chart.data.datasets[0].data; d.shift(); d.push(60+Math.random()*30); chart.update('none');
  }, 2000);
}