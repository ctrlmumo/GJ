import { Router } from 'express';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { requireAuth, requireSpace } from '../middleware/auth.js';

const router = Router();

function normalizeExternalUrl(rawUrl) {
  const value = String(rawUrl || '').trim();
  if (!value) return '';
  if (/^[a-z][a-z\d+.-]*:/i.test(value) && !/^https?:\/\//i.test(value)) return '';
  try {
    const candidate = value.startsWith('//') ? `https:${value}` : /^https?:\/\//i.test(value) ? value : `https://${value}`;
    const url = new URL(candidate);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function extractDomain(rawUrl) {
  const normalizedUrl = normalizeExternalUrl(rawUrl);
  if (!normalizedUrl) return '';
  try {
    return new URL(normalizedUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

async function listSpaceFolders(supabase, spaceId, currentUserId) {
  const [{ data: folders, error: fErr }, { data: items, error: iErr }, { data: profiles }] = await Promise.all([
    supabase.from('bookmark_folders').select('*').eq('space_id', spaceId).order('created_at', { ascending: true }),
    supabase.from('bookmark_items').select('*').eq('space_id', spaceId).order('created_at', { ascending: false }),
    supabase.from('profiles').select('id, name'),
  ]);

  if (fErr) throw fErr;
  if (iErr) throw iErr;

  const nameMap = new Map((profiles || []).map((p) => [p.id, p.name]));

  return (folders || []).filter((folder) => (
    !folder.is_private || folder.created_by === currentUserId || folder.is_revealed
  )).map((folder) => {
    const canSeeItems = !folder.is_private || folder.is_revealed || folder.created_by === currentUserId;
    const folderItems = canSeeItems
      ? (items || [])
          .filter((item) => item.folder_id === folder.id)
          .map((item) => ({
            id: item.id,
            title: item.title,
            domain: item.domain,
            url: item.url,
            note: item.note,
            addedBy: item.created_by === currentUserId ? 'You' : nameMap.get(item.created_by) || 'Partner',
            status: item.status,
            plannedDate: item.planned_date,
            isIn: item.is_in,
          }))
      : [];

    return {
      id: folder.id,
      name: folder.name,
      icon: folder.icon,
      isPrivate: folder.is_private,
      isRevealed: folder.is_revealed,
      items: folderItems,
    };
  });
}

router.get('/folders', requireAuth, requireSpace, async (req, res) => {
  try {
    const supabase = getSupabaseAdmin();
    return res.json(await listSpaceFolders(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/folders', requireAuth, requireSpace, async (req, res) => {
  try {
    const { name, icon = 'Folder', isPrivate = false } = req.body || {};
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from('bookmark_folders').insert({
      space_id: req.spaceId,
      created_by: req.user.id,
      name: (name || '').trim() || 'New folder',
      icon,
      is_private: Boolean(isPrivate),
      is_revealed: false,
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.status(201).json(await listSpaceFolders(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/folders/:folderId/reveal', requireAuth, requireSpace, async (req, res) => {
  try {
    const { folderId } = req.params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from('bookmark_folders')
      .update({ is_revealed: true })
      .eq('id', folderId)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(await listSpaceFolders(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/folders/:folderId', requireAuth, requireSpace, async (req, res) => {
  try {
    const { folderId } = req.params;
    const { name, icon, isPrivate } = req.body || {};
    const supabase = getSupabaseAdmin();
    const patch = {};
    if (name !== undefined) patch.name = String(name).trim() || 'New folder';
    if (icon !== undefined) patch.icon = icon;
    if (isPrivate !== undefined) patch.is_private = Boolean(isPrivate);

    const { error } = await supabase
      .from('bookmark_folders')
      .update(patch)
      .eq('id', folderId)
      .eq('space_id', req.spaceId)
      .eq('created_by', req.user.id);

    if (error) return res.status(400).json({ detail: error.message });
    return res.json(await listSpaceFolders(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.post('/folders/:folderId/items', requireAuth, requireSpace, async (req, res) => {
  try {
    const { folderId } = req.params;
    const { title, link = '', note = '', status = 'Idea', plannedDate = '', isIn = false } = req.body || {};
    const supabase = getSupabaseAdmin();

    const normalizedLink = normalizeExternalUrl(link);
    const { error } = await supabase.from('bookmark_items').insert({
      folder_id: folderId,
      space_id: req.spaceId,
      created_by: req.user.id,
      title: (title || '').trim() || 'Untitled idea',
      url: normalizedLink,
      domain: extractDomain(normalizedLink),
      note: String(note).trim(),
      status,
      planned_date: plannedDate,
      is_in: Boolean(isIn),
    });

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.status(201).json(await listSpaceFolders(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/items/:itemId/toggle-in', requireAuth, requireSpace, async (req, res) => {
  try {
    const { itemId } = req.params;
    const supabase = getSupabaseAdmin();

    const { data: current, error: findErr } = await supabase
      .from('bookmark_items')
      .select('is_in')
      .eq('id', itemId)
      .eq('space_id', req.spaceId)
      .single();

    if (findErr || !current) {
      return res.status(404).json({ detail: 'Bookmark item not found.' });
    }

    const { error } = await supabase
      .from('bookmark_items')
      .update({ is_in: !current.is_in })
      .eq('id', itemId)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(await listSpaceFolders(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

router.patch('/items/:itemId', requireAuth, requireSpace, async (req, res) => {
  try {
    const { itemId } = req.params;
    const { title, link, note, status, plannedDate = '', isIn } = req.body || {};
    const supabase = getSupabaseAdmin();

    const patch = {};
    if (title !== undefined) patch.title = String(title).trim() || 'Untitled idea';
    if (link !== undefined) {
      patch.url = normalizeExternalUrl(link);
      patch.domain = extractDomain(link);
    }
    if (note !== undefined) patch.note = String(note).trim();
    if (status !== undefined) patch.status = status;
    if (plannedDate !== undefined) patch.planned_date = plannedDate;
    if (isIn !== undefined) patch.is_in = Boolean(isIn);

    const { error } = await supabase
      .from('bookmark_items')
      .update(patch)
      .eq('id', itemId)
      .eq('space_id', req.spaceId);

    if (error) {
      return res.status(400).json({ detail: error.message });
    }

    return res.json(await listSpaceFolders(supabase, req.spaceId, req.user.id));
  } catch (err) {
    return res.status(500).json({ detail: err.message });
  }
});

export default router;
