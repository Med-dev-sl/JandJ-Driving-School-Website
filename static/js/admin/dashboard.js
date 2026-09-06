document.addEventListener('DOMContentLoaded',()=>{
  animateCounts();
  initViewToggle();
  initTableInteractions();
  initBulk();
});

function animateCounts(){
  document.querySelectorAll('.stat-value[data-count]').forEach(el=>{
    const target=parseInt(el.dataset.count,10)||0;
    let cur=0; const step=Math.max(1, Math.ceil(target/40));
    const tick=()=>{
      cur=Math.min(target, cur+step);
      el.textContent=cur.toLocaleString();
      if(cur<target) requestAnimationFrame(tick);
    };
    tick();
  });
}
function initViewToggle(){
  const btns=document.querySelectorAll('.view-toggle');
  const grid=document.querySelector('.modules-grid');
  btns.forEach(b=> b.addEventListener('click',()=>{
    btns.forEach(x=> x.setAttribute('aria-pressed','false'));
    b.setAttribute('aria-pressed','true');
    if(grid) grid.classList.toggle('list-view', b.dataset.view==='list');
  }));
}
function initTableInteractions(){
  document.querySelectorAll('.data-table thead th.sortable').forEach(th=>{
    th.addEventListener('click',()=>{
      const asc=th.classList.contains('sorted-asc');
      document.querySelectorAll('.data-table thead th').forEach(x=> x.classList.remove('sorted-asc','sorted-desc'));
      th.classList.add(asc? 'sorted-desc':'sorted-asc');
    });
  });
  document.querySelectorAll('.table-search input').forEach(inp=>{
    inp.addEventListener('input', e=>{
      const q=e.target.value.toLowerCase();
      const table=inp.closest('.data-table-wrapper')?.querySelector('.data-table tbody');
      if(!table) return;
      table.querySelectorAll('tr').forEach(tr=>{
        tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
      });
    });
  });
}
function initBulk(){
  const selectAll=document.getElementById('select-all');
  const checks=()=> document.querySelectorAll('.row-check');
  const bar=document.getElementById('bulk-bar'); const countEl=document.getElementById('bulk-count');
  const update=()=>{
    const n=[...checks()].filter(c=>c.checked).length;
    if(countEl) countEl.textContent=`${n} selected`;
    if(bar) bar.classList.toggle('visible', n>0);
    document.querySelectorAll('.data-table tbody tr').forEach((tr,i)=>{
      const c=checks()[i]; if(c) tr.classList.toggle('selected', c.checked);
    });
  };
  selectAll?.addEventListener('change', e=>{ checks().forEach(c=> c.checked=e.target.checked); update(); });
  checks().forEach(c=> c.addEventListener('change', update));
}