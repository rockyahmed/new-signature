export type ContactType = 'email' | 'phone' | 'web' | 'address' | 'other'
export type Section = 'photo' | 'company' | ContactType | 'social' | 'brand' | 'notices'

export interface Contact { type: ContactType; marker: string; value: string; icon: string }
export interface Social { platform: string; user: string; icon: string }

export interface Signature {
  photo: string
  logo: string
  name: string
  title: string
  company: string
  team: string
  replyPrefix: string
  contacts: Contact[]
  socials: Social[]
  taglineBold: string
  taglineItalic: string
  strapline: string
  legal: string
  notices: string[]
  accent: string
  textColor: string
  font: string
  nameSize: number
  textSize: number
  photoSize: number
  logoWidth: number
  iconWidth: number
  socialWidth: number
  photoShape: 'circle' | 'rounded' | 'square'
  markers: 'letters' | 'icons' | 'none'
}

export interface Layout {
  id: string
  name: string
  desc: string
  style: 'full' | 'compact'
  heading: 'person' | 'team'
  photoSide: 'top' | 'left'
  show: Section[]
}

export interface Theme { canvas: string; ink: string; muted: string; action: string; tint: string; line: string }

export interface State {
  text: Record<string, string>
  theme: Theme
  layouts: Layout[]
  active: string
  /** Header logo; empty means the signature logo is used. */
  siteLogo: string
  sig: Signature
}

export interface Saved { id: string; name: string; sig: Signature; layout: Layout }

export const SECTIONS: [Section, string][] = [
  ['photo', 'Photo'], ['company', 'Company name'], ['email', 'Email'], ['phone', 'Phone'], ['web', 'Website'],
  ['address', 'Address'], ['other', 'Other contact lines'], ['social', 'Social links'], ['brand', 'Logo and tagline'], ['notices', 'Legal notices'],
]
export const CONTACT_TYPES: Record<ContactType, string> = {
  email: 'Email', phone: 'Phone', web: 'Website', address: 'Address', other: 'Other',
}
export const PLATFORMS: Record<string, string> = {
  LinkedIn: 'https://www.linkedin.com/in/', Instagram: 'https://www.instagram.com/', Facebook: 'https://www.facebook.com/',
  X: 'https://x.com/', YouTube: 'https://www.youtube.com/@', TikTok: 'https://www.tiktok.com/@', WhatsApp: 'https://wa.me/',
}
export const FONTS: Record<string, string> = {
  Calibri: 'Calibri, Arial, sans-serif', Arial: 'Arial, Helvetica, sans-serif', Verdana: 'Verdana, Geneva, sans-serif',
  Tahoma: 'Tahoma, Geneva, sans-serif', 'Trebuchet MS': "'Trebuchet MS', Arial, sans-serif",
  Georgia: 'Georgia, serif', 'Times New Roman': "'Times New Roman', Times, serif",
}
export const SWATCHES = ['#113a6c', '#315b3c', '#7e4938', '#4a3e66', '#262c2a']

