import { useState, useEffect, useCallback } from "react";

// ─── SUPABASE CONFIG ──────────────────────────────────────────────────────────
const SUPABASE_URL = "https://dwkkgtlrgtibzmwkqnza.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR3a2tndGxyZ3RpYnptd2txbnphIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwMTAxMDYsImV4cCI6MjA5MjU4NjEwNn0.Jp9ula028sfSobm3yYeVpAa6p8Eg2X6l-e49-LxJCVo";

const sb = async (path, method = "GET", body = null) => {
  const opts = {
    method,
    headers: {
      "apikey": SUPABASE_KEY,
      "Authorization": `Bearer ${SUPABASE_KEY}`,
      "Content-Type": "application/json",
      "Prefer": method === "POST" ? "return=representation" : "return=representation",
    },
  };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, opts);
  if (!res.ok) { const e = await res.text(); throw new Error(e); }
  const text = await res.text();
  return text ? JSON.parse(text) : [];
};

const api = {
  getMembers: () => sb("members?select=*&order=name"),
  getSlots:   () => sb("slots?select=*&order=date,time"),
  addMember:  (m) => sb("members", "POST", m),
  updateMember: (id, m) => sb(`members?id=eq.${id}`, "PATCH", m),
  deleteMember: (id) => sb(`members?id=eq.${id}`, "DELETE"),
  addSlot:    (s) => sb("slots", "POST", s),
  updateSlot: (id, s) => sb(`slots?id=eq.${id}`, "PATCH", s),
  deleteSlot: (id) => sb(`slots?id=eq.${id}`, "DELETE"),
};

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const ADMIN_PASSWORD = "1234";
const GROUP_SCHEDULE = {
  Monday:    { "09:00": "🟢 Full Body", "10:00": "🟡 Upper Body", "17:00": "🟠 Lower Body", "18:00": "🟣 HIIT", "19:00": "🟢 Full Body", "20:00": "🟢 Full Body", "21:00": "🟡 Upper Body" },
  Tuesday:   { "09:00": "🟢 Full Body", "10:00": "🟣 HIIT", "11:00": "🟢 Full Body", "17:00": "🟢 Full Body", "18:00": "🟡 Upper Body", "20:00": "🟠 Lower Body", "21:00": "🟢 Full Body" },
  Wednesday: { "09:00": "🟡 Upper Body", "10:00": "🟠 Lower Body", "17:00": "🟣 HIIT", "18:00": "🟢 Full Body", "19:00": "🟡 Upper Body", "20:00": "🟢 Full Body", "21:00": "🟠 Lower Body" },
  Thursday:  { "17:00": "🟢 Full Body", "18:00": "🟠 Lower Body", "20:00": "🟡 Upper Body", "21:00": "🟢 Full Body" },
  Friday:    { "09:00": "🟠 Lower Body", "10:00": "🟢 Full Body", "17:00": "🟡 Upper Body", "18:00": "🟢 Full Body", "19:00": "🟢 Full Body", "20:00": "🟠 Lower Body", "21:00": "🟣 HIIT" },
  Saturday:  { "12:00": "🟢 Full Body", "13:00": "🟣 HIIT" },
};
const ALLOWED_HOURS = ["08:00","09:00","10:00","11:00","12:00","13:00","17:00","18:00","19:00","20:00","21:00","22:00"];
const DAY_NAMES = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const SERVICES = ["Group","Pilates","Personal"];

// ─── HELPERS ─────────────────────────────────────────────────────────────────
const today = () => new Date().toISOString().slice(0,10);
const formatDate = (s) => { if (!s) return "—"; try { return new Date(s).toLocaleDateString("el-GR"); } catch { return "—"; } };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate()+n); return x.toISOString().slice(0,10); };
const addMonth = (d) => { const x = new Date(d); x.setMonth(x.getMonth()+1); return x.toISOString().slice(0,10); };
const nextSunday = (d) => { const x = new Date(d); const dw = x.getDay(); x.setDate(x.getDate() + (dw===0?7:7-dw)); return x.toISOString().slice(0,10); };
const uid = () => Math.random().toString(36).slice(2,10) + Date.now().toString(36);

