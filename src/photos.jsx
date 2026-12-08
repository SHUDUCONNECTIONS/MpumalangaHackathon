import { useCallback, useEffect, useState } from 'react';
import { supabase } from './backend.js';
import { Icon, I } from './ui.jsx';

// Event photos live in the public "event-photos" bucket (see supabase/photos.sql).
// Organisers upload them; anyone, signed in or not, can view and download the originals.
const BUCKET = 'event-photos';
export const MAX_PHOTO_MB = 15;

// Newest first. `max` keeps only the first N, for previews.
export function usePhotos(max = 1000) {
  const [photos, setPhotos] = useState(null);
  const load = useCallback(async () => {
    const { data } = await supabase.storage.from(BUCKET).list('', { limit: max, sortBy: { column: 'created_at', order: 'desc' } });
    const bucket = supabase.storage.from(BUCKET);
    setPhotos((data || []).filter((f) => f.id && !f.name.startsWith('.')).map((f) => ({
      name: f.name,
      src: bucket.getPublicUrl(f.name).data.publicUrl,
      // Supabase sends this one as an attachment, so it saves instead of opening.
      download: bucket.getPublicUrl(f.name, { download: true }).data.publicUrl,
    })));
  }, [max]);
  useEffect(() => { load(); }, [load]);
  return [photos, load];
}

// Uploads one at a time and reports progress. Returns how many failed.
export async function uploadPhotos(files, onProgress) {
  let failed = 0;
  for (const [i, file] of [...files].entries()) {
    onProgress(i + 1, files.length);
    if (file.size > MAX_PHOTO_MB * 1024 * 1024) { failed += 1; continue; }
    const path = `${Date.now()}-${file.name.replace(/[^\w.-]/g, '_')}`;
    const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
    if (error) failed += 1;
  }
  return failed;
}

export const deletePhoto = (name) => supabase.storage.from(BUCKET).remove([name]);

export function PhotoGrid({ photos, onDelete }) {
  return (
    <div className="photoGrid">
      {photos.map((p) => (
        <figure key={p.name} className="photoItem">
          <a href={p.src} target="_blank" rel="noreferrer"><img src={p.src} alt="Event photo" loading="lazy" /></a>
          <figcaption>
            <a className="photoBtn" href={p.download} aria-label="Download photo"><Icon d={I.download} size={16} /> Download</a>
            {onDelete && <button className="photoBtn" aria-label="Delete photo" onClick={() => confirm('Delete this photo for everyone?') && onDelete(p.name)}><Icon d={I.x} size={16} /></button>}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
