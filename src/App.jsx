import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  BookOpen, FolderKanban, Lock, Dumbbell, Shirt, Plus, Trash2,
  LogOut, ArrowLeft, Check, Calendar as CalendarIcon, Scale,
  Link as LinkIcon, Image as ImageIcon, Edit3, Save, Unlock
} from 'lucide-react';

// --- SUPABASE SETUP ---
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const DEFAULT_DATA = {
  study: [
    { id: 's1', name: 'Biochemistry', notes: '', clippings: [], mindmap: [{ id: 'm1', text: 'Core Topic', x: 180, y: 100 }] },
    { id: 's2', name: 'C Programming', notes: '', clippings: [], mindmap: [{ id: 'm2', text: 'Pointers', x: 180, y: 100 }] }
  ],
  projects: [
    { id: 'p1', name: 'MemoryBox App', clippings: [], mindmap: [{ id: 'pm1', text: 'Idea', x: 180, y: 100 }] }
  ],
  personal: [],
  gym: {
    days: {
      Mon: { locked: false, exercises: [] },
      Tue: { locked: false, exercises: [] },
      Wed: { locked: false, exercises: [] },
      Thu: { locked: false, exercises: [] },
      Fri: { locked: false, exercises: [] },
      Sat: { locked: false, exercises: [] },
      Sun: { locked: false, exercises: [] }
    },
    calendar: {},
    weightLog: []
  },
  wardrobe: {
    items: [],
    selected: { base: null, mid: null, outer: null, bottom: null, shoes: null, acc: null }
  }
};

