/**
 * A streamed answer, read into state. Not `{#await}`: an approval reloads the page's data,
 * which hands a new promise to the same place, and an `{#await}` whose input changes late
 * renders into a dead subtree (HubNotices). The last answer stays until the next one is here.
 */
export function arrived<T>(promise: () => Promise<T> | undefined) {
  let value = $state.raw<T>();
  let error = $state.raw<unknown>();
  $effect(() => {
    let live = true;
    promise()?.then(
      (v) => {
        if (!live) return;
        value = v;
        error = undefined;
      },
      (e) => live && (error = e)
    );
    return () => {
      live = false;
    };
  });
  return {
    get value() {
      return value;
    },
    get error() {
      return error;
    }
  };
}