// ─── CSS ─────────────────────────────────────────────────────────────────────
const css = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Outfit:wght@300;400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  :root {
    --bg: #0d0d0f; --surface: #16161a; --surface2: #1e1e24; --border: #2a2a35;
    --accent: #e8ff3a; --accent2: #ff4d6d; --text: #f0f0f5; --muted: #888899;
    --success: #3affa3; --warning: #ffb347; --radius: 14px; --shadow: 0 4px 24px rgba(0,0,0,0.4);
  }
  body { background: var(--bg); color: var(--text); font-family: 'Outfit', sans-serif; min-height: 100vh; }
  h1,h2,h3 { font-family: 'Bebas Neue', sans-serif; letter-spacing: .05em; }
  .app { display: flex; flex-direction: column; min-height: 100vh; max-width: 480px; margin: 0 auto; }
  .header { background: var(--surface); border-bottom: 1px solid var(--border); padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; position: sticky; top: 0; z-index: 100; }
  .header-title { font-family: 'Bebas Neue', sans-serif; font-size: 24px; color: var(--accent); letter-spacing: .1em; }
  .admin-badge { background: var(--accent); color: #000; font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 20px; text-transform: uppercase; letter-spacing: .08em; }
  .nav { display: flex; background: var(--surface); border-bottom: 1px solid var(--border); overflow-x: auto; }
  .nav::-webkit-scrollbar { display: none; }
  .nav-btn { flex: 1; min-width: 60px; padding: 12px 4px; font-size: 10px; font-weight: 600; color: var(--muted); background: none; border: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: 4px; transition: color .2s; text-transform: uppercase; letter-spacing: .04em; border-bottom: 2px solid transparent; font-family: 'Outfit', sans-serif; }
  .nav-btn.active { color: var(--accent); border-bottom-color: var(--accent); }
  .nav-icon { font-size: 18px; }
  .main { flex: 1; padding: 16px; display: flex; flex-direction: column; gap: 16px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; box-shadow: var(--shadow); }
  .card-title { font-size: 18px; color: var(--accent); margin-bottom: 12px; font-family: 'Bebas Neue', sans-serif; letter-spacing: .05em; }
  .field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
  .field label { font-size: 12px; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
  input, select { background: var(--surface2); border: 1px solid var(--border); border-radius: 10px; color: var(--text); font-family: 'Outfit', sans-serif; font-size: 15px; padding: 12px 14px; width: 100%; outline: none; transition: border-color .2s; }
  input:focus, select:focus { border-color: var(--accent); }
  input[type="date"] { color-scheme: dark; }
  .btn { border: none; border-radius: 10px; cursor: pointer; font-family: 'Outfit', sans-serif; font-weight: 700; font-size: 14px; padding: 12px 18px; transition: all .15s; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .btn-primary { background: var(--accent); color: #000; width: 100%; }
  .btn-primary:hover { filter: brightness(1.1); }
  .btn-primary:disabled { opacity: .4; cursor: not-allowed; }
  .btn-danger { background: var(--accent2); color: #fff; }
  .btn-ghost { background: var(--surface2); color: var(--text); border: 1px solid var(--border); }
  .btn-ghost:hover { border-color: var(--accent); color: var(--accent); }
  .btn-sm { padding: 7px 12px; font-size: 12px; border-radius: 8px; }
  .alert-banner { border-radius: 12px; padding: 12px 14px; margin-bottom: 8px; border-left: 4px solid; font-size: 13px; line-height: 1.4; }
  .alert-warn { background: #2a1a00; border-color: var(--warning); color: var(--warning); }
  .alert-danger { background: #2a0010; border-color: var(--accent2); color: var(--accent2); }
  .alert-ok { background: #003a20; border-color: var(--success); color: var(--success); }
  .member-row { display: flex; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid var(--border); gap: 10px; cursor: pointer; }
  .member-row:last-child { border-bottom: none; }
  .member-name { font-weight: 600; font-size: 15px; }
  .member-meta { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .slot-card { background: var(--surface2); border: 1px solid var(--border); border-radius: 12px; padding: 14px; margin-bottom: 10px; }
  .slot-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .slot-time { font-family: 'Bebas Neue', sans-serif; font-size: 22px; color: var(--accent); }
  .slot-type { font-size: 13px; color: var(--muted); }
  .slot-cap { font-size: 12px; color: var(--muted); }
  .cap-full { color: var(--accent2); }
  .toggle-row { display: flex; gap: 8px; margin-bottom: 14px; }
  .toggle-btn { flex: 1; padding: 10px; border: 1px solid var(--border); background: var(--surface2); border-radius: 10px; color: var(--muted); font-family: 'Outfit', sans-serif; font-weight: 600; font-size: 13px; cursor: pointer; transition: all .15s; text-align: center; }
  .toggle-btn.active { background: var(--accent); color: #000; border-color: var(--accent); }
  .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .credits-display { background: var(--surface2); border-radius: 12px; padding: 14px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
  .credits-num { font-family: 'Bebas Neue', sans-serif; font-size: 36px; color: var(--accent); }
  .credits-label { font-size: 12px; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; }
  .section-title { font-size: 13px; font-weight: 700; color: var(--muted); text-transform: uppercase; letter-spacing: .08em; margin-bottom: 10px; }
  .empty { text-align: center; color: var(--muted); padding: 32px; font-size: 14px; }
  .login-wrap { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 60vh; gap: 16px; padding: 24px; }
  .login-logo { font-family: 'Bebas Neue', sans-serif; font-size: 48px; color: var(--accent); text-align: center; line-height: 1; }
  .login-sub { color: var(--muted); font-size: 13px; text-align: center; }
  .attendee { display: flex; align-items: center; justify-content: space-between; padding: 6px 0; font-size: 14px; border-bottom: 1px solid var(--border); }
  .attendee:last-child { border-bottom: none; }
  .srv-tag { display: inline-block; padding: 2px 8px; border-radius: 6px; font-size: 11px; font-weight: 700; margin-right: 4px; }
  .srv-Group { background: #003a30; color: #3affcc; }
  .srv-Pilates { background: #003060; color: #60c0ff; }
  .srv-Personal { background: #3a0060; color: #d060ff; }
  .multi-pill { padding: 7px 14px; border-radius: 20px; border: 1px solid var(--border); background: var(--surface2); color: var(--muted); font-size: 13px; font-weight: 600; cursor: pointer; transition: all .15s; display: inline-flex; align-items: center; gap: 4px; }
  .multi-pill.selected { background: var(--accent); color: #000; border-color: var(--accent); }
  .multi-pill:disabled { opacity: .3; cursor: not-allowed; }
  .multi-pills-wrap { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }
  .booked-label { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--success); font-weight: 600; margin-top: 6px; }
  .scroll-list { max-height: 400px; overflow-y: auto; }
  .spinner { width: 32px; height: 32px; border: 3px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin .7s linear infinite; margin: 32px auto; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes fadeUp { from { opacity:0; transform: translateY(12px); } to { opacity:1; transform:none; } }
  .fade-up { animation: fadeUp .3s ease both; }
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: var(--surface); }
  ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 3px; }
  .divider { border: none; border-top: 1px solid var(--border); margin: 14px 0; }
`;

// ─── UI ATOMS ────────────────────────────────────────────────────────────────
const Field = ({ label, children }) => <div className="field"><label>{label}</label>{children}</div>;
const Inp = ({ label, ...p }) => <Field label={label}><input {...p} /></Field>;
const Sel = ({ label, children, ...p }) => <Field label={label}><select {...p}>{children}</select></Field>;
const Spinner = () => <div className="spinner" />;

// ─── MEMBERS VIEW ────────────────────────────────────────────────────────────
function Members({ members, slots, reload }) {
  const [sel, setSel] = useState(null);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({ name:"", phone:"", pin:"", doc_expiry: addDays(today(),365) });
  const [edit, setEdit] = useState({});
  const [adds, setAdds] = useState({ Group:0,Pilates:0,Personal:0 });
  const [starts, setStarts] = useState({ Group:today(),Pilates:today(),Personal:today() });
  const [confirmDel, setConfirmDel] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const todayStr = today();

  const flash = (m, type="ok") => { setMsg({m,type}); setTimeout(()=>setMsg(null),3000); };

  const alerts = members.flatMap(m => {
    const out = [];
    if (m.doc_expiry && m.doc_expiry < todayStr) out.push({name:m.name,msg:"🔴 Ληγμένο Ιατρικό",type:"danger"});
    else if (m.doc_expiry) {
      const days = Math.round((new Date(m.doc_expiry)-new Date(todayStr))/86400000);
      if (days<=7) out.push({name:m.name,msg:`🩺 Ιατρικό λήγει σε ${days} μέρα/ες`,type:"warn"});
    }
    ["Group","Pilates"].forEach(srv => {
      const c = m[`c_${srv.toLowerCase()}`]||0;
      if (c>0&&c<=2) out.push({name:m.name,msg:`🟡 ${srv}: ${c} credits`,type:"warn"});
      const exp = m[`exp_${srv.toLowerCase()}`]||"";
      if (exp) { const days=Math.round((new Date(exp)-new Date(todayStr))/86400000); if(days>=0&&days<=5) out.push({name:m.name,msg:`🟠 ${srv} λήγει σε ${days} μέρα/ες`,type:"warn"}); }
    });
    return out;
  });

  const calcExpiry = (srv,start) => srv==="Personal" ? nextSunday(start) : addMonth(start);

  const saveNew = async () => {
    if (!form.name.trim()) return;
    setSaving(true);
    const pin = form.pin || (form.phone.length>=5 ? form.phone.slice(-5) : "00000");
    await api.addMember({ id:uid(), name:form.name.trim(), phone:form.phone, pin, doc_expiry:form.doc_expiry, c_group:0,c_pilates:0,c_personal:0, exp_group:"",exp_pilates:"",exp_personal:"" });
    await reload();
    setForm({name:"",phone:"",pin:"",doc_expiry:addDays(today(),365)});
    setShowNew(false); setSaving(false);
    flash("✅ Αθλητής δημιουργήθηκε!");
  };

  const selectMember = (m) => {
    setSel(m);
    setEdit({ pin:m.pin, doc_expiry:m.doc_expiry||today() });
    setAdds({Group:0,Pilates:0,Personal:0});
    setStarts({Group:today(),Pilates:today(),Personal:today()});
    setConfirmDel(false);
  };

  const saveMember = async () => {
    setSaving(true);
    const upd = { pin:edit.pin, doc_expiry:edit.doc_expiry };
    SERVICES.forEach(srv => {
      const k = srv.toLowerCase();
      const a = adds[srv]||0;
      if (a>0) { upd[`c_${k}`]=(sel[`c_${k}`]||0)+a; upd[`exp_${k}`]=calcExpiry(srv,starts[srv]); }
    });
    await api.updateMember(sel.id, upd);
    await reload(); setSaving(false); setSel(null);
    flash("✅ Αποθηκεύτηκε!");
  };

  const deleteMember = async () => {
    setSaving(true);
    // Remove from slots
    for (const s of slots) {
      if (s.attendees?.includes(sel.id)) {
        await api.updateSlot(s.id, { attendees: s.attendees.filter(a=>a!==sel.id) });
      }
    }
    await api.deleteMember(sel.id);
    await reload(); setSaving(false); setSel(null);
  };

  if (sel) {
    const m = members.find(x=>x.id===sel.id)||sel;
    return (
      <div className="main fade-up">
        <button className="btn btn-ghost btn-sm" style={{width:"fit-content"}} onClick={()=>setSel(null)}>← Πίσω</button>
        {msg && <div className={`alert-banner alert-${msg.type}`}>{msg.m}</div>}
        <div className="card">
          <div className="card-title">{m.name}</div>
          <Inp label="PIN" value={edit.pin} onChange={e=>setEdit({...edit,pin:e.target.value})} />
          <Inp label="Λήξη Ιατρικού" type="date" value={edit.doc_expiry} onChange={e=>setEdit({...edit,doc_expiry:e.target.value})} />
        </div>
        {SERVICES.map(srv => {
          const k = srv.toLowerCase();
          return (
            <div className="card" key={srv}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10}}>
                <span className={`srv-tag srv-${srv}`}>{srv}</span>
                <div style={{textAlign:"right"}}>
                  <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:24,color:"var(--accent)"}}>{m[`c_${k}`]||0}</div>
                  <div style={{fontSize:11,color:"var(--muted)"}}>credits · λήξη {formatDate(m[`exp_${k}`])}</div>
                </div>
              </div>
              <div className="grid2">
                <Inp label="Προσθήκη Credits" type="number" min="0" value={adds[srv]} onChange={e=>setAdds({...adds,[srv]:parseInt(e.target.value)||0})} />
                <Inp label="Ημ. Έναρξης" type="date" value={starts[srv]} onChange={e=>setStarts({...starts,[srv]:e.target.value})} />
              </div>
              {adds[srv]>0 && <p style={{fontSize:12,color:"var(--muted)"}}>Αυτ. λήξη: <strong style={{color:"var(--accent)"}}>{formatDate(calcExpiry(srv,starts[srv]))}</strong></p>}
            </div>
          );
        })}
        <button className="btn btn-primary" onClick={saveMember} disabled={saving}>{saving?"Αποθήκευση...":"✅ Αποθήκευση"}</button>
        <div className="card" style={{borderColor:"var(--accent2)"}}>
          <p className="section-title" style={{color:"var(--accent2)"}}>Επικίνδυνη Ζώνη</p>
          {!confirmDel
            ? <button className="btn btn-danger" style={{width:"100%"}} onClick={()=>setConfirmDel(true)}>🗑️ Διαγραφή Αθλητή</button>
            : <div style={{display:"flex",gap:8}}>
                <button className="btn btn-danger" style={{flex:1}} onClick={deleteMember}>✓ Επιβεβαίωση</button>
                <button className="btn btn-ghost" style={{flex:1}} onClick={()=>setConfirmDel(false)}>Ακύρωση</button>
              </div>
          }
        </div>
      </div>
    );
  }

  return (
    <div className="main fade-up">
      {msg && <div className={`alert-banner alert-${msg.type}`}>{msg.m}</div>}
      {alerts.length>0 && (
        <div className="card">
          <p className="card-title">🔔 Ειδοποιήσεις</p>
          {alerts.map((a,i)=><div key={i} className={`alert-banner ${a.type==="danger"?"alert-danger":"alert-warn"}`}><strong>{a.name}</strong>: {a.msg}</div>)}
        </div>
      )}
      <div className="card">
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:showNew?12:0}}>
          <p className="card-title" style={{margin:0}}>➕ Νέα Εγγραφή</p>
          <button className="btn btn-ghost btn-sm" onClick={()=>setShowNew(!showNew)}>{showNew?"−":"+"}</button>
        </div>
        {showNew && <>
          <Inp label="Ονοματεπώνυμο" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Νικόλαος Παπαδόπουλος" />
          <Inp label="Τηλέφωνο" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} placeholder="6900000000" />
          <Inp label="PIN (προαιρετικό)" value={form.pin} onChange={e=>setForm({...form,pin:e.target.value})} placeholder="Αυτόματο από τηλ." />
          <Inp label="Λήξη Ιατρικού" type="date" value={form.doc_expiry} onChange={e=>setForm({...form,doc_expiry:e.target.value})} />
          <button className="btn btn-primary" onClick={saveNew} disabled={saving}>{saving?"...":"Δημιουργία"}</button>
        </>}
      </div>
      <div className="card">
        <p className="card-title">👥 Αθλητές ({members.length})</p>
        {members.length===0 && <p className="empty">Δεν υπάρχουν αθλητές</p>}
        <div className="scroll-list">
          {members.map(m=>{
            const hasAlert = alerts.some(a=>a.name===m.name);
            return (
              <div key={m.id} className="member-row" onClick={()=>selectMember(m)}>
                <div>
                  <div className="member-name">{m.name} {hasAlert&&"⚠️"}</div>
                  <div className="member-meta">
                    {SERVICES.map(s=><span key={s}><span className={`srv-tag srv-${s}`}>{s}</span> {m[`c_${s.toLowerCase()}`]||0}cr </span>)}
                  </div>
                </div>
                <span style={{color:"var(--muted)",fontSize:18}}>›</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── CHECK-IN VIEW ───────────────────────────────────────────────────────────
function CheckIn({ members, slots, reload }) {
  const [date, setDate] = useState(today());
  const [selSrv, setSelSrv] = useState("Group");
  const [saving, setSaving] = useState(false);

  const filtered = slots.filter(s=>s.date===date&&s.service===selSrv).sort((a,b)=>a.time.localeCompare(b.time));

  const removeSlot = async (id) => {
    setSaving(true);
    await api.deleteSlot(id);
    await reload(); setSaving(false);
  };

  const removeAttendee = async (slot, memberId) => {
    setSaving(true);
    const newAtt = slot.attendees.filter(a=>a!==memberId);
    await api.updateSlot(slot.id, { attendees: newAtt });
    const m = members.find(x=>x.id===memberId);
    if (m) { const k=slot.service.toLowerCase(); await api.updateMember(m.id,{[`c_${k}`]:(m[`c_${k}`]||0)+1}); }
    await reload(); setSaving(false);
  };

  return (
    <div className="main fade-up">
      <div className="card">
        <Inp label="Ημερομηνία" type="date" value={date} onChange={e=>setDate(e.target.value)} />
        <div className="toggle-row">
          {SERVICES.map(s=><button key={s} className={`toggle-btn${selSrv===s?" active":""}`} onClick={()=>setSelSrv(s)}>{s}</button>)}
        </div>
      </div>
      {filtered.length===0 && <p className="empty">Κανένα τμήμα για αυτή την ημέρα</p>}
      {filtered.map(s=>{
        const attObjs = (s.attendees||[]).map(id=>members.find(m=>m.id===id)).filter(Boolean);
        return (
          <div key={s.id} className="slot-card fade-up">
            <div className="slot-header">
              <div>
                <div className="slot-time">{s.time}</div>
                <div className="slot-type">{s.type}</div>
              </div>
              <div style={{textAlign:"right"}}>
                <div className={`slot-cap${attObjs.length>=s.capacity?" cap-full":""}`}>{attObjs.length}/{s.capacity}</div>
                <button className="btn btn-danger btn-sm" style={{marginTop:6}} onClick={()=>removeSlot(s.id)} disabled={saving}>🗑️</button>
              </div>
            </div>
            {attObjs.length===0 && <p style={{color:"var(--muted)",fontSize:13}}>Κανείς εγγεγραμμένος</p>}
            {attObjs.map(m=>{
              const docExp = m.doc_expiry&&m.doc_expiry<today();
              return (
                <div key={m.id} className="attendee">
                  <span>{m.name} {docExp&&"🩺⚠️"}</span>
                  <button className="btn btn-ghost btn-sm" onClick={()=>removeAttendee(s,m.id)} disabled={saving}>Ακύρωση</button>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

// ─── SCHEDULE VIEW ───────────────────────────────────────────────────────────
function Schedule({ slots, reload }) {
  const [srv, setSrv] = useState("Group");
  const [date, setDate] = useState(today());
  const [selTimes, setSelTimes] = useState([]);
  const [cap, setCap] = useState(5);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const dayName = DAY_NAMES[new Date(date+"T12:00:00").getDay()];
  const schedule = GROUP_SCHEDULE[dayName]||{};
  const flash = (m,type="ok")=>{ setMsg({m,type}); setTimeout(()=>setMsg(null),3000); };

  const create = async () => {
    setSaving(true);
    let created=0;
    for (const t of selTimes) {
      if (srv==="Group"&&!schedule[t]) { flash(`Δεν υπάρχει Group ${dayName} ${t}`,"danger"); continue; }
      await api.addSlot({ id:uid(), date, time:t, service:srv, type:srv==="Group"?schedule[t]:"", capacity:cap, attendees:[] });
      created++;
    }
    await reload(); setSaving(false); setSelTimes([]);
    if (created>0) flash(`✅ Δημιουργήθηκαν ${created} τμήματα`);
  };

  const todaySlots = slots.filter(s=>s.date===date&&s.service===srv).sort((a,b)=>a.time.localeCompare(b.time));

  return (
    <div className="main fade-up">
      <div className="card">
        <p className="card-title">⚙️ Άνοιγμα Προγράμματος</p>
        <div className="toggle-row">
          {SERVICES.map(s=><button key={s} className={`toggle-btn${srv===s?" active":""}`} onClick={()=>{setSrv(s);setSelTimes([]);setCap(s==="Group"?5:s==="Pilates"?3:2);}}>{s}</button>)}
        </div>
        <Inp label="Ημερομηνία" type="date" value={date} onChange={e=>{setDate(e.target.value);setSelTimes([]);}} />
        <p className="section-title">{dayName} — Επιλογή Ωρών</p>
        <div className="multi-pills-wrap">
          {ALLOWED_HOURS.map(t=>{
            const ok = srv!=="Group"||!!schedule[t];
            return (
              <button key={t} className={`multi-pill${selTimes.includes(t)?" selected":""}`}
                onClick={()=>setSelTimes(prev=>prev.includes(t)?prev.filter(x=>x!==t):[...prev,t])}
                disabled={!ok} style={!ok?{opacity:.3}:{}}>
                {t} {srv==="Group"&&schedule[t]?schedule[t].split(" ")[0]:""}
              </button>
            );
          })}
        </div>
        <Inp label="Θέσεις" type="number" min="1" max="20" value={cap} onChange={e=>setCap(parseInt(e.target.value)||5)} />
        {msg && <div className={`alert-banner alert-${msg.type}`} style={msg.type==="ok"?{background:"#003a20",borderColor:"var(--success)",color:"var(--success)"}:{}}>{msg.m}</div>}
        <button className="btn btn-primary" onClick={create} disabled={selTimes.length===0||saving}>
          {saving?"Δημιουργία...": `🚀 Δημιουργία${selTimes.length>0?` (${selTimes.length})`:""}`}
        </button>
      </div>
      {todaySlots.length>0 && (
        <div className="card">
          <p className="card-title">📋 {date} — {srv}</p>
          {todaySlots.map(s=>(
            <div key={s.id} className="member-row" style={{cursor:"default"}}>
              <span style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:20,color:"var(--accent)"}}>{s.time}</span>
              <span style={{fontSize:13,color:"var(--muted)"}}>{s.type}</span>
              <span style={{fontSize:13}}>{(s.attendees||[]).length}/{s.capacity}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── BOOKING VIEW ────────────────────────────────────────────────────────────
function Booking({ members, slots, reload }) {
  const [selMember, setSelMember] = useState(null);
  const [pin, setPin] = useState("");
  const [pinOk, setPinOk] = useState(false);
  const [cat, setCat] = useState("Group");
  const [date, setDate] = useState(today());
  const [pinErr, setPinErr] = useState(false);
  const [saving, setSaving] = useState(false);

  const m = selMember ? members.find(x=>x.id===selMember.id) : null;

  const book = async (slot) => {
    if (!m) return;
    const k = cat.toLowerCase();
    if ((m[`c_${k}`]||0)<=0) return;
    if (m[`exp_${k}`]&&m[`exp_${k}`]<date) return;
    if ((slot.attendees||[]).length>=slot.capacity) return;
    setSaving(true);
    await api.updateSlot(slot.id, { attendees:[...(slot.attendees||[]),m.id] });
    await api.updateMember(m.id, { [`c_${k}`]:(m[`c_${k}`]||0)-1 });
    await reload(); setSaving(false);
  };

  const cancel = async (slot) => {
    if (!m) return;
    const slotDt = new Date(`${slot.date}T${slot.time}`);
    if (new Date()>=new Date(slotDt.getTime()-5*3600000)) return;
    setSaving(true);
    const k = cat.toLowerCase();
    await api.updateSlot(slot.id, { attendees:(slot.attendees||[]).filter(a=>a!==m.id) });
    await api.updateMember(m.id, { [`c_${k}`]:(m[`c_${k}`]||0)+1 });
    await reload(); setSaving(false);
  };

  if (!selMember) return (
    <div className="main fade-up">
      <div style={{fontFamily:"'Bebas Neue',sans-serif",fontSize:36,color:"var(--accent)",textAlign:"center",padding:"24px 0"}}>ONE WORLD<br/>BY.ME</div>
      <div className="card">
        <p className="card-title">📱 Κράτηση</p>
        <Sel label="Επιλογή Αθλητή" value="" onChange={e=>{const mx=members.find(x=>x.id===e.target.value);setSelMember(mx||null);setPin("");setPinOk(false);setPinErr(false);}}>
          <option value="">— Επίλεξε —</option>
          {members.map(mx=><option key={mx.id} value={mx.id}>{mx.name}</option>)}
        </Sel>
      </div>
    </div>
  );

  if (!pinOk) return (
    <div className="main fade-up">
      <button className="btn btn-ghost btn-sm" style={{width:"fit-content"}} onClick={()=>setSelMember(null)}>← Πίσω</button>
      <div className="card">
        <p className="card-title">🔐 PIN για {m?.name}</p>
        <Inp type="password" label="PIN" value={pin} onChange={e=>{setPin(e.target.value);setPinErr(false);}} placeholder="•••••" />
        {pinErr && <p style={{color:"var(--accent2)",fontSize:13,marginBottom:8}}>Λάθος PIN</p>}
        <button className="btn btn-primary" onClick={()=>{ if(m&&pin===m.pin){setPinOk(true);setPinErr(false);}else setPinErr(true); }}>Είσοδος</button>
      </div>
    </div>
  );

  if (!m) return <div className="main"><p className="empty">Φόρτωση...</p></div>;

  const k = cat.toLowerCase();
  const credits = m[`c_${k}`]||0;
  const expiry = m[`exp_${k}`]||"";
  const docExpired = m.doc_expiry&&m.doc_expiry<today();
  const filtered = slots.filter(s=>s.service===cat&&s.date===date).sort((a,b)=>a.time.localeCompare(b.time));

  return (
    <div className="main fade-up">
      <button className="btn btn-ghost btn-sm" style={{width:"fit-content"}} onClick={()=>{setSelMember(null);setPinOk(false);}}>← Αποσύνδεση</button>
      {docExpired && <div className="alert-banner alert-danger">🩺 Το ιατρικό σου έχει λήξει!</div>}
      <div className="credits-display">
        <div><div className="credits-label">{cat} Credits</div><div className="credits-num">{credits}</div></div>
        <div style={{textAlign:"right"}}><div className="credits-label">Λήξη</div><div style={{fontSize:14,marginTop:4}}>{formatDate(expiry)||"—"}</div></div>
      </div>
      <div className="toggle-row">
        {SERVICES.map(s=><button key={s} className={`toggle-btn${cat===s?" active":""}`} onClick={()=>setCat(s)}>{s}</button>)}
      </div>
      <Inp label="Ημερομηνία" type="date" value={date} onChange={e=>setDate(e.target.value)} />
      {filtered.length===0 && <p className="empty">Δεν υπάρχουν διαθέσιμα τμήματα</p>}
      {filtered.map(s=>{
        const isBooked=(s.attendees||[]).includes(m.id);
        const isFull=(s.attendees||[]).length>=s.capacity;
        const slotDt=new Date(`${s.date}T${s.time}`);
        const canCancel=new Date()<new Date(slotDt.getTime()-5*3600000);
        const canBook=!isBooked&&!isFull&&credits>0&&(!expiry||date<=expiry);
        return (
          <div key={s.id} className="slot-card">
            <div className="slot-header">
              <div><div className="slot-time">{s.time}</div><div className="slot-type">{s.type}</div></div>
              <div style={{textAlign:"right"}}>
                <div className={`slot-cap${isFull?" cap-full":""}`}>{(s.attendees||[]).length}/{s.capacity}</div>
                {isBooked
                  ? canCancel
                    ? <button className="btn btn-danger btn-sm" style={{marginTop:6}} onClick={()=>cancel(s)} disabled={saving}>❌ Ακύρωση</button>
                    : <span style={{fontSize:11,color:"var(--muted)"}}>🚫 &lt;5ω</span>
                  : canBook
                    ? <button className="btn btn-primary btn-sm" style={{marginTop:6,width:"auto"}} onClick={()=>book(s)} disabled={saving}>Κράτηση</button>
                    : <span style={{fontSize:11,color:"var(--muted)"}}>{isFull?"Πλήρης":"—"}</span>
                }
              </div>
            </div>
            {isBooked && <div className="booked-label">✓ Έχεις κράτηση</div>}
          </div>
        );
      })}
    </div>
  );
}

// ─── ROOT APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [members, setMembers] = useState([]);
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState("booking");
  const [showLogin, setShowLogin] = useState(false);
  const [adminPwd, setAdminPwd] = useState("");
  const [adminErr, setAdminErr] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [m, s] = await Promise.all([api.getMembers(), api.getSlots()]);
      setMembers(m); setSlots(s); setError(null);
    } catch(e) { setError("Σφάλμα σύνδεσης με τη βάση δεδομένων. Έλεγξε τη σύνδεσή σου."); }
  }, []);

  useEffect(()=>{ reload().finally(()=>setLoading(false)); }, [reload]);

  // Auto-refresh every 30s
  useEffect(()=>{ const t=setInterval(reload,30000); return ()=>clearInterval(t); },[reload]);

  const adminTabs = [
    {id:"members",label:"Αθλητές",icon:"👥"},
    {id:"checkin",label:"Check-in",icon:"✅"},
    {id:"schedule",label:"Ώρες",icon:"⚙️"},
    {id:"booking",label:"Κράτηση",icon:"📱"},
  ];

  return (
    <>
      <style>{css}</style>
      <div className="app">
        <div className="header">
          <span className="header-title">ONE WORLD BY.ME</span>
          <div style={{display:"flex",gap:8,alignItems:"center"}}>
            {isAdmin && <span className="admin-badge">Admin</span>}
            <button className="btn btn-ghost btn-sm" onClick={()=>{
              if(isAdmin){setIsAdmin(false);setTab("booking");setShowLogin(false);}
              else setShowLogin(true);
            }}>{isAdmin?"Έξοδος":"🔐"}</button>
          </div>
        </div>

        {showLogin && !isAdmin && (
          <div className="login-wrap fade-up">
            <div className="login-logo">ONE WORLD<br/>BY.ME</div>
            <p className="login-sub">Σύνδεση Διαχειριστή</p>
            <div className="card" style={{width:"100%",maxWidth:320}}>
              <Inp type="password" label="Κωδικός Admin" value={adminPwd} onChange={e=>{setAdminPwd(e.target.value);setAdminErr(false);}} placeholder="••••" />
              {adminErr && <p style={{color:"var(--accent2)",fontSize:13,marginBottom:8}}>Λάθος κωδικός</p>}
              <button className="btn btn-primary" onClick={()=>{
                if(adminPwd===ADMIN_PASSWORD){setIsAdmin(true);setShowLogin(false);setTab("members");setAdminPwd("");}
                else setAdminErr(true);
              }}>Είσοδος</button>
              <button className="btn btn-ghost" style={{width:"100%",marginTop:8}} onClick={()=>setShowLogin(false)}>Ακύρωση</button>
            </div>
          </div>
        )}

        {!showLogin && (
          <>
            {loading ? <Spinner /> : error ? (
              <div className="main"><div className="alert-banner alert-danger">{error}<br/><br/><button className="btn btn-ghost btn-sm" onClick={reload}>Δοκίμασε ξανά</button></div></div>
            ) : (
              <>
                {isAdmin && (
                  <nav className="nav">
                    {adminTabs.map(t=>(
                      <button key={t.id} className={`nav-btn${tab===t.id?" active":""}`} onClick={()=>setTab(t.id)}>
                        <span className="nav-icon">{t.icon}</span>{t.label}
                      </button>
                    ))}
                  </nav>
                )}
                {tab==="members" && isAdmin && <Members members={members} slots={slots} reload={reload} />}
                {tab==="checkin" && isAdmin && <CheckIn members={members} slots={slots} reload={reload} />}
                {tab==="schedule" && isAdmin && <Schedule slots={slots} reload={reload} />}
                {(tab==="booking" || !isAdmin) && <Booking members={members} slots={slots} reload={reload} />}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
