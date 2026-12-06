import {
  DRIVE_FOLDER_ID,
  SEEDED_DRIVE_ITEMS,
  cleanDriveTitle,
  driveThumbUrl,
  inferCollection,
} from '../data/drivePortfolio.js';

function mapDriveApiFile(file) {
  const title = cleanDriveTitle(file.name);
  const collection = inferCollection(file.name);
  return {
    id: `drive-${file.id}`,
    driveId: file.id,
    title,
    category: collection,
    type: file.mimeType?.startsWith('video/') ? 'video' : 'image',
    src: file.mimeType?.startsWith('video/')
      ? `https://drive.google.com/file/d/${file.id}/preview`
      : driveThumbUrl(file.id, 1400),
    thumb: driveThumbUrl(file.id, 720),
    poster: driveThumbUrl(file.id, 900),
    summary: file.description || `${collection} work from portfolio Drive.`,
    tools: ['Drive Portfolio', collection],
    driveUrl: `https://drive.google.com/file/d/${file.id}/view`,
  };
}

/**
 * Fetches live files from Google Drive folder when an API key is set
 * (via VITE_GOOGLE_DRIVE_API_KEY env var or ?driveKey= query param),
 * seamlessly merging new uploads ahead of seeded Drive works.
 */
export async function syncPortfolioDrive(folderId = DRIVE_FOLDER_ID) {
  const searchKey =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('driveKey')
      : null;
  const apiKey = searchKey || import.meta.env?.VITE_GOOGLE_DRIVE_API_KEY || '';

  if (!apiKey) {
    return { items: SEEDED_DRIVE_ITEMS, liveSynced: false };
  }

  try {
    const query = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
    const url = `https://www.googleapis.com/drive/v3/files?q=${query}&orderBy=modifiedTime desc&pageSize=60&fields=files(id,name,mimeType,description,modifiedTime)&key=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) {
      return { items: SEEDED_DRIVE_ITEMS, liveSynced: false };
    }
    const payload = await res.json();
    const files = (payload.files || []).filter(
      (f) => f.mimeType?.startsWith('image/') || f.mimeType?.startsWith('video/')
    );
    if (files.length === 0) {
      return { items: SEEDED_DRIVE_ITEMS, liveSynced: false };
    }

    const mapped = files.map(mapDriveApiFile);
    const seen = new Set(mapped.map((m) => m.driveId));
    const merged = [...mapped, ...SEEDED_DRIVE_ITEMS.filter((s) => !seen.has(s.driveId))];
    return { items: merged, liveSynced: true };
  } catch {
    return { items: SEEDED_DRIVE_ITEMS, liveSynced: false };
  }
}
