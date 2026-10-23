import { FileLink } from '../files.jsx';
import { useState } from 'react';
import { isSafeUrl } from '../safe.js';
import { challenges } from '../data.js';
import { useStored } from '../lib.js';
import { Header } from '../ui.jsx';

export function Submit({ back, addSubmission, existing, frozen }) {
  const [mine] = useStored('challenge', null);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [f, setF] = useState({
    title: existing?.title || '', category: existing ? String(existing.category) : mine ? String(mine) : '',
    desc: existing?.desc || '', demo: existing?.demo || '', repo: existing?.repo || '',
  });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const steps = ['Details', 'Demo & Files', 'Repository', 'Review'];
  const demoOk = isSafeUrl(f.demo);
  const repoOk = isSafeUrl(f.repo);
  const valid = [f.title && f.category && f.desc, demoOk, repoOk, demoOk && repoOk][step];
  const next = async () => {
    if (step < 3) return setStep(step + 1);
    setBusy(true);
    const ok = await addSubmission(f, file);
    setBusy(false);
    if (ok) setDone(true);
  };
  if (frozen) return (
    <div className="screen">
      <Header photo="p8" title="Submit Your Project" onBack={back} />
      <div className="sheet center"><h3>Code freeze</h3><p>Submissions are now closed.</p><button className="btn" onClick={back}>Back</button></div>
    </div>
  );
  if (done) return (
    <div className="screen">
      <Header photo="p8" title="Submit Your Project" onBack={back} />
      <div className="sheet center"><h3>Project {existing ? 'updated' : 'submitted'}</h3><p>You can update it any time before code freeze.</p><button className="btn" onClick={back}>Done</button></div>
    </div>
  );
  return (
    <div className="screen">
      <Header photo="p8" title={existing ? 'Update Your Project' : 'Submit Your Project'} onBack={step ? () => setStep(step - 1) : back} />
      <div className="sheet form">
        <div className="steps">{steps.map((s, i) => <div key={s} className={i <= step ? 'on' : ''}><span>{i + 1}</span><small>{s}</small></div>)}</div>
        {step === 0 && <>
          <label>Project Title *<input placeholder="Enter your project title" value={f.title} onChange={set('title')} /></label>
          <label>Challenge Category *
            <select value={f.category} onChange={set('category')}>
              <option value="">Select a challenge</option>
              {challenges.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
          <label>Project Description *
            <textarea maxLength={500} rows={4} placeholder="Describe your solution, impact and key features…" value={f.desc} onChange={set('desc')} />
            <small className="count">{f.desc.length}/500</small>
          </label>
        </>}
        {step === 1 && <>
          <label>Demo Link (optional)<input type="url" placeholder="https://your-demo-link.com" value={f.demo} onChange={set('demo')} />{!demoOk && <small className="fieldErr" role="alert">Links must start with http:// or https://</small>}</label>
          <label>Slides or file (optional, max 10 MB)
            <input type="file" accept=".pdf,.ppt,.pptx,.zip,.png,.jpg,.mp4" onChange={(e) => setFile(e.target.files[0] || null)} />
            {existing?.file_url && !file && <small><FileLink value={existing.file_url}>Current file</FileLink> (choose a new one to replace it)</small>}
          </label>
        </>}
        {step === 2 && <label>Repository Link (optional)<input type="url" placeholder="https://github.com/your-repo" value={f.repo} onChange={set('repo')} />{!repoOk && <small className="fieldErr" role="alert">Links must start with http:// or https://</small>}</label>}
        {step === 3 && (
          <div className="review">
            <p><small>Title</small>{f.title}</p>
            <p><small>Challenge</small>{challenges.find((c) => String(c.id) === String(f.category))?.title}</p>
            <p><small>Description</small>{f.desc}</p>
            <p><small>Demo</small>{f.demo || '—'}</p>
            <p><small>File</small>{file ? file.name : existing?.file_url ? 'Keeping current file' : '—'}</p>
            <p><small>Repository</small>{f.repo || '—'}</p>
          </div>
        )}
        <button className="btn" disabled={!valid || busy} onClick={next}>{busy ? 'Saving…' : step === 3 ? (existing ? 'Update' : 'Submit') : 'Next'}</button>
      </div>
    </div>
  );
}
