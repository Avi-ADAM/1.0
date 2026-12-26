/**
 * What the product approval page (`/me?action=createproduct&draft=…`) shows: the draft
 * itself, its picture, the rikma it will live in, and whether it was already published.
 * Reads only — publishing is the member's press (createPersonalMatanot).
 */
import { decodeProductDraft, productDraftKey, type ProductDraft } from '$lib/prefill/productDraft';
import { sendToSer } from '$lib/send/sendToSer.js';

export type ProductDraftPage = {
  /** null: an empty page to fill. */
  draft: ProductDraft | null;
  /** There was a draft in the link and it could not be read: the page says so. */
  unreadable: boolean;
  draftKey: string;
  /** The picture the draft shows: the upload it names, or the address it gave. */
  cover: string | null;
  /** `undefined`: could not be read, so the page does not claim either way. */
  home: { id: string; name: string; currency: string | null } | null | undefined;
  /** The product this draft already became. */
  published: string | null;
};

export async function loadProductDraftPage(
  param: string,
  uid: string,
  fetchFn: typeof fetch
): Promise<ProductDraftPage> {
  const read = async (qid: string, vars: Record<string, unknown>) => {
    try {
      const res: any = await sendToSer(vars, qid, 0, 0, true, fetchFn);
      return res?.data ?? null;
    } catch (e) {
      console.warn(`[productDraft] ${qid} failed:`, (e as Error)?.message);
      return null;
    }
  };
  const draft = await decodeProductDraft(param);
  // With no draft to be known by, every opening is a product of its own.
  const draftKey = draft ? await productDraftKey(param) : `draft-${crypto.randomUUID().replaceAll('-', '')}`;
  const [homeRes, madeRes, picRes] = await Promise.all([
    read('homeRikmaOf', { uid }),
    draft ? read('productByDraftKey', { uid, key: draftKey }) : null,
    draft?.picId ? read('rikmaUploadFile', { id: draft.picId }) : null
  ]);

  const user = homeRes?.usersPermissionsUser?.data;
  const rikma = user?.attributes?.personal_project?.data;
  const pic = picRes?.uploadFile?.data?.attributes;
  const uploaded = pic?.url && String(pic.mime ?? '').startsWith('image/') ? String(pic.url) : null;
  // An upload that is not a picture, or is gone, is not published either.
  if (draft?.picId && !uploaded) delete draft.picId;

  return {
    draft,
    unreadable: !draft && !!param,
    draftKey,
    cover: uploaded ?? draft?.coverUrl ?? null,
    home: !user
      ? undefined
      : rikma
        ? { id: String(rikma.id), name: rikma.attributes?.projectName ?? '', currency: rikma.attributes?.currencyCode ?? null }
        : null,
    published: madeRes?.matanots?.data?.[0]?.id ? String(madeRes.matanots.data[0].id) : null
  };
}
