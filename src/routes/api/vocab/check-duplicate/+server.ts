import { json } from '@sveltejs/kit';
import { queryNearest } from '$lib/embed/pinecone';
import { embedText } from '$lib/embed/gemini-embeddings';
import { VOCAB_KINDS } from '$lib/vocab/vocabKinds';
import { findVocabByName } from '$lib/server/translation/vocabMap.js';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, fetch }) => {
    const { label, namespace } = await request.json();

    // The same name in any of the site's languages is the same row. Only what
    // is not found that way needs the semantic search below.
    const field = Object.values(VOCAB_KINDS).find((k) => k.pineconeNamespace === namespace)?.nameField;
    const same = field ? await findVocabByName(field, label, fetch) : null;
    if (same) return json({ isDuplicate: true, match: { ...same, similarity: 1 } });

    const vector = await embedText(label);
    const matches = await queryNearest(namespace, vector, 1);
    console.log('matches', matches);
    if (matches.length === 0) return json({ isDuplicate: false });

    const best = matches[0];
    if (best.score >= 0.50) {
        return json({
            isDuplicate: true,
            match: { id: best.id, label: best.label, similarity: best.score }
        });
    }

    return json({ isDuplicate: false });
};