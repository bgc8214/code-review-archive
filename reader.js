(() => {
  const el = id => document.getElementById(id);
  const rows = window.REVIEW_INDEX;
  for (const [id, col] of [['rw',0],['rs',1],['ra',2]]) {
    el(id).add(new Option('전체',''));
    for(const v of [...new Set(rows.map(r=>r[col]))].sort())
      el(id).add(new Option(col===0 ? (v ? v+'주차' : '주차 미분류') : v,String(v)));
  }
  let limit=5;
  function render() {
    const q=el('rq').value.trim().toLowerCase();
    const found=rows.filter(r=>[['rw',0],['rs',1],['ra',2]].every(([id,c])=>!el(id).value || String(r[c])===el(id).value) && r[5].toLowerCase().includes(q));
    el('readerCount').textContent='리뷰 '+found.length.toLocaleString('ko-KR')+'건';
    el('readerList').replaceChildren(...found.slice(0,limit).map(r=>{
      const item=document.createElement('details'), title=document.createElement('summary'), body=document.createElement('p'), link=document.createElement('a');
      title.textContent=[r[0]?r[0]+'주차':'미분류',r[1],r[2],r[5].trim().split('\n')[0].slice(0,65)].join(' · ');
      body.textContent=r[5];link.href=r[3];link.textContent='PR #'+r[4]+' 원문 ↗';
      item.append(title,body,link); return item;
    }));
    el('readerMore').hidden=found.length<=limit;
  }
  el('readerFilters').onsubmit=e=>e.preventDefault();
  el('readerFilters').oninput=()=>{limit=5;render()};
  el('readerMore').onclick=()=>{limit+=10;render()};
  render();
})();
