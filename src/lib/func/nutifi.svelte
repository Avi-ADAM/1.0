<script module>
import Push from 'push.js';

/**
 * A browser notification for someone who is not looking at this tab. It never
 * asks for permission: without a click the browser would refuse the question.
 *
 * @param {string} head
 * @param {string} text
 * @param {string} [tag] - a second notification with the same tag replaces the first
 */
export function nutifi(head, text, tag) {
  if (document.visibilityState === 'visible' || !Push.Permission.has()) return;
  Push.create(head, {
    body: text,
    tag,
    icon: '/brand/icon-coin-192.png',
    // On phones push.js sends this function to its service worker as text, so it
    // may use nothing from around it.
    /** @this {Notification} */
    onClick: function () {
      window.focus();
      this.close();
    }
  }).catch((e) => console.warn('[nutifi]', e));
}
</script>
