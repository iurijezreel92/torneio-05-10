(function(){
const STORAGE_KEY="ct-rj-torneio-2024";
const {useEffect,useMemo,useState}=React;

function uid(){return Math.random().toString(36).slice(2,9);}
function allPairs(teams){
  const matches=[];
  for(let i=0;i<teams.length;i++){
    for(let j=i+1;j<teams.length;j++){
      matches.push({id:uid(), t1:teams[i], t2:teams[j], s1:"", s2:""});
    }
  }
  return matches;
}
function readStore(){try{const raw=localStorage.getItem(STORAGE_KEY);return raw?JSON.parse(raw):null;}catch{return null;}}
function writeStore(d){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(d));}catch{}}
function normalizeNumber(v){if(v===""||v==null)return null;const n=Number(v);return Number.isFinite(n)?n:null;}

// Standings: Wins first; then Points For (PF); then alphabetical
function computeStandings(group){
  const table=group.teams.map(n=>({name:n,J:0,V:0,D:0,PF:0,PC:0,S:0}));
  const idx=Object.fromEntries(table.map((r,i)=>[r.name,i]));
  group.matches.forEach(m=>{
    const a=idx[m.t1], b=idx[m.t2];
    const s1=normalizeNumber(m.s1), s2=normalizeNumber(m.s2);
    if(a===undefined||b===undefined||s1===null||s2===null) return;
    const A=table[a], B=table[b];
    A.J++; B.J++;
    A.PF+=s1; A.PC+=s2; A.S=A.PF-A.PC;
    B.PF+=s2; B.PC+=s1; B.S=B.PF-B.PC;
    if(s1>s2){ A.V++; B.D++; } else if(s2>s1){ B.V++; A.D++; }
  });
  const sorted=[...table].sort((x,y)=>{
    if(y.V!==x.V) return y.V-x.V;       // 1º Vitórias
    if(y.PF!==x.PF) return y.PF-x.PF;   // 2º Pontos Feitos (PF)
    return x.name.localeCompare(y.name);
  });
  return {sorted, table};
}

const DEFAULT_GROUPS=[
 {key:"A",teams:["Digão & Priscila","Tipóia & Vitória","Uanderson & Júlia","Ícaro & Camile"]},
 {key:"B",teams:["Quesia & Breno","Evernison & Rilare","Biel & Ana","Yuri & Mana"]},
 {key:"C",teams:["Tony & Jamile","Teló & Sofia","Dagoberto & Paula","Roger & Luiza"]},
 {key:"D",teams:["Sofia & Miguel","Enzo & Keila","Letícia & Gilmar","Roberto & Hanna"]},
].map(g=>({...g,id:uid(),matches:allPairs(g.teams)}));

const Card=({children,className=""})=><div className={"rounded-2xl shadow-lg p-4 bg-white/90 backdrop-blur border border-slate-200 "+className}>{children}</div>;
const Heading=({children})=><h2 className="text-xl font-bold tracking-tight">{children}</h2>;
const Subtle=({children})=><p className="text-slate-500 text-sm">{children}</p>;
const NumberInput=({value,onChange,placeholder})=>(<input inputMode="numeric" className="w-16 rounded-lg border px-2 py-1 text-center focus:ring focus:ring-emerald-300" value={value} onChange={e=>onChange(e.target.value.replace(/[^0-9]/g,''))} placeholder={placeholder}/>);

