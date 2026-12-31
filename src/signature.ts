import { FONTS, PLATFORMS, type Contact, type ContactType, type Layout, type Section, type Signature } from './model'

/* One renderer makes both the live preview and the copied/exported HTML, so what you see is what is sent.
   Output is tables + inline styles only: that is what Outlook and Gmail keep. */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const lines = (s: string) => esc(s).replace(/\n/g, '<br>')

export const ICON_PATHS: Record<ContactType, string> = {
  email: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3 7l9 6 9-6',
  phone: 'M7 3H4a1 1 0 0 0-1 1c0 9.4 7.600 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2.500a14 14 0 0 1-6.500-6.500L10 8z',
  web: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M3 12h18M8 12a4 9 0 1 0 8 0a4 9 0 1 0-8 0',
  address: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM9.500 10a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0',
  other: 'M4 7h16M4 12h16M4 17h10',
}
const iconCache = new Map<string, string>()
function iconPng(type: ContactType, color: string) {
  const key = type + color
  let url = iconCache.get(key)
  if (!url) {
    const c = document.createElement('canvas')
    c.width = c.height = 120
    const g = c.getContext('2d')!
    g.scale(5, 5)
    g.strokeStyle = color
    g.lineWidth = 1.7
    g.lineCap = g.lineJoin = 'round'
    g.stroke(new Path2D(ICON_PATHS[type]))
    url = c.toDataURL('image/png')
    iconCache.set(key, url)
  }
  return url
}

