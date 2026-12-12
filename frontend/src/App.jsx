import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { 
  ArrowDownCircle, ArrowUpCircle, PlusCircle, ListOrdered, Check, X, 
  Edit3, Trash2, Undo2, Redo2, FolderGit2, ChevronDown, ChevronUp, 
  AlertTriangle, MoreVertical, BarChart2, Calendar, Tag, GitCompare, Plus,
  LogOut, User, Lock, Mail, UserPlus, LogIn, KeyRound, ArrowLeft
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

export const LUNI = [
  { valoare: 1, nume: 'IANUARIE', scurt: 'IAN' },
  { valoare: 2, nume: 'FEBRUARIE', scurt: 'FEB' },
  { valoare: 3, nume: 'MARTIE', scurt: 'MAR' },
  { valoare: 4, nume: 'APRILIE', scurt: 'APR' },
  { valoare: 5, nume: 'MAI', scurt: 'MAI' },
  { valoare: 6, nume: 'IUNIE', scurt: 'IUN' },
  { valoare: 7, nume: 'IULIE', scurt: 'IUL' },
  { valoare: 8, nume: 'AUGUST', scurt: 'AUG' },
  { valoare: 9, nume: 'SEPTEMBRIE', scurt: 'SEP' },
  { valoare: 10, nume: 'OCTOMBRIE', scurt: 'OCT' },
  { valoare: 11, nume: 'NOIEMBRIE', scurt: 'NOI' },
  { valoare: 12, nume: 'DECEMBRIE', scurt: 'DEC' }
];

export const CATEGORII_VENITURI = [
  'firma', 'economii', 'diverse', 'vanzari', 'investitii', 'chirie', 'pensie', 'protocol'
];

export const CATEGORII_CHELTUIELI = [
  'alimente', 'bauturi', 'medicale', 'haine', 'achizitii', 'distractii', 'educatie',
  'protocol', 'hobby', 'servicii', 'locuinta', 'investitii', 'amenajari', 'juridica',
  'turism', 'firma', 'impozite', 'amenzi'
];

const PALETA_PLACINTA = [
  '#6366f1', '#ec4899', '#3b82f6', '#8b5cf6', '#06b6d4', '#d946ef', 
  '#84cc16', '#a855f7', '#0ea5e9', '#f43f5e', '#64748b', '#4f46e5',
  '#e11d48', '#2563eb', '#7c3aed', '#db2777', '#0284c7', '#9333ea'
];

const CULORI_ANI = ['#f59e0b', '#38bdf8', '#c084fc'];

function BadgerLogo({ className = "w-14 h-14" }) {
  return (
    <svg 
      viewBox="0 0 512 512" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} flex-shrink-0`}
    >
      <path 
        d="M130 90 L180 140 L332 140 L382 90 C410 140 455 230 455 260 L345 425 L256 470 L167 425 L57 260 C57 230 102 140 130 90 Z" 
        fill="#0f172a" 
        stroke="#ffffff" 
        strokeWidth="28" 
        strokeLinejoin="round" 
      />
      <path 
        d="M190 140 C145 220 145 320 215 410 L167 425 L85 270 C100 210 140 160 190 140 Z" 
        fill="#ffffff" 
      />
      <path 
        d="M322 140 C367 220 367 320 297 410 L345 425 L427 270 C412 210 372 160 322 140 Z" 
        fill="#ffffff" 
      />
      <circle cx="175" cy="275" r="16" fill="#0f172a" />
      <circle cx="337" cy="275" r="16" fill="#0f172a" />
      <path 
        d="M225 430 Q256 410 287 430 L280 445 Q256 460 232 445 Z" 
        fill="#ffffff" 
      />
    </svg>
  );
}

function BigYearInput({ value, onChange }) {
  const anNum = Number(value) || new Date().getFullYear();

  return (
    <div className="relative flex items-center">
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-4 pr-12 py-3 text-base text-white focus:outline-none focus:border-indigo-500 font-medium [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
      />
      <div className="absolute right-1.5 flex flex-col items-center justify-center gap-0.5">
        <button
          type="button"
          onClick={() => onChange(anNum + 1)}
          className="p-1 hover:bg-slate-700 text-slate-300 hover:text-white rounded-md transition cursor-pointer"
          title="Crește anul"
        >
          <ChevronUp className="w-4 h-4 stroke-[3]" />
        </button>
        <button
          type="button"
          onClick={() => onChange(anNum - 1)}
          className="p-1 hover:bg-slate-700 text-slate-300 hover:text-white rounded-md transition cursor-pointer"
          title="Scade anul"
        >
          <ChevronDown className="w-4 h-4 stroke-[3]" />
        </button>
      </div>
    </div>
  );
}

function HistogramViewer({ data, isExpense }) {
  if (!data || !Array.isArray(data) || data.length === 0) return null;

  const maxVal = Math.max(...data.map(d => Number(d.suma) || 0), 100);
  const width = 1000;
  const height = 470;
  const paddingLeft = 75;
  const paddingRight = 30;
  const paddingTop = 30;
  const paddingBottom = 55;

  const chartW = width - paddingLeft - paddingRight;
  const chartH = height - paddingTop - paddingBottom;
  const segmentWidth = chartW / 12;
  const barWidth = segmentWidth * 0.55;

  const color = isExpense ? '#f59e0b' : '#14b8a6';

  return (
    <div className="w-full h-full flex flex-col justify-between bg-slate-950 p-6 rounded-3xl border border-slate-800 shadow-inner">
      <div className="flex justify-between items-center text-sm font-semibold text-slate-400 mb-2 px-2">
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }}></span>
          Suma (RON)
        </span>
        <span>Lună</span>
      </div>
      <div className="flex-1 flex items-center justify-center">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = height - paddingBottom - ratio * chartH;
            const val = Math.round(ratio * maxVal);
            return (
              <g key={ratio}>
                <line x1={paddingLeft} y1={y} x2={width - paddingRight} y2={y} stroke="#334155" strokeDasharray="4 4" strokeWidth="1" />
                <text x={paddingLeft - 14} y={y + 5} fill="#94a3b8" fontSize="13" fontWeight="bold" textAnchor="end">{val}</text>
              </g>
            );
          })}

          {data.map((d, index) => {
            const val = Number(d.suma) || 0;
            const bH = (val / maxVal) * chartH;
            const xCenter = paddingLeft + index * segmentWidth + segmentWidth / 2;
            const x = xCenter - barWidth / 2;
            const y = height - paddingBottom - bH;

            return (
              <g key={index}>
                <line 
                  x1={paddingLeft + (index + 1) * segmentWidth} 
                  y1={paddingTop} 
                  x2={paddingLeft + (index + 1) * segmentWidth} 
                  y2={height - paddingBottom} 
                  stroke="#1e293b" 
                  strokeWidth="1" 
                />

                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={bH}
                  fill={color}
                  rx="5"
                  className="transition-all hover:opacity-80"
                />

                <text
                  x={xCenter}
                  y={height - paddingBottom + 22}
                  fill="#cbd5e1"
                  fontSize="12"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {d.eticheta}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function PieChartViewer({ data }) {
  if (!data || !Array.isArray(data) || data.length === 0) return null;

  const total = data.reduce((acc, cur) => acc + (Number(cur.suma) || 0), 0);
  const itemsCuSuma = data.filter(d => (Number(d.suma) || 0) > 0);

  if (total === 0 || itemsCuSuma.length === 0) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-slate-950 p-6 rounded-3xl border border-slate-800 text-slate-500 text-sm">
        Nu există date de afișat pentru această lună (Total = 0,00 RON).
      </div>
    );
  }

  const radius = 135;
  const cx = 175;
  const cy = 175;
  const isSingle = itemsCuSuma.length === 1;

  let accumulatedAngle = 0;
  const slices = itemsCuSuma.map((item, idx) => {
    const val = Number(item.suma) || 0;
    const sliceAngle = (val / total) * 360;
    const startAngle = accumulatedAngle;
    const endAngle = accumulatedAngle + sliceAngle;
    accumulatedAngle += sliceAngle;

    const startRad = (startAngle - 90) * (Math.PI / 180);
    const endRad = (endAngle - 90) * (Math.PI / 180);

    const x1 = cx + radius * Math.cos(startRad);
    const y1 = cy + radius * Math.sin(startRad);
    const x2 = cx + radius * Math.cos(endRad);
    const y2 = cy + radius * Math.sin(endRad);

    const largeArc = sliceAngle > 180 ? 1 : 0;
    const pathD = `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    const c = PALETA_PLACINTA[idx % PALETA_PLACINTA.length];
    const pct = ((val / total) * 100).toFixed(1);

    return { ...item, pathD, color: c, pct };
  });

  return (
    <div className="w-full h-full flex flex-col lg:flex-row items-center justify-between gap-6 bg-slate-950 p-6 rounded-3xl border border-slate-800 shadow-inner">
      <div className="flex-1 flex items-center justify-center">
        <svg viewBox="0 0 350 350" className="w-72 h-72 overflow-visible">
          {isSingle ? (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill={slices[0].color}
              stroke="#090d16"
              strokeWidth="2"
              className="hover:opacity-90 transition-opacity"
            />
          ) : (
            slices.map((s, idx) => (
              <path
                key={idx}
                d={s.pathD}
                fill={s.color}
                stroke="#090d16"
                strokeWidth="2"
                className="hover:opacity-90 transition-opacity"
              />
            ))
          )}
        </svg>
      </div>

      <div className="flex-1 max-h-[420px] overflow-y-auto pr-2 space-y-2 w-full">
        {slices.map((s, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs md:text-sm bg-slate-900/70 p-2.5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2.5 truncate">
              <span className="w-3.5 h-3.5 rounded-full flex-shrink-0" style={{ backgroundColor: s.color }}></span>
              <span className="capitalize font-semibold text-slate-200 truncate">{s.cheie}</span>
            </div>
            <div className="flex items-center gap-3 text-right">
              <span className="font-bold text-white">{Number(s.suma).toLocaleString('ro-RO', { minimumFractionDigits: 2 })} RON</span>
              <span className="text-slate-400 font-bold w-12">{s.pct}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MultiLineComparisonChart({ data, aniSelectati, tipAxa }) {
  if (!data || !Array.isArray(data) || data.length === 0 || !aniSelectati || aniSelectati.length === 0) {
    return null;
  }

  let maxVal = 100;
  data.forEach(d => {
    aniSelectati.forEach(an => {
      const v = Number(d?.valori?.[an]) || 0;
      if (v > maxVal) maxVal = v;
    });
  });

  const width = 1200;
  const height = 520;
  const paddingX = 85;
  const paddingY = 60;

  const chartW = width - paddingX * 2;
  const chartH = height - paddingY * 2;

  const linesPerAn = aniSelectati.map((an, aIdx) => {
    const color = CULORI_ANI[aIdx % CULORI_ANI.length];
    const points = data.map((d, index) => {
      const val = Number(d?.valori?.[an]) || 0;
      const x = paddingX + (index / (data.length - 1 || 1)) * chartW;
      const y = height - paddingY - (val / maxVal) * chartH;
      return { x, y, val, an, color, eticheta: d?.eticheta || '' };
    });

    const pathD = points.reduce((acc, p, i) => `${acc} ${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`, '');
    return { an, color, points, pathD };
  });

  return (
    <div className="w-full bg-slate-950 p-6 md:p-8 rounded-3xl border border-slate-800 shadow-2xl">
      <div className="flex flex-wrap justify-between items-center text-sm font-semibold text-slate-400 mb-6 px-2 gap-4 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-6">
          <span className="text-slate-400 text-xs uppercase tracking-wider font-bold">Legendă Ani:</span>
          {linesPerAn.map(l => (
            <span key={l.an} className="flex items-center gap-2">
              <span className="w-3.5 h-3.5 rounded-full ring-2 ring-slate-900" style={{ backgroundColor: l.color }}></span>
              <span className="font-black text-white text-base">Anul {l.an}</span>
            </span>
          ))}
        </div>
        <span className="text-slate-400 font-bold">Axa orizontală: {tipAxa}</span>
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto min-w-[850px] overflow-visible">
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = height - paddingY - ratio * chartH;
            const val = Math.round(ratio * maxVal);
            return (
              <g key={ratio}>
                <line x1={paddingX} y1={y} x2={width - paddingX} y2={y} stroke="#1e293b" strokeDasharray="4 4" strokeWidth="1.2" />
                <text x={paddingX - 16} y={y + 5} fill="#64748b" fontSize="12" fontWeight="bold" textAnchor="end">{val}</text>
              </g>
            );
          })}

          {linesPerAn.map(l => (
            <path 
              key={l.an} 
              d={l.pathD} 
              fill="none" 
              stroke={l.color} 
              strokeWidth="3.5" 
              strokeLinecap="round" 
              strokeLinejoin="round" 
            />
          ))}

          {data.map((d, index) => {
            const x = paddingX + (index / (data.length - 1 || 1)) * chartW;

            const byVal = {};
            linesPerAn.forEach(l => {
              const p = l.points[index];
              const safeVal = Number(p.val) || 0;
              const k = safeVal.toFixed(2);
              if (!byVal[k]) byVal[k] = [];
              byVal[k].push(p);
            });

            const uniquePoints = Object.values(byVal);

            return (
              <g key={index}>
                {uniquePoints.map((grp, gIdx) => {
                  const y = grp[0].y;
                  const val = grp[0].val;

                  if (grp.length === 1) {
                    const p = grp[0];
                    return (
                      <g key={gIdx}>
                        <circle cx={p.x} cy={p.y} r={6} fill={p.color} stroke="#090d16" strokeWidth="2.5" />
                        <text
                          x={p.x}
                          y={p.y - 12}
                          fill="#f8fafc"
                          fontSize="11"
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          {Number(val).toLocaleString('ro-RO')}
                        </text>
                      </g>
                    );
                  } else {
                    return (
                      <g key={gIdx}>
                        {grp.map((p, idx) => {
                          const r = 8.5 - idx * 2.5;
                          return (
                            <circle
                              key={p.an}
                              cx={x}
                              cy={y}
                              r={r}
                              fill={idx === grp.length - 1 ? p.color : 'none'}
                              stroke={p.color}
                              strokeWidth="2.5"
                            />
                          );
                        })}
                        <text
                          x={x}
                          y={y - 14}
                          fill="#f8fafc"
                          fontSize="11"
                          fontWeight="black"
                          textAnchor="middle"
                        >
                          {Number(val).toLocaleString('ro-RO')}
                        </text>
                      </g>
                    );
                  }
                })}

                <text 
                  x={x} 
                  y={height - paddingY + 24} 
                  fill="#cbd5e1" 
                  fontSize={data.length > 12 ? "11" : "13"} 
                  fontWeight="bold" 
                  textAnchor="middle"
                >
                  {d?.eticheta || ''}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// 4. ECRANUL DE AUTENTIFICARE / ÎNREGISTRARE / RESETARE PAROLĂ
function AuthScreen({ onLoginSuccess }) {
  const [viewMode, setViewMode] = useState('login');
  const [identifier, setIdentifier] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (viewMode === 'register') {
        const res = await axios.post(`${API_URL}/auth/register`, {
          username,
          email,
          password
        });
        onLoginSuccess(res.data);
      } else if (viewMode === 'login') {
        const res = await axios.post(`${API_URL}/auth/login`, {
          identifier,
          password
        });
        onLoginSuccess(res.data);
      } else if (viewMode === 'forgot') {
        const res = await axios.post(`${API_URL}/auth/reset-password`, {
          identifier,
          newPassword
        });
        setSuccessMsg(res.data.message || 'Parola a fost resetată!');
        setPassword('');
        setNewPassword('');
        setTimeout(() => {
          setViewMode('login');
          setSuccessMsg(null);
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'A apărut o eroare la procesare.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-slate-100 font-sans">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 md:p-10 shadow-2xl space-y-8">
        <div className="text-center flex flex-col items-center">
          <BadgerLogo className="w-20 h-20 mb-3" />
          <h1 className="text-3xl md:text-4xl font-black tracking-wider text-white">BADGER</h1>
          <p className="text-slate-400 text-sm mt-1">Management Financiar Personal Securizat</p>
        </div>

        {viewMode !== 'forgot' ? (
          <div className="flex bg-slate-950 p-1.5 rounded-2xl border border-slate-800">
            <button
              type="button"
              onClick={() => { setViewMode('login'); setError(null); setSuccessMsg(null); }}
              className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer ${
                viewMode === 'login' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" /> Conectare
            </button>
            <button
              type="button"
              onClick={() => { setViewMode('register'); setError(null); setSuccessMsg(null); }}
              className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer ${
                viewMode === 'register' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Cont Nou
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <button
              type="button"
              onClick={() => { setViewMode('login'); setError(null); setSuccessMsg(null); }}
              className="text-indigo-400 hover:text-indigo-300 text-sm font-semibold flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Înapoi la Conectare
            </button>
            <span className="text-sm font-bold text-slate-300">Resetare Parolă</span>
          </div>
        )}

        {error && (
          <div className="p-4 bg-rose-950/80 border border-rose-800 text-rose-300 text-sm rounded-xl flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 bg-emerald-950/80 border border-emerald-800 text-emerald-300 text-sm rounded-xl flex items-center gap-2.5">
            <Check className="w-5 h-5 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {viewMode === 'register' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Nume Utilizator</label>
                <div className="relative flex items-center">
                  <User className="absolute left-4 w-5 h-5 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Adresă Email</label>
                <div className="relative flex items-center">
                  <Mail className="absolute left-4 w-5 h-5 text-slate-500" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Parolă</label>
                <div className="relative flex items-center">
                  <Lock className="absolute left-4 w-5 h-5 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </>
          )}

          {viewMode === 'login' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Utilizator sau Email</label>
                <div className="relative flex items-center">
                  <User className="absolute left-4 w-5 h-5 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-slate-400">Parolă</label>
                  <button
                    type="button"
                    onClick={() => { setViewMode('forgot'); setError(null); setSuccessMsg(null); }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
                  >
                    Ai uitat parola?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <Lock className="absolute left-4 w-5 h-5 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </>
          )}

          {viewMode === 'forgot' && (
            <>
              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Emailul sau Utilizatorul Contului</label>
                <div className="relative flex items-center">
                  <User className="absolute left-4 w-5 h-5 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-400 mb-2">Noua Parolă Dorită</label>
                <div className="relative flex items-center">
                  <KeyRound className="absolute left-4 w-5 h-5 text-slate-500" />
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl font-bold text-base bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer shadow-lg disabled:opacity-50 mt-4"
          >
            {loading ? 'Se procesează...' : viewMode === 'register' ? 'Creează Contul' : viewMode === 'login' ? 'Intră în Cont' : 'Schimbă Parola'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState('cheltuieli');
  const [inregistrariRecente, setInregistrariRecente] = useState([]);
  const [proiecte, setProiecte] = useState([]);
  const [aniDisponibili, setAniDisponibili] = useState([]);
  const [historyStatus, setHistoryStatus] = useState({ canUndo: false, canRedo: false });
  const [isProcessing, setIsProcessing] = useState(false);

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const [form, setForm] = useState({
    an: currentYear,
    luna: currentMonth,
    suma: '',
    tip: CATEGORII_CHELTUIELI[0],
    descriere: '',
    proiect_id: ''
  });

  const [numeProiectNou, setNumeProiectNou] = useState('');
  const [expandedProiectId, setExpandedProiectId] = useState(null);
  const [proiectInregistrari, setProiectInregistrari] = useState({});
  const [editingProiectId, setEditingProiectId] = useState(null);
  const [editProiectNume, setEditProiectNume] = useState('');
  const [deleteModalProiect, setDeleteModalProiect] = useState(null);
  const [modalInregistrari, setModalInregistrari] = useState([]);

  // CASETA 1
  const [isOpenCaseta1, setIsOpenCaseta1] = useState(false);
  const [anTip, setAnTip] = useState(currentYear);
  const [tipSelectat, setTipSelectat] = useState('TOATE');
  const [dateAnTip, setDateAnTip] = useState(null);

  // CASETA 2
  const [isOpenCaseta2, setIsOpenCaseta2] = useState(false);
  const [anLuna, setAnLuna] = useState(currentYear);
  const [lunaSelectata, setLunaSelectata] = useState(currentMonth);
  const [dateAnLuna, setDateAnLuna] = useState(null);

  // CASETA 3: Analiză Anuală Comparativă
  const [isOpenCasetaMultiAn, setIsOpenCasetaMultiAn] = useState(false);
  const [aniComparati, setAniComparati] = useState([currentYear]);
  const [subCasetaActiva, setSubCasetaActiva] = useState(null); 
  const [compTipSelectat, setCompTipSelectat] = useState('TOATE');
  const [compLunaSelectata, setCompLunaSelectata] = useState(currentMonth);
  const [dateComparatie, setDateComparatie] = useState(null);

  const [editingKey, setEditingKey] = useState(null);
  const [editForm, setEditForm] = useState({ an: '', luna: 1, suma: '', tip: '', descriere: '', proiect_id: '' });
  const [activeActionMenuKey, setActiveActionMenuKey] = useState(null);
  const [msg, setMsg] = useState(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await axios.get(`${API_URL}/auth/me`);
        if (res.data?.user) {
          setCurrentUser(res.data.user);
        }
      } catch (err) {
        console.warn('Nu există sesiune activă');
      } finally {
        setAuthChecking(false);
      }
    };
    checkAuth();
  }, []);

  const handleLogout = async () => {
    try {
      await axios.post(`${API_URL}/auth/logout`);
    } catch (e) {}
    setCurrentUser(null);
    setInregistrariRecente([]);
    setProiecte([]);
    setAniDisponibili([]);
    setDateAnTip(null);
    setDateAnLuna(null);
    setDateComparatie(null);
  };

  const handleLoginSuccess = (userData) => {
    setCurrentUser(userData);
    loadData();
  };

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.action-menu-container')) {
        setActiveActionMenuKey(null);
      }
    };
    document.addEventListener('click', handleOutsideClick);
    return () => document.removeEventListener('click', handleOutsideClick);
  }, []);

  useEffect(() => {
    if (activeTab === 'venituri') {
      setForm((prev) => ({ ...prev, tip: CATEGORII_VENITURI[0], proiect_id: '' }));
      setTipSelectat('TOATE');
      setCompTipSelectat('TOATE');
    } else if (activeTab === 'cheltuieli') {
      setForm((prev) => ({ ...prev, tip: CATEGORII_CHELTUIELI[0] }));
      setTipSelectat('TOATE');
      setCompTipSelectat('TOATE');
    }
    setDateAnTip(null);
    setIsOpenCaseta1(false);
    setDateAnLuna(null);
    setIsOpenCaseta2(false);
    setDateComparatie(null);
    setSubCasetaActiva(null);
  }, [activeTab]);

  const loadData = async (retries = 5, delay = 800) => {
    try {
      const [resRecente, resHistory, resProiecte, resAni] = await Promise.all([
        axios.get(`${API_URL}/inregistrari-recente`),
        axios.get(`${API_URL}/history/status`),
        axios.get(`${API_URL}/proiecte`),
        axios.get(`${API_URL}/ani-disponibili`)
      ]);
      if (isMountedRef.current) {
        setInregistrariRecente(Array.isArray(resRecente.data) ? resRecente.data : []);
        setHistoryStatus(resHistory.data || { canUndo: false, canRedo: false });
        setProiecte(Array.isArray(resProiecte.data) ? resProiecte.data : []);
        
        const aniVeniti = Array.isArray(resAni.data) && resAni.data.length > 0 ? resAni.data : [currentYear];
        setAniDisponibili(aniVeniti);
        if (aniComparati.length === 0 && aniVeniti.length > 0) {
          setAniComparati([aniVeniti[0]]);
        }
      }
    } catch (err) {
      if (retries > 0 && isMountedRef.current) {
        setTimeout(() => loadData(retries - 1, delay), delay);
      }
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    if (currentUser) {
      loadData();
    }
    return () => { isMountedRef.current = false; };
  }, [currentUser]);

  const handleAddAnComparat = (anDeAdaugat) => {
    const a = Number(anDeAdaugat);
    if (!a || aniComparati.includes(a) || aniComparati.length >= 3) return;
    setAniComparati([...aniComparati, a]);
    setDateComparatie(null);
  };

  const handleRemoveAnComparat = (indexDeSters) => {
    if (aniComparati.length <= 1) return;
    const newAni = aniComparati.filter((_, idx) => idx !== indexDeSters);
    setAniComparati(newAni);
    setDateComparatie(null);
  };

  const handleChangeAn = (index, nouAn) => {
    const val = Number(nouAn);
    if (aniComparati.includes(val)) return;
    const copie = [...aniComparati];
    copie[index] = val;
    setAniComparati(copie);
    setDateComparatie(null);
  };

  const handleGenereazaComparatie = async (mod) => {
    try {
      const valoareFixa = mod === 'tip_fix' ? compTipSelectat : compLunaSelectata;
      const res = await axios.post(`${API_URL}/analiza-multianuala`, {
        categorie: activeTab,
        ani: aniComparati,
        modAnaliza: mod,
        valoareFixa: valoareFixa
      });
      if (res.data && Array.isArray(res.data.date)) {
        setDateComparatie(res.data);
      }
    } catch (err) {
      console.error(err);
      alert('Eroare la generarea analizei comparative.');
    }
  };

  const handleCreateProiect = async (e) => {
    e.preventDefault();
    if (!numeProiectNou.trim()) return;
    try {
      await axios.post(`${API_URL}/proiecte`, { nume: numeProiectNou.trim() });
      setNumeProiectNou('');
      await loadData();
      setMsg('Proiect adăugat cu succes!');
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      alert(err.response?.data?.error || 'Eroare la crearea proiectului');
    }
  };

  const handleToggleExpandProiect = async (proiectId) => {
    if (expandedProiectId === proiectId) {
      setExpandedProiectId(null);
      return;
    }
    setExpandedProiectId(proiectId);
    try {
      const res = await axios.get(`${API_URL}/proiecte/${proiectId}/inregistrari`);
      setProiectInregistrari((prev) => ({ ...prev, [proiectId]: Array.isArray(res.data) ? res.data : [] }));
    } catch (err) {
      console.error(err);
    }
  };

  const startRenameProiect = (p) => {
    setEditingProiectId(p.id);
    setEditProiectNume(p.nume);
  };

  const saveRenameProiect = async (proiectId) => {
    if (!editProiectNume.trim()) return;
    try {
      await axios.put(`${API_URL}/proiecte/${proiectId}`, { nume: editProiectNume.trim() });
      setEditingProiectId(null);
      await loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Eroare la redenumire');
    }
  };

  const openDeleteProiectModal = async (p) => {
    try {
      const res = await axios.get(`${API_URL}/proiecte/${p.id}/inregistrari`);
      setModalInregistrari(Array.isArray(res.data) ? res.data : []);
      setDeleteModalProiect(p);
    } catch (err) {
      console.error(err);
    }
  };

  const confirmDeleteProiect = async () => {
    if (!deleteModalProiect) return;
    try {
      await axios.delete(`${API_URL}/proiecte/${deleteModalProiect.id}`);
      setDeleteModalProiect(null);
      setModalInregistrari([]);
      await loadData();
      setMsg('Proiectul și cheltuielile sale au fost șterse!');
      setTimeout(() => setMsg(null), 3000);
    } catch (err) {
      alert('Eroare la ștergerea proiectului');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.suma || !form.tip) return;

    try {
      const payload = {
        an: Number(form.an),
        luna: Number(form.luna),
        suma: parseFloat(form.suma),
        descriere: form.descriere || ''
      };

      if (activeTab === 'venituri') {
        await axios.post(`${API_URL}/venituri`, { ...payload, tip_venit: form.tip });
        setMsg('Venit înregistrat cu succes!');
      } else {
        await axios.post(`${API_URL}/cheltuieli`, { 
          ...payload, 
          tip_cheltuiala: form.tip,
          proiect_id: form.proiect_id ? Number(form.proiect_id) : null 
        });
        setMsg('Cheltuială înregistrată cu succes!');
      }

      setForm((prev) => ({ ...prev, suma: '', descriere: '' }));
      await loadData();
      setTimeout(() => setMsg(null), 3000);
    } catch (error) {
      console.error("Eroare salvare:", error);
    }
  };

  const handleGenereazaAnTip = async () => {
    try {
      const res = await axios.post(`${API_URL}/analiza-grafic`, {
        categorie: activeTab,
        an: anTip,
        modAnaliza: 'tip_fix',
        valoareFixa: tipSelectat
      });
      setDateAnTip(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenereazaAnLuna = async () => {
    try {
      const res = await axios.post(`${API_URL}/analiza-grafic`, {
        categorie: activeTab,
        an: anLuna,
        modAnaliza: 'luna_fixa',
        valoareFixa: lunaSelectata
      });
      setDateAnLuna(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (row) => {
    setActiveActionMenuKey(null);
    if (!window.confirm("Sigur dorești să ștergi această înregistrare?")) return;
    try {
      const endpoint = row.categorie === 'venit' ? 'venituri' : 'cheltuieli';
      await axios.delete(`${API_URL}/${endpoint}/${row.id}`);
      await loadData();
    } catch (err) {
      console.error(err);
    }
  };

  const startEdit = (row) => {
    setActiveActionMenuKey(null);
    setEditingKey(`${row.categorie}-${row.id}`);
    setEditForm({
      an: row.an,
      luna: row.luna,
      suma: row.suma,
      tip: row.tip,
      descriere: row.descriere || '',
      proiect_id: row.proiect_id || ''
    });
  };

  const saveEdit = async (row) => {
    try {
      if (row.categorie === 'venit') {
        await axios.put(`${API_URL}/venituri/${row.id}`, {
          an: Number(editForm.an),
          luna: Number(editForm.luna),
          suma: parseFloat(editForm.suma),
          descriere: editForm.descriere || '',
          tip_venit: editForm.tip
        });
      } else {
        await axios.put(`${API_URL}/cheltuieli/${row.id}`, {
          an: Number(editForm.an),
          luna: Number(editForm.luna),
          suma: parseFloat(editForm.suma),
          descriere: editForm.descriere || '',
          proiect_id: editForm.proiect_id ? Number(editForm.proiect_id) : null,
          tip_cheltuiala: editForm.tip
        });
      }

      setEditingKey(null);
      await loadData();
    } catch (error) {
      alert("A apărut o eroare la salvarea modificărilor.");
    }
  };

  const handleUndo = async () => {
    if (isProcessing || !historyStatus.canUndo) return;
    setIsProcessing(true);
    try {
      await axios.post(`${API_URL}/history/undo`);
      await loadData();
      if (expandedProiectId) {
        const res = await axios.get(`${API_URL}/proiecte/${expandedProiectId}/inregistrari`);
        setProiectInregistrari((prev) => ({ ...prev, [expandedProiectId]: Array.isArray(res.data) ? res.data : [] }));
      }
    } catch (err) {
      console.error("Eroare Undo:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRedo = async () => {
    if (isProcessing || !historyStatus.canRedo) return;
    setIsProcessing(true);
    try {
      await axios.post(`${API_URL}/history/redo`);
      await loadData();
      if (expandedProiectId) {
        const res = await axios.get(`${API_URL}/proiecte/${expandedProiectId}/inregistrari`);
        setProiectInregistrari((prev) => ({ ...prev, [expandedProiectId]: Array.isArray(res.data) ? res.data : [] }));
      }
    } catch (err) {
      console.error("Eroare Redo:", err);
    } finally {
      setIsProcessing(false);
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 font-sans">
        Se încarcă BADGER...
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const categoriiCurente = activeTab === 'venituri' ? CATEGORII_VENITURI : CATEGORII_CHELTUIELI;
  const isExpense = activeTab === 'cheltuieli';
  const textColorTabel = isExpense ? 'text-amber-500' : 'text-teal-400';

  const totalLunaCalculat = dateAnLuna && Array.isArray(dateAnLuna.date)
    ? dateAnLuna.date.reduce((acc, cur) => acc + (Number(cur.suma) || 0), 0)
    : 0;

  const aniRamasiDeAles = aniDisponibili.filter(a => !aniComparati.includes(a));

  const numeUtilizator = currentUser.username || currentUser.email.split('@')[0];

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-8 md:p-12 font-sans text-base">
      <div className="max-w-7xl mx-auto space-y-10">
        
        {/* Header cu Logo, Titlu și strict doar Numele Utilizatorului */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-800 pb-8">
          <div>
            <h1 className="text-4xl md:text-5xl font-black tracking-wider text-white flex items-center gap-4">
              <BadgerLogo className="w-14 h-14 md:w-16 md:h-16 text-white" />
              BADGER
            </h1>
            <p className="text-slate-400 text-base md:text-lg mt-2">Management Financiar Personal</p>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start md:self-auto">
            {/* Caseta cu strict doar numele utilizatorului */}
            <div className="flex items-center gap-3 bg-slate-950/90 px-4 py-2 rounded-2xl border border-slate-800 text-sm shadow-inner">
              <div className="w-8 h-8 rounded-xl bg-indigo-950 flex items-center justify-center border border-indigo-700/60">
                <User className="w-4 h-4 text-indigo-400" />
              </div>
              <span className="font-bold text-white text-base max-w-[190px] truncate">
                {numeUtilizator}
              </span>
              <button
                onClick={handleLogout}
                className="ml-2 p-1.5 hover:bg-rose-950/70 text-slate-400 hover:text-rose-400 rounded-xl transition cursor-pointer border border-transparent hover:border-rose-800/50"
                title="Deconectare (Logout)"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

            {/* Butoane Undo & Redo */}
            <div className="flex items-center gap-2 bg-slate-950/60 p-1.5 rounded-2xl border border-slate-800">
              <button 
                onClick={handleUndo} 
                disabled={!historyStatus.canUndo || isProcessing}
                title="Anulează ultima acțiune (Undo)"
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer border ${
                  historyStatus.canUndo && !isProcessing
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 active:scale-95' 
                    : 'bg-slate-900/40 text-slate-600 border-slate-800/40 cursor-not-allowed opacity-60'
                }`}
              >
                <Undo2 className="w-4 h-4 text-indigo-400" />
                Undo
              </button>

              <button 
                onClick={handleRedo} 
                disabled={!historyStatus.canRedo || isProcessing}
                title="Refă acțiunea anulată (Redo)"
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer border ${
                  historyStatus.canRedo && !isProcessing
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 active:scale-95' 
                    : 'bg-slate-900/40 text-slate-600 border-slate-800/40 cursor-not-allowed opacity-60'
                }`}
              >
                Redo
                <Redo2 className="w-4 h-4 text-indigo-400" />
              </button>
            </div>
          </div>
        </header>

        {/* Butoanele de navigare mari și cu CAPS */}
        <div className="w-full flex flex-wrap bg-slate-800 p-2 rounded-2xl border border-slate-700 gap-2">
          <button
            onClick={() => setActiveTab('cheltuieli')}
            className={`flex-1 min-w-[160px] py-4 rounded-xl text-xl font-black tracking-wider transition flex items-center justify-center gap-3 cursor-pointer uppercase ${
              activeTab === 'cheltuieli' ? 'bg-rose-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowDownCircle className="w-6 h-6" /> CHELTUIELI
          </button>
          <button
            onClick={() => setActiveTab('venituri')}
            className={`flex-1 min-w-[160px] py-4 rounded-xl text-xl font-black tracking-wider transition flex items-center justify-center gap-3 cursor-pointer uppercase ${
              activeTab === 'venituri' ? 'bg-emerald-500 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ArrowUpCircle className="w-6 h-6" /> VENITURI
          </button>
          <button
            onClick={() => setActiveTab('proiecte')}
            className={`flex-1 min-w-[160px] py-4 rounded-xl text-xl font-black tracking-wider transition flex items-center justify-center gap-3 cursor-pointer uppercase ${
              activeTab === 'proiecte' ? 'bg-amber-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <FolderGit2 className="w-6 h-6" /> PROIECTE
          </button>
          <button
            onClick={() => setActiveTab('inregistrari')}
            className={`flex-1 min-w-[160px] py-4 rounded-xl text-xl font-black tracking-wider transition flex items-center justify-center gap-3 cursor-pointer uppercase ${
              activeTab === 'inregistrari' ? 'bg-indigo-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ListOrdered className="w-6 h-6" /> MEMORIE
          </button>
        </div>

        {msg && (
          <div className="p-4 bg-emerald-950/80 border border-emerald-600/50 text-emerald-300 text-base rounded-2xl">
            {msg}
          </div>
        )}

        {/* SECȚIUNEA PROIECTE */}
        {activeTab === 'proiecte' && (
          <div className="space-y-8">
            <div className="bg-slate-800/70 border border-slate-700/70 p-8 rounded-3xl shadow-sm">
              <h2 className="text-xl md:text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <PlusCircle className="text-amber-400 w-6 h-6" /> Adaugă Proiect Nou
              </h2>
              <form onSubmit={handleCreateProiect} className="flex flex-col sm:flex-row gap-4">
                <input
                  type="text"
                  required
                  value={numeProiectNou}
                  onChange={(e) => setNumeProiectNou(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-5 py-3.5 text-base text-white focus:outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  className="py-3.5 px-8 rounded-xl font-bold text-base bg-amber-600 hover:bg-amber-500 text-white cursor-pointer transition shadow-md whitespace-nowrap"
                >
                  Adaugă Proiectul
                </button>
              </form>
            </div>

            <div className="bg-slate-800/70 border border-slate-700/70 p-8 rounded-3xl shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-700 pb-4">
                <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-3">
                  <FolderGit2 className="text-amber-400 w-6 h-6" /> Lista Proiectelor
                </h2>
                <span className="text-sm text-slate-400">Ordonate după ultima modificare</span>
              </div>

              {(!proiecte || proiecte.length === 0) ? (
                <div className="text-center py-12 text-slate-500 text-lg">
                  Nu există niciun proiect creat în acest cont.
                </div>
              ) : (
                <div className="space-y-4">
                  {proiecte.map((p) => {
                    if (!p) return null;
                    const isExpanded = expandedProiectId === p.id;
                    const inregList = Array.isArray(proiectInregistrari[p.id]) ? proiectInregistrari[p.id] : [];
                    const isEditingThis = editingProiectId === p.id;

                    return (
                      <div key={p.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden transition">
                        <div className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex-1 flex items-center gap-3">
                            {isEditingThis ? (
                              <div className="flex items-center gap-2 flex-1 max-w-md">
                                <input
                                  type="text"
                                  value={editProiectNume}
                                  onChange={(e) => setEditProiectNume(e.target.value)}
                                  className="w-full bg-slate-950 border border-amber-500 rounded-lg px-3 py-1.5 text-base text-white focus:outline-none"
                                />
                                <button
                                  onClick={() => saveRenameProiect(p.id)}
                                  className="p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg cursor-pointer"
                                  title="Salvează"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setEditingProiectId(null)}
                                  className="p-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg cursor-pointer"
                                  title="Anulează"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <h3 className="text-xl font-bold text-white">
                                {p.nume || 'Proiect Fără Nume'}
                              </h3>
                            )}
                          </div>

                          <div className="flex items-center gap-2.5 flex-wrap">
                            <button
                              onClick={() => handleToggleExpandProiect(p.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-sm font-semibold text-slate-200 transition cursor-pointer"
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4 text-amber-400" /> : <ChevronDown className="w-4 h-4 text-amber-400" />}
                              {isExpanded ? 'Restrânge' : 'Vizualizează Conținut'}
                            </button>

                            <button
                              onClick={() => startRenameProiect(p)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-sm font-semibold text-slate-200 transition cursor-pointer"
                              title="Redenumește proiectul"
                            >
                              <Edit3 className="w-4 h-4 text-indigo-400" /> Redenumește
                            </button>

                            <button
                              onClick={() => openDeleteProiectModal(p)}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-950/60 hover:bg-rose-900 border border-rose-800/80 rounded-xl text-sm font-semibold text-rose-300 transition cursor-pointer"
                              title="Șterge proiectul"
                            >
                              <Trash2 className="w-4 h-4 text-rose-400" /> Șterge
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="border-t border-slate-800 bg-slate-950/60 p-5 space-y-3">
                            <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider">
                              Cheltuielile asociate acestui proiect:
                            </h4>
                            {inregList.length === 0 ? (
                              <p className="text-sm text-slate-500 py-2">Proiectul este gol.</p>
                            ) : (
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm text-slate-300">
                                  <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                                    <tr>
                                      <th className="py-2.5 px-3 text-left">AN / LUNĂ</th>
                                      <th className="py-2.5 px-3 text-left">Tip</th>
                                      <th className="py-2.5 px-3 text-left">Descriere</th>
                                      <th className="py-2.5 px-3 text-left">Suma</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-800/60">
                                    {inregList.map((r) => {
                                      const lunaNume = LUNI.find(l => l.valoare === Number(r.luna))?.nume || r.luna || '-';
                                      return (
                                        <tr key={`${r.categorie || 'cheltuiala'}-${r.id}`} className="hover:bg-slate-900/40">
                                          <td className="py-2.5 px-3">{r.an || '-'} / {lunaNume}</td>
                                          <td className="py-2.5 px-3 capitalize">{r.tip || '-'}</td>
                                          <td className="py-2.5 px-3 text-slate-400">{r.descriere || '-'}</td>
                                          <td className="py-2.5 px-3 text-left font-bold text-amber-500">
                                            {(Number(r.suma) || 0).toLocaleString('ro-RO', { minimumFractionDigits: 2 })} RON
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECȚIUNILE: VENITURI / CHELTUIELI */}
        {activeTab !== 'inregistrari' && activeTab !== 'proiecte' && (
          <>
            <div className="bg-slate-800/70 border border-slate-700/70 p-8 rounded-3xl shadow-sm">
              <h2 className="text-xl md:text-2xl font-bold text-white mb-6 flex items-center gap-3">
                <PlusCircle className={activeTab === 'cheltuieli' ? 'text-rose-400 w-6 h-6' : 'text-emerald-400 w-6 h-6'} />
                {activeTab === 'cheltuieli' ? 'Adaugă Cheltuială' : 'Adaugă Venit'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className={`grid grid-cols-1 sm:grid-cols-2 ${activeTab === 'cheltuieli' ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-6`}>
                  <div>
                    <label className="block text-sm font-semibold text-slate-400 mb-2">Anul</label>
                    <BigYearInput 
                      value={form.an} 
                      onChange={(nouAn) => setForm({ ...form, an: nouAn })} 
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-400 mb-2">Luna</label>
                    <select
                      required
                      value={form.luna}
                      onChange={(e) => setForm({ ...form, luna: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      {LUNI.map((l) => (
                        <option key={l.valoare} value={l.valoare}>
                          {l.nume}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-400 mb-2">Suma (RON)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={form.suma}
                      onChange={(e) => setForm({ ...form, suma: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-400 mb-2">
                      {activeTab === 'cheltuieli' ? 'Tip Cheltuială' : 'Tip Venit'}
                    </label>
                    <select
                      required
                      value={form.tip}
                      onChange={(e) => setForm({ ...form, tip: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 capitalize cursor-pointer"
                    >
                      {categoriiCurente.map((cat) => (
                        <option key={cat} value={cat} className="capitalize">{cat}</option>
                      ))}
                    </select>
                  </div>

                  {activeTab === 'cheltuieli' && (
                    <div>
                      <label className="block text-sm font-semibold text-slate-400 mb-2">Proiect</label>
                      <select
                        value={form.proiect_id}
                        onChange={(e) => setForm({ ...form, proiect_id: e.target.value })}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        <option value="">FARA PROIECT</option>
                        {proiecte.map((p) => (
                          <option key={p.id} value={p.id}>{p.nume}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-end">
                  <div className="lg:col-span-3">
                    <label className="block text-sm font-semibold text-slate-400 mb-2">Descriere (Opțional)</label>
                    <input
                      type="text"
                      value={form.descriere}
                      onChange={(e) => setForm({ ...form, descriere: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <button
                      type="submit"
                      className={`w-full py-3.5 px-6 rounded-xl font-bold text-base cursor-pointer transition shadow-md ${
                        activeTab === 'cheltuieli'
                          ? 'bg-rose-500 hover:bg-rose-600 text-white'
                          : 'bg-emerald-500 hover:bg-emerald-600 text-white'
                      }`}
                    >
                      Salvează
                    </button>
                  </div>
                </div>
              </form>
            </div>

            {/* CASETA 1: AN CU TIP */}
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-3xl shadow-sm overflow-hidden transition">
              <button
                type="button"
                onClick={() => setIsOpenCaseta1(!isOpenCaseta1)}
                className="w-full p-6 md:p-8 flex items-center justify-between text-left hover:bg-slate-800 transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="text-indigo-400 w-6 h-6" />
                  <h3 className="text-xl font-bold text-white">
                    Analiză Anuală după {activeTab === 'cheltuieli' ? 'Tip Cheltuială' : 'Tip Venit'}
                  </h3>
                </div>
                <div className="p-2 bg-slate-900 rounded-xl text-slate-300 border border-slate-700">
                  {isOpenCaseta1 ? <ChevronUp className="w-5 h-5 text-indigo-400" /> : <ChevronDown className="w-5 h-5 text-indigo-400" />}
                </div>
              </button>

              {isOpenCaseta1 && (
                <div className="p-6 md:p-8 pt-0 border-t border-slate-700/60 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-end pt-6">
                    <div>
                      <label className="block text-sm font-semibold text-slate-400 mb-2">Anul</label>
                      <BigYearInput value={anTip} onChange={setAnTip} />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-400 mb-2">
                        {activeTab === 'cheltuieli' ? 'Tip Cheltuială' : 'Tip Venit'}
                      </label>
                      <select
                        value={tipSelectat}
                        onChange={(e) => setTipSelectat(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 capitalize cursor-pointer"
                      >
                        <option value="TOATE">TOATE</option>
                        {categoriiCurente.map((cat) => (
                          <option key={cat} value={cat} className="capitalize">{cat}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <button
                        onClick={handleGenereazaAnTip}
                        type="button"
                        className="w-full py-3.5 px-6 rounded-xl font-bold text-base bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition flex items-center justify-center gap-2 shadow-md"
                      >
                        <BarChart2 className="w-5 h-5" /> Generează Grafic
                      </button>
                    </div>
                  </div>

                  {dateAnTip && Array.isArray(dateAnTip.date) && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-stretch pt-6 border-t border-slate-700/60">
                      <div className="col-span-1 bg-slate-950/90 border border-slate-800 rounded-3xl p-4 flex flex-col justify-between">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">
                          Situație Lunară
                        </h4>
                        <div className="flex-1 overflow-visible">
                          <table className="w-full text-left text-sm text-slate-300">
                            <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                              <tr>
                                <th className="py-2.5 px-2">Lună</th>
                                <th className="py-2.5 px-2 text-right">Sumă</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {dateAnTip.date.map((row) => (
                                <tr key={row.cheie} className="hover:bg-slate-900/50 transition">
                                  <td className="py-2 px-2 font-semibold text-slate-200">{row.eticheta}</td>
                                  <td className={`py-2 px-2 text-right font-black ${textColorTabel}`}>
                                    {Number(row.suma || 0).toLocaleString('ro-RO', { minimumFractionDigits: 2 })}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="col-span-1 sm:col-span-2">
                        <HistogramViewer 
                          data={dateAnTip.date} 
                          isExpense={isExpense} 
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* CASETA 2: AN CU LUNĂ */}
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-3xl shadow-sm overflow-hidden transition">
              <button
                type="button"
                onClick={() => setIsOpenCaseta2(!isOpenCaseta2)}
                className="w-full p-6 md:p-8 flex items-center justify-between text-left hover:bg-slate-800 transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <Tag className="text-indigo-400 w-6 h-6" />
                  <h3 className="text-xl font-bold text-white">
                    Analiză Lunară după Toate Categoriile
                  </h3>
                </div>
                <div className="p-2 bg-slate-900 rounded-xl text-slate-300 border border-slate-700">
                  {isOpenCaseta2 ? <ChevronUp className="w-5 h-5 text-indigo-400" /> : <ChevronDown className="w-5 h-5 text-indigo-400" />}
                </div>
              </button>

              {isOpenCaseta2 && (
                <div className="p-6 md:p-8 pt-0 border-t border-slate-700/60 space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-end pt-6">
                    <div>
                      <label className="block text-sm font-semibold text-slate-400 mb-2">Anul</label>
                      <BigYearInput value={anLuna} onChange={setAnLuna} />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-400 mb-2">Luna</label>
                      <select
                        value={lunaSelectata}
                        onChange={(e) => setLunaSelectata(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                      >
                        {LUNI.map((l) => (
                          <option key={l.valoare} value={l.valoare}>{l.nume}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <button
                        onClick={handleGenereazaAnLuna}
                        type="button"
                        className="w-full py-3.5 px-6 rounded-xl font-bold text-base bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition flex items-center justify-center gap-2 shadow-md"
                      >
                        <BarChart2 className="w-5 h-5" /> Generează Grafic
                      </button>
                    </div>
                  </div>

                  {dateAnLuna && Array.isArray(dateAnLuna.date) && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-stretch pt-6 border-t border-slate-700/60">
                      <div className="col-span-1 bg-slate-950/90 border border-slate-800 rounded-3xl p-4 flex flex-col justify-between">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">
                          Distribuție pe Categorii
                        </h4>
                        <div className="flex-1 overflow-visible">
                          <table className="w-full text-left text-xs md:text-sm text-slate-300">
                            <thead className="bg-slate-900 text-slate-400 uppercase text-xs">
                              <tr>
                                <th className="py-2.5 px-2">Categorie</th>
                                <th className="py-2.5 px-2 text-right">Sumă</th>
                                <th className="py-2.5 px-2 text-right">Procent</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                              {dateAnLuna.date.map((row) => {
                                const v = Number(row.suma || 0);
                                const pct = totalLunaCalculat > 0 ? ((v / totalLunaCalculat) * 100).toFixed(1) : '0.0';
                                return (
                                  <tr key={row.cheie} className="hover:bg-slate-900/50 transition">
                                    <td className="py-1.5 px-2 font-semibold capitalize text-slate-200 truncate max-w-[90px]">{row.cheie}</td>
                                    <td className={`py-1.5 px-2 text-right font-black ${textColorTabel}`}>
                                      {v.toLocaleString('ro-RO', { minimumFractionDigits: 2 })}
                                    </td>
                                    <td className="py-1.5 px-2 text-right text-slate-400 font-bold">
                                      {pct}%
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="col-span-1 sm:col-span-2">
                        <PieChartViewer data={dateAnLuna.date} />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* CASETA 3: ANALIZĂ ANUALĂ COMPARATIVĂ */}
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-3xl shadow-sm overflow-hidden transition">
              <button
                type="button"
                onClick={() => setIsOpenCasetaMultiAn(!isOpenCasetaMultiAn)}
                className="w-full p-6 md:p-8 flex items-center justify-between text-left hover:bg-slate-800 transition cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <GitCompare className="text-indigo-400 w-6 h-6" />
                  <h3 className="text-xl font-bold text-white">
                    Analiză Anuală Comparativă (Comparație Între Ani)
                  </h3>
                </div>
                <div className="p-2 bg-slate-900 rounded-xl text-slate-300 border border-slate-700">
                  {isOpenCasetaMultiAn ? <ChevronUp className="w-5 h-5 text-indigo-400" /> : <ChevronDown className="w-5 h-5 text-indigo-400" />}
                </div>
              </button>

              {isOpenCasetaMultiAn && (
                <div className="p-6 md:p-8 pt-0 border-t border-slate-700/60 space-y-6">
                  
                  <div className="pt-6 space-y-3">
                    <label className="block text-sm font-semibold text-slate-400">
                      Alege anii pentru comparație (Maxim 3 ani diferiți):
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      {aniComparati.map((an, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-slate-950 border border-slate-700 rounded-2xl px-4 py-2">
                          <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: CULORI_ANI[idx % CULORI_ANI.length] }}></span>
                          <select
                            value={an}
                            onChange={(e) => handleChangeAn(idx, e.target.value)}
                            className="bg-transparent text-white font-bold text-base focus:outline-none cursor-pointer"
                          >
                            <option value={an} className="bg-slate-900">{an}</option>
                            {aniRamasiDeAles.map(a => (
                              <option key={a} value={a} className="bg-slate-900">{a}</option>
                            ))}
                          </select>
                          {aniComparati.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveAnComparat(idx)}
                              className="p-1 hover:bg-rose-950/80 text-slate-400 hover:text-rose-400 rounded-lg transition"
                              title="Elimină anul"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}

                      {aniComparati.length < 3 && aniRamasiDeAles.length > 0 && (
                        <div className="flex items-center gap-2 bg-slate-900/60 border border-dashed border-slate-700 rounded-2xl px-3 py-1.5">
                          <Plus className="w-4 h-4 text-indigo-400" />
                          <select
                            value=""
                            onChange={(e) => handleAddAnComparat(e.target.value)}
                            className="bg-transparent text-indigo-300 font-semibold text-sm focus:outline-none cursor-pointer"
                          >
                            <option value="" disabled className="bg-slate-900">+ Adaugă alt an</option>
                            {aniRamasiDeAles.map(a => (
                              <option key={a} value={a} className="bg-slate-900">{a}</option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSubCasetaActiva(subCasetaActiva === 'tip' ? null : 'tip');
                        setDateComparatie(null);
                      }}
                      className={`p-4 rounded-2xl border font-bold text-base transition flex items-center justify-center gap-3 cursor-pointer ${
                        subCasetaActiva === 'tip'
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg'
                          : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Calendar className="w-5 h-5" />
                      Comparație pe Luni (după Tip)
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSubCasetaActiva(subCasetaActiva === 'luna' ? null : 'luna');
                        setDateComparatie(null);
                      }}
                      className={`p-4 rounded-2xl border font-bold text-base transition flex items-center justify-center gap-3 cursor-pointer ${
                        subCasetaActiva === 'luna'
                          ? 'bg-indigo-600 border-indigo-500 text-white shadow-lg'
                          : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Tag className="w-5 h-5" />
                      Comparație pe Categorii (după Lună)
                    </button>
                  </div>

                  {subCasetaActiva === 'tip' && (
                    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-end">
                        <div className="sm:col-span-2">
                          <label className="block text-sm font-semibold text-slate-400 mb-2">
                            Selectează {activeTab === 'cheltuieli' ? 'Tip Cheltuială' : 'Tip Venit'} de comparat:
                          </label>
                          <select
                            value={compTipSelectat}
                            onChange={(e) => setCompTipSelectat(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 capitalize cursor-pointer"
                          >
                            <option value="TOATE">TOATE CATEGORIILE ÎNSUMATE</option>
                            {categoriiCurente.map(cat => (
                              <option key={cat} value={cat} className="capitalize">{cat}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <button
                            type="button"
                            onClick={() => handleGenereazaComparatie('tip_fix')}
                            className="w-full py-3.5 px-6 rounded-xl font-bold text-base bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition flex items-center justify-center gap-2 shadow-md"
                          >
                            <BarChart2 className="w-5 h-5" /> Generează Comparație
                          </button>
                        </div>
                      </div>

                      {dateComparatie && (
                        <div className="pt-4 border-t border-slate-800">
                          <MultiLineComparisonChart 
                            data={dateComparatie.date} 
                            aniSelectati={aniComparati} 
                            tipAxa="Lună" 
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {subCasetaActiva === 'luna' && (
                    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-6">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-end">
                        <div className="sm:col-span-2">
                          <label className="block text-sm font-semibold text-slate-400 mb-2">
                            Selectează Luna de comparat:
                          </label>
                          <select
                            value={compLunaSelectata}
                            onChange={(e) => setCompLunaSelectata(Number(e.target.value))}
                            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-base text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                          >
                            {LUNI.map(l => (
                              <option key={l.valoare} value={l.valoare}>{l.nume}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <button
                            type="button"
                            onClick={() => handleGenereazaComparatie('luna_fixa')}
                            className="w-full py-3.5 px-6 rounded-xl font-bold text-base bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition flex items-center justify-center gap-2 shadow-md"
                          >
                            <BarChart2 className="w-5 h-5" /> Generează Comparație
                          </button>
                        </div>
                      </div>

                      {dateComparatie && (
                        <div className="pt-4 border-t border-slate-800">
                          <MultiLineComparisonChart 
                            data={dateComparatie.date} 
                            aniSelectati={aniComparati} 
                            tipAxa="Categorii" 
                          />
                        </div>
                      )}
                    </div>
                  )}

                </div>
              )}
            </div>
          </>
        )}

        {/* TABEL MEMORIE */}
        {activeTab === 'inregistrari' && (
          <div className="bg-slate-800/70 border border-slate-700/70 p-8 rounded-3xl shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
              <h2 className="text-xl md:text-2xl font-bold text-white flex items-center gap-3">
                <ListOrdered className="text-indigo-400 w-6 h-6" /> Memorie
              </h2>
              <span className="text-sm text-slate-400">Ordine descrescătoare a înregistrării</span>
            </div>

            <div className="overflow-x-visible">
              <table className="w-full text-left text-base text-slate-300 table-auto">
                <thead className="bg-slate-900/90 text-slate-400 uppercase text-xs tracking-wider">
                  <tr>
                    <th className="py-4 pl-3 pr-4 rounded-l-xl text-left">Categorie</th>
                    <th className="py-4 px-4 text-left">Proiect</th>
                    <th className="py-4 px-4 text-left whitespace-nowrap">AN / LUNĂ</th>
                    <th className="py-4 px-4 text-left">Tip</th>
                    <th className="py-4 px-4 text-left w-full">Descriere</th>
                    <th className="py-4 px-4 text-left whitespace-nowrap">Suma</th>
                    <th className="py-4 pr-3 pl-2 text-right rounded-r-xl w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {inregistrariRecente.map((row) => {
                    const rowKey = `${row.categorie}-${row.id}`;
                    const isEditing = editingKey === rowKey;
                    const isMenuOpen = activeActionMenuKey === rowKey;
                    const optiuniTip = row.categorie === 'venit' ? CATEGORII_VENITURI : CATEGORII_CHELTUIELI;
                    const lunaObj = LUNI.find((l) => Number(l.valoare) === Number(row.luna));

                    return (
                      <tr key={rowKey} className="hover:bg-slate-800/50 transition">
                        <td className="py-4 pl-3 pr-4 whitespace-nowrap">
                          <span className={`inline-block px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider ${
                            row.categorie === 'cheltuiala'
                              ? 'bg-amber-950/80 text-amber-500 border border-amber-800/60'
                              : 'bg-teal-950/80 text-teal-400 border border-teal-800/60'
                          }`}>
                            {row.categorie}
                          </span>
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          {isEditing ? (
                            row.categorie === 'cheltuiala' ? (
                              <select
                                value={editForm.proiect_id}
                                onChange={(e) => setEditForm({ ...editForm, proiect_id: e.target.value })}
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-sm text-white focus:outline-none focus:border-indigo-500"
                              >
                                <option value="">FARA PROIECT</option>
                                {proiecte.map((p) => (
                                  <option key={p.id} value={p.id}>{p.nume}</option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-slate-600 text-xs">-</span>
                            )
                          ) : (
                            row.categorie === 'cheltuiala' ? (
                              <span className={`text-xs px-2.5 py-1 rounded-md font-semibold ${
                                row.proiect_nume 
                                  ? 'bg-amber-950/60 text-amber-300 border border-amber-800/50' 
                                  : 'text-slate-500'
                              }`}>
                                {row.proiect_nume || 'FĂRĂ PROIECT'}
                              </span>
                            ) : (
                              <span className="text-slate-600 text-xs">-</span>
                            )
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                value={editForm.an}
                                onChange={(e) => setEditForm({ ...editForm, an: e.target.value })}
                                className="w-20 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sm text-white focus:outline-none focus:border-indigo-500"
                              />
                              <span className="text-slate-500">/</span>
                              <select
                                value={editForm.luna}
                                onChange={(e) => setEditForm({ ...editForm, luna: Number(e.target.value) })}
                                className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sm text-white focus:outline-none focus:border-indigo-500"
                              >
                                {LUNI.map((l) => (
                                  <option key={l.valoare} value={l.valoare}>
                                    {l.nume}
                                  </option>
                                ))}
                              </select>
                            </div>
                          ) : (
                            <span className="font-semibold text-sm whitespace-nowrap">
                              {row.an} / {lunaObj ? lunaObj.nume : row.luna}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 whitespace-nowrap">
                          {isEditing ? (
                            <select
                              value={editForm.tip}
                              onChange={(e) => setEditForm({ ...editForm, tip: e.target.value })}
                              className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-sm text-white capitalize focus:outline-none focus:border-indigo-500"
                            >
                              {optiuniTip.map((cat) => (
                                <option key={cat} value={cat} className="capitalize">{cat}</option>
                              ))}
                            </select>
                          ) : (
                            <span className="px-2.5 py-1 bg-slate-900 border border-slate-700 rounded-md text-sm capitalize whitespace-nowrap">
                              {row.tip}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4">
                          {isEditing ? (
                            <input
                              type="text"
                              value={editForm.descriere}
                              onChange={(e) => setEditForm({ ...editForm, descriere: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                            />
                          ) : (
                            <span className="text-slate-300 text-sm break-words">
                              {row.descriere || '-'}
                            </span>
                          )}
                        </td>

                        <td className="py-4 px-4 text-left whitespace-nowrap">
                          {isEditing ? (
                            <input
                              type="number"
                              step="0.01"
                              value={editForm.suma}
                              onChange={(e) => setEditForm({ ...editForm, suma: e.target.value })}
                              className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-sm text-left text-white focus:outline-none focus:border-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          ) : (
                            <span className={`font-black text-lg ${row.categorie === 'venit' ? 'text-teal-400' : 'text-amber-500'}`}>
                              {(Number(row.suma) || 0).toLocaleString('ro-RO', { minimumFractionDigits: 2 })} RON
                            </span>
                          )}
                        </td>

                        <td className="py-4 pr-3 pl-2 text-right relative">
                          {isEditing ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => saveEdit(row)}
                                className="p-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition cursor-pointer"
                                title="Salvează"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => setEditingKey(null)}
                                className="p-1.5 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded-lg transition cursor-pointer"
                                title="Anulează"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <div className="relative inline-block text-left action-menu-container">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveActionMenuKey(isMenuOpen ? null : rowKey);
                                }}
                                className={`p-2 rounded-xl transition cursor-pointer border ${
                                  isMenuOpen 
                                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md' 
                                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-400 hover:text-white border-slate-800'
                                }`}
                              >
                                <MoreVertical className="w-5 h-5" />
                              </button>

                              {isMenuOpen && (
                                <div 
                                  onClick={(e) => e.stopPropagation()}
                                  className="absolute right-0 mt-2 w-36 bg-slate-950 border border-slate-700 rounded-xl shadow-2xl z-50 p-1.5 space-y-1"
                                >
                                  <button
                                    onClick={() => startEdit(row)}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-800 rounded-lg transition cursor-pointer"
                                  >
                                    <Edit3 className="w-4 h-4 text-indigo-400" />
                                    Modifică
                                  </button>
                                  <button
                                    onClick={() => handleDelete(row)}
                                    className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-rose-400 hover:bg-rose-950/60 rounded-lg transition cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4 text-rose-400" />
                                    Șterge
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {inregistrariRecente.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center py-10 text-slate-500 text-lg">
                        Nu există date în memorie pentru acest cont.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL ȘTERGERE PROIECT */}
        {deleteModalProiect && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
            <div className="bg-slate-900 border border-slate-700 rounded-3xl p-8 max-w-2xl w-full space-y-6 shadow-2xl">
              <div className="flex items-center gap-3 text-rose-400">
                <AlertTriangle className="w-8 h-8" />
                <h3 className="text-2xl font-black text-white">Confirmare Ștergere Proiect</h3>
              </div>

              <p className="text-slate-300 text-base">
                Ești pe cale să ștergi proiectul <strong className="text-amber-400">"{deleteModalProiect.nume}"</strong>.
                {modalInregistrari.length > 0 
                  ? ' Odată cu el, vor fi șterse următoarele cheltuieli asociate:' 
                  : ' Acest proiect nu conține cheltuieli asociate.'}
              </p>

              {modalInregistrari.length > 0 && (
                <div className="max-h-60 overflow-y-auto bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2 divide-y divide-slate-800/60">
                  {modalInregistrari.map((item) => (
                    <div key={`${item.categorie || 'cheltuiala'}-${item.id}`} className="pt-2 first:pt-0 flex items-center justify-between text-sm">
                      <div>
                        <span className="capitalize font-bold text-white">{item.tip}</span>
                        {item.descriere && <span className="text-slate-400 text-xs ml-2">({item.descriere})</span>}
                      </div>
                      <span className="font-bold text-white">
                        {(Number(item.suma) || 0).toLocaleString('ro-RO')} RON
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-800">
                <button
                  onClick={() => { setDeleteModalProiect(null); setModalInregistrari([]); }}
                  className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold rounded-xl transition cursor-pointer"
                >
                  Anulează
                </button>
                <button
                  onClick={confirmDeleteProiect}
                  className="px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition cursor-pointer shadow-lg"
                >
                  Da, Șterge Proiectul și Cheltuielile
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}