const CLOTH_TYPES = {
  Top: ['T-Shirt', 'Shirt', 'Sweater', 'Jacket', 'Hoodie', 'Blazer'],
  Bottom: ['Jeans', 'Cargo', 'Trousers', 'Shorts', 'Joggers'],
  Shoes: ['Sneakers', 'Boots', 'Loafers', 'Slides'],
  Accessories: ['Watch', 'Cap', 'Chain', 'Sunglasses', 'Belt']
};

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [authMsg, setAuthMsg] = useState('');

  // App state
  const [showMenu, setShowMenu] = useState(false);
  const [activeTab, setActiveTab] = useState(null);
  const [data, setData] = useState(DEFAULT_DATA);
  const [saving, setSaving] = useState(false);

  // Study / Project state
  const [selectedId, setSelectedId] = useState(null);
  const [subTab, setSubTab] = useState('notes');
  const [newFolderName, setNewFolderName] = useState('');
  const [newClipUrl, setNewClipUrl] = useState('');
  const [newNodeText, setNewNodeText] = useState('');

  // Gym state
  const [gymDay, setGymDay] = useState('Mon');
  const [gymView, setGymView] = useState('plan');
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10');
  const [exWeight, setExWeight] = useState('20');
  const [bodyWeightInput, setBodyWeightInput] = useState('');

  // Wardrobe state
  const [wCat, setWCat] = useState('Top');
  const [wType, setWType] = useState('T-Shirt');
  const [wColor, setWColor] = useState('#27272a');
  const [wImg, setWImg] = useState('');
  const [codeInput, setCodeInput] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setAuthLoading(false);
      if (session) loadUserData(session.user.id);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) loadUserData(session.user.id);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  const loadUserData = async (userId) => {
    const { data: row } = await supabase
      .from('user_memorybox')
      .select('data')
      .eq('user_id', userId)
      .single();
    if (row?.data) setData({ ...DEFAULT_DATA, ...row.data });
  };

  const persistData = async (nextData) => {
    setData(nextData);
    if (!session) return;
    setSaving(true);
    await supabase.from('user_memorybox').upsert({
      user_id: session.user.id,
      data: nextData,
      updated_at: new Date().toISOString()
    });
    setSaving(false);
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      setAuthMsg(error ? error.message : 'Account created! You can now sign in.');
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setAuthMsg(error.message);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setActiveTab(null);
    setShowMenu(false);
  };

  const handleImageUpload = (file, cb) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => cb(e.target.result);
    reader.readAsDataURL(file);
  };

  // --- AUTH SCREEN ---
  if (authLoading) {
    return <div className="min-h-screen bg-black text-white flex items-center justify-center">Loading MemoryBox...</div>;
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-zinc-950 border border-zinc-800 rounded-2xl p-6 space-y-5">
          <h1 className="text-3xl font-bold text-center tracking-wider">MemoryBox</h1>
          <p className="text-zinc-400 text-xs text-center">Sign in to sync your notes, gym, and wardrobe across devices.</p>
          <form onSubmit={handleAuth} className="space-y-3">
            <input
              type="email"
              required
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600"
            />
            <input
              type="password"
              required
              placeholder="Password (min 6 chars)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-red-600"
            />
            {authMsg && <p className="text-xs text-red-400">{authMsg}</p>}
            <button
              type="submit"
              className="w-full bg-red-700 hover:bg-red-600 text-white rounded-xl py-2.5 text-sm font-semibold transition"
            >
              {isSignUp ? 'Create Account' : 'Sign In'}
            </button>
          </form>
          <button
            onClick={() => { setIsSignUp(!isSignUp); setAuthMsg(''); }}
            className="w-full text-xs text-zinc-400 hover:text-white transition"
          >
            {isSignUp ? 'Already have an account? Sign In' : 'New here? Create an account'}
          </button>
        </div>
      </div>
    );
  }

  // --- INTRO / HOME ---
  const menuItems = [
    { key: 'study', label: 'Study', icon: BookOpen },
    { key: 'projects', label: 'Projects', icon: FolderKanban },
    { key: 'personal', label: 'Personal Space', icon: Lock },
    { key: 'gym', label: 'Gym', icon: Dumbbell },
    { key: 'wardrobe', label: 'Wardrobe', icon: Shirt }
  ];

  if (!activeTab) {
    return (
      <div
        onClick={() => !showMenu && setShowMenu(true)}
        className="min-h-screen bg-black text-white flex flex-col items-center justify-center p-6 cursor-pointer select-none"
        style={{ background: 'radial-gradient(circle at bottom, #22050a 0%, #000000 65%)' }}
      >
        <style>{`
          @keyframes dropLetter {
            0% { transform: translateY(-60px); opacity: 0; }
            70% { transform: translateY(6px); opacity: 1; }
            100% { transform: translateY(0); opacity: 1; }
          }
          @keyframes slideUpItem {
            0% { transform: translateY(20px); opacity: 0; }
            100% { transform: translateY(0); opacity: 1; }
          }
        `}</style>

        <div className="flex text-5xl sm:text-6xl font-bold tracking-widest mb-10">
          {'MemoryBox'.split('').map((ch, i) => (
            <span
              key={i}
              style={{
                display: 'inline-block',
                animation: `dropLetter 0.5s ease forwards`,
                animationDelay: `${i * 0.08}s`,
                opacity: 0
              }}
            >
              {ch}
            </span>
          ))}
        </div>

        {showMenu && (
          <div className="w-full max-w-xs space-y-3" onClick={(e) => e.stopPropagation()}>
            {menuItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.key}
                  onClick={() => { setActiveTab(item.key); setSelectedId(null); }}
                  style={{
                    animation: 'slideUpItem 0.4s ease forwards',
                    animationDelay: `${idx * 0.12}s`,
                    opacity: 0
                  }}
                  className="w-full flex items-center gap-4 px-5 py-4 rounded-2xl bg-zinc-950/90 border border-zinc-800 hover:border-red-600 transition text-left"
                >
                  <Icon className="w-5 h-5 text-red-500" />
                  <span className="text-lg font-medium">{item.label}</span>
                </button>
              );
            })}
            <button
              onClick={handleSignOut}
              style={{ animation: 'slideUpItem 0.4s ease forwards', animationDelay: '0.65s', opacity: 0 }}
              className="w-full flex items-center justify-center gap-2 pt-4 text-xs text-zinc-500 hover:text-zinc-300"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>
        )}
      </div>
    );
  }

  // --- HELPER: GYM VOLUME ---
  const calcDayVol = (dayKey) =>
    (data.gym.days[dayKey]?.exercises || []).reduce((acc, ex) => acc + ex.sets * ex.reps * ex.weight, 0);

  const todayDayVolume = calcDayVol(gymDay);
  const weekVolume = Object.keys(data.gym.days).reduce((acc, d) => acc + calcDayVol(d), 0);

  // --- HELPER: ADD WARDROBE ITEM ---
  const addWardrobeItem = () => {
    const prefix = (wCat[0] + wType[0]).toUpperCase();
    const existingCount = data.wardrobe.items.filter((i) => i.code.startsWith(prefix)).length;
    const code = `${prefix}${String(existingCount + 1).padStart(2, '0')}`;
    const newItem = {
      id: Date.now().toString(),
      code,
      category: wCat,
      type: wType,
      color: wColor,
      image: wImg
    };
    persistData({
      ...data,
      wardrobe: { ...data.wardrobe, items: [...data.wardrobe.items, newItem] }
    });
    setWImg('');
  };

  const applyCode = () => {
    const found = data.wardrobe.items.find((i) => i.code.toUpperCase() === codeInput.trim().toUpperCase());
    if (!found) return;
    const sel = { ...data.wardrobe.selected };
    if (found.category === 'Top') {
      if (!sel.base) sel.base = found.id;
      else if (!sel.mid) sel.mid = found.id;
      else sel.outer = found.id;
    } else if (found.category === 'Bottom') sel.bottom = found.id;
    else if (found.category === 'Shoes') sel.shoes = found.id;
    else sel.acc = found.id;
    persistData({ ...data, wardrobe: { ...data.wardrobe, selected: sel } });
    setCodeInput('');
  };

  const renderFolderSpace = (spaceKey, title) => {
    const folders = data[spaceKey];
    const current = folders.find((f) => f.id === selectedId);
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <input
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            placeholder={`New ${title} folder...`}
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-sm outline-none"
          />
          <button
            onClick={() => {
              if (!newFolderName.trim()) return;
              const nf = { id: Date.now().toString(), name: newFolderName.trim(), notes: '', clippings: [], mindmap: [] };
              persistData({ ...data, [spaceKey]: [...folders, nf] });
              setNewFolderName('');
            }}
            className="bg-red-700 hover:bg-red-600 px-4 py-2 rounded-xl text-sm flex items-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {folders.map((f) => (
            <button
              key={f.id}
              onClick={() => setSelectedId(f.id)}
              className={`px-4 py-2 rounded-xl text-sm border transition ${selectedId === f.id ? 'bg-red-700 border-red-600' : 'bg-zinc-900 border-zinc-800'}`}
            >
              {f.name}
            </button>
          ))}
        </div>

        {current && (
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg">{current.name}</h3>
              <button
                onClick={() => {
                  persistData({ ...data, [spaceKey]: folders.filter((f) => f.id !== current.id) });
                  setSelectedId(null);
                }}
                className="text-zinc-500 hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2 border-b border-zinc-800 pb-2">
              {spaceKey === 'study' && (
                <button onClick={() => setSubTab('notes')} className={`text-xs px-3 py-1 rounded-lg ${subTab === 'notes' ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}>Important Notes</button>
              )}
              <button onClick={() => setSubTab('mindmap')} className={`text-xs px-3 py-1 rounded-lg ${subTab === 'mindmap' ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}>Mind Map</button>
              <button onClick={() => setSubTab('clippings')} className={`text-xs px-3 py-1 rounded-lg ${subTab === 'clippings' ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}>Clippings</button>
            </div>

            {subTab === 'notes' && spaceKey === 'study' && (
              <textarea
                value={current.notes}
                onChange={(e) => {
                  const updated = folders.map((f) => f.id === current.id ? { ...f, notes: e.target.value } : f);
                  persistData({ ...data, [spaceKey]: updated });
                }}
                placeholder="Write important notes here..."
                className="w-full h-48 bg-zinc-900 border border-zinc-800 rounded-xl p-3 text-sm outline-none"
              />
            )}

            {subTab === 'mindmap' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    value={newNodeText}
                    onChange={(e) => setNewNodeText(e.target.value)}
                    placeholder="New mind map node..."
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none"
                  />
                  <button
                    onClick={() => {
                      if (!newNodeText.trim()) return;
                      const node = { id: Date.now().toString(), text: newNodeText.trim() };
                      const updated = folders.map((f) => f.id === current.id ? { ...f, mindmap: [...f.mindmap, node] } : f);
                      persistData({ ...data, [spaceKey]: updated });
                      setNewNodeText('');
                    }}
                    className="bg-zinc-800 px-3 py-2 rounded-xl text-xs"
                  >
                    Add Node
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {current.mindmap.map((n) => (
                    <div key={n.id} className="bg-zinc-900 border border-red-700/50 rounded-xl px-4 py-2 text-sm flex items-center gap-2">
                      <span>{n.text}</span>
                      <button onClick={() => {
                        const updated = folders.map((f) => f.id === current.id ? { ...f, mindmap: f.mindmap.filter((x) => x.id !== n.id) } : f);
                        persistData({ ...data, [spaceKey]: updated });
                      }} className="text-zinc-500 hover:text-red-400">×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {subTab === 'clippings' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  <input
                    value={newClipUrl}
                    onChange={(e) => setNewClipUrl(e.target.value)}
                    placeholder="Paste link URL..."
                    className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm outline-none"
                  />
                  <button
                    onClick={() => {
                      if (!newClipUrl.trim()) return;
                      const clip = { id: Date.now().toString(), type: 'link', value: newClipUrl.trim() };
                      const updated = folders.map((f) => f.id === current.id ? { ...f, clippings: [...f.clippings, clip] } : f);
                      persistData({ ...data, [spaceKey]: updated });
                      setNewClipUrl('');
                    }}
                    className="bg-zinc-800 px-3 py-2 rounded-xl text-xs flex items-center gap-1"
                  >
                    <LinkIcon className="w-3.5 h-3.5" /> Save Link
                  </button>
                  <label className="bg-zinc-800 px-3 py-2 rounded-xl text-xs flex items-center gap-1 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" /> Image
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files[0], (url) => {
                      const clip = { id: Date.now().toString(), type: 'image', value: url };
                      const updated = folders.map((f) => f.id === current.id ? { ...f, clippings: [...f.clippings, clip] } : f);
                      persistData({ ...data, [spaceKey]: updated });
                    })} />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {current.clippings.map((c) => (
                    <div key={c.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex justify-between items-center gap-2">
                      {c.type === 'link' ? (
                        <a href={c.value} target="_blank" rel="noreferrer" className="text-xs text-red-400 underline truncate">{c.value}</a>
                      ) : (
                        <img src={c.value} alt="clip" className="w-full h-32 object-cover rounded-lg" />
                      )}
                      <button onClick={() => {
                        const updated = folders.map((f) => f.id === current.id ? { ...f, clippings: f.clippings.filter((x) => x.id !== c.id) } : f);
                        persistData({ ...data, [spaceKey]: updated });
                      }} className="text-zinc-500 hover:text-red-400 text-xs">×</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <button onClick={() => setActiveTab(null)} className="flex items-center gap-2 text-zinc-400 hover:text-white text-sm">
          <ArrowLeft className="w-4 h-4" /> Home
        </button>
        <h2 className="text-lg font-bold capitalize tracking-wide">{activeTab}</h2>
        <div className="text-xs text-zinc-500">{saving ? 'Saving...' : 'Synced'}</div>
      </div>

      {activeTab === 'study' && renderFolderSpace('study', 'Subject')}
      {activeTab === 'projects' && renderFolderSpace('projects', 'Project')}

      {activeTab === 'personal' && (
        <div className="space-y-4">
          <label className="inline-flex items-center gap-2 bg-red-700 hover:bg-red-600 px-4 py-2 rounded-xl text-sm cursor-pointer">
            <Plus className="w-4 h-4" /> Upload Screenshot / Image
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files[0], (url) => {
              persistData({ ...data, personal: [{ id: Date.now().toString(), url }, ...data.personal] });
            })} />
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {data.personal.map((item) => (
              <div key={item.id} className="relative bg-zinc-900 rounded-xl overflow-hidden border border-zinc-800">
                <img src={item.url} alt="personal" className="w-full h-40 object-cover" />
                <button
                  onClick={() => persistData({ ...data, personal: data.personal.filter((x) => x.id !== item.id) })}
                  className="absolute top-2 right-2 bg-black/70 p-1.5 rounded-full text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'gym' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {['plan', 'analytics', 'calendar', 'weight'].map((v) => (
              <button key={v} onClick={() => setGymView(v)} className={`px-3 py-1.5 rounded-xl text-xs capitalize ${gymView === v ? 'bg-red-700' : 'bg-zinc-900 border border-zinc-800'}`}>{v}</button>
            ))}
          </div>

          {gymView === 'plan' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {Object.keys(data.gym.days).map((d) => (
                  <button key={d} onClick={() => setGymDay(d)} className={`px-3 py-1.5 rounded-xl text-xs ${gymDay === d ? 'bg-zinc-800 border border-red-600' : 'bg-zinc-900 border border-zinc-800'}`}>{d}</button>
                ))}
              </div>

              <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold">{gymDay} Workout</h3>
                  <button
                    onClick={() => {
                      const next = { ...data.gym.days };
                      next[gymDay] = { ...next[gymDay], locked: !next[gymDay].locked };
                      persistData({ ...data, gym: { ...data.gym, days: next } });
                    }}
                    className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700"
                  >
                    {data.gym.days[gymDay].locked ? <><Unlock className="w-3.5 h-3.5" /> Edit Plan</> : <><Save className="w-3.5 h-3.5" /> Save & Lock Plan</>}
                  </button>
                </div>

                {!data.gym.days[gymDay].locked && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <input value={exName} onChange={(e) => setExName(e.target.value)} placeholder="Exercise" className="col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs" />
                    <input value={exSets} onChange={(e) => setExSets(e.target.value)} type="number" placeholder="Sets" className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs" />
                    <input value={exReps} onChange={(e) => setExReps(e.target.value)} type="number" placeholder="Reps" className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs" />
                    <input value={exWeight} onChange={(e) => setExWeight(e.target.value)} type="number" placeholder="kg" className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs" />
                    <button
                      onClick={() => {
                        if (!exName.trim()) return;
                        const next = { ...data.gym.days };
                        next[gymDay].exercises = [...next[gymDay].exercises, { id: Date.now().toString(), name: exName, sets: +exSets, reps: +exReps, weight: +exWeight }];
                        persistData({ ...data, gym: { ...data.gym, days: next } });
                        setExName('');
                      }}
                      className="col-span-2 sm:col-span-5 bg-red-700 rounded-xl py-2 text-xs font-semibold"
                    >
                      Add Exercise
                    </button>
                  </div>
                )}

                <div className="space-y-2">
                  {data.gym.days[gymDay].exercises.map((ex) => (
                    <div key={ex.id} className="flex justify-between items-center bg-zinc-900 rounded-xl px-4 py-2.5 text-sm">
                      <span>{ex.name} — {ex.sets}×{ex.reps} @ {ex.weight}kg</span>
                      {!data.gym.days[gymDay].locked && (
                        <button onClick={() => {
                          const next = { ...data.gym.days };
                          next[gymDay].exercises = next[gymDay].exercises.filter((x) => x.id !== ex.id);
                          persistData({ ...data, gym: { ...data.gym, days: next } });
                        }} className="text-zinc-500 hover:text-red-400">×</button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {gymView === 'analytics' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: `${gymDay} Volume`, val: `${todayDayVolume} kg` },
                { label: 'Week Volume', val: `${weekVolume} kg` },
                { label: 'Month Est.', val: `${weekVolume * 4} kg` },
                { label: 'Year Est.', val: `${weekVolume * 52} kg` }
              ].map((stat) => (
                <div key={stat.label} className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
                  <div className="text-xs text-zinc-400">{stat.label}</div>
                  <div className="text-xl font-bold mt-1 text-red-400">{stat.val}</div>
                </div>
              ))}
            </div>
          )}

          {gymView === 'calendar' && (
            <div className="grid grid-cols-7 gap-2 bg-zinc-950 border border-zinc-800 rounded-2xl p-4">
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
                const done = data.gym.calendar[day];
                return (
                  <button
                    key={day}
                    onClick={() => persistData({ ...data, gym: { ...data.gym, calendar: { ...data.gym.calendar, [day]: !done } } })}
                    className={`h-10 rounded-xl text-xs font-semibold border ${done ? 'bg-green-700 border-green-500' : 'bg-zinc-900 border-zinc-800 text-zinc-400'}`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          )}

          {gymView === 'weight' && (
            <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex gap-2">
                <input value={bodyWeightInput} onChange={(e) => setBodyWeightInput(e.target.value)} type="number" step="0.1" placeholder="Enter weight (kg)" className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-sm" />
                <button
                  onClick={() => {
                    if (!bodyWeightInput) return;
                    const entry = { date: new Date().toLocaleDateString(), weight: +bodyWeightInput };
                    persistData({ ...data, gym: { ...data.gym, weightLog: [entry, ...data.gym.weightLog] } });
                    setBodyWeightInput('');
                  }}
                  className="bg-red-700 px-4 py-2 rounded-xl text-sm"
                >
                  Log
                </button>
              </div>
              <div className="space-y-2">
                {data.gym.weightLog.map((w, i) => (
                  <div key={i} className="flex justify-between bg-zinc-900 rounded-xl px-4 py-2 text-sm">
                    <span className="text-zinc-400">{w.date}</span>
                    <span className="font-semibold">{w.weight} kg</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'wardrobe' && (
        <div className="space-y-5">
          {/* Add Item */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <h3 className="font-semibold text-sm">Add Cloth</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <select value={wCat} onChange={(e) => { setWCat(e.target.value); setWType(CLOTH_TYPES[e.target.value][0]); }} className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs">
                {Object.keys(CLOTH_TYPES).map((c) => <option key={c}>{c}</option>)}
              </select>
              <select value={wType} onChange={(e) => setWType(e.target.value)} className="bg-zinc-900 border border-zinc-800 rounded-xl px-3 py-2 text-xs">
                {CLOTH_TYPES[wCat].map((t) => <option key={t}>{t}</option>)}
              </select>
              <input type="color" value={wColor} onChange={(e) => setWColor(e.target.value)} className="w-full h-9 rounded-xl bg-zinc-900 border border-zinc-800 p-1" />
              <label className="bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center text-xs cursor-pointer">
                {wImg ? 'Image Ready ✓' : 'Upload Photo'}
                <input type="file" accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files[0], setWImg)} />
              </label>
            </div>
            <button onClick={addWardrobeItem} className="w-full bg-red-700 hover:bg-red-600 rounded-xl py-2 text-xs font-semibold">Add to Wardrobe</button>
          </div>

          {/* Wear by 4-Digit Code */}
          <div className="flex gap-2">
            <input value={codeInput} onChange={(e) => setCodeInput(e.target.value)} placeholder="Type code (e.g. TT01, BJ01)" className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-2 text-sm uppercase" />
            <button onClick={applyCode} className="bg-zinc-800 hover:bg-zinc-700 px-5 py-2 rounded-xl text-sm">Wear</button>
          </div>

          {/* Flat-Lay Outfit Board */}
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <h3 className="font-semibold text-sm">Current Outfit Board</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {['base', 'mid', 'outer', 'bottom', 'shoes', 'acc'].map((slot) => {
                const item = data.wardrobe.items.find((i) => i.id === data.wardrobe.selected[slot]);
                return (
                  <div key={slot} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col gap-2">
                    <div className="flex justify-between text-xs text-zinc-400 uppercase">
                      <span>{slot}</span>
                      {item && <button onClick={() => persistData({ ...data, wardrobe: { ...data.wardrobe, selected: { ...data.wardrobe.selected, [slot]: null } } })} className="text-red-400">Clear</button>}
                    </div>
                    {item ? (
                      <div className="space-y-1">
                        {item.image ? <img src={item.image} alt={item.code} className="w-full h-24 object-cover rounded-lg" /> : <div className="w-full h-16 rounded-lg" style={{ background: item.color }} />}
                        <div className="text-xs font-semibold">{item.code} • {item.type}</div>
                      </div>
                    ) : <div className="text-xs text-zinc-600 py-4 text-center">Empty</div>}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Closet Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {data.wardrobe.items.map((item) => (
              <div key={item.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-2 space-y-2">
                {item.image ? <img src={item.image} alt={item.code} className="w-full h-24 object-cover rounded-lg" /> : <div className="w-full h-24 rounded-lg" style={{ background: item.color }} />}
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-red-400">{item.code}</span>
                  <span className="text-zinc-400">{item.type}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
