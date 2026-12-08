import { useState } from 'react';
import { useT } from '../i18n.jsx';
import { usePhotos, uploadPhotos, deletePhoto, PhotoGrid, MAX_PHOTO_MB } from '../photos.jsx';
import { Page } from '../ui.jsx';

export function Photos({ back, isOrganiser, notify }) {
  const { t } = useT();
  const [photos, reload] = usePhotos();
  const [progress, setProgress] = useState('');
  const upload = async (e) => {
    const files = e.target.files;
    if (!files.length) return;
    const failed = await uploadPhotos(files, (n, of) => setProgress(`Uploading ${n} of ${of}…`));
    e.target.value = '';
    setProgress('');
    if (failed) notify(`${failed} photo(s) not uploaded. Each must be an image under ${MAX_PHOTO_MB} MB.`);
    reload();
  };
  const remove = async (name) => {
    const { error } = await deletePhoto(name);
    if (error) notify(error.message); else reload();
  };
  return (
    <Page title={t('menu.photos')} photo="p9" back={back}>
      {isOrganiser && (
        <div className="form">
          <label>Add photos<input type="file" accept="image/*" multiple disabled={Boolean(progress)} onChange={upload} /></label>
          <p className="credit" role="status">{progress || `They appear here and on the public website for anyone to download. Up to ${MAX_PHOTO_MB} MB each.`}</p>
        </div>
      )}
      {photos === null && <p className="empty">Loading…</p>}
      {photos?.length === 0 && <p className="empty">{t('photos.none')}</p>}
      {photos?.length > 0 && <PhotoGrid photos={photos} onDelete={isOrganiser ? remove : null} />}
    </Page>
  );
}
