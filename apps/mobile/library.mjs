import { readSavedSnapshot } from '../../lib/savedReportSnapshot.mjs';
import { preliminaryPsaForReport } from '../../lib/preliminaryPsa.mjs';

export const libraryPreviewOrigin = 'https://kcealibcbvnplxpxttcz.supabase.co';
export const libraryStorageKey = 'gempredict.preview.library.session.v1';
const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const fields = 'id,owner_id,card_name,card_number,category,created_at';
const pageSize = 25;

export function libraryConfiguration(platform, key) {
  return ['ios', 'android'].includes(platform) && typeof key === 'string' &&
    /^sb_publishable_[a-zA-Z0-9_-]{20,160}$/.test(key) ?
    { origin: libraryPreviewOrigin, publishableKey: key } : null;
}

export function secureSessionStorage(store, options) {
  return {
    getItem: key => store.getItemAsync(key, options),
    async setItem(key, value) {
      try {
        await store.setItemAsync(key, value, options);
      } catch {
        await store.deleteItemAsync(key, options);
        throw Error('secure_storage_unavailable');
      }
    },
    removeItem: key => store.deleteItemAsync(key, options),
  };
}

const ownRow = (row, owner) => row?.owner_id === owner && idPattern.test(row?.id || '');
const labels = row => ({
  id: row.id, name: row.card_name, number: row.card_number, category: row.category,
  date: String(row.created_at || '').slice(0, 10),
});

export async function verifiedLibraryOwner(client) {
  const { data, error } = await client.auth.getUser();
  return !error && idPattern.test(data?.user?.id || '') ? data.user.id : null;
}

export async function readLibraryPage(client, owner, page, signal) {
  if (!idPattern.test(owner || '') || !Number.isInteger(page) || page < 0 || page > 9999) throw Error('invalid_library_query');
  const first = page * pageSize;
  const { data, error } = await client.from('saved_reports').select(fields).eq('owner_id', owner)
    .order('created_at', { ascending: false }).order('id', { ascending: false })
    .range(first, first + pageSize).abortSignal(signal);
  if (error || !Array.isArray(data) || data.length > pageSize + 1 || data.some(row => !ownRow(row, owner))) {
    throw Error('library_unavailable');
  }
  return { cards: data.slice(0, pageSize).map(labels), more: data.length > pageSize };
}

export async function readLibraryReport(client, owner, id, signal) {
  if (!idPattern.test(owner || '') || !idPattern.test(id || '')) return null;
  const { data, error } = await client.from('saved_reports').select(fields + ',schema_version,payload')
    .eq('owner_id', owner).eq('id', id).abortSignal(signal).maybeSingle();
  if (error) throw Error('library_unavailable');
  if (!ownRow(data, owner) || data.id !== id) return null;
  const saved = readSavedSnapshot(data);
  if (!saved) throw Error('unsupported_report_version');
  const estimate = preliminaryPsaForReport(saved.imageAnalysis);
  return {
    ...labels(data),
    set: saved.canonicalCard?.brandSet || saved.canonicalCard?.set || null,
    grade: estimate?.range ? { range: estimate.range, scope: estimate.scope } : null,
  };
}
