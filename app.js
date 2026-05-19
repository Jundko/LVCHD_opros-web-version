let currentFilter = '__all__';

const subdivCounts = {};
DATA.subdivisions.forEach(s => { subdivCounts[s] = 0; });
DATA.questions.forEach(q => {
  Object.keys(q.by_subdivision).forEach(s => {
  });
});

const subdivMaxCounts = {};
DATA.subdivisions.forEach(s => { subdivMaxCounts[s] = 0; });
DATA.questions.forEach(q => {
  Object.entries(q.by_subdivision).forEach(([s, d]) => {
  });
});

const subdivTotalOnes = {};
DATA.subdivisions.forEach(s => { subdivTotalOnes[s] = 0; });
DATA.questions.forEach(q => {
  Object.entries(q.by_subdivision).forEach(([s, d]) => {
    subdivTotalOnes[s] = (subdivTotalOnes[s] || 0) + d.count;
  });
});

function buildSidebar() {
  const list = document.getElementById('subdiv-list');
  const sorted = [...DATA.subdivisions].sort((a,b) => (subdivTotalOnes[b]||0) - (subdivTotalOnes[a]||0));
  sorted.forEach(s => {
    const btn = document.createElement('button');
    btn.className = 'filter-btn';
    btn.dataset.subdiv = s;
    const shortName = s.replace('Производственный участок', 'ПУ').replace('- структурное подразделение Западно-Сибирского филиала акционерного общества "Федеральная пассажирская компания"','');
    btn.innerHTML = `<span class="dot"></span><span>${shortName.trim()}</span><span class="cnt">${subdivTotalOnes[s] || 0}</span>`;
    btn.addEventListener('click', () => setFilter(s));
    list.appendChild(btn);
  });
}

function setFilter(subdiv) {
  currentFilter = subdiv;
  document.querySelectorAll('.filter-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.subdiv === subdiv);
  });
  renderContent();
}

function getTotalOnesForFilter(subdiv) {
  let total = 0;
  DATA.questions.forEach(q => {
    if (subdiv === '__all__') {
      total += q.total_ones;
    } else {
      const d = q.by_subdivision[subdiv];
      if (d) total += d.count;
    }
  });
  return total;
}

function renderContent() {
  const content = document.getElementById('content');
  const totalOnes = getTotalOnesForFilter(currentFilter);
  document.getElementById('stat-ones').textContent = totalOnes;
  
  let totalPos = 0, totalNeg = 0;
  DATA.questions.forEach(q => {
    const rd = RATING_DATA[q.col] || {};
    totalPos += (rd.pos || 0);
    totalNeg += (rd.neg || 0);
  });
  const grandTotal = totalPos + totalNeg;
  const pctPos = grandTotal > 0 ? (totalPos / grandTotal * 100).toFixed(1) : 0;
  const pctNeg = grandTotal > 0 ? (totalNeg / grandTotal * 100).toFixed(1) : 0;
  document.getElementById('stat-pos').textContent = totalPos.toLocaleString('ru-RU');
  document.getElementById('stat-neg').textContent = totalNeg.toLocaleString('ru-RU');
  document.getElementById('lbl-pos-pct').textContent = `Положительных (3–6) — ${pctPos}%`;
  document.getElementById('lbl-neg-pct').textContent = `Негативных (1–2) — ${pctNeg}%`;

  const sections = {};
  DATA.questions.forEach(q => {
    if (!sections[q.section]) sections[q.section] = [];
    sections[q.section].push(q);
  });

  let html = '';
  Object.entries(sections).forEach(([section, questions]) => {
    html += `<div class="section-header"><span class="section-tag">${section}</span><span class="section-line"></span></div>`;
    questions.forEach(q => {
      let count = 0;
      let subdivData = {};
      const twos = TWOS_DATA[q.col] || {};
      const totalTwos = twos.total_twos || 0;
      const twosBySubdiv = twos.by_subdiv_twos || {};
      if (currentFilter === '__all__') {
        count = q.total_ones + totalTwos;
        subdivData = q.by_subdivision;
      } else {
        const d = q.by_subdivision[currentFilter];
        const twosCount = twosBySubdiv[currentFilter] || 0;
        if (d || twosCount > 0) {
          count = (d ? d.count : 0) + twosCount;
          subdivData = d ? { [currentFilter]: d } : {};
        }
      }

      const badgeClass = count === 0 ? 'zero' : (count >= 20 ? 'high' : '');
      const pct = Math.round((count / DATA.total) * 100);

      const rd = RATING_DATA[q.col] || {};
      const totalAnswers = rd.total_answers || DATA.total;
      const posCount = rd.pos || 0;
      const negCount = rd.neg || 0;
      const pctPos = rd.pct_pos || 0;
      const pctNeg = rd.pct_neg || 0;
      const negBarW = Math.round((negCount / totalAnswers) * 100);
      const posBarW = 100 - negBarW;

      html += `<div class="q-card" id="q${q.col}">
        <div class="q-header" onclick="toggleCard('q${q.col}')">
          <div class="q-badge ${badgeClass}">${count}</div>
          <div class="q-info">
            <div class="q-label">${q.label}</div>
            <div class="q-meta">
              <span>📊 ${count} из ${totalAnswers} поставили «1» или «2»</span>
              <span>🏢 ${Object.keys(subdivData).length} подразд.</span>
            </div>
            <div class="sentiment-bar">
              <div class="sentiment-neg" style="width:${negBarW}%"></div>
              <div class="sentiment-pos" style="width:${posBarW}%"></div>
            </div>
            <div class="sentiment-labels">
              <span class="lbl-neg">👎 Негативные (1–2): ${negCount} чел. — ${pctNeg}%</span>
              <span class="lbl-pos">👍 Положительные (3–6): ${posCount} чел. — ${pctPos}%</span>
            </div>
          </div>
          <div class="q-toggle">▾</div>
        </div>`;

      if (Object.keys(subdivData).length > 0) {
        html += `<div class="q-body">`;
        Object.entries(subdivData).forEach(([name, d]) => {
          const short = name.replace('Производственный участок', 'ПУ').replace('- структурное подразделение Западно-Сибирского филиала акционерного общества "Федеральная пассажирская компания"','').trim();
          html += `<div class="subdiv-block">
            <div class="subdiv-name">${short} <span class="n-badge">${d.count} чел.</span></div>`;
          d.positions.forEach(p => {
            html += `<div class="pos-row"><span class="pos-dot"></span><div><div class="pos-name">${p.position}</div>`;
            if (p.comment) {
              html += `<div class="comment-box">💬 ${p.comment}</div>`;
            }
            html += `</div></div>`;
          });
          html += `</div>`;
        });
        html += `</div>`;
      }

      html += `</div>`;
    });
  });

  content.innerHTML = html || '<div class="empty-msg">Нет данных для выбранного фильтра</div>';
}

function toggleCard(id) {
  document.getElementById(id).classList.toggle('open');
}

buildSidebar();
renderContent();