function GroupCard({group,onUpdate}){
  const {sorted}=computeStandings(group);
  function setScore(id,field,value){
    const matches=group.matches.map(m=>m.id===id?{...m,[field]:value}:m);
    onUpdate({...group,matches});
  }
  function clearGroup(){
    const matches=group.matches.map(m=>({...m,s1:"",s2:""}));
    onUpdate({...group,matches});
  }
  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <Heading>Grupo {group.key}</Heading>
        <button className="text-xs underline" onClick={clearGroup}>Zerar placares</button>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        {group.matches.map(m=>(
          <div key={m.id} className="flex items-center justify-between gap-2 rounded-xl border p-3">
            <div className="flex-1">
              <div className="font-medium">{m.t1}</div>
              <div className="font-medium">{m.t2}</div>
            </div>
            <div className="flex items-center gap-2">
              <NumberInput value={m.s1} onChange={v=>setScore(m.id,'s1',v)} placeholder="0"/>
              <span className="font-bold">×</span>
              <NumberInput value={m.s2} onChange={v=>setScore(m.id,'s2',v)} placeholder="0"/>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <Subtle>Critério de desempate: <strong>Vitórias</strong> → <strong>Pontos Feitos (PF)</strong></Subtle>
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b">
                <th className="py-2">Col</th>
                <th>Dupla</th>
                <th className="text-center">J</th>
                <th className="text-center">V</th>
                <th className="text-center">D</th>
                <th className="text-center">PF</th>
                <th className="text-center">PC</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r,i)=>(
                <tr key={r.name} className="border-b last:border-0">
                  <td className="py-1 pr-2 font-semibold">{i+1}º</td>
                  <td className="py-1">{r.name}</td>
                  <td className="text-center">{r.J}</td>
                  <td className="text-center">{r.V}</td>
                  <td className="text-center">{r.D}</td>
                  <td className="text-center">{r.PF}</td>
                  <td className="text-center">{r.PC}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}

// Knockout manual: todos os campos editáveis (sem propagação automática)
function Knockout({groups,bracket,setBracket}){
  const defaultB={
    qf1:{t1:'',t2:'',s1:'',s2:''}, qf2:{t1:'',t2:'',s1:'',s2:''},
    qf3:{t1:'',t2:'',s1:'',s2:''}, qf4:{t1:'',t2:'',s1:'',s2:''},
    sf1:{t1:'',t2:'',s1:'',s2:''}, sf2:{t1:'',t2:'',s1:'',s2:''},
    ff:{t1:'',t2:'',s1:'',s2:''},
  };
  useEffect(()=>{ setBracket(b=>({...defaultB,...(b||{})})); },[]);
  function setMatch(k,f,v){ setBracket(b=>({...b,[k]:{...(b[k]||{}),[f]:v}})); }
  function fillQFsFromGroups(){
    const picks={};
    groups.forEach(g=>{ const {sorted}=computeStandings(g); picks[g.key]={first:sorted[0]?.name||'', second:sorted[1]?.name||''}; });
    const next={
      qf1:{t1:picks.A?.first||'A1', t2:picks.B?.second||'B2', s1:'',s2:''},
      qf2:{t1:picks.B?.first||'B1', t2:picks.A?.second||'A2', s1:'',s2:''},
      qf3:{t1:picks.C?.first||'C1', t2:picks.D?.second||'D2', s1:'',s2:''},
      qf4:{t1:picks.D?.first||'D1', t2:picks.C?.second||'C2', s1:'',s2:''},
    };
    setBracket(b=>({...b,...next}));
  }
  const MatchRow=({code,m})=>(
    <div className="flex items-center justify-between gap-2 rounded-xl border p-3">
      <div className="w-20 text-xs font-semibold text-slate-500">{code.toUpperCase()}</div>
      <div className="flex-1 grid grid-cols-2 gap-2">
        <input className="rounded-lg border px-2 py-1" value={m.t1||''} onChange={e=>setMatch(code,'t1',e.target.value)} placeholder="Time 1"/>
        <input className="rounded-lg border px-2 py-1" value={m.t2||''} onChange={e=>setMatch(code,'t2',e.target.value)} placeholder="Time 2"/>
      </div>
      <div className="flex items-center gap-2">
        <NumberInput value={m.s1||''} onChange={v=>setMatch(code,'s1',v)}/>
        <span className="font-bold">×</span>
        <NumberInput value={m.s2||''} onChange={v=>setMatch(code,'s2',v)}/>
      </div>
    </div>
  );
  const b=bracket||defaultB;
  return (
    <Card className="border-emerald-200">
      <div className="flex items-center justify-between mb-3">
        <Heading>Mata‑Mata (preenchimento manual)</Heading>
        <button className="text-sm underline" onClick={fillQFsFromGroups}>Preencher QFs (A1×B2 • B1×A2 • C1×D2 • D1×C2)</button>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <MatchRow code="qf1" m={b.qf1}/>
        <MatchRow code="qf2" m={b.qf2}/>
        <MatchRow code="qf3" m={b.qf3}/>
        <MatchRow code="qf4" m={b.qf4}/>
      </div>
      <div className="grid md:grid-cols-2 gap-3 mt-3">
        <MatchRow code="sf1" m={b.sf1}/>
        <MatchRow code="sf2" m={b.sf2}/>
      </div>
      <div className="grid gap-3 mt-3">
        <MatchRow code="ff" m={b.ff}/>
      </div>
    </Card>
  );
}

function App(){
  const persisted=readStore();
  const [groups,setGroups]=useState(persisted?.groups||DEFAULT_GROUPS);
  const [bracket,setBracket]=useState(persisted?.bracket||{});
  useEffect(()=>{ writeStore({groups,bracket}); },[groups,bracket]);
  function updateGroup(next){ setGroups(gs=>gs.map(g=>g.id===next.id?next:g)); }
  return (
    <div>
      <header className="py-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">1º Torneio Misto CT Rodrigo Jesus</h1>
          <p className="text-sm text-slate-600">Arena da Praça da Mangueira – Vida Nova • 05/10 • a partir das 08h</p>
        </div>
        <button onClick={()=>{
          if(!confirm('Zerar todos os placares (grupos + mata‑mata)?')) return;
          const fresh=DEFAULT_GROUPS.map(g=>({...g,id:uid(),matches:allPairs(g.teams)}));
          setGroups(fresh); setBracket({}); writeStore({groups:fresh, bracket:{}});
        }} className="rounded-xl bg-slate-800 text-white px-3 py-2 text-sm hover:opacity-90">Zerar tudo</button>
      </header>

      <main className="pb-20">
        <div className="grid md:grid-cols-2 gap-4">
          {groups.map(g=>(<GroupCard key={g.id} group={g} onUpdate={updateGroup}/>))}
        </div>
        <div className="mt-6">
          <Knockout groups={groups} bracket={bracket} setBracket={setBracket}/>
        </div>
      </main>

      <footer className="py-8 text-center text-sm text-slate-500">
        Unidos pelo vôlei e pela amizade • Dados salvos automaticamente no dispositivo (localStorage)
      </footer>
    </div>
  );
}

const root=ReactDOM.createRoot(document.getElementById('root'));
root.render(<App/>);
})();