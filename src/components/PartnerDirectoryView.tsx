import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  CheckCircle2,
  Copy,
  HeartHandshake,
  Loader2,
  Lock,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { DirectoryCallMode, DirectoryGoal, DirectoryProfilePublic } from '../types';
import { getOperatorHeaders } from '../utils/operatorHeaders';
import { copyToClipboardSafely } from '../utils/qrAndExport';
import { getSafeExternalHref } from '../utils/safeImageUrl';

type DirectoryTab = 'matches' | 'profile' | 'connections';

const GOAL_OPTIONS: { id: DirectoryGoal; label: string }[] = [
  { id: 'life_partner', label: 'Life Partner' },
  { id: 'friendship', label: 'Genuine Friendship' },
  { id: 'business_partner', label: 'Business Partner' },
  { id: 'creative_collab', label: 'Creative Collaborator' },
  { id: 'mentor', label: 'Mentorship' },
];

const COMM_STYLE_OPTIONS: {
  id: DirectoryProfilePublic['communicationStyle'];
  label: string;
}[] = [
  { id: 'calm_deep', label: 'Calm & Deep Conversations' },
  { id: 'warm_supportive', label: 'Warm & Supportive' },
  { id: 'practical_direct', label: 'Practical & Direct' },
  { id: 'energetic_expressive', label: 'Energetic & Expressive' },
];

const CALL_MODE_OPTIONS: { id: DirectoryCallMode; label: string; icon: typeof Phone }[] = [
  { id: 'phone', label: 'Phone Call', icon: Phone },
  { id: 'text', label: 'Text / SMS', icon: MessageSquare },
  { id: 'video', label: 'Video Call', icon: Video },
];

function parseTags(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 12);
}

function buildIcebreakers(profile: DirectoryProfilePublic): string[] {
  const prompts: string[] = [];
  if (profile.compatibility?.sharedValues?.length) {
    prompts.push(`I noticed we both value ${profile.compatibility.sharedValues[0]}. What shaped that for you?`);
  }
  if (profile.compatibility?.sharedInterests?.length) {
    prompts.push(`What has excited you lately about ${profile.compatibility.sharedInterests[0]}?`);
  }
  if (prompts.length === 0) {
    prompts.push(`Hi ${profile.displayName}, I appreciated your profile and would love to start with a quick hello.`);
  }
  return prompts;
}

