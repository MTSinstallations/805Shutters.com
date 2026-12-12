/** Preserve the ordered layout as well as the pencil panel's operating details. */
export function shutterIllustration(fields: readonly string[][]) {
  const values = (...keys: string[]) => fields.filter(([key]) => keys.includes(key)).map(([, value]) => value);
  const configurations = values("panel config", "panel configuration", "configuration");
  const layouts = new Set(configurations.map(value => value.replace(/\s/g, "").toUpperCase()));
  if (layouts.size !== 1) return null;
  const layout = [...layouts][0];
  const counts = new Set(configurations.map((value) => {
    const compact = value.replace(/\s/g, "").toLowerCase();
    if (/^3(sp|fc|invert)$/.test(compact)) return 3;
    if (/^[lrt]+$/.test(compact)) return (compact.match(/[lr]/g) || []).length;
    return 0;
  }));
  if (counts.size !== 1) return null;
  const panels = [...counts][0];
  if (panels < 1 || panels > 16) return null;
  // Imported contracts carry an explicit count separately from the fold layout.
  // Never silently draw a different count when those selections disagree.
  if (values("panel count").some(value => Number(value) !== panels)) return null;
  const tilts = new Set(values("tilt", "tilt type").map((value) => {
    const tilt = value.toLowerCase().replace(/[,;]\s*split tilt\b/g, "").trim();
    if (/hidden|invisible|in stile/.test(tilt)) return "hidden";
    if (/offset/.test(tilt)) return "unknown";
    if (/^(?:c )?(?:standard(?: tilt)?|front center(?: tiltrod)?|front tilt rod|center tilt(?: rod)?|tilt bar|tilt rod)$/.test(tilt)) return "center";
    return "unknown";
  }));
  if (tilts.size !== 1 || tilts.has("unknown")) return null;
  const tilt = [...tilts][0];
  const booleans = (entries: string[], absent = /^(?:no|false|0|none)$/) => new Set(entries.map((value) => /^(?:yes|true|1)$/.test(value) ? true : absent.test(value) ? false : null));
  // Imported lines can record both choices in one label: "hidden, SPLIT TILT".
  const inlineSplit = values("tilt", "tilt type").some(value => /[,;]\s*split tilt\b/i.test(value));
  const splits = booleans([...values("split tilt"), ...(inlineSplit ? ["yes"] : [])].map((value) => value.toLowerCase()));
  // Onyx stores an unselected divider rail as "Standard".
  const railCounts = [...new Set(values("divider rail count").map(Number))];
  if (railCounts.length>1 || railCounts.some(n=>!Number.isInteger(n)||n<0||n>3)) return null;
  const rails = booleans(values("divider rail", "divider rail count").map((value) => /^[23]$/.test(value) ? "yes" : value.toLowerCase()), /^(?:no|false|0|none|standard)$/);
  if (splits.has(null) || rails.has(null) || splits.size > 1 || rails.size > 1) return null;
  const split = splits.has(true);
  const divider = rails.has(true);
  const variant = split && divider ? "split-divider" : split ? "split" : divider ? "divider" : "plain";
  const details = [panels === 1 ? "1 panel" : `${panels} panels`, layout, tilt === "hidden" ? "Hidden tilt" : "Center tilt bar", ...(split ? ["Split tilt: upper louvers open, lower louvers closed"] : []), ...(divider ? ["Divider rail"] : [])];
  return { ...(railCounts[0]>1 ? {railCount:railCounts[0]}:{}), asset: `shutter-${tilt}-${variant}`, panels, layout, detail: details.join(" · ") };
}
