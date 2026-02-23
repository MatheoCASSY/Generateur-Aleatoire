(function(){
  const fileInput = document.getElementById('fileInput');
  const loadSample = document.getElementById('loadSample');

  let rows = [];
  let assignments = [];

  const SAMPLE_CSV = `CAMPING;NOM :;PRENOM :;SEMAINE;;;;
TRUC;BIDULE;CHOUETTE;S29 du 20/07 au 21/07;;;;
`;

  function normalize(s){
    const t = (s||'').toString().trim().replace(/\s+/g,' ');
    return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  }

  function parseCSV(text){
    let lines = text.split(/\r?\n/).map(l=>l.trim()).filter(l=>l.length>0);
    if(lines.length>0){
      const first = lines[0].toUpperCase();
      if(first.includes('CAMPING') || first.includes('NOM') || first.includes('PRENOM')){
        lines = lines.slice(1);
      }
    }
    const out = [];
    lines.forEach((line,i)=>{
      const cols = line.split(';');
      const camping = cols[0] ? cols[0].trim() : '';
      const nom = cols[1] ? cols[1].trim() : '';
      const prenom = cols[2] ? cols[2].trim() : '';
      const semaine = cols[3] ? cols[3].trim() : '';
      if(camping || nom || prenom || semaine){
        out.push({camping, nom, prenom, semaine, idx:i});
      }
    });
    return out;
  }

  function renderSummary(){
    const el = document.getElementById('summary');
    if(rows.length===0){ el.hidden=true; return; }
    el.hidden=false;
    const uniqueEmp = new Set(rows.map(r=>normalize(r.nom)+'|'+normalize(r.prenom)));
    const camps = new Set(rows.map(r=>normalize(r.camping)));
    document.getElementById('stats').innerText = `${rows.length} candidatures — ${uniqueEmp.size} salariés uniques — ${camps.size} campings représentés`;
  }

  function renderCandidates(){
    const raw = document.getElementById('raw');
    const tbody = document.querySelector('#candTable tbody');
    tbody.innerHTML='';
    if(rows.length===0){ raw.hidden=true; return; }
    raw.hidden=false;
    rows.forEach((r,i)=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${i+1}</td><td>${escapeHtml(r.camping)}</td><td>${escapeHtml(r.nom)}</td><td>${escapeHtml(r.prenom)}</td><td>${escapeHtml(r.semaine)}</td>`;
      tbody.appendChild(tr);
    });
  }

  function escapeHtml(s){ return (s||'').toString().replace(/[&<>\"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

  function allocate(mode='random'){
    assignments = [];
    const assignedSlots = new Set();
    const assignedPersons = new Set();
    let iterate = rows.slice();
    shuffle(iterate);

    iterate.forEach(r=>{
      const person = normalize(r.nom)+'|'+normalize(r.prenom);
      const slot = normalize(r.camping)+'|'+normalize(r.semaine);
      if(person==='|' || r.semaine==='') return; // skip malformed
      if(!assignedPersons.has(person) && !assignedSlots.has(slot)){
        assignedPersons.add(person);
        assignedSlots.add(slot);
        assignments.push({camping:r.camping, semaine:r.semaine, nom:r.nom, prenom:r.prenom});
      }
    });
    assignments.sort((a,b)=> (a.camping.localeCompare(b.camping) || a.semaine.localeCompare(b.semaine)) );
    renderAssignments();
  }

  function renderAssignments(){
    const table = document.querySelector('#assignTable tbody');
    table.innerHTML='';
    assignments.forEach(a=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeHtml(a.camping)}</td><td>${escapeHtml(a.semaine)}</td><td>${escapeHtml(a.nom)}</td><td>${escapeHtml(a.prenom)}</td>`;
      table.appendChild(tr);
    });
    const countEl = document.getElementById('assignCount');
    if(countEl) countEl.innerText = `Nombre de gagnants : ${assignments.length}`;
  }

  function shuffle(array){
    for(let i=array.length-1;i>0;i--){
      const j = Math.floor(Math.random()*(i+1));
      [array[i],array[j]] = [array[j],array[i]];
    }
    return array;
  }

  function exportAssignments(){
    if(assignments.length===0) return alert("Aucune assignation à exporter");
    const lines = ['CAMPING;SEMAINE;NOM;PRENOM'];
    assignments.forEach(a=>{
      lines.push(`${a.camping};${a.semaine};${a.nom};${a.prenom}`);
    });
    const blob = new Blob([lines.join('\r\n')], {type:'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'assignations.csv';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  fileInput.addEventListener('change', (ev)=>{
    const f = ev.target.files && ev.target.files[0];
    if(!f) return;
    const reader = new FileReader();
    reader.onload = e=>{
      const text = e.target.result || '';
      rows = parseCSV(text);
      renderSummary(); renderCandidates();
      document.getElementById('allocation').hidden = rows.length===0;
    };
    reader.readAsText(f,'utf-8');
  });
  loadSample.addEventListener('click', ()=>{
    rows = parseCSV(SAMPLE_CSV);
    renderSummary(); renderCandidates();
    document.getElementById('allocation').hidden = rows.length===0;
  });

  document.getElementById('runAlloc').addEventListener('click', ()=>{
    allocate('random');
  });

  document.getElementById('exportCsv').addEventListener('click', exportAssignments);

})();
