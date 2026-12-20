'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';

type Doc = { id: string; name: string; file_type: string | null; page_count: number | null; created_at: string; storage_path: string };

export default function Home() {
  const [lang, setLang] = useState<'ar' | 'en'>('ar');
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authBusy, setAuthBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [docs, setDocs] = useState<Doc[]>([]);
  const [question, setQuestion] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const ar = lang === 'ar';
  const t = (a: string, e: string) => ar ? a : e;

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => { if (session?.user?.id) loadDocs(); else setDocs([]); }, [session?.user?.id]);

  async function loadDocs() {
    const { data, error } = await supabase.from('documents').select('id,name,file_type,page_count,created_at,storage_path').order('created_at', { ascending: false });
    if (error) setMessage(error.message); else setDocs((data || []) as Doc[]);
  }

  async function submitAuth(e: FormEvent) {
    e.preventDefault(); setAuthBusy(true); setMessage('');
    try {
      const result = authMode === 'signup'
        ? await supabase.auth.signUp({ email, password })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (authMode === 'signup' && !result.data.session) setMessage(t('تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيده ثم سجّل الدخول.','Account created. Check your email to confirm it, then sign in.'));
      else setMessage(t('تم تسجيل الدخول بنجاح.','Signed in successfully.'));
    } catch (err: any) { setMessage(err.message || t('حدث خطأ غير متوقع.','Something went wrong.')); }
    finally { setAuthBusy(false); }
  }

  async function uploadFiles(files: FileList | null) {
    if (!files?.length || !session?.user) return;
    setBusy(true); setMessage('');
    for (const file of Array.from(files)) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (!['pdf', 'docx', 'pptx', 'txt'].includes(ext || '')) { setMessage(t(`نوع الملف غير مدعوم: ${file.name}`, `Unsupported file type: ${file.name}`)); continue; }
      if (file.size > 25 * 1024 * 1024) { setMessage(t(`حجم الملف أكبر من 25 ميجابايت: ${file.name}`, `File exceeds 25 MB: ${file.name}`)); continue; }
      const safeName = file.name.replace(/[^\p{L}\p{N}._-]+/gu, '_');
      const path = `${session.user.id}/${crypto.randomUUID()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from('study-files').upload(path, file, { contentType: file.type || undefined, upsert: false });
      if (uploadError) { setMessage(uploadError.message); continue; }
      const { error: insertError } = await supabase.from('documents').insert({ user_id: session.user.id, name: file.name, storage_path: path, file_type: ext, page_count: 0 });
      if (insertError) { await supabase.storage.from('study-files').remove([path]); setMessage(insertError.message); }
      else setMessage(t(`تم رفع ${file.name} بنجاح.`, `${file.name} uploaded successfully.`));
    }
    await loadDocs(); setBusy(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  async function deleteDoc(doc: Doc) {
    if (!confirm(t(`هل تريد حذف ${doc.name}؟`, `Delete ${doc.name}?`))) return;
    const { error: storageError } = await supabase.storage.from('study-files').remove([doc.storage_path]);
    if (storageError) { setMessage(storageError.message); return; }
    const { error } = await supabase.from('documents').delete().eq('id', doc.id);
    if (error) setMessage(error.message); else { setMessage(t('تم حذف الملف.','File deleted.')); loadDocs(); }
  }

  return <main className={ar ? 'shell rtl' : 'shell'}>
    <aside className="sidebar"><div className="brand"><span className="brandMark">S</span><span>StudySpace</span></div><div className="navLabel">{t('القائمة الرئيسية','WORKSPACE')}</div><a className="nav active">▦　{t('نظرة عامة','Overview')}</a><a className="nav">▤　{t('مكتبتي','My Library')}</a><a className="nav">✧　{t('المساعد الذكي','AI Assistant')}</a><div className="sideBottom"><div className="profile"><div className="avatar">S</div><div><b>{session?.user?.email || t('حسابك','Your account')}</b><small>{session ? t('متصل','Signed in') : t('ابدأ رحلتك','Get started')}</small></div></div></div></aside>
    <section className="main"><header className="topbar"><span className="crumb">{t('مساحة الدراسة','Study workspace')} / <b>{t('الرئيسية','Home')}</b></span><div className="topActions"><button className="lang" onClick={() => setLang(ar ? 'en' : 'ar')}>{ar ? 'English' : 'العربية'}　↗</button>{session && <button className="lang" onClick={async () => { await supabase.auth.signOut(); setMessage(t('تم تسجيل الخروج.','Signed out.')); }}>{t('تسجيل الخروج','Sign out')}</button>}</div></header>
      <div className="content"><div className="eyebrow">{t('مساحة واحدة لكل مذاكرتك','ONE PLACE FOR ALL YOUR LEARNING')}</div><h1>{t('ذاكر بذكاء، مش بمجهود أكتر.','Study smarter, not harder.')}</h1><p className="sub">{t('ارفع محاضراتك واسأل أي سؤال. StudySpace هيساعدك توصل للمعلومة ومصدرها.','Upload your lectures and ask anything. Find answers with their original sources.')}</p>
      {!session ? <section className="panel authPanel"><div className="aiIcon">♙</div><h2>{t('ابدأ باستخدام StudySpace','Get started with StudySpace')}</h2><p>{t('أنشئ حسابًا لحفظ ملفاتك بشكل خاص والوصول إليها لاحقًا.','Create an account to securely save and access your study files.')}</p><form onSubmit={submitAuth} className="authForm"><label>{t('البريد الإلكتروني','Email address')}<input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></label><label>{t('كلمة المرور','Password')}<input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder={t('6 أحرف على الأقل','At least 6 characters')} /></label><button className="primary" disabled={authBusy}>{authBusy ? t('جارٍ التنفيذ...','Please wait...') : authMode === 'login' ? t('تسجيل الدخول','Sign in') : t('إنشاء حساب','Create account')}</button></form><button className="textButton" onClick={() => { setAuthMode(authMode === 'login' ? 'signup' : 'login'); setMessage(''); }}>{authMode === 'login' ? t('ليس لديك حساب؟ أنشئ حسابًا','No account? Create one') : t('لديك حساب بالفعل؟ سجّل الدخول','Already registered? Sign in')}</button></section> : <>
      <div className="stats"><div className="stat"><span>📚</span><small>{t('الملفات','FILES')}</small><strong>{docs.length}</strong></div><div className="stat"><span>📄</span><small>{t('الصفحات','PAGES')}</small><strong>—</strong></div><div className="stat"><span>✦</span><small>{t('الأسئلة','QUESTIONS')}</small><strong>—</strong></div></div>
      <div className="grid"><section className="panel upload"><div className="panelHead"><div><h2>{t('مكتبتك الدراسية','Your study library')}</h2><p>{t('ارفع ملفاتك وابدأ تنظيم مذاكرتك','Upload your materials and keep everything organized.')}</p></div><span className="pill">PDF · DOCX · PPTX · TXT</span></div><div className="drop"><div className="uploadIcon">↑</div><b>{t('اختر ملفات الدراسة','Choose your study files')}</b><span>{t('PDF وWord وPowerPoint وTXT — حتى 25 ميجابايت للملف','PDF, Word, PowerPoint and TXT — up to 25 MB each')}</span><input ref={fileRef} type="file" multiple accept=".pdf,.docx,.pptx,.txt" onChange={e => uploadFiles(e.target.files)} hidden /><button className="primary" disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? t('جارٍ الرفع...','Uploading...') : t('＋　رفع ملفات','＋　Upload files')}</button></div><div className="docList">{docs.length === 0 ? <div className="empty">{t('لم ترفع أي ملفات بعد.','No files uploaded yet.')}</div> : docs.map(doc => <div className="docRow" key={doc.id}><span className="fileIcon">{(doc.file_type || 'FILE').toUpperCase()}</span><div className="docInfo"><b>{doc.name}</b><small>{new Date(doc.created_at).toLocaleDateString(ar ? 'ar-EG' : 'en-US')}</small></div><button className="deleteButton" onClick={() => deleteDoc(doc)} aria-label="Delete">×</button></div>)}</div></section>
      <section className="panel assistant"><div className="aiIcon">✧</div><h2>{t('اسأل مساعدك الذكي','Ask your AI assistant')}</h2><p>{t('سيتم تفعيل البحث والإجابات من محتوى ملفاتك في المرحلة التالية.','Search and answers based on your uploaded files will be enabled in the next stage.')}</p><div className="suggestions"><span>{t('أمثلة للأسئلة:','EXAMPLE QUESTIONS')}</span><button onClick={() => setQuestion(t('اشرح اختبار الهبوط للخرسانة','Explain the concrete slump test'))}>{t('اختبار الهبوط','Slump test')}</button><button onClick={() => setQuestion(t('ما الفرق بين القص والثقب؟','Difference between shear and punching?'))}>{t('القص والثقب','Shear & punching')}</button></div><div className="ask"><input value={question} onChange={e => setQuestion(e.target.value)} placeholder={t('اكتب سؤالك هنا...','Ask a question...')} /><button onClick={() => setMessage(t('المساعد الذكي لم يتم توصيله بعد.','The AI assistant is not connected yet.'))}>↑</button></div><small className="hint">{t('سنضيف اسم الملف ورقم الصفحة كمصدر لكل إجابة.','Each answer will include its source file and page number.')}</small></section></div>
      </>}
      {message && <div className="notice" role="status">{message}</div>}
      <footer>StudySpace <span>·</span> {t('مساحتك للمذاكرة','Your space to learn')}</footer></div></section></main>;
}