export const DEFAULTS: State = {
  text: {
    siteTitle: 'Email Signature',
    navBuilder: 'Signature builder', navTemplates: 'Templates', mySignatures: 'My signatures',
    headline: 'Make every email feel like you.',
    subhead: 'Create your email signature in just a few minutes.',
    hint: 'Click any text in the preview to change it.',
    layoutsTitle: 'Signature layouts', layoutsUnit: 'options',
    editTitle: 'Edit signature',
    tabDetails: 'Details', tabDesign: 'Design', tabSocial: 'Social links', tabLegal: 'Legal',
    changePhoto: 'Change photo', photoHint: 'JPG or PNG. Cropped to a square.',
    fName: 'Full name', fTitle: 'Job title', fCompany: 'Company', fTeam: 'Team or mailbox name', fContacts: 'Contact lines',
    socialIntro: 'Add your usernames to help people connect with you beyond the inbox.',
    legalIntro: 'Confidentiality wording shown in small print under the signature. Add one notice per language.',
    editorNote: 'Your signature updates as you go.\nGo ahead, make it your own.',
    previewTitle: 'Live preview', newMessage: 'New message',
    toLabel: 'To', to: 'alex@example.com', subjectLabel: 'Subject', subject: 'Let’s make something great.',
    greeting: 'Hi Alex,', body: 'It was lovely connecting with you.\nLooking forward to what we’ll create together.', signoff: 'Best,',
    inboxOk: 'Made to look good in every inbox',
    readyTitle: 'Your next great impression is ready.', readyText: 'Copy, paste, and let your signature do the talking.',
    save: 'Save signature', html: 'HTML', copy: 'Copy signature',
    footer: 'Designed & developed for Your Company. Version 1.0',
    footerRight: 'Works with Gmail, Outlook, Apple Mail & more',
  },
  theme: { canvas: '#f3faff', ink: '#102d60', muted: '#45617b', action: '#12618b', tint: '#e4f5fd', line: '#cee2ef' },
  layouts: [
    { id: 'modern', name: 'The Modern', desc: 'Clean & contemporary', style: 'full', heading: 'person', photoSide: 'top',
      show: ['photo', 'email', 'phone', 'web', 'address', 'other', 'social', 'brand', 'notices'] },
    { id: 'compact', name: 'Compact reply', desc: 'Text only, for replies and forwards', style: 'compact', heading: 'person', photoSide: 'top',
      show: ['company', 'phone', 'web'] },
    { id: 'shared', name: 'Shared mailbox', desc: 'For team inboxes, without a headshot', style: 'full', heading: 'team', photoSide: 'top',
      show: ['company', 'web', 'address', 'social', 'brand', 'notices'] },
  ],
  active: 'modern',
  siteLogo: '',
  sig: {
    photo: '', logo: '',
    name: 'Jamie Doyle', title: 'Project Coordinator', company: 'Your Company', team: 'Projects Team', replyPrefix: 'Replied by',
    contacts: [
      { type: 'email', marker: 'E', value: 'jamie.doyle@example.com', icon: '' },
      { type: 'phone', marker: 'T', value: '+353 00 000 0000', icon: '' },
      { type: 'web', marker: 'W', value: 'www.example.com', icon: '' },
      { type: 'address', marker: 'A', value: '1 Main Street, Your Town, Co. Mayo', icon: '' },
    ],
    socials: [{ platform: 'LinkedIn', user: '', icon: '' }, { platform: 'Instagram', user: '', icon: '' }],
    taglineBold: 'Your tagline', taglineItalic: 'goes here',
    strapline: 'One line about what your company does',
    legal: 'Your Company Limited | Registered in Ireland | Company No. 000000',
    notices: ['This email and any attachments are confidential and meant only for the person or organisation it is addressed to. If it reached you by mistake, please tell the sender, delete it, and do not copy or share it. Views expressed are those of the sender and not necessarily those of the company.'],
    accent: '#113a6c', textColor: '#374139', font: 'Calibri', nameSize: 23, textSize: 14, photoSize: 86, logoWidth: 160, iconWidth: 16, socialWidth: 22,
    photoShape: 'circle', markers: 'icons',
  },
}

const HEX = /^#[0-9a-f]{6}$/i
/** Images may only be embedded pictures or web links, whatever an imported file says. */
export const safeImage = (s: string) => (/^data:image\/(png|jpeg|gif|webp);base64,/i.test(s) || /^https?:\/\/[^\s/]+\.?[^\s]*$/i.test(s) ? s : '')

