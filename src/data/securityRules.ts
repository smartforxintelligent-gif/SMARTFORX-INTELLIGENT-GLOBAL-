export type AlarmSirenProfileId =
  | 'abyssal-klaxon'
  | 'air-raid-wail'
  | 'lockdown-strobe'
  | 'sonar-screech'
  | 'phantom-siren';

export type AlarmSirenMode = 'rotate' | AlarmSirenProfileId;

export interface AlarmSirenProfileMeta {
  id: AlarmSirenProfileId;
  label: string;
  shortLabel: string;
  description: string;
  intervalMs: number;
}

export const ALARM_SIREN_PROFILES: AlarmSirenProfileMeta[] = [
  {
    id: 'abyssal-klaxon',
    label: 'Abyssal War Klaxon',
    shortLabel: 'KLAXON',
    description: 'Deep sub-bass war horn with gritty sawtooth growl and piercing metallic blast.',
    intervalMs: 2500,
  },
  {
    id: 'air-raid-wail',
    label: 'Air-Raid Dread Wail',
    shortLabel: 'AIR-RAID',
    description: 'Dual detuned sweeping siren rising sharply into a haunting dread wail.',
    intervalMs: 2700,
  },
  {
    id: 'lockdown-strobe',
    label: 'Lockdown Breach Strobe',
    shortLabel: 'LOCKDOWN',
    description: 'Rapid dissonant high-tension industrial dual-tone lockdown strobe.',
    intervalMs: 2200,
  },
  {
    id: 'sonar-screech',
    label: 'Perimeter Sonar Screech',
    shortLabel: 'SONAR',
    description: 'Resonant metallic breach shriek followed by accelerating warning ticks.',
    intervalMs: 2400,
  },
  {
    id: 'phantom-siren',
    label: 'Phantom Cyber Siren',
    shortLabel: 'PHANTOM',
    description: 'Choppy war-horn tremolo sweep designed to immediately deter intruders.',
    intervalMs: 2600,
  },
];

export interface SecurityRobotRule {
  number: number;
  code: string;
  title: string;
  spoken: string;
}

export const SECURITY_ROBOT_RULES: SecurityRobotRule[] = [
  {
    number: 1,
    code: 'RULE-01',
    title: 'Zero Unauthorized Access',
    spoken:
      'Rule one: Unauthorized access, password guessing, or attempting to bypass login, fingerprint, or Owner gates is strictly forbidden.',
  },
  {
    number: 2,
    code: 'RULE-02',
    title: 'Zero Hacking or Tampering',
    spoken:
      'Rule two: Injecting malicious code, probing server routes, altering prices, or tampering with forms triggers immediate blocking and lockdown.',
  },
  {
    number: 3,
    code: 'RULE-03',
    title: 'Zero Copying or Scraping',
    spoken:
      'Rule three: Automated cloning, bot scraping, hotlinking images, ripping audio or videos, and stealing platform content are prohibited worldwide.',
  },
  {
    number: 4,
    code: 'RULE-04',
    title: 'Zero Flooding or Fake Reports',
    spoken:
      'Rule four: Spamming requests, flooding AI or voice servers, or forging security reports results in immediate throttling and quarantine.',
  },
  {
    number: 5,
    code: 'RULE-05',
    title: 'Live Audit & Active Alarms',
    spoken:
      'Rule five: Security violations and protected actions are logged immediately to the Private Owner Command Deck with rotating security alarms.',
  },
  {
    number: 6,
    code: 'RULE-06',
    title: 'Immediate Exit Notice',
    spoken:
      'Rule six: If you are not explicitly authorized to be here, stop immediately and exit this system right now.',
  },
];

export function getCombinedRobotRulesSpeech(camCode?: string, camLabel?: string): string {
  const locationLine =
    camCode && camLabel
      ? `Attention. Security siren active on ${camCode}, ${camLabel}. Strict system rules are now enforced.`
      : 'Attention. Strict SMARTFORX security rules are now enforced across every page.';
  return `${locationLine} ${SECURITY_ROBOT_RULES.map((r) => r.spoken).join(' ')}`;
}

export function getRotatingAlarmWarningSpeech(camCode: string, camLabel: string, ruleIdx = 0): string {
  const rule = SECURITY_ROBOT_RULES[Math.abs(ruleIdx) % SECURITY_ROBOT_RULES.length];
  return `Security alert on ${camCode}, ${camLabel}. Leave authorized systems untouched. ${rule.spoken} ${SECURITY_ROBOT_RULES[5].spoken}`;
}
