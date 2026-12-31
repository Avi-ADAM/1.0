/** A mission's or a resource's place in a few words. */
export function placeText(value: any, t: (key: string, vars?: Record<string, any>) => string): string {
  const loc = Array.isArray(value) ? value[0] : value;
  if (loc?.location_mode === 'online') return t('nego.conf.online');
  const hint = String(loc?.location_hint ?? '').trim();
  const point = loc?.lat != null && loc?.lng != null;
  if (point) return `${hint || t('nego.v.onMap')} · ${loc.radius || 15} ${t('nego.conf.km')}`;
  if (hint) return hint;
  return loc?.location_mode && loc.location_mode !== 'unspecified'
    ? t(`location.${loc.location_mode}`)
    : t('nego.conf.undefinedVal');
}