export function contactHref({ type, value }: Contact) {
  if (type === 'email') return `mailto:${value.trim()}`
  if (type === 'phone') return `tel:${value.replace(/[^+\d]/g, '')}`
  if (type === 'web') return webHref(value)
  return ''
}
const webHref = (v: string) => (/^https?:\/\//i.test(v.trim()) ? v.trim() : `https://${v.trim()}`)
export function socialHref(platform: string, user: string) {
  const u = user.trim()
  if (/^https?:\/\//i.test(u)) return u
  return PLATFORMS[platform] ? PLATFORMS[platform] + encodeURIComponent(u.replace(/^@/, '')) : webHref(u)
}
export const initials = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase()

export function renderSignature(s: Signature, layout: Layout, editable = false): string {
  const has = (k: Section) => layout.show.includes(k)
  const font = `font-family:${FONTS[s.font].replace(/"/g, "'")};`
  const base = `${font}font-size:${s.textSize}px;line-height:1.45;color:${s.textColor};`
  const small = `${font}font-size:${Math.max(9, s.textSize - 2)}px;line-height:1.5;color:${s.textColor};`
  const table = 'cellpadding="0" cellspacing="0" border="0" role="presentation"'
  /** Text that can be typed over in the preview; plain text in the export. */
  const ed = (path: string, value: string, multi = false) =>
    editable
      ? `<span class="ed" data-k="${path}"${multi ? ' data-multi' : ''} contenteditable="plaintext-only" role="textbox" spellcheck="false" aria-label="Edit ${esc(path)}">${lines(value)}</span>`
      : lines(value)
  const act = (name: string, label: string) => (editable ? ` data-act="${name}" role="button" tabindex="0" title="${label}" aria-label="${label}"` : '')
  const row = (html: string, style = '') => `<tr><td style="${base}${style}">${html}</td></tr>`
  const link = (href: string, inner: string, color = s.textColor) =>
    href ? `<a href="${esc(href)}" style="color:${color};text-decoration:none;">${inner}</a>` : inner

  const contacts = s.contacts.map((c, i) => ({ ...c, i })).filter((c) => has(c.type) && c.value.trim())
  const socials = has('social') ? s.socials.map((x, i) => ({ ...x, i })).filter((x) => x.user.trim()) : []
  const socialHtml = socials
    .map((x) => link(socialHref(x.platform, x.user), x.icon
      ? `<img src="${esc(x.icon)}" width="${s.socialWidth}" alt="${esc(x.platform)}" style="width:${s.socialWidth}px;height:auto;border:0;vertical-align:middle;">`
      : esc(x.platform), s.accent))
    .join(socials.some((x) => x.icon) ? ' &nbsp; ' : ' &nbsp;|&nbsp; ')
  const strong = (t: string) => `<strong style="color:${s.accent};">${t}</strong>`

  const px = s.photoSize
  const radius = s.photoShape === 'circle' ? '50%' : s.photoShape === 'rounded' ? '12px' : '0'
  const photo = !has('photo') ? '' : s.photo
    ? `<img src="${esc(s.photo)}" width="${px}" height="${px}" alt="${esc(s.name)}"${act('photo', 'Change photo')} style="display:block;width:${px}px;height:${px}px;border-radius:${radius};border:0;object-fit:cover;">`
    : `<table ${table}><tr><td width="${px}" height="${px}" align="center" valign="middle" bgcolor="${s.accent}"${act('photo', 'Add photo')} style="width:${px}px;height:${px}px;border-radius:${radius};background:${s.accent};color:#ffffff;${font}font-size:${Math.round(px * 0.36)}px;font-weight:bold;text-align:center;">${esc(initials(s.name))}</td></tr></table>`

  let head: string
  if (layout.style === 'compact') {
    const who = layout.heading === 'team'
      ? strong(ed('team', s.team))
      : strong(ed('name', s.name)) + (s.title ? ` | ${ed('title', s.title)}` : '')
    const rows = [
      row(who),
      has('company') && s.company ? row(ed('company', s.company)) : '',
      ...contacts.map((c) => row(link(contactHref(c), ed(`contacts.${c.i}.value`, c.value), s.accent))),
      socialHtml ? row(socialHtml) : '',
    ].join('')
    head = `<table ${table}><tr>${photo ? `<td valign="top" style="padding-right:14px;">${photo}</td>` : ''}<td style="border-left:3px solid ${s.accent};padding-left:12px;"><table ${table}>${rows}</table></td></tr></table>`
  } else {
    const big = `font-size:${s.nameSize}px;line-height:1.25;font-weight:bold;color:${s.accent};`
    const iw = s.iconWidth
    const lineHeight = Math.round(s.textSize * 1.45)
    const isIcon = (c: Contact) => !!c.icon || s.markers === 'icons'
    const col = contacts.some(isIcon) ? Math.max(22, iw + 8) : 22
    // Icons taller than a line of text are centred against it.
    const valign = (c: Contact) => (c.icon || (isIcon(c) && iw > lineHeight) ? 'middle' : 'top')
    const mark = (c: (typeof contacts)[number]) =>
      s.markers === 'none' && !contacts.some((x) => x.icon) ? '' : `<td valign="${valign(c)}" width="${col}" style="${base}width:${col}px;padding-top:5px;color:${s.accent};font-weight:bold;">${
        isIcon(c)
          ? `<img src="${c.icon ? esc(c.icon) : iconPng(c.type, s.accent)}" width="${iw}" alt="${esc(c.marker)}" style="display:block;width:${iw}px;height:auto;border:0;margin-top:${valign(c) === 'top' ? Math.floor((lineHeight - iw) / 2) : 0}px;">`
          : s.markers === 'none' ? '' : ed(`contacts.${c.i}.marker`, c.marker)}</td>`
    const contactRows = contacts
      .map((c) => `<tr>${mark(c)}<td valign="${valign(c)}" style="${base}padding-top:5px;">${link(contactHref(c), ed(`contacts.${c.i}.value`, c.value, c.type === 'address' || c.type === 'other'))}</td></tr>`).join('')
    const names = layout.heading === 'team'
      ? row(ed('team', s.team), big) +
        (has('company') && s.company ? row(ed('company', s.company), 'padding-top:3px;') : '') +
        row(`${ed('replyPrefix', s.replyPrefix)} ${ed('name', s.name)}${s.title ? `, ${ed('title', s.title)}` : ''}`, 'padding-top:3px;font-weight:bold;')
      : row(ed('name', s.name), big) +
        (s.title ? row(ed('title', s.title), 'padding-top:3px;font-weight:bold;') : '') +
        (has('company') && s.company ? row(ed('company', s.company), 'padding-top:3px;') : '')
    const info = `<table ${table}>${names}${contactRows ? `<tr><td style="padding-top:10px;"><table ${table}>${contactRows}</table></td></tr>` : ''}${socialHtml ? row(socialHtml, 'padding-top:10px;') : ''}</table>`
    head = !photo ? info
      : layout.photoSide === 'left'
        ? `<table ${table}><tr><td valign="top" style="padding-right:18px;">${photo}</td><td valign="top">${info}</td></tr></table>`
        : `<table ${table}><tr><td style="padding-bottom:16px;">${photo}</td></tr><tr><td>${info}</td></tr></table>`
  }

  const block = (html: string) => `<tr><td style="padding-top:18px;font-size:0;line-height:0;"><table ${table} width="100%"><tr><td style="border-top:1px solid #e2e8ef;padding-top:18px;">${html}</td></tr></table></td></tr>`
  let extra = ''
  if (has('brand')) {
    const logo = s.logo
      ? `<img src="${esc(s.logo)}" width="${s.logoWidth}" alt="${esc(s.company)}"${act('logo', 'Change logo')} style="display:block;width:${s.logoWidth}px;height:auto;border:0;">`
      : `<span style="${font}font-size:20px;line-height:1.3;font-weight:bold;color:${s.accent};">${ed('company', s.company)}</span>`
    const text = [
      s.taglineBold || s.taglineItalic
        ? row(`<strong>${ed('taglineBold', s.taglineBold)}</strong> <em>${ed('taglineItalic', s.taglineItalic)}</em>`, `font-size:${s.textSize + 3}px;color:${s.accent};`) : '',
      s.strapline ? row(ed('strapline', s.strapline), 'padding-top:4px;') : '',
      s.legal ? `<tr><td style="${small}padding-top:5px;">${ed('legal', s.legal)}</td></tr>` : '',
    ].join('')
    // Two left-aligned tables sit side by side and wrap under each other on narrow screens.
    extra += block(
      `<table ${table} align="left"><tr><td style="padding:6px 12px 6px 0;">${logo}</td></tr></table>` +
      (text ? `<table ${table} align="left"><tr><td style="border-left:1px solid #cee2ef;padding-left:12px;"><table ${table}>${text}</table></td></tr></table>` : ''))
  }
  const notices = has('notices') ? s.notices.map((n, i) => ({ n, i })).filter((x) => x.n.trim()) : []
  if (notices.length)
    extra += block(notices.map(({ n, i }, j) => `<div style="${small}${j ? 'padding-top:12px;' : ''}">${ed(`notices.${i}`, n, true)}</div>`).join(''))

  return `<table ${table} width="100%" style="max-width:725px;border-collapse:collapse;${base}"><tr><td>${head}</td></tr>${extra}</table>`
}

/** Things many inboxes strip from pasted signatures, as used by this layout. */
export function embeddedItems(s: Signature, layout: Layout) {
  const out: string[] = []
  if (layout.show.includes('photo') && s.photo.startsWith('data:')) out.push('photo')
  if (layout.show.includes('brand') && s.logo.startsWith('data:')) out.push('logo')
  if (layout.style === 'full' && s.contacts.some((c) => c.value.trim() && layout.show.includes(c.type) && (c.icon ? c.icon.startsWith('data:') : s.markers === 'icons'))) out.push('contact icons')
  if (layout.show.includes('social') && s.socials.some((x) => x.user.trim() && x.icon.startsWith('data:'))) out.push('social logos')
  return out
}

export async function copySignature(html: string) {
  const holder = document.createElement('div')
  holder.innerHTML = html
  holder.style.cssText = 'position:fixed;left:-9999px;top:0;width:725px;background:#fff'
  document.body.append(holder)
  try {
    const plain = holder.innerText.replace(/\n{3,}/g, '\n\n').trim()
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([plain], { type: 'text/plain' }),
      })])
      return true
    } catch {
      const sel = getSelection()!
      sel.removeAllRanges()
      const range = document.createRange()
      range.selectNodeContents(holder)
      sel.addRange(range)
      const ok = document.execCommand('copy')
      sel.removeAllRanges()
      return ok
    }
  } finally { holder.remove() }
}

export function download(name: string, type: string, body: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([body], { type }))
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

export async function readImage(file: File, kind: 'photo' | 'logo' | 'icon'): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('That file is not an image.')
  if (file.size > 10 * 1024 * 1024) throw new Error('That image is over 10 MB. Choose a smaller one.')
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode().catch(() => { throw new Error('That image could not be read. Try a JPG or PNG.') })
    const w = img.naturalWidth || 480, h = img.naturalHeight || 160
    const c = document.createElement('canvas')
    const g = c.getContext('2d')!
    if (kind === 'photo') {
      const side = Math.min(w, h)
      c.width = c.height = 320
      g.fillStyle = '#fff'
      g.fillRect(0, 0, 320, 320)
      g.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 320, 320)
      return c.toDataURL('image/jpeg', 0.88)
    }
    const k = Math.min(1, (kind === 'icon' ? 240 : 600) / w)
    c.width = Math.round(w * k)
    c.height = Math.round(h * k)
    g.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/png')
  } finally { URL.revokeObjectURL(url) }
}
