import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  CONTACT_TYPES, FONTS, PLATFORMS, SECTIONS, SWATCHES, cleanState, loadPublished, loadSaved, safeImage, storeSaved, storeState,
  type ContactType, type Layout, type Saved, type Signature, type State, type Theme,
} from './model'
import { copySignature, download, embeddedItems, initials, readImage, renderSignature } from './signature'
import { Btn, Editable, Icon, PageCtx, T } from './ui'

type Tab = 'tabDetails' | 'tabDesign' | 'tabSocial' | 'tabLegal'
const TABS: Tab[] = ['tabDetails', 'tabDesign', 'tabSocial', 'tabLegal']
const THEME_LABELS: [keyof Theme, string][] = [
  ['action', 'Buttons'], ['ink', 'Headings'], ['muted', 'Text'], ['canvas', 'Background'], ['tint', 'Panels'], ['line', 'Borders'],
]

function setPath(target: object, path: string, value: string) {
  const keys = path.split('.')
  const last = keys.pop()!
  const parent = keys.reduce<any>((o, k) => o?.[k], target)
  if (parent && typeof parent[last] === 'string') parent[last] = value
}

export default function App({ initial }: { initial: State }) {
  const [state, setState] = useState(initial)
  const [saved, setSaved] = useState(loadSaved)
  const [editing, setEditing] = useState(false)
  const [open, setOpen] = useState(true)
  const [tab, setTab] = useState<Tab>('tabDetails')
  const [mobile, setMobile] = useState(false)
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState<{ msg: string } | null>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const logoInput = useRef<HTMLInputElement>(null)
  const siteLogoInput = useRef<HTMLInputElement>(null)
  const iconInput = useRef<HTMLInputElement>(null)
  const iconTarget = useRef<{ list: 'contacts' | 'socials'; i: number }>({ list: 'contacts', i: 0 })
  const importInput = useRef<HTMLInputElement>(null)
  const menuBox = useRef<HTMLDivElement>(null)

  const { text, theme, layouts, sig } = state
  const layout = layouts.find((l) => l.id === state.active) ?? layouts[0]
  const say = (msg: string) => setToast({ msg })
  const change = (fn: (s: State) => void) => setState((prev) => { const s = structuredClone(prev); fn(s); return s })
  const setSig = <K extends keyof Signature>(k: K, v: Signature[K]) => change((s) => { s.sig[k] = v })
  const setLayout = (fn: (l: Layout) => void) => change((s) => fn(s.layouts.find((l) => l.id === layout.id)!))

  useEffect(() => { if (!storeState(state)) say('This browser’s storage is full, so changes are not being kept.') }, [state])
  useEffect(() => { document.title = text.siteTitle || 'Email Signature' }, [text.siteTitle])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4500)
    return () => clearTimeout(t)
  }, [toast])
  useEffect(() => {
    if (!menu) return
    const down = (e: PointerEvent) => { if (!menuBox.current?.contains(e.target as Node)) setMenu(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(false) }
    addEventListener('pointerdown', down)
    addEventListener('keydown', key)
    return () => { removeEventListener('pointerdown', down); removeEventListener('keydown', key) }
  }, [menu])

  const previewHtml = useMemo(() => renderSignature(sig, layout, true), [sig, layout])
  const embedded = embeddedItems(sig, layout)

  const pickImage = async (file: File | undefined, kind: 'photo' | 'logo' | 'siteLogo') => {
    if (!file) return
    try {
      const url = await readImage(file, kind === 'photo' ? 'photo' : 'logo')
      change((s) => { if (kind === 'siteLogo') s.siteLogo = url; else s.sig[kind] = url })
    } catch (e) { say((e as Error).message) }
  }
  const setIcon = (list: 'contacts' | 'socials', i: number, v: string) => change((s) => { if (s.sig[list][i]) s.sig[list][i].icon = v })
  const uploadIcon = (list: 'contacts' | 'socials', i: number) => { iconTarget.current = { list, i }; iconInput.current!.click() }
  const pickIcon = async (file: File | undefined) => {
    const { list, i } = iconTarget.current
    if (!file) return
    try { setIcon(list, i, await readImage(file, 'icon')) } catch (e) { say((e as Error).message) }
  }
  const keepSaved = (next: Saved[]) => {
    if (!storeSaved(next)) { say('This browser’s storage is full. Delete a saved signature first.'); return false }
    setSaved(next)
    return true
  }
  const save = () => {
    const who = layout.heading === 'team' ? sig.team : sig.name
    const name = `${who || 'Untitled'} – ${layout.name}`
    const old = saved.find((x) => x.name === name)
    const entry: Saved = { id: old?.id ?? crypto.randomUUID(), name, sig, layout }
    if (keepSaved(old ? saved.map((x) => (x === old ? entry : x)) : [...saved, entry])) say(old ? `Updated “${name}”.` : `Saved “${name}” in My signatures.`)
  }
  const load = (x: Saved) => {
    change((s) => {
      s.sig = structuredClone(x.sig)
      const i = s.layouts.findIndex((l) => l.id === x.layout.id)
      if (i < 0) s.layouts.push(structuredClone(x.layout))
      else s.layouts[i] = structuredClone(x.layout)
      s.active = x.layout.id
    })
    setMenu(false)
    say(`Opened “${x.name}”.`)
  }
  const copy = async () => {
    const ok = await copySignature(renderSignature(sig, layout))
    say(ok ? 'Copied. Paste it into your email app’s signature settings.' : 'Your browser blocked copying. Use the HTML button instead.')
  }
  const saveHtml = () => {
    const file = (sig.name || 'signature').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')
    download(`${file}-${layout.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.html`, 'text/html',
      `<!doctype html>\n<html><head><meta charset="utf-8"><title>Email signature</title></head><body>${renderSignature(sig, layout)}</body></html>`)
  }
  const importFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const raw = JSON.parse(await file.text())
      if (!raw || typeof raw !== 'object' || !raw.sig || !raw.layouts) throw 0
      setState(cleanState(raw))
      say('Settings imported.')
    } catch { say('That is not a settings file exported from this site.') }
  }
  const duplicateLayout = () => change((s) => {
    const l: Layout = { ...structuredClone(layout), id: crypto.randomUUID(), name: `${layout.name} copy` }
    s.layouts.splice(s.layouts.findIndex((x) => x.id === layout.id) + 1, 0, l)
    s.active = l.id
  })
  const deleteLayout = () => change((s) => {
    s.layouts = s.layouts.filter((l) => l.id !== layout.id)
    s.active = s.layouts[0].id
  })

  const vars = Object.fromEntries(Object.entries(theme).map(([k, v]) => [`--${k}`, v])) as CSSProperties
  const page = { text, editing, setText: (k: string, v: string) => change((s) => { s.text[k] = v }) }
  const brand = (
    state.siteLogo || sig.logo ? <img src={state.siteLogo || sig.logo} alt={sig.company} /> : <span className="wordmark">{sig.company || 'Your Company'}</span>
  )

  return (
    <PageCtx.Provider value={page}>
      <div className={`app ${editing ? 'editing' : ''}`} style={vars}>
        <header className="top">
          <div className="top-in">
            {editing
              ? <button type="button" className="logo ed" title="Change logo" aria-label="Change logo" onClick={() => siteLogoInput.current!.click()}>{brand}</button>
              : <a className="logo" href="#studio" aria-label={`${sig.company} home`}>{brand}</a>}
            <nav aria-label="Main navigation">
              <a href="#studio" className="on"><T k="navBuilder" /></a>
              <a href="#templates"><T k="navTemplates" /></a>
            </nav>
            <div className="top-right" ref={menuBox}>
              <button type="button" className="btn line edit-toggle" aria-label={editing ? "Done editing page" : "Edit page"} aria-pressed={editing} onClick={() => setEditing(!editing)}>
                <Icon name={editing ? 'check' : 'pencil'} /><span>{editing ? 'Done' : 'Edit page'}</span>
              </button>
              <Btn className="btn my-sigs" aria-expanded={menu} onClick={() => setMenu(!menu)}><Icon name="grid" /><T k="mySignatures" /></Btn>
              <button type="button" className="avatar" aria-label="Open saved signatures" aria-expanded={menu} onClick={() => setMenu(!menu)}>{initials(sig.name) || '–'}</button>
              {menu && (
                <div className="menu">
                  <h2>Your saved signatures</h2>
                  <p className="muted">Stored only in this browser.</p>
                  {!saved.length && <p>No saved signatures yet. Use “{text.save}” below.</p>}
                  <ul>
                    {saved.map((x) => (
                      <li key={x.id}>
                        <input aria-label="Signature name" value={x.name} onChange={(e) => keepSaved(saved.map((y) => (y.id === x.id ? { ...y, name: e.target.value } : y)))} />
                        <button type="button" className="btn line sm" onClick={() => load(x)}>Open</button>
                        <Confirm label={`Delete ${x.name}`} onYes={() => keepSaved(saved.filter((y) => y.id !== x.id))} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </header>

        <main id="studio">
          <div className="intro">
            <div>
              <h1><T k="headline" /></h1>
              <p><T k="subhead" /></p>
            </div>
            <div className="hint"><span className="dot"><Icon name="check" size={14} /></span><T k="hint" /></div>
          </div>

          <div className="grid">
            <div className="side">
              <section id="templates" className="card pad">
                <div className="row between">
                  <h2><T k="layoutsTitle" /></h2>
                  <span className="pill">{layouts.length} <T k="layoutsUnit" /></span>
                </div>
                <div className="layouts">
                  {layouts.map((l, i) => {
                    const on = l.id === layout.id
                    return (
                      <Btn key={l.id} className={`layout ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => change((s) => { s.active = l.id })}>
                        <span className="grow">
                          <strong><Editable label="layout name" on={editing} value={l.name} onChange={(v) => change((s) => { s.layouts[i].name = v })} /></strong>
                          <Editable label="layout description" on={editing} value={l.desc} onChange={(v) => change((s) => { s.layouts[i].desc = v })} />
                        </span>
                        <span className="radio">{on && <Icon name="check" size={12} />}</span>
                      </Btn>
                    )
                  })}
                </div>
                <div className="row layout-tools">
                  <button type="button" className="btn sm" onClick={duplicateLayout}><Icon name="plus" size={14} />Duplicate layout</button>
                  {layouts.length > 1 && <Confirm key={layout.id} label={`Delete layout ${layout.name}`} onYes={deleteLayout} />}
                </div>
              </section>

              <section className="card editor">
                <Btn className={`summary ${open ? 'open' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
                  <span className="square"><Icon name="pencil" /></span><T k="editTitle" /><span className="chev"><Icon name="chevron" /></span>
                </Btn>
                {open && <>
                  <div className="tabs" role="tablist" aria-label="Signature editor">
                    {TABS.map((t) => <Btn key={t} role="tab" id={t} aria-controls="panel" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}><T k={t} /></Btn>)}
                  </div>
                  <div className="panel" id="panel" role="tabpanel" aria-labelledby={tab}>
                    {tab === 'tabDetails' && <>
                      <div className="row photo-row">
                        {sig.photo ? <img className="thumb" src={sig.photo} alt="" /> : <span className="thumb">{initials(sig.name) || '–'}</span>}
                        <div>
                          <div className="row">
                            <Btn className="btn line" onClick={() => photoInput.current!.click()}><Icon name="upload" /><T k="changePhoto" /></Btn>
                            {sig.photo && <button type="button" className="btn sm" onClick={() => setSig('photo', '')}>Remove</button>}
                          </div>
                          <small><T k="photoHint" /></small>
                        </div>
                      </div>
                      <div id="photo-link"><LinkField label="Or paste a photo link" value={sig.photo} onChange={(v) => setSig('photo', v)} /></div>
                      {([['fName', 'name'], ['fTitle', 'title'], ['fCompany', 'company'], ['fTeam', 'team']] as const).map(([k, f]) => (
                        <Field key={f} label={<T k={k} />}><input value={sig[f]} onChange={(e) => setSig(f, e.target.value)} /></Field>
                      ))}
                      <div id="contacts">
                        <span className="label"><T k="fContacts" /></span>
                        <div className="box contact-style">
                          <Choice label="Shown before each line" value={sig.markers} options={{ icons: 'Icons', letters: 'Letters', none: 'Nothing' }} onChange={(v) => setSig('markers', v)} />
                          {(sig.markers === 'icons' || sig.contacts.some((c) => c.icon)) && <Range label="Icon width" min={10} max={80} value={sig.iconWidth} onChange={(v) => setSig('iconWidth', v)} />}
                        </div>
                        {sig.contacts.map((c, i) => {
                          const name = `${CONTACT_TYPES[c.type]} ${i + 1}`
                          return (
                            <div className="contact" key={i}>
                              <select aria-label={`${name} type`} value={c.type} onChange={(e) => change((s) => { s.sig.contacts[i].type = e.target.value as ContactType })}>
                                {Object.entries(CONTACT_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                              </select>
                              <input className="mark" aria-label={`${name} letter`} title="Letter shown before this line" maxLength={3} value={c.marker} onChange={(e) => change((s) => { s.sig.contacts[i].marker = e.target.value })} />
                              <button type="button" className="icon-btn up" aria-label={`Move ${name} up`} disabled={!i} onClick={() => change((s) => { const a = s.sig.contacts; [a[i - 1], a[i]] = [a[i], a[i - 1]] })}><Icon name="chevron" /></button>
                              <button type="button" className="icon-btn" aria-label={`Remove ${name}`} onClick={() => change((s) => { s.sig.contacts.splice(i, 1) })}><Icon name="trash" /></button>
                              <input className="wide" aria-label={name} value={c.value} onChange={(e) => change((s) => { s.sig.contacts[i].value = e.target.value })} />
                              <IconField name={`${name} icon`} placeholder="Own icon image link" value={c.icon} onChange={(v) => setIcon('contacts', i, v)} onUpload={() => uploadIcon('contacts', i)} />
                            </div>
                          )
                        })}
                        <button type="button" className="btn line full" onClick={() => change((s) => { s.sig.contacts.push({ type: 'phone', marker: 'M', value: '', icon: '' }) })}><Icon name="plus" />Add contact line</button>
                      </div>
                    </>}

                    {tab === 'tabDesign' && <>
                      <fieldset>
                        <legend>Show in “{layout.name}”</legend>
                        <div className="checks">
                          {SECTIONS.map(([k, label]) => (
                            <label key={k}><input type="checkbox" checked={layout.show.includes(k)} onChange={(e) => setLayout((l) => { l.show = e.target.checked ? [...l.show, k] : l.show.filter((x) => x !== k) })} />{label}</label>
                          ))}
                        </div>
                      </fieldset>
                      <div className="two">
                        <Choice label="Structure" value={layout.style} options={{ full: 'Full', compact: 'Compact' }} onChange={(v) => setLayout((l) => { l.style = v })} />
                        <Choice label="Heading" value={layout.heading} options={{ person: 'Person', team: 'Team' }} onChange={(v) => setLayout((l) => { l.heading = v })} />
                        <Choice label="Photo position" value={layout.photoSide} options={{ top: 'Above', left: 'Beside' }} onChange={(v) => setLayout((l) => { l.photoSide = v })} />
                        <Choice label="Photo shape" value={sig.photoShape} options={{ circle: 'Circle', rounded: 'Rounded', square: 'Square' }} onChange={(v) => setSig('photoShape', v)} />
                        <Choice label="Font" value={sig.font} options={Object.fromEntries(Object.keys(FONTS).map((f) => [f, f]))} onChange={(v) => setSig('font', v)} />
                      </div>
                      <div>
                        <span className="label">Signature color</span>
                        <div className="swatches">
                          {SWATCHES.map((c) => <button type="button" key={c} style={{ background: c }} aria-label={`Color ${c}`} aria-pressed={sig.accent === c} onClick={() => setSig('accent', c)}>{sig.accent === c && <Icon name="check" />}</button>)}
                        </div>
                        <div className="two">
                          <Color label="Custom color" value={sig.accent} onChange={(v) => setSig('accent', v)} />
                          <Color label="Text color" value={sig.textColor} onChange={(v) => setSig('textColor', v)} />
                        </div>
                      </div>
                      <Range label="Name size" min={14} max={36} value={sig.nameSize} onChange={(v) => setSig('nameSize', v)} />
                      <Range label="Text size" min={11} max={18} value={sig.textSize} onChange={(v) => setSig('textSize', v)} />
                      <Range label="Photo size" min={48} max={160} value={sig.photoSize} onChange={(v) => setSig('photoSize', v)} />
                      <div className="box" id="logo-link">
                        <span className="label">Logo</span>
                        {sig.logo ? <img className="logo-thumb" src={sig.logo} alt={sig.company} /> : <p className="muted">No logo yet, so the company name is shown instead.</p>}
                        <div className="row">
                          <button type="button" className="btn line" onClick={() => logoInput.current!.click()}><Icon name="upload" />{sig.logo ? 'Change logo' : 'Upload logo'}</button>
                          {sig.logo && <button type="button" className="btn sm" onClick={() => setSig('logo', '')}>Remove</button>}
                        </div>
                        <LinkField label="Or paste a logo link" value={sig.logo} onChange={(v) => setSig('logo', v)} />
                        {sig.logo && <Range label="Logo width" min={60} max={300} value={sig.logoWidth} onChange={(v) => setSig('logoWidth', v)} />}
                      </div>
                      <Field label="Tagline, bold part"><input value={sig.taglineBold} onChange={(e) => setSig('taglineBold', e.target.value)} /></Field>
                      <Field label="Tagline, italic part"><input value={sig.taglineItalic} onChange={(e) => setSig('taglineItalic', e.target.value)} /></Field>
                      <Field label="Line under the tagline"><input value={sig.strapline} onChange={(e) => setSig('strapline', e.target.value)} /></Field>
                      <Field label="Company registration line"><input value={sig.legal} onChange={(e) => setSig('legal', e.target.value)} /></Field>
                    </>}

                    {tab === 'tabSocial' && <>
                      <p className="muted"><T k="socialIntro" /></p>
                      {sig.socials.map((x, i) => (
                        <div className="contact social" key={i}>
                          <input list="platforms" aria-label={`Social ${i + 1} name`} value={x.platform} onChange={(e) => change((s) => { s.sig.socials[i].platform = e.target.value })} />
                          <button type="button" className="icon-btn" aria-label={`Remove ${x.platform}`} onClick={() => change((s) => { s.sig.socials.splice(i, 1) })}><Icon name="trash" /></button>
                          <input className="wide" aria-label={`${x.platform} username or link`} placeholder="Username or full link" value={x.user} onChange={(e) => change((s) => { s.sig.socials[i].user = e.target.value })} />
                          <IconField name={`${x.platform} logo`} placeholder="Logo image link (optional)" value={x.icon} onChange={(v) => setIcon('socials', i, v)} onUpload={() => uploadIcon('socials', i)} />
                        </div>
                      ))}
                      {sig.socials.some((x) => x.icon) && <Range label="Social logo width" min={10} max={80} value={sig.socialWidth} onChange={(v) => setSig('socialWidth', v)} />}
                      <datalist id="platforms">{Object.keys(PLATFORMS).map((p) => <option key={p} value={p} />)}</datalist>
                      <button type="button" className="btn line full" onClick={() => change((s) => { s.sig.socials.push({ platform: 'Facebook', user: '', icon: '' }) })}><Icon name="plus" />Add social link</button>
                      <label className="check"><input type="checkbox" checked={layout.show.includes('social')} onChange={(e) => setLayout((l) => { l.show = e.target.checked ? [...l.show, 'social'] : l.show.filter((k) => k !== 'social') })} />Show social links in “{layout.name}”</label>
                    </>}

                    {tab === 'tabLegal' && <>
                      <p className="muted"><T k="legalIntro" /></p>
                      {sig.notices.map((n, i) => (
                        <div key={i}>
                          <div className="row between"><span className="label">Notice {i + 1}</span><button type="button" className="icon-btn" aria-label={`Remove notice ${i + 1}`} onClick={() => change((s) => { s.sig.notices.splice(i, 1) })}><Icon name="trash" /></button></div>
                          <textarea aria-label={`Notice ${i + 1}`} rows={7} value={n} onChange={(e) => change((s) => { s.sig.notices[i] = e.target.value })} />
                        </div>
                      ))}
                      <button type="button" className="btn line full" onClick={() => change((s) => { s.sig.notices.push('') })}><Icon name="plus" />Add notice</button>
                    </>}
                  </div>
                  <div className="note"><Icon name="star" /><T k="editorNote" multi /></div>
                </>}
              </section>
            </div>

            <section className="preview">
              <div className="preview-top">
                <strong><i /><T k="previewTitle" /></strong>
                <div className="seg">
                  <button type="button" aria-label="Desktop preview" aria-pressed={!mobile} onClick={() => setMobile(false)}><Icon name="desktop" size={18} /></button>
                  <button type="button" aria-label="Mobile preview" aria-pressed={mobile} onClick={() => setMobile(true)}><Icon name="mobile" size={18} /></button>
                </div>
              </div>
              <div className="stage">
                <div className={`mail ${mobile ? 'phone' : ''}`}>
                  <div className="mail-bar"><i /><i /><i /><T k="newMessage" always /></div>
                  <div className="mail-body">
                    <div className="mail-row"><span><T k="toLabel" always /></span><em><T k="to" always /></em></div>
                    <div className="mail-row"><span><T k="subjectLabel" always /></span><b><T k="subject" always /></b></div>
                    <div className="mail-text">
                      <p><T k="greeting" always /></p>
                      <p><T k="body" always multi /></p>
                      <p><T k="signoff" always /></p>
                      <Preview html={previewHtml} onEdit={(path, v) => change((s) => setPath(s.sig, path, v))}
                        onAct={(a) => (a === 'photo' ? photoInput : logoInput).current!.click()} />
                    </div>
                  </div>
                </div>
                {embedded.length
                  ? <p className="status warn"><Icon name="warn" /><span>Gmail and Outlook may drop the {new Intl.ListFormat('en').format(embedded)}.{' '}
                      <button type="button" onClick={() => {
                        const [t, id] = ({ photo: ['tabDetails', 'photo-link'], logo: ['tabDesign', 'logo-link'], 'contact icons': ['tabDetails', 'contacts'], 'social logos': ['tabSocial', 'panel'] } as Record<string, [Tab, string]>)[embedded[0]]
                        setOpen(true); setTab(t)
                        setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: id === 'contacts' ? 'start' : 'center' }), 50)
                      }}>{embedded[0] === 'contact icons' ? 'Use image links or letters instead' : 'Use web links instead'}</button></span></p>
                  : <p className="status"><Icon name="check" size={14} /><T k="inboxOk" /></p>}
              </div>
            </section>
          </div>

          <div className="card finish">
            <span className="dot big"><Icon name="star" size={20} /></span>
            <div className="grow"><h2><T k="readyTitle" /></h2><p><T k="readyText" /></p></div>
            <div className="row">
              <Btn className="btn" onClick={save}><T k="save" /></Btn>
              <Btn className="btn line" onClick={saveHtml}><Icon name="download" /><T k="html" /></Btn>
              <Btn className="btn primary" onClick={copy}><Icon name="copy" /><T k="copy" /><Icon name="arrow" /></Btn>
            </div>
          </div>
          <footer><p><T k="footer" /></p><p><Icon name="mail" size={14} /><T k="footerRight" /></p></footer>
        </main>

        {editing && (
          <div className="page-bar" role="region" aria-label="Page editing">
            <p><strong>Editing the page.</strong> Click any text or the logo to change it.</p>
            <div className="colors">{THEME_LABELS.map(([k, label]) => <Color key={k} label={label} value={theme[k]} onChange={(v) => change((s) => { s.theme[k] = v })} />)}</div>
            <div className="header-logo">
              <LinkField label="Header logo link" placeholder="Same as signature logo" value={state.siteLogo} onChange={(v) => change((s) => { s.siteLogo = v })} />
              <button type="button" className="btn line sm" onClick={() => siteLogoInput.current!.click()}>Upload</button>
              {state.siteLogo && <button type="button" className="btn sm" onClick={() => change((s) => { s.siteLogo = '' })}>Remove</button>}
            </div>
            <label className="title-field">Browser tab title<input value={text.siteTitle} onChange={(e) => page.setText('siteTitle', e.target.value)} /></label>
            <div className="row">
              <button type="button" className="btn line sm" onClick={() => download('site-config.json', 'application/json', JSON.stringify(state, null, 2))}>Export settings</button>
              <button type="button" className="btn line sm" onClick={() => importInput.current!.click()}>Import</button>
              <Confirm text="Reset all" ask="Reset everything?" label="Reset page and signature" onYes={async () => { setState(await loadPublished()); say('Everything is back to the starting version.') }} />
              <button type="button" className="btn primary sm" onClick={() => setEditing(false)}>Done</button>
            </div>
          </div>
        )}

        <input ref={photoInput} hidden type="file" accept="image/*" aria-label="Upload photo" onChange={(e) => { pickImage(e.target.files?.[0], 'photo'); e.target.value = '' }} />
        <input ref={logoInput} hidden type="file" accept="image/*" aria-label="Upload logo" onChange={(e) => { pickImage(e.target.files?.[0], 'logo'); e.target.value = '' }} />
        <input ref={siteLogoInput} hidden type="file" accept="image/*" aria-label="Upload header logo" onChange={(e) => { pickImage(e.target.files?.[0], 'siteLogo'); e.target.value = '' }} />
        <input ref={iconInput} hidden type="file" accept="image/*" aria-label="Upload icon" onChange={(e) => { pickIcon(e.target.files?.[0]); e.target.value = '' }} />
        <input ref={importInput} hidden type="file" accept=".json,application/json" aria-label="Import settings" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = '' }} />
        <div className="toast-area" role="status">{toast && <div className="toast">{toast.msg}</div>}</div>
      </div>
    </PageCtx.Provider>
  )
}

/** The rendered signature. Its HTML is left alone while someone is typing in it, then refreshed. */
function Preview({ html, onEdit, onAct }: { html: string; onEdit: (path: string, v: string) => void; onAct: (a: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const latest = useRef(html)
  const typing = () => { const a = document.activeElement; return !!a && a !== ref.current && a.hasAttribute('data-k') && ref.current!.contains(a) }
  useLayoutEffect(() => {
    latest.current = html
    if (!typing()) ref.current!.innerHTML = html
  }, [html])
  const act = (t: EventTarget) => (t as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act
  return (
    <div ref={ref} className="signature"
      onInput={(e) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>('[data-k]')
        if (el) onEdit(el.dataset.k!, el.innerText.replace(/\n$/, ''))
      }}
      onBlur={(e) => { if (!(e.relatedTarget as HTMLElement | null)?.hasAttribute?.('data-k') || !ref.current!.contains(e.relatedTarget as Node)) ref.current!.innerHTML = latest.current }}
      onClick={(e) => { if ((e.target as HTMLElement).closest('a')) e.preventDefault(); const a = act(e.target); if (a) onAct(a) }}
      onKeyDown={(e) => {
        const el = e.target as HTMLElement
        if (e.key === 'Escape' || (e.key === 'Enter' && el.dataset.k && !('multi' in el.dataset))) { e.preventDefault(); el.blur() }
        else if (e.key === 'Enter' && el.dataset.act) onAct(el.dataset.act)
      }} />
  )
}

const Field = ({ label, children }: { label: ReactNode; children: ReactNode }) => <label className="field"><span className="label">{label}</span>{children}</label>

function Choice<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: Record<string, string>; onChange: (v: V) => void }) {
  return <Field label={label}><select value={value} onChange={(e) => onChange(e.target.value as V)}>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
}
const Range = ({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) => (
  <label className="range"><span>{label}<output>{value}px</output></span><input type="range" min={min} max={max} value={value} onChange={(e) => onChange(+e.target.value)} /></label>
)
const Color = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => (
  <label className="color"><input type="color" value={value} onChange={(e) => onChange(e.target.value)} />{label}</label>
)

/** Direct image link. Applied on paste, Enter or leaving the field, with a warning if the picture will not load. */
function LinkField({ label, name, value, onChange, placeholder = 'https://…/logo.png', className = '' }: {
  label?: string; name?: string; value: string; onChange: (v: string) => void; placeholder?: string; className?: string
}) {
  const current = value.startsWith('data:') ? '' : value
  const [draft, setDraft] = useState(current)
  const [broken, setBroken] = useState(false)
  useEffect(() => setDraft(current), [current])
  useEffect(() => {
    setBroken(false)
    if (!current) return
    const img = new Image()
    img.onerror = () => setBroken(true)
    img.src = current
    return () => { img.onerror = null }
  }, [current])
  const full = (v: string) => { const t = v.trim(); return !t || /^[a-z]+:/i.test(t) ? t : `https://${t.replace(/^\/+/, '')}` }
  const bad = !!draft.trim() && !safeImage(full(draft))
  const commit = (v: string) => {
    const url = full(v)
    if (url !== current && (!url || safeImage(url))) onChange(url)
  }
  return (
    <label className={`field ${className}`}>
      {label && <span className="label">{label}</span>}
      <input type="url" aria-label={name} placeholder={placeholder} value={draft} aria-invalid={bad || broken}
        onChange={(e) => { setDraft(e.target.value); if ((e.nativeEvent as InputEvent).inputType === 'insertFromPaste') commit(e.target.value) }}
        onBlur={() => commit(draft)} onKeyDown={(e) => { if (e.key === 'Enter') commit(draft) }} />
      {bad ? <small className="error">That is not a web link to an image.</small>
        : broken ? <small className="error">No image loads from this link. Use the address of the image file itself, not the page it is on.</small>
        : /\.svg([?#]|$)/i.test(current) && <small className="error">Gmail and Outlook do not show SVG images. Use a PNG or JPG link.</small>}
    </label>
  )
}

/** Small picture for a contact line or social link: paste a link or upload a file. */
const IconField = ({ name, placeholder, value, onChange, onUpload }: { name: string; placeholder: string; value: string; onChange: (v: string) => void; onUpload: () => void }) => (
  <div className="wide icon-field">
    {value && <img src={value} alt="" />}
    <LinkField className="grow" name={`${name} link`} placeholder={value.startsWith('data:') ? 'Uploaded image' : placeholder} value={value} onChange={onChange} />
    <button type="button" className="icon-btn" aria-label={`Upload ${name}`} title="Upload image" onClick={onUpload}><Icon name="upload" /></button>
    {value && <button type="button" className="icon-btn" aria-label={`Remove ${name}`} title="Remove image" onClick={() => onChange('')}><Icon name="trash" /></button>}
  </div>
)

/** Delete-style button that asks once more before acting. */
function Confirm({ label, onYes, text, ask = 'Delete?' }: { label: string; onYes: () => void; text?: string; ask?: string }) {
  const [sure, setSure] = useState(false)
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 4000)
    return () => clearTimeout(t)
  }, [sure])
  return sure
    ? <button type="button" autoFocus className="btn sm danger" onClick={() => { setSure(false); onYes() }}>{ask}</button>
    : text
      ? <button type="button" className="btn line sm" aria-label={label} onClick={() => setSure(true)}>{text}</button>
      : <button type="button" className="icon-btn" aria-label={label} title={label} onClick={() => setSure(true)}><Icon name="trash" /></button>
}
