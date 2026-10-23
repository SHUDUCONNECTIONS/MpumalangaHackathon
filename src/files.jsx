import { useEffect, useState } from 'react';
import { supabase } from './backend.js';

// Submission files live in a private bucket. `file_url` holds the storage path
// ("<user id>/<time>-<name>"); rows saved before the bucket went private hold a full public URL.
export function storagePath(fileUrl) {
  if (!fileUrl) return '';
  const marker = '/object/public/submissions/';
  const i = fileUrl.indexOf(marker);
  if (i >= 0) return decodeURIComponent(fileUrl.slice(i + marker.length).split('?')[0]);
  return /^https?:\/\//i.test(fileUrl) ? '' : fileUrl;
}

// A link valid for one hour. Storage policies decide who may create it: the team, judges and organisers.
export function useFileLink(fileUrl) {
  const path = storagePath(fileUrl);
  const [href, setHref] = useState(null);
  useEffect(() => {
    if (!path) { setHref(null); return undefined; }
    let alive = true;
    supabase.storage.from('submissions').createSignedUrl(path, 3600).then(({ data }) => { if (alive) setHref(data?.signedUrl || null); });
    return () => { alive = false; };
  }, [path]);
  return href;
}

export function FileLink({ value, children = 'Uploaded file' }) {
  const href = useFileLink(value);
  if (!value) return null;
  return href ? <a href={href} target="_blank" rel="noreferrer">{children}</a> : <span className="muted">{children} (loading…)</span>;
}