/** Copy values from `raw` onto `base`, keeping only known keys of the right type. */
function overlay<T extends object>(base: T, raw: unknown): T {
  const out = structuredClone(base) as Record<string, unknown>
  if (raw && typeof raw === 'object')
    for (const k of Object.keys(out)) {
      const v = (raw as Record<string, unknown>)[k]
      if (typeof v !== typeof out[k] || Array.isArray(out[k])) continue
      if (typeof v === 'string' && HEX.test(String(out[k])) && !HEX.test(v)) continue
      if (typeof v === 'number' && !Number.isFinite(v)) continue
      if (typeof v !== 'object') out[k] = v
    }
  return out as T
}
const pick = <V extends string>(v: V, allowed: readonly V[]) => (allowed.includes(v) ? v : allowed[0])
const list = (v: unknown): unknown[] | null => (Array.isArray(v) ? v : null)

export function cleanSig(raw: unknown): Signature {
  const s = overlay(DEFAULTS.sig, raw)
  const r = (raw ?? {}) as Record<string, unknown>
  s.contacts = (list(r.contacts) ?? s.contacts).map((c) => {
    const x = overlay<Contact>({ type: 'other', marker: '', value: '', icon: '' }, c)
    x.icon = safeImage(x.icon)
    if (!(x.type in CONTACT_TYPES)) x.type = 'other'
    return x
  })
  s.socials = (list(r.socials) ?? s.socials).map((c) => {
    const x = overlay<Social>({ platform: 'LinkedIn', user: '', icon: '' }, c)
    x.icon = safeImage(x.icon)
    return x
  })
  s.notices = (list(r.notices) ?? s.notices).filter((n): n is string => typeof n === 'string')
  s.photo = safeImage(s.photo)
  s.logo = safeImage(s.logo)
  s.photoShape = pick(s.photoShape, ['circle', 'rounded', 'square'])
  s.markers = pick(s.markers, ['letters', 'icons', 'none'])
  if (!(s.font in FONTS)) s.font = 'Calibri'
  return s
}
export function cleanLayout(raw: unknown): Layout {
  const l = overlay<Layout>({ ...DEFAULTS.layouts[0], id: crypto.randomUUID() }, raw)
  const show = list((raw as Layout | undefined)?.show)
  if (show) l.show = SECTIONS.map(([k]) => k).filter((k) => show.includes(k))
  l.style = pick(l.style, ['full', 'compact'])
  l.heading = pick(l.heading, ['person', 'team'])
  l.photoSide = pick(l.photoSide, ['top', 'left'])
  return l
}
export function cleanState(raw: unknown): State {
  const r = (raw ?? {}) as Partial<State>
  const layouts = list(r.layouts)?.map(cleanLayout) ?? []
  const s: State = {
    text: overlay(DEFAULTS.text, r.text),
    theme: overlay(DEFAULTS.theme, r.theme),
    layouts: layouts.length ? layouts : structuredClone(DEFAULTS.layouts),
    active: String(r.active ?? ''),
    siteLogo: safeImage(String(r.siteLogo ?? '')),
    sig: cleanSig(r.sig),
  }
  if (!s.layouts.some((l) => l.id === s.active)) s.active = s.layouts[0].id
  return s
}

const KEY = 'signature-studio:state'
const SAVED = 'signature-studio:saved'
const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true } catch { return false } }

export const storeState = (s: State) => write(KEY, s)
export const storeSaved = (s: Saved[]) => write(SAVED, s)
export const loadSaved = (): Saved[] =>
  (list(read(SAVED)) ?? []).map((x) => {
    const e = x as Saved
    return { id: String(e.id), name: String(e.name), sig: cleanSig(e.sig), layout: cleanLayout(e.layout) }
  })

/** Published defaults: public/site-config.json if present, otherwise the built-in ones. */
export async function loadPublished(): Promise<State> {
  try {
    const r = await fetch('./site-config.json', { cache: 'no-cache' })
    if (r.ok) return cleanState(await r.json())
  } catch { /* no published config */ }
  return structuredClone(DEFAULTS)
}
export async function loadInitial(): Promise<State> {
  const local = read(KEY)
  return local ? cleanState(local) : loadPublished()
}