export default function PartnerDirectoryView() {
  const [tab, setTab] = useState<DirectoryTab>('matches');
  const [profileSecret, setProfileSecret] = useState<string>('');
  const [restoreKeyInput, setRestoreKeyInput] = useState<string>('');
  const [profiles, setProfiles] = useState<DirectoryProfilePublic[]>([]);
  const [myProfileId, setMyProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  // Filters
  const [goalFilter, setGoalFilter] = useState<'all' | DirectoryGoal>('all');
  const [regionFilter, setRegionFilter] = useState('');
  const [minScore, setMinScore] = useState(0);

  // Profile form state
  const [displayName, setDisplayName] = useState('');
  const [ageRange, setAgeRange] = useState('25-34');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('Kenya');
  const [goal, setGoal] = useState<DirectoryGoal>('life_partner');
  const [valuesText, setValuesText] = useState('Honesty, Kindness, Growth');
  const [interestsText, setInterestsText] = useState('Music, Technology, Community');
  const [communicationStyle, setCommunicationStyle] =
    useState<DirectoryProfilePublic['communicationStyle']>('warm_supportive');
  const [preferredCallModes, setPreferredCallModes] = useState<DirectoryCallMode[]>(['text', 'video']);
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [videoLink, setVideoLink] = useState('');
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  // Optional intro note for connection request
  const [requestNoteById, setRequestNoteById] = useState<Record<string, string>>({});

  const loadDirectory = useCallback(
    async (secretOverride?: string) => {
      setLoading(true);
      setError(null);
      try {
        const key = (secretOverride ?? profileSecret).trim();
        const headers: Record<string, string> = {};
        if (key) headers['X-Directory-Key'] = key;
        const res = await fetch('/api/directory/profiles', {
          headers: getOperatorHeaders(headers),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Could not load opt-in directory.');
        setProfiles(Array.isArray(data.profiles) ? (data.profiles as DirectoryProfilePublic[]) : []);
        setMyProfileId(typeof data.myProfileId === 'string' ? data.myProfileId : null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to reach directory service.');
      } finally {
        setLoading(false);
      }
    },
    [profileSecret],
  );

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const toggleCallMode = (mode: DirectoryCallMode) => {
    setPreferredCallModes((prev) =>
      prev.includes(mode)
        ? prev.length > 1
          ? prev.filter((m) => m !== mode)
          : prev
        : [...prev, mode],
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consentConfirmed) {
      setError('Please check the explicit consent box to opt in.');
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (profileSecret.trim()) headers['X-Directory-Key'] = profileSecret.trim();
      const res = await fetch('/api/directory/profile', {
        method: 'POST',
        headers: getOperatorHeaders(headers),
        body: JSON.stringify({
          displayName: displayName.trim(),
          ageRange,
          city: city.trim(),
          country: country.trim(),
          goal,
          values: parseTags(valuesText),
          interests: parseTags(interestsText),
          communicationStyle,
          preferredCallModes,
          bio: bio.trim(),
          phone: phone.trim(),
          email: email.trim(),
          videoLink: videoLink.trim(),
          consentConfirmed: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not save opt-in profile.');
      const nextSecret = typeof data.profileSecret === 'string' ? data.profileSecret : profileSecret;
      if (nextSecret) setProfileSecret(nextSecret);
      setNotice(
        data.created
          ? 'Profile published with mutual-opt-in protection. Save your private Profile Key below to manage or withdraw consent later.'
          : 'Your opt-in profile was updated.',
      );
      await loadDirectory(nextSecret);
      setTab('matches');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProfile = async () => {
    if (!profileSecret.trim()) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/directory/profile', {
        method: 'DELETE',
        headers: getOperatorHeaders({ 'X-Directory-Key': profileSecret.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not withdraw profile.');
      setProfileSecret('');
      setMyProfileId(null);
      setNotice('Your profile and all connection requests have been permanently deleted.');
      await loadDirectory('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = restoreKeyInput.trim();
    if (!trimmed) return;
    setProfileSecret(trimmed);
    setRestoreKeyInput('');
    await loadDirectory(trimmed);
    setNotice('Profile key applied in memory.');
  };

  const handleSendRequest = async (targetProfileId: string) => {
    if (!profileSecret.trim()) {
      setTab('profile');
      setError('Create your opt-in profile first so others can see mutual compatibility before accepting.');
      return;
    }
    setBusyRequestId(targetProfileId);
    setError(null);
    try {
      const res = await fetch('/api/directory/request', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          'X-Directory-Key': profileSecret.trim(),
        }),
        body: JSON.stringify({
          toProfileId: targetProfileId,
          note: (requestNoteById[targetProfileId] || '').trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not send connection request.');
      setNotice('Connection request sent. Private contact details remain locked until they accept.');
      await loadDirectory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send request.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleRespondRequest = async (requestId: string, decision: 'accept' | 'decline') => {
    if (!profileSecret.trim()) return;
    setBusyRequestId(requestId);
    setError(null);
    try {
      const res = await fetch(`/api/directory/request/${encodeURIComponent(requestId)}/respond`, {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          'X-Directory-Key': profileSecret.trim(),
        }),
        body: JSON.stringify({ decision }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Could not update request.');
      setNotice(
        decision === 'accept'
          ? 'Mutual match confirmed! Preferred contact channels are now unlocked in Connections & Calls.'
          : 'Connection request declined.',
      );
      await loadDirectory();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to respond to request.');
    } finally {
      setBusyRequestId(null);
    }
  };

  const handleCopySecret = async () => {
    if (!profileSecret) return;
    const ok = await copyToClipboardSafely(profileSecret, {
      title: 'Partner Directory Profile Key',
      format: 'secret-key',
      sourceRoute: 'partner-directory',
    });
    if (ok) {
      setCopiedKey(true);
      window.setTimeout(() => setCopiedKey(false), 1800);
    }
  };

  const filteredMatches = useMemo(() => {
    const q = regionFilter.trim().toLowerCase();
    return profiles
      .filter((p) => p.id !== myProfileId)
      .filter((p) => (goalFilter === 'all' ? true : p.goal === goalFilter))
      .filter((p) =>
        q
          ? p.city.toLowerCase().includes(q) ||
            p.country.toLowerCase().includes(q) ||
            p.displayName.toLowerCase().includes(q)
          : true,
      )
      .filter((p) => (p.compatibility ? p.compatibility.scorePct >= minScore : true));
  }, [profiles, myProfileId, goalFilter, regionFilter, minScore]);

  const connectionsList = useMemo(
    () =>
      profiles.filter(
        (p) =>
          p.matchStatus === 'matched' ||
          p.matchStatus === 'incoming_pending' ||
          p.matchStatus === 'outgoing_pending',
      ),
    [profiles],
  );

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 space-y-8">
      {/* Header */}
      <section className="rounded-3xl border border-white/[0.1] bg-[#080A11]/82 p-7 shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92)] backdrop-blur-2xl sm:p-10 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D4AF37]">
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>Opt-In Partner &amp; Connection Directory</span>
            </p>
            <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#FAFAFA] sm:text-4xl">
              Genuine Compatibility, Mutual Consent Only
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#94A3B8]">
              Real voluntary profiles only — no simulated accounts or bots. Our transparent matching score weighs shared goals (30), values (30), interests (20), city/region (10), and communication style (10). Phone, email, and video links stay strictly hidden until both people accept.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/[0.08] px-3.5 py-2 text-xs text-emerald-200">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Zero fake profiles · Withdraw anytime</span>
          </div>
        </div>

        {/* Tab Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/[0.08] bg-[#06070B]/80 p-1">
            {[
              { id: 'matches' as const, label: `Genuine Matches (${filteredMatches.length})`, icon: Sparkles },
              { id: 'profile' as const, label: myProfileId ? 'Manage My Profile' : 'Opt In / Create Profile', icon: UserPlus },
              { id: 'connections' as const, label: `Connections & Calls (${connectionsList.length})`, icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    active ? 'bg-[#D4AF37] font-semibold text-[#06070B]' : 'text-[#A1A1AA] hover:text-[#FAFAFA]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => void loadDirectory()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] px-3 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]/50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#D4AF37] ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Directory</span>
          </button>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-emerald-200 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-3 text-xs text-red-200 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-red-200 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Secret Key Banner (In-Memory Only) */}
      {profileSecret && (
        <div className="rounded-2xl border border-[#D4AF37]/35 bg-[#D4AF37]/[0.06] p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#FCD34D]">
              Active Private Profile Key (Held in Memory)
            </p>
            <p className="truncate font-mono text-[#FAFAFA]">{profileSecret}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleCopySecret()}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D4AF37]/50 bg-[#06070B]/80 px-3 py-1.5 text-[11px] font-semibold text-[#FCD34D] hover:bg-[#D4AF37]/20"
            >
              {copiedKey ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              <span>{copiedKey ? 'Saved' : 'Copy Key'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDeleteProfile()}
              disabled={saving}
              className="inline-flex items-center gap-1 rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-1.5 text-[11px] font-semibold text-red-200 hover:bg-red-500/20"
            >
              <Trash2 className="h-3 w-3" />
              <span>Withdraw</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB: GENUINE MATCHES */}
      {tab === 'matches' && (
        <section className="space-y-5">
          {/* Filter Bar */}
          <div className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#080A11]/82 p-4 sm:grid-cols-3">
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">Goal</label>
              <select
                value={goalFilter}
                onChange={(e) => setGoalFilter(e.target.value as 'all' | DirectoryGoal)}
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                <option value="all">All Goals</option>
                {GOAL_OPTIONS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                City / Country / Name
              </label>
              <input
                type="search"
                value={regionFilter}
                onChange={(e) => setRegionFilter(e.target.value)}
                placeholder="Filter e.g. Nairobi, London..."
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>
            <div>
              <div className="flex justify-between font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                <span>Min Compatibility</span>
                <span className="text-[#FCD34D] tabular-nums">{minScore}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={90}
                step={5}
                value={minScore}
                onChange={(e) => setMinScore(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#D4AF37]"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center rounded-2xl border border-white/[0.08] bg-[#080A11]/70 p-12 text-xs text-[#94A3B8]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#D4AF37]" />
              <span>Loading voluntary opt-in profiles...</span>
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="rounded-3xl border border-white/[0.1] bg-[#080A11]/82 p-10 text-center space-y-4">
              <Users className="mx-auto h-10 w-10 text-[#D4AF37]/75" />
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
                  No Opt-In Profiles Published Yet
                </h2>
                <p className="mx-auto max-w-md text-xs leading-relaxed text-[#94A3B8]">
                  This directory strictly lists real people who explicitly consent to connect. There are no generated or placeholder profiles here. Opt in first to invite genuine matches.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTab('profile')}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] hover:bg-[#E5C65C]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Create My Opt-In Profile</span>
              </button>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredMatches.map((profile) => {
                const icebreakers = buildIcebreakers(profile);
                return (
                  <motion.article
                    key={profile.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 backdrop-blur-xl"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-display text-lg font-bold text-[#FAFAFA]">
                            {profile.displayName}{' '}
                            <span className="font-mono text-xs font-normal text-[#94A3B8]">
                              · {profile.ageRange}
                            </span>
                          </h3>
                          <p className="text-xs text-[#94A3B8]">
                            {profile.city}, {profile.country} ·{' '}
                            <span className="text-[#FCD34D]">
                              {GOAL_OPTIONS.find((g) => g.id === profile.goal)?.label || profile.goal}
                            </span>
                          </p>
                        </div>
                        {profile.compatibility && (
                          <div className="rounded-xl border border-[#D4AF37]/40 bg-[#D4AF37]/[0.1] px-3 py-1.5 text-center shrink-0">
                            <p className="font-mono text-sm font-bold text-[#FCD34D] tabular-nums">
                              {profile.compatibility.scorePct}%
                            </p>
                            <p className="font-mono text-[9px] uppercase text-[#CBD5E1]">Match</p>
                          </div>
                        )}
                      </div>

                      <p className="text-xs leading-relaxed text-[#E2E8F0]">{profile.bio}</p>

                      {profile.compatibility && (
                        <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#06070B]/70 p-3">
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#D4AF37] to-emerald-400"
                              style={{ width: `${Math.min(100, profile.compatibility.scorePct)}%` }}
                            />
                          </div>
                          <ul className="space-y-1 text-[11px] text-[#CBD5E1]">
                            {profile.compatibility.reasons.map((r, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                                <span>{r}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-1.5">
                        {profile.values.slice(0, 4).map((v) => (
                          <span
                            key={`v-${v}`}
                            className="rounded-md border border-[#D4AF37]/30 bg-[#D4AF37]/[0.08] px-2 py-0.5 text-[10px] text-[#FCD34D]"
                          >
                            {v}
                          </span>
                        ))}
                        {profile.interests.slice(0, 4).map((i) => (
                          <span
                            key={`i-${i}`}
                            className="rounded-md border border-white/[0.1] bg-white/[0.03] px-2 py-0.5 text-[10px] text-[#CBD5E1]"
                          >
                            {i}
                          </span>
                        ))}
                      </div>

                      <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5 text-[11px] text-[#94A3B8]">
                        <span className="font-mono text-[9px] uppercase tracking-wider text-[#FCD34D] block mb-0.5">
                          Suggested Opener
                        </span>
                        &ldquo;{icebreakers[0]}&rdquo;
                      </div>
                    </div>

                    <div className="border-t border-white/[0.08] pt-3 space-y-2">
                      {profile.matchStatus === 'matched' ? (
                        <button
                          type="button"
                          onClick={() => setTab('connections')}
                          className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-xs font-semibold text-emerald-200"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>Mutually Connected · View Contact Options</span>
                        </button>
                      ) : profile.matchStatus === 'outgoing_pending' ? (
                        <div className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] text-xs text-[#CBD5E1]">
                          <Lock className="h-3.5 w-3.5 text-[#D4AF37]" />
                          <span>Pending Their Acceptance (Contacts Hidden)</span>
                        </div>
                      ) : profile.matchStatus === 'incoming_pending' && profile.requestId ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={busyRequestId === profile.requestId}
                            onClick={() => void handleRespondRequest(profile.requestId!, 'accept')}
                            className="h-9 rounded-lg bg-emerald-400 text-xs font-semibold text-[#06070B] hover:bg-emerald-300"
                          >
                            Accept Match
                          </button>
                          <button
                            type="button"
                            disabled={busyRequestId === profile.requestId}
                            onClick={() => void handleRespondRequest(profile.requestId!, 'decline')}
                            className="h-9 rounded-lg border border-white/[0.15] text-xs text-[#CBD5E1] hover:border-red-400/50"
                          >
                            Decline
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={requestNoteById[profile.id] || ''}
                            onChange={(e) =>
                              setRequestNoteById((prev) => ({ ...prev, [profile.id]: e.target.value }))
                            }
                            placeholder="Optional short intro note..."
                            maxLength={180}
                            className="min-w-0 flex-1 rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={busyRequestId === profile.id}
                            onClick={() => void handleSendRequest(profile.id)}
                            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3.5 text-xs font-semibold text-[#06070B] hover:bg-[#E5C65C]"
                          >
                            {busyRequestId === profile.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <HeartHandshake className="h-3.5 w-3.5" />
                            )}
                            <span>Request</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: MY OPT-IN PROFILE */}
      {tab === 'profile' && (
        <section className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProfile}
            className="space-y-4 rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-6 lg:col-span-8"
          >
            <h2 className="font-display text-xl font-bold text-[#FAFAFA]">
              Publish or Update Your Opt-In Profile
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Private contact details are encrypted from public listings and only revealed after both people explicitly accept a match request.
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Display Name *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Age Range</label>
                <select
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {['18-24', '25-34', '35-44', '45-54', '55+'].map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8]">City *</label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Nairobi"
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Country *</label>
                <input
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Connection Goal</label>
                <select
                  value={goal}
                  onChange={(e) => setGoal(e.target.value as DirectoryGoal)}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {GOAL_OPTIONS.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Communication Style</label>
                <select
                  value={communicationStyle}
                  onChange={(e) =>
                    setCommunicationStyle(e.target.value as DirectoryProfilePublic['communicationStyle'])
                  }
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                >
                  {COMM_STYLE_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Core Values (comma separated)</label>
                <input
                  type="text"
                  value={valuesText}
                  onChange={(e) => setValuesText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#94A3B8]">Interests (comma separated)</label>
                <input
                  type="text"
                  value={interestsText}
                  onChange={(e) => setInterestsText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#94A3B8]">Short Honest Bio *</label>
              <textarea
                rows={3}
                required
                minLength={12}
                maxLength={400}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share what genuinely matters to you and what kind of connection you seek..."
                className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] text-[#94A3B8]">Preferred Ways to Connect (After Mutual Acceptance)</p>
              <div className="flex flex-wrap gap-2">
                {CALL_MODE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = preferredCallModes.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleCallMode(opt.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? 'border-[#D4AF37]/60 bg-[#D4AF37]/15 text-[#FCD34D]'
                          : 'border-white/[0.1] bg-[#06070B]/70 text-[#94A3B8]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#06070B]/70 p-4 space-y-3">
              <p className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                <Lock className="h-3 w-3" />
                <span>Private Contact Details (Hidden Until Mutual Accept)</span>
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone (optional)"
                  className="rounded-lg border border-white/[0.1] bg-[#080A11] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email (optional)"
                  className="rounded-lg border border-white/[0.1] bg-[#080A11] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
                <input
                  type="url"
                  value={videoLink}
                  onChange={(e) => setVideoLink(e.target.value)}
                  placeholder="HTTPS Video Call Link (optional)"
                  className="rounded-lg border border-white/[0.1] bg-[#080A11] px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#D4AF37]"
              />
              <span>
                I voluntarily opt in to share my public profile in this directory. I understand my private phone, email, and video link stay hidden until both people accept, and I can withdraw and delete my profile anytime.
              </span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D4AF37] px-5 text-xs font-semibold text-[#06070B] hover:bg-[#E5C65C] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
              <span>{myProfileId ? 'Update My Opt-In Profile' : 'Publish Opt-In Profile'}</span>
            </button>
          </form>

          {/* Restore Key Sidebar */}
          <div className="space-y-4 lg:col-span-4">
            <form
              onSubmit={handleRestoreKey}
              className="rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 space-y-3"
            >
              <h3 className="font-display text-base font-bold text-[#FAFAFA]">Returning Member?</h3>
              <p className="text-xs text-[#94A3B8]">
                Paste your private Profile Key to load your match scores, pending requests, or delete your listing.
              </p>
              <input
                type="password"
                value={restoreKeyInput}
                onChange={(e) => setRestoreKeyInput(e.target.value)}
                placeholder="Paste private Profile Key..."
                className="w-full rounded-lg border border-white/[0.1] bg-[#06070B]/90 px-3 py-2 text-xs text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 py-2 text-xs font-semibold text-[#FCD34D] hover:bg-[#D4AF37]/20"
              >
                Load My Key
              </button>
            </form>

            <div className="rounded-2xl border border-white/[0.08] bg-[#080A11]/70 p-5 space-y-2 text-xs text-[#94A3B8]">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]">
                How Compatibility Is Scored
              </p>
              <p>• Shared Connection Goal: <strong className="text-[#FAFAFA]">30 pts</strong></p>
              <p>• Overlapping Core Values: <strong className="text-[#FAFAFA]">30 pts</strong></p>
              <p>• Shared Interests: <strong className="text-[#FAFAFA]">20 pts</strong></p>
              <p>• City / Country Proximity: <strong className="text-[#FAFAFA]">10 pts</strong></p>
              <p>• Communication Style Fit: <strong className="text-[#FAFAFA]">10 pts</strong></p>
            </div>
          </div>
        </section>
      )}

      {/* TAB: CONNECTIONS & CALLS */}
      {tab === 'connections' && (
        <section className="space-y-4">
          {connectionsList.length === 0 ? (
            <div className="rounded-2xl border border-white/[0.08] bg-[#080A11]/82 p-10 text-center space-y-2">
              <HeartHandshake className="mx-auto h-9 w-9 text-[#D4AF37]/70" />
              <h3 className="font-display text-lg font-bold text-[#FAFAFA]">No Pending or Accepted Connections Yet</h3>
              <p className="text-xs text-[#94A3B8]">
                Once you send or receive a mutual connection request, accepted phone, text, and video call options appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {connectionsList.map((profile) => (
                <div
                  key={profile.id}
                  className="rounded-2xl border border-white/[0.1] bg-[#080A11]/82 p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[#FAFAFA]">{profile.displayName}</h3>
                      <p className="text-xs text-[#94A3B8]">
                        {profile.city}, {profile.country}
                      </p>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        profile.matchStatus === 'matched'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/35'
                          : 'bg-amber-500/15 text-amber-200 border border-amber-400/35'
                      }`}
                    >
                      {profile.matchStatus === 'matched'
                        ? 'Mutual Match'
                        : profile.matchStatus === 'incoming_pending'
                          ? 'Incoming Request'
                          : 'Awaiting Reply'}
                    </span>
                  </div>

                  {profile.matchStatus === 'incoming_pending' && profile.requestId && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={busyRequestId === profile.requestId}
                        onClick={() => void handleRespondRequest(profile.requestId!, 'accept')}
                        className="h-9 rounded-lg bg-emerald-400 text-xs font-semibold text-[#06070B]"
                      >
                        Accept &amp; Unlock Contact
                      </button>
                      <button
                        type="button"
                        disabled={busyRequestId === profile.requestId}
                        onClick={() => void handleRespondRequest(profile.requestId!, 'decline')}
                        className="h-9 rounded-lg border border-white/[0.15] text-xs text-[#CBD5E1]"
                      >
                        Decline
                      </button>
                    </div>
                  )}

                  {profile.matchStatus === 'matched' && profile.unlockedContact && (
                    <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/[0.06] p-4 space-y-2.5 text-xs">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-emerald-300">
                        Mutually Unlocked Contact Channels
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {profile.unlockedContact.phone && (
                          <>
                            <a
                              href={`tel:${profile.unlockedContact.phone.replace(/[^+\d]/g, '')}`}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-semibold text-[#06070B]"
                            >
                              <Phone className="h-3.5 w-3.5" />
                              <span>Call</span>
                            </a>
                            <a
                              href={`sms:${profile.unlockedContact.phone.replace(/[^+\d]/g, '')}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.15] bg-[#06070B]/80 px-3 py-1.5 text-xs text-[#FAFAFA]"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-[#D4AF37]" />
                              <span>Text</span>
                            </a>
                          </>
                        )}
                        {profile.unlockedContact.videoLink && (
                          <a
                            href={getSafeExternalHref(profile.unlockedContact.videoLink)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200"
                          >
                            <Video className="h-3.5 w-3.5" />
                            <span>Video Call</span>
                          </a>
                        )}
                      </div>
                      {profile.unlockedContact.email && (
                        <p className="font-mono text-[11px] text-[#E2E8F0]">
                          Email: {profile.unlockedContact.email}
                        </p>
                      )}
                      {!profile.unlockedContact.phone &&
                        !profile.unlockedContact.email &&
                        !profile.unlockedContact.videoLink && (
                          <p className="text-[11px] text-[#94A3B8]">
                            No direct phone, email, or video link was shared by this member.
                          </p>
                        )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
