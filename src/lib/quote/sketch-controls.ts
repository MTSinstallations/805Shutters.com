/** Saved aliases only. Never derive order selections from an example drawing. */
export const sketchControlFields = [
  'lift system', 'operating system', 'control type', 'honeycomb operating system', 'control system',
  'lift / control', 'sundance cellular system', 'cellular system', 'sundance shade control',
  'sundance sheerview control', 'sundance portfolio control', 'sundance walden control',
  'sundance zebra control', 'operating systems', 'lift', 'control',
];

export const sketchSideFields = [
  'chain location (from inside the room)', 'wand side (from inside the room)', 'control side', 'control side (from inside the room)', 'chain location', 'chain locations', 'chain side', 'cord side', 'cord location',
  'sundance shade wand', 'sundance shade control side', 'sundance blind wand', 'stock vertical wand side', 'wand side', 'wand location', 'tilt side', 'tilt location',
];

export const illustrativeLoopNote = 'Continuous loop shown on the right for illustration. Control side was not recorded.';

export function sketchControlName(value: string):string {
  const name = value.replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase().replace(/[_*-]/g, ' ').replace(/\s+/g, ' ').trim();
  if (name === 'woven cordless' || name === 'woven cordless tdbu') return name.replace('woven ', '');
  if (name === 'simphony concerto tdbu') return 'motorized tdbu';
  const combo = /^(.+?) (?:tdbu|top ?down[ /]*bottom ?up)$/.exec(name);
  if (combo) return sketchControlName(combo[1]) + ' tdbu';
  if (name === 'topdownbottomup') return 'top down bottom up';
  if (/^(?:continuous (?:loop|cord|chord loop)|beaded chain|clutch and loop|spring assist clutch|3 to 1 clutch|(?:continuous )?(?:cord|chain) ?loop|ccl|smart ?release|auto ?release)$/.test(name)) return 'cord loop';
  if (/^(?:quiet touch wand|pro wand|auto ?wand|wand motor|motorized wand|rechargeable motor with wand)$/.test(name)) return 'motor wand';
  if (/^(?:wand|wand tilt|cordless wand operation|safe wand)$/.test(name)) return 'wand';
  if (/^(?:alpha|simphony)(?: motor)? (?:24v dc|(?:(?:30|40|50) )?\d+nm (?:li ion|110v))$/.test(name)
    || /^(?:somfy )?(?:sonesse )?(?:ultra )?(?:30|40|50) (?:rts 24v dc|li ion|110v|wire free rts li ion)$/.test(name)
    || /^(?:(?:somfy )?(?:cord lift wire free tl25|roll up 28 rts v2)|simphony cell shade wire free)$/.test(name)
    || /^(?:power lift(?: li motor)?|remote motor|standard li motor|somfy sonesse ultra 30|ultra 30)$/.test(name)) return 'motorized';
  return name;
}

export function sketchHasManualSide(value: string) {
  return ['cord loop','wand','motor wand'].includes(sketchControlName(value));
}

export function recordedSide(values: string[]) {
  if (!values.length) return undefined;
  if (values.every(v => /^(?:motor |wand |control )?(?:left|l)(?: side)?$/.test(v))) return 'left';
  if (values.every(v => /^(?:motor |wand |control )?(?:right|r)(?: side)?$/.test(v))) return 'right';
  return null; // conflicting or unsupported side
}

export function stackDrawing(family: 'vertical'|'cell'|'drape', choices: string[]) {
  const positions = new Set(choices.map(value => {
    if (/^(?:split\.?|split stack|center opening|center split)$/.test(value)) return 'split';
    if (/^(?:traveling )?center stack$/.test(value)) return 'center';
    if (/^(?:(?:stack|one way) )?left(?: stack| draw)?$/.test(value)) return 'left';
    if (/^(?:(?:stack|one way) )?right(?: stack| draw)?$/.test(value)) return 'right';
    return 'unknown';
  }));
  const [position] = positions;
  if (positions.size !== 1 || position === 'unknown' || (position === 'center' && family !== 'drape')) return null;
  return {src: '/images/contract-illustrations/controls-v1/' + family + '-' + (position === 'right' ? 'left' : position) + '.webp', mirror: position === 'right', position};
}
