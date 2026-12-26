<script module>
  /**
   * Scheduled end-of-cycle archive (PLAN_OBJECT_ARCHIVAL — phase 3ב׳).
   *
   * A recurring resource or a product with live subscriptions is never cut
   * mid-cycle: the matured decision writes `archiveEffectiveFrom` and leaves
   * the object running. This is what actually closes it on that date — without
   * it the date would be a promise nothing keeps.
   */
  import { SendToAdmin } from '$lib/server/sendToAdmin.js';
  // Server-only secret — this module is imported only by timegrama/+server.js.
  import { env } from '$env/dynamic/private';
  import { tellMatured } from '$lib/server/notifications/matured';
  import { archiveTookEffect } from '$lib/server/notifications/maturedNotices';
  import { bestEffort, releaseEngineBookings } from '$lib/server/resources/bookingStore.js';
  import { execFromAdmin } from '$lib/server/archive/exec.js';

  // The field on each target that names its rikma (STRAPI_SCHEMA_REFERENCE).
  const PROJECT = {
    mashabetahalich: 'project',
    matanot: 'projectcreates'
  };

  const MUTATION = {
    mashabetahalich: 'updateMashabetahalich',
    matanot: 'updateMatanot'
  };

  export async function ArchiveEffective(id, taid, whatami, fetch) {
    const mutation = MUTATION[whatami];

    try {
      if (!mutation) {
        console.warn(`[timegrama/archiveEffective] no mutation for "${whatami}"`);
      } else {
        // Re-read rather than trusting the schedule: during the cycle the rikma
        // may have countered with `keep`, which returns the object to active.
        const q = `{ ${whatami}(id: ${id}) { data { id attributes {
          lifecycle archiveEffectiveFrom name
          ${PROJECT[whatami]} { data { id } }
        } } } }`;
        const res = await SendToAdmin(q, env.ADMINMONTHER);
        const a = res?.data?.[whatami]?.data?.attributes;

        if (!a) {
          console.warn(`[timegrama/archiveEffective] ${whatami} ${id} not found`);
        } else if (a.lifecycle === 'active' || a.lifecycle == null) {
          // The removal was called off while the cycle ran out.
          console.log(`[timegrama/archiveEffective] ${whatami} ${id} is active again - skipping`);
        } else if (a.lifecycle === 'archived') {
          console.log(`[timegrama/archiveEffective] ${whatami} ${id} already archived`);
        } else {
          // The engine is closed too, as on every other road that ends one: what
          // reads `finnished` would otherwise keep a resource that is over.
          const closed = whatami === 'mashabetahalich' ? ', status_mashab: closed, finnished: true' : '';
          await SendToAdmin(
            `mutation { ${mutation}(id: ${id}, data: { lifecycle: archived${closed} }) { data { id } } }`,
            env.ADMINMONTHER
          );
          if (whatami === 'mashabetahalich') {
            await bestEffort('archiveEffective', () =>
              releaseEngineBookings(execFromAdmin(SendToAdmin, env.ADMINMONTHER), id)
            );
          }
          // The date the rikma agreed to came — tell it (N5).
          const rel = a[PROJECT[whatami]]?.data;
          await tellMatured(
            archiveTookEffect({
              projectId: Array.isArray(rel) ? rel[0]?.id : rel?.id,
              name: a.name ?? '',
              kind: whatami
            }),
            fetch
          );
          console.log(`[timegrama/archiveEffective] ${whatami} ${id} archived at end of cycle`);
        }
      }
    } catch (e) {
      console.error('[timegrama/archiveEffective] failed:', e);
    }

    try {
      await SendToAdmin(
        `mutation { updateTimegrama(id: ${taid}, data: { done: true }) { data { id } } }`,
        env.ADMINMONTHER
      );
    } catch (e) {
      console.error('[timegrama/archiveEffective] markDone failed:', e);
    }
  }
</script>
