const API_BASE = "https://fedskillstest.coalitiontechnologies.workers.dev";
const USER = "coalition";
const PASS = "skills-test";

function authHeader(){ return "Basic " + btoa(USER + ":" + PASS); }

async function fetchPatients(){
  const res = await fetch(API_BASE, { headers: { Authorization: authHeader() } });
  if(!res.ok) throw new Error(`Fetch error ${res.status}`);
  return await res.json();
}

function findJessica(list){
  return (list || []).find(p => /jessica taylor/i.test(p.name || `${p.firstName || ""} ${p.lastName || ""}`));
}

function createPatientItem(p){
  const el = document.createElement("div");
  el.className = "patient-item";
  el.innerHTML = `<img src="${p.profile_picture || ''}" alt=""><div><div class="patient-name-inline">${escapeHtml(p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim())}</div><div class="meta">${escapeHtml(p.gender || '')}${p.age ? ', ' + escapeHtml(String(p.age)) : ''}</div></div>`;
  el.dataset.patientId = p.id || p.patientId || "";
  return el;
}

function renderPatientList(list, jessica){
  const wrap = document.getElementById("patient-list");
  wrap.innerHTML = "";
  (list || []).forEach(p => {
    const it = createPatientItem(p);
    if(/jessica taylor/i.test(p.name || `${p.firstName || ""} ${p.lastName || ""}`)) it.classList.add("active");
    it.addEventListener("click", () => loadPatient(p));
    wrap.appendChild(it);
  });
  if(jessica) loadPatient(jessica);
  else document.getElementById("patient-name").textContent = "Jessica Taylor (not found)";
}

function loadPatient(p){
  if(!p) return;
  const pic = document.getElementById("profile-picture");
  if(pic) pic.src = p.profile_picture || "";
  const nameEl = document.getElementById("patient-name");
  if(nameEl) nameEl.textContent = p.name || `${p.firstName || ''} ${p.lastName || ''}`.trim() || "Jessica Taylor";
  const meta = document.getElementById("patient-meta");
  if(meta) meta.textContent = `${formatDate(p.date_of_birth)} · ${p.gender || ''} · ${p.phone_number || ''}`;
  setText("dob", p.date_of_birth || "—");
  setText("gender", p.gender || "—");
  setText("phone", p.phone_number || "—");
  setText("emergency", p.emergency_contact || "—");
  setText("insurance", p.insurance_type || "—");
  const history = p.diagnosis_history || [];
  const last = history.length ? history[history.length - 1] : {};
  setText("respiratory-value", last.respiratory_rate?.value ?? "--");
  setText("temperature-value", last.temperature?.value ?? "--");
  setText("heart-rate-value", last.heart_rate?.value ?? "--");
  renderDiagnostics(p.diagnostic_list || []);
  renderLabs(p.lab_results || []);
  renderBPChart(history);
}

function formatDate(d){
  if(!d) return "";
  const dt = new Date(d);
  if(isNaN(dt)) return d;
  return dt.toLocaleDateString();
}

function setText(id, txt){
  const el = document.getElementById(id);
  if(!el) return;
  el.textContent = txt;
}

function renderDiagnostics(list){
  const out = document.getElementById("diagnostics");
  out.innerHTML = "";
  if(!Array.isArray(list) || !list.length){
    out.innerHTML = "<div class='diag-item'>No diagnostics</div>";
    return;
  }
  list.forEach(i => {
    const div = document.createElement("div");
    div.className = "diag-item";
    const name = document.createElement("div"); name.textContent = i.name || "";
    const desc = document.createElement("div"); desc.textContent = i.description || "";
    div.appendChild(name); div.appendChild(desc);
    out.appendChild(div);
  });
}

function renderLabs(list){
  const ul = document.getElementById("lab-results");
  ul.innerHTML = "";
  if(!Array.isArray(list) || !list.length){ ul.innerHTML = "<li>None</li>"; return; }
  list.forEach(l => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${escapeHtml(String(l))}</span><span>⬇️</span>`;
    ul.appendChild(li);
  });
}

let bpChart = null;

function renderBPChart(history){
  const canvas = document.getElementById("bpChart");
  if(!canvas) return;
  const ctx = canvas.getContext("2d");
  const h = Array.isArray(history) ? history : [];
  const labels = h.map(item => `${item.month || ""} ${item.year || ""}`.trim());
  const systolic = h.map(item => item.blood_pressure?.systolic?.value ?? null);
  const diastolic = h.map(item => item.blood_pressure?.diastolic?.value ?? null);
  if(bpChart) bpChart.destroy();
  bpChart = new Chart(ctx, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Systolic", data: systolic, borderColor: "#E66E89", backgroundColor: "rgba(230,110,137,0.06)", tension: 0.4, pointRadius: 4, pointBackgroundColor: "#fff", borderWidth: 2 },
        { label: "Diastolic", data: diastolic, borderColor: "#728fb6", backgroundColor: "rgba(114,143,182,0.06)", tension: 0.4, pointRadius: 4, pointBackgroundColor: "#fff", borderWidth: 2 }
      ]
    },
    options: {
      responsive: true,
      plugins: { legend: { position: "top" }, tooltip: { mode: "index", intersect: false } },
      scales: { y: { beginAtZero: false } }
    }
  });
}

function escapeHtml(str){
  return String(str || "").replace(/[&<>"'`=\/]/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;",'`':"&#96;",'=':"&#61;",'/':"&#47;"}[s]));
}

(async function init(){
  try{
    const patients = await fetchPatients();
    const jessica = findJessica(patients || []);
    renderPatientList(patients || [], jessica);
  }catch(e){
    document.getElementById("patient-name").textContent = "Error loading data";
    console.error(e);
  }
})();
