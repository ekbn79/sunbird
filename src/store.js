// Prototype data layer. Everything lives in the browser (localStorage) so the
// demo runs without a server. In the production build this file is replaced by
// calls to the Laravel REST API backed by MySQL.
import { reactive, watch, computed } from 'vue'

const KEY = 'sunbird-mms-demo-v1'
export const mwk = n => 'MK ' + Number(n || 0).toLocaleString('en-US')

export const HOTELS = [
  'Head Office (Blantyre)', 'Mount Soche Hotel', 'Ryalls Hotel', 'Sunbird Capital Hotel',
  'Lilongwe Hotel', 'Mzuzu Hotel', 'Nkopola Lodge', 'Livingstonia Beach Hotel', 'Kuchawe Inn',
]
export const DEPARTMENTS = ['Front Office', 'Food & Beverage', 'Housekeeping', 'Kitchen', 'Accounts', 'Human Resources', 'Maintenance', 'Security', 'Management']
export const CATEGORIES = {
  Management: { annualLimit: 6000000, maxDependants: 5 },
  'Senior Staff': { annualLimit: 3500000, maxDependants: 5 },
  'General Staff': { annualLimit: 2000000, maxDependants: 4 },
}
export const RELATIONSHIPS = ['Spouse', 'Child']
export const STATUS = {
  pending_hr: 'Awaiting HR / Medical Officer',
  pending_accounts: 'Awaiting Accounts',
  approved: 'Approved – awaiting payment',
  scheduled: 'Scheduled for payment',
  paid: 'Paid',
  rejected: 'Rejected',
}

export const USERS = [
  { id: 'u1', name: 'Grace Banda', role: 'admin', title: 'System Administrator (IT)' },
  { id: 'u2', name: 'Dr. Peter Mwale', role: 'hr', title: 'HR / Medical Officer' },
  { id: 'u3', name: 'Chisomo Phiri', role: 'accounts', title: 'Accounts Officer' },
  { id: 'u4', name: 'Mwaiwathu Private Hospital', role: 'provider', title: 'Provider user', providerId: 'P1' },
  { id: 'u5', name: 'Thokozani Gondwe', role: 'employee', title: 'Employee (Mount Soche Hotel)', memberId: 'SBT-0002' },
]

export const ROLE_LABEL = {
  admin: 'Administrator', hr: 'HR / Medical Officer', accounts: 'Accounts', provider: 'Hospital / Clinic', employee: 'Employee',
}

// ---------- seed data (fictional) ----------
function seed() {
  const providers = [
    { id: 'P1', name: 'Mwaiwathu Private Hospital', town: 'Blantyre', type: 'Hospital', status: 'Active', bank: 'NBM – 1002****' },
    { id: 'P2', name: 'Blantyre Adventist Hospital', town: 'Blantyre', type: 'Hospital', status: 'Active', bank: 'Standard – 0140****' },
    { id: 'P3', name: 'Partners in Hope Medical Centre', town: 'Lilongwe', type: 'Clinic', status: 'Active', bank: 'FDH – 2201****' },
    { id: 'P4', name: 'Mzuzu Health Centre', town: 'Mzuzu', type: 'Clinic', status: 'Active', bank: 'NBS – 3300****' },
    { id: 'P5', name: 'Lakeshore Medical Clinic', town: 'Mangochi', type: 'Clinic', status: 'Pending approval', bank: 'NBM – 1077****' },
  ]
  const emp = (n, name, gender, hotel, dept, cat, deps) => ({
    id: `SBT-${String(n).padStart(4, '0')}`, type: 'Employee', name, gender, hotel, department: dept, category: cat,
    employeeNo: `EMP${1000 + n}`, phone: `+265 99${n} 000 ${100 + n}`, joined: '2019-03-01', status: 'Active',
    dependants: deps.map((d, i) => ({ id: `SBT-${String(n).padStart(4, '0')}-${String(i + 1).padStart(2, '0')}`, ...d, status: 'Active' })),
  })
  const members = [
    emp(1, 'Chikondi Mbewe', 'F', 'Head Office (Blantyre)', 'Accounts', 'Senior Staff', [{ name: 'James Mbewe', relationship: 'Spouse', dob: '1985-06-12' }, { name: 'Tamanda Mbewe', relationship: 'Child', dob: '2014-02-03' }]),
    emp(2, 'Thokozani Gondwe', 'M', 'Mount Soche Hotel', 'Food & Beverage', 'General Staff', [{ name: 'Alinafe Gondwe', relationship: 'Spouse', dob: '1990-09-21' }, { name: 'Kondwani Gondwe', relationship: 'Child', dob: '2016-11-30' }, { name: 'Yamikani Gondwe', relationship: 'Child', dob: '2020-04-18' }]),
    emp(3, 'Mphatso Kachingwe', 'F', 'Sunbird Capital Hotel', 'Front Office', 'General Staff', [{ name: 'Chimwemwe Kachingwe', relationship: 'Child', dob: '2018-07-07' }]),
    emp(4, 'Blessings Chirwa', 'M', 'Mzuzu Hotel', 'Maintenance', 'General Staff', [{ name: 'Esther Chirwa', relationship: 'Spouse', dob: '1988-01-15' }]),
    emp(5, 'Dalitso Nkhoma', 'F', 'Nkopola Lodge', 'Housekeeping', 'General Staff', []),
    emp(6, 'Wezi Munthali', 'M', 'Livingstonia Beach Hotel', 'Kitchen', 'General Staff', [{ name: 'Lusungu Munthali', relationship: 'Spouse', dob: '1992-03-09' }, { name: 'Taonga Munthali', relationship: 'Child', dob: '2019-12-25' }]),
    emp(7, 'Lindiwe Kumwenda', 'F', 'Lilongwe Hotel', 'Management', 'Management', [{ name: 'Patrick Kumwenda', relationship: 'Spouse', dob: '1980-05-05' }]),
    emp(8, 'Kettie Mvula', 'F', 'Kuchawe Inn', 'Security', 'General Staff', [{ name: 'Joseph Mvula', relationship: 'Child', dob: '2012-08-14' }]),
    emp(9, 'Austin Kalua', 'M', 'Ryalls Hotel', 'Front Office', 'Senior Staff', [{ name: 'Memory Kalua', relationship: 'Spouse', dob: '1987-10-02' }]),
    emp(10, 'Fatsani Chisale', 'M', 'Head Office (Blantyre)', 'Human Resources', 'Management', []),
  ]
  const services = ['Consultation', 'Laboratory tests', 'Pharmacy / medication', 'Admission (inpatient)', 'Dental', 'Optical', 'Maternity', 'X-ray / imaging']
  const claims = []
  const y = new Date().getFullYear()
  const plan = [
    ['SBT-0001', 'SBT-0001', 'P1', 85000, 'paid', -150], ['SBT-0002', 'SBT-0002-02', 'P1', 42000, 'paid', -120],
    ['SBT-0003', 'SBT-0003', 'P3', 230000, 'paid', -100], ['SBT-0007', 'SBT-0007-01', 'P3', 640000, 'paid', -95],
    ['SBT-0004', 'SBT-0004', 'P4', 55000, 'paid', -80], ['SBT-0009', 'SBT-0009', 'P2', 120000, 'paid', -70],
    ['SBT-0006', 'SBT-0006-02', 'P2', 38000, 'scheduled', -40], ['SBT-0002', 'SBT-0002', 'P2', 310000, 'approved', -30],
    ['SBT-0005', 'SBT-0005', 'P1', 18000, 'rejected', -25], ['SBT-0008', 'SBT-0008-01', 'P1', 96000, 'pending_accounts', -12],
    ['SBT-0001', 'SBT-0001-02', 'P1', 64000, 'pending_hr', -5], ['SBT-0010', 'SBT-0010', 'P3', 1250000, 'pending_hr', -3],
    ['SBT-0002', 'SBT-0002-03', 'P1', 27500, 'pending_hr', -1],
  ]
  plan.forEach(([mid, pid, prov, amt, st, daysAgo], i) => {
    const d = new Date(); d.setDate(d.getDate() + daysAgo)
    const date = d.toISOString().slice(0, 10)
    const c = {
      id: `CLM-${y}-${String(i + 1).padStart(4, '0')}`, memberId: mid, patientId: pid, providerId: prov,
      invoiceNo: `INV-${prov}-${5000 + i * 7}`, serviceDate: date, submitted: date,
      service: services[i % services.length], diagnosis: ['Malaria', 'Hypertension review', 'Upper respiratory infection', 'Dental caries', 'Typhoid', 'Routine antenatal'][i % 6],
      amount: amt, verificationRef: `VR-${10000 + i}`, status: st, flags: [], documents: ['invoice.pdf'],
      history: [{ at: date, by: 'Provider', action: 'Submitted' }], rejectionReason: '', paymentRef: '',
    }
    if (['pending_accounts', 'approved', 'scheduled', 'paid'].includes(st)) c.history.push({ at: date, by: 'Dr. Peter Mwale', action: 'Approved (HR / Medical)' })
    if (['approved', 'scheduled', 'paid'].includes(st)) c.history.push({ at: date, by: 'Chisomo Phiri', action: 'Approved (Accounts)' })
    if (['scheduled', 'paid'].includes(st)) { c.batchId = st === 'paid' ? 'PB-001' : 'PB-002'; c.history.push({ at: date, by: 'Chisomo Phiri', action: `Added to payment batch ${c.batchId}` }) }
    if (st === 'paid') { c.paymentRef = `EFT-${880000 + i}`; c.history.push({ at: date, by: 'Chisomo Phiri', action: `Paid (${c.paymentRef})` }) }
    if (st === 'rejected') { c.rejectionReason = 'Service not covered: cosmetic procedure'; c.history.push({ at: date, by: 'Dr. Peter Mwale', action: 'Rejected: Service not covered: cosmetic procedure' }) }
    claims.push(c)
  })
  if (claims[11]) claims[11].flags.push('Above HR approval limit – needs Accounts sign-off')
  const batches = [
    { id: 'PB-001', created: claims[5].submitted, status: 'Paid', claimIds: claims.filter(c => c.batchId === 'PB-001').map(c => c.id) },
    { id: 'PB-002', created: claims[6].submitted, status: 'Scheduled', claimIds: claims.filter(c => c.batchId === 'PB-002').map(c => c.id) },
  ]
  return {
    members, providers, claims, batches, verifications: [],
    settings: { hrApprovalLimit: 1000000, requireVerification: true, financialYearStart: `${y}-01-01` },
    audit: [{ at: new Date().toISOString(), user: 'System', action: 'Demo data loaded' }],
    seq: { member: 11, claim: claims.length + 1, verification: 20000, batch: 3, note: 1, ann: 10 },
    notifications: seedNotifications(claims),
    announcements: seedAnnouncements(),
  }
}

function seedNotifications(claims) {
  const n = []
  let i = 1
  const add = (to, title, body, link, level, at) => n.push({ id: 'S' + i++, at: new Date(at).toISOString(), to, title, body, link, level, readBy: [] })
  claims.forEach(c => {
    const prov = c.providerId
    if (c.status === 'pending_hr') add(['role:hr'], `New bill ${c.id} to review`, `${mwk(c.amount)} for ${c.patientId}.${c.flags.length ? ' Flagged: ' + c.flags.join('; ') : ''}`, '/claims/' + c.id, c.flags.length ? 'warn' : 'info', c.submitted)
    if (c.status === 'pending_accounts') add(['role:accounts'], `Bill ${c.id} approved by HR, needs Accounts`, `${mwk(c.amount)}.`, '/claims/' + c.id, 'info', c.submitted)
    if (c.status === 'approved') add(['role:accounts'], `Bill ${c.id} ready for a payment batch`, `${mwk(c.amount)}.`, '/payments', 'info', c.submitted)
    if (c.status === 'rejected') add(['provider:' + prov, 'member:' + c.memberId], `Bill ${c.id} was rejected`, 'Reason: ' + c.rejectionReason, '/claims/' + c.id, 'urgent', c.submitted)
    if (c.status === 'paid') add(['provider:' + prov, 'member:' + c.memberId], `Bill ${c.id} paid`, `${mwk(c.amount)} paid, ref ${c.paymentRef}.`, '/claims/' + c.id, 'info', c.submitted)
  })
  add(['role:hr', 'role:admin'], 'New provider registration', 'Lakeshore Medical Clinic (Mangochi) asked to join the scheme.', '/providers', 'info', Date.now() - 86400000 * 2)
  return n.sort((a, b) => b.at.localeCompare(a.at))
}

function seedAnnouncements() {
  const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.toISOString() }
  return [
    { id: 'A1', at: d(1), category: 'System maintenance', title: 'Planned maintenance on Saturday night', body: 'The Medical Management System will be unavailable on Saturday from 22:00 to 23:30 for an upgrade. Hospitals should note patient IDs during that window and verify them by USSD (*384*77#).', audience: ['all'], by: 'Grace Banda', pinned: true },
    { id: 'A2', at: d(3), category: 'Health and wellness', title: 'Free malaria testing at all hotels', body: 'As the rainy season starts, the clinic team will run free malaria testing at every hotel from next Monday. Sleep under a treated net and seek treatment early if you have a fever.', audience: ['all'], by: 'Dr. Peter Mwale', pinned: false },
    { id: 'A3', at: d(6), category: 'Scheme rules and policy', title: 'Register dependants before 31 January', body: 'Employees must update their spouse and children under 21 with HR before 31 January. Bring a marriage or birth certificate. Unregistered dependants cannot be treated under the scheme.', audience: ['role:employee', 'role:hr', 'role:admin'], by: 'Fatsani Chisale', pinned: false },
    { id: 'A4', at: d(8), category: 'Provider notices', title: 'Bills must quote a verification reference', body: 'From 1 January every bill must quote the verification reference from the patient identification check. Bills without one will be flagged and may be delayed.', audience: ['role:provider', 'role:hr', 'role:accounts', 'role:admin'], by: 'Dr. Peter Mwale', pinned: false },
    { id: 'A5', at: d(10), category: 'Payments', title: 'Payment runs every Tuesday and Friday', body: 'Accounts processes approved medical bills twice a week. Providers receive remittance by EFT with the batch number as reference.', audience: ['role:provider', 'role:accounts', 'role:admin'], by: 'Chisomo Phiri', pinned: false },
  ]
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s && s.members) {
      // bring older saved demos up to date with newer features
      if (!s.announcements) s.announcements = seedAnnouncements()
      if (!s.notifications) s.notifications = []
      s.seq.note ??= 1; s.seq.ann ??= 10
      return s
    }
  } catch (e) { /* ignore */ }
  return seed()
}

export const db = reactive(load())
watch(db, v => localStorage.setItem(KEY, JSON.stringify(v)), { deep: true })

export const session = reactive({ user: JSON.parse(sessionStorage.getItem('sunbird-user') || 'null') })
watch(() => session.user, u => sessionStorage.setItem('sunbird-user', JSON.stringify(u)))

export function resetDemo() {
  const fresh = seed()
  Object.keys(db).forEach(k => delete db[k])
  Object.assign(db, fresh)
}

export function log(action) {
  db.audit.unshift({ at: new Date().toISOString(), user: session.user ? session.user.name : 'System', action })
}

// ---------- helpers ----------
export const today = () => new Date().toISOString().slice(0, 10)

export function findPerson(id) {
  id = (id || '').trim().toUpperCase()
  for (const m of db.members) {
    if (m.id === id) return { member: m, person: m, relationship: 'Principal member' }
    const d = m.dependants.find(x => x.id === id)
    if (d) return { member: m, person: d, relationship: d.relationship }
  }
  return null
}
export const provider = id => db.providers.find(p => p.id === id) || { name: id }

export function age(dob) {
  if (!dob) return null
  const d = new Date(dob), n = new Date()
  let a = n.getFullYear() - d.getFullYear()
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--
  return a
}

// spend counted against the limit: approved through paid in the current year
export function usage(memberId) {
  const start = db.settings.financialYearStart
  const used = db.claims.filter(c => c.memberId === memberId && ['pending_accounts', 'approved', 'scheduled', 'paid'].includes(c.status) && c.serviceDate >= start)
    .reduce((s, c) => s + c.amount, 0)
  const pending = db.claims.filter(c => c.memberId === memberId && c.status === 'pending_hr').reduce((s, c) => s + c.amount, 0)
  const m = db.members.find(x => x.id === memberId)
  const limit = m ? CATEGORIES[m.category].annualLimit : 0
  return { used, pending, limit, balance: limit - used }
}

// eligibility check used at the point of care
export function checkEligibility(id) {
  const hit = findPerson(id)
  if (!hit) return { ok: false, reasons: ['No member found with this ID'] }
  const reasons = []
  if (hit.member.status !== 'Active') reasons.push(`Principal member is ${hit.member.status}`)
  if (hit.person.status !== 'Active') reasons.push(`Beneficiary is ${hit.person.status}`)
  if (hit.relationship === 'Child' && age(hit.person.dob) >= 21) reasons.push('Child beneficiary is 21 or older')
  const u = usage(hit.member.id)
  if (u.balance <= 0) reasons.push('Annual medical limit exhausted')
  return { ok: reasons.length === 0, reasons, ...hit, usage: u }
}

// ---------- notifications, alerts and announcements ----------
export const ANN_CATEGORIES = ['General', 'Health and wellness', 'Scheme rules and policy', 'Payments', 'Provider notices', 'System maintenance', 'Training', 'Emergency']
export const AUDIENCES = { all: 'Everyone', 'role:employee': 'Employees', 'role:provider': 'Hospitals and clinics', 'role:hr': 'HR / Medical', 'role:accounts': 'Accounts', 'role:admin': 'Administrators' }

// who a signed-in user (web) or a mobile-app member is, as recipient keys
export function recipientKeys(u) {
  if (!u) return []
  const k = ['all', 'role:' + u.role]
  if (u.providerId) k.push('provider:' + u.providerId)
  if (u.memberId) k.push('member:' + u.memberId)
  return k
}
export const readerId = u => u.memberId && u.role === 'employee' ? 'member:' + u.memberId : u.id

export function notify(to, title, body, link = '', level = 'info') {
  db.notifications.unshift({ id: 'N' + db.seq.note++, at: new Date().toISOString(), to, title, body, link, level, readBy: [] })
  if (db.notifications.length > 300) db.notifications.length = 300
}
export function notificationsFor(u) {
  const keys = recipientKeys(u)
  return db.notifications.filter(n => n.to.some(t => keys.includes(t)))
}
export function announcementsFor(u) {
  const keys = recipientKeys(u)
  return db.announcements.filter(a => a.audience.some(t => keys.includes(t)))
    .sort((a, b) => (b.pinned - a.pinned) || b.at.localeCompare(a.at))
}
export function markRead(u, items) { const r = readerId(u); items.forEach(n => { if (!n.readBy.includes(r)) n.readBy.push(r) }) }
export const isRead = (u, n) => n.readBy.includes(readerId(u))

export function postAnnouncement(a) {
  const id = 'A' + db.seq.ann++
  db.announcements.unshift({ ...a, id, at: new Date().toISOString(), by: session.user.name, readBy: [] })
  notify(a.audience, `📢 ${a.category}: ${a.title}`, a.body.slice(0, 140), '/announcements', a.category === 'Emergency' ? 'urgent' : 'info')
  log(`Posted announcement "${a.title}" to ${a.audience.map(x => AUDIENCES[x]).join(', ')}`)
}
export function deleteAnnouncement(a) {
  db.announcements.splice(db.announcements.indexOf(a), 1)
  log(`Removed announcement "${a.title}"`)
}

const daysSince = d => Math.floor((Date.now() - new Date(d)) / 86400000)
const lastMove = c => c.history[c.history.length - 1].at
export const OVERDUE_DAYS = 3

// live to-do alerts: what is waiting on this person right now
export function pendingTasks(u) {
  if (!u) return []
  const t = []
  const add = (level, text, link, count) => count && t.push({ level, text, link, count })
  const cs = db.claims
  const over = st => cs.filter(c => c.status === st && daysSince(lastMove(c)) > OVERDUE_DAYS).length
  if (u.role === 'hr') {
    add(over('pending_hr') ? 'urgent' : 'warn', `bill(s) waiting for your medical review${over('pending_hr') ? `, ${over('pending_hr')} over ${OVERDUE_DAYS} days` : ''}`, '/claims', cs.filter(c => c.status === 'pending_hr').length)
    add('warn', 'flagged bill(s) need a closer look', '/claims', cs.filter(c => c.status === 'pending_hr' && c.flags.length).length)
    add('info', 'hospital/clinic registration(s) waiting for approval', '/providers', db.providers.filter(p => p.status === 'Pending approval').length)
    add('info', 'child dependant(s) aged 21 or over still active', '/members', db.members.flatMap(m => m.dependants).filter(d => d.status === 'Active' && d.relationship === 'Child' && age(d.dob) >= 21).length)
  }
  if (u.role === 'accounts') {
    add(over('pending_accounts') ? 'urgent' : 'warn', `bill(s) waiting for Accounts approval${over('pending_accounts') ? `, ${over('pending_accounts')} over ${OVERDUE_DAYS} days` : ''}`, '/claims', cs.filter(c => c.status === 'pending_accounts').length)
    add('warn', 'approved bill(s) to put in a payment batch', '/payments', cs.filter(c => c.status === 'approved').length)
    add('info', 'payment batch(es) scheduled but not yet marked paid', '/payments', db.batches.filter(b => b.status === 'Scheduled').length)
  }
  if (u.role === 'admin') {
    add('warn', `bill(s) stuck over ${OVERDUE_DAYS} days in the approval workflow`, '/claims', cs.filter(c => ['pending_hr', 'pending_accounts'].includes(c.status) && daysSince(lastMove(c)) > OVERDUE_DAYS).length)
    add('info', 'provider registration(s) pending', '/providers', db.providers.filter(p => p.status === 'Pending approval').length)
  }
  if (u.role === 'provider') {
    add('warn', 'rejected bill(s) to review', '/claims', cs.filter(c => c.providerId === u.providerId && c.status === 'rejected' && daysSince(lastMove(c)) <= 30).length)
    add('info', 'bill(s) still in Sunbird\'s approval workflow', '/claims', cs.filter(c => c.providerId === u.providerId && ['pending_hr', 'pending_accounts', 'approved', 'scheduled'].includes(c.status)).length)
  }
  if (u.role === 'employee' && u.memberId) {
    const us = usage(u.memberId)
    if (us.limit && us.balance / us.limit < 0.2) t.push({ level: 'urgent', text: `Only ${mwk(us.balance)} of your family medical cover is left this year`, link: '/members/' + u.memberId, count: 0 })
    add('info', 'of your family\'s bills are being processed', '/claims', cs.filter(c => c.memberId === u.memberId && ['pending_hr', 'pending_accounts', 'approved', 'scheduled'].includes(c.status)).length)
  }
  return t
}

// ---------- actions ----------
export function addMember(data) {
  const id = `SBT-${String(db.seq.member++).padStart(4, '0')}`
  db.members.push({ ...data, id, type: 'Employee', status: 'Active', dependants: [] })
  log(`Registered employee ${data.name} (${id})`)
  return id
}
export function addDependant(member, data) {
  const max = CATEGORIES[member.category].maxDependants
  if (member.dependants.filter(d => d.status === 'Active').length >= max) throw new Error(`Limit of ${max} active dependants reached for ${member.category}`)
  if (data.relationship === 'Spouse' && member.dependants.some(d => d.relationship === 'Spouse' && d.status === 'Active')) throw new Error('An active spouse is already registered')
  if (data.relationship === 'Child' && age(data.dob) >= 21) throw new Error('Children must be under 21 to be registered')
  const id = `${member.id}-${String(member.dependants.length + 1).padStart(2, '0')}`
  member.dependants.push({ ...data, id, status: 'Active' })
  log(`Added dependant ${data.name} (${id}) to ${member.id}`)
  notify(['member:' + member.id], 'Dependant registered', `${data.name} (${data.relationship}) is now covered under member ID ${id}.`, '/members/' + member.id)
}
export function setMemberStatus(member, status) {
  member.status = status
  if (status !== 'Active') member.dependants.forEach(d => (d.status = status))
  log(`Changed status of ${member.id} to ${status}`)
}

export function verify(id, providerId) {
  const r = checkEligibility(id)
  const ref = r.ok ? `VR-${db.seq.verification++}` : null
  db.verifications.unshift({ ref, at: new Date().toISOString(), id: id.toUpperCase(), providerId, ok: r.ok, reasons: r.reasons })
  log(`Verification of ${id.toUpperCase()} at ${provider(providerId).name}: ${r.ok ? 'eligible (' + ref + ')' : 'NOT eligible'}`)
  return { ...r, ref }
}

export function submitClaim(data) {
  const hit = findPerson(data.patientId)
  if (!hit) throw new Error('Unknown member ID')
  const flags = []
  if (db.settings.requireVerification) {
    const v = db.verifications.find(x => x.ref === data.verificationRef && x.id === hit.person.id)
    if (!v) flags.push('No matching point-of-care verification')
  }
  const dup = db.claims.find(c => c.status !== 'rejected' && c.providerId === data.providerId &&
    (c.invoiceNo === data.invoiceNo || (c.patientId === hit.person.id && c.serviceDate === data.serviceDate && c.amount === data.amount)))
  if (dup) flags.push(`Possible duplicate of ${dup.id}`)
  const u = usage(hit.member.id)
  if (data.amount > u.balance) flags.push(`Exceeds remaining balance (${mwk(u.balance)})`)
  if (data.amount > db.settings.hrApprovalLimit) flags.push('Above HR approval limit – needs Accounts sign-off')
  const y = new Date().getFullYear()
  const id = `CLM-${y}-${String(db.seq.claim++).padStart(4, '0')}`
  db.claims.unshift({
    ...data, id, memberId: hit.member.id, patientId: hit.person.id, submitted: today(), status: 'pending_hr', flags,
    history: [{ at: today(), by: provider(data.providerId).name, action: 'Submitted' }], rejectionReason: '', paymentRef: '',
  })
  log(`Claim ${id} submitted by ${provider(data.providerId).name} for ${mwk(data.amount)}`)
  notify(['role:hr'], `New bill ${id} to review`, `${provider(data.providerId).name} submitted ${mwk(data.amount)} for ${hit.person.name}.${flags.length ? ' Flagged: ' + flags.join('; ') : ''}`, '/claims/' + id, flags.length ? 'warn' : 'info')
  notify(['member:' + hit.member.id], 'A bill was submitted for your family', `${provider(data.providerId).name} billed ${mwk(data.amount)} for ${hit.person.name} (${data.service}, ${data.serviceDate}).`, '/claims/' + id)
  return id
}

export function approve(claim, note = '') {
  const who = session.user.name
  if (claim.status === 'pending_hr') {
    claim.status = 'pending_accounts'
    claim.history.push({ at: today(), by: who, action: 'Approved (HR / Medical)' + (note ? ': ' + note : '') })
  } else if (claim.status === 'pending_accounts') {
    claim.status = 'approved'
    claim.history.push({ at: today(), by: who, action: 'Approved (Accounts)' + (note ? ': ' + note : '') })
  }
  log(`Approved claim ${claim.id} → ${STATUS[claim.status]}`)
  if (claim.status === 'pending_accounts') notify(['role:accounts'], `Bill ${claim.id} approved by HR, needs Accounts`, `${provider(claim.providerId).name}, ${mwk(claim.amount)}.`, '/claims/' + claim.id)
  if (claim.status === 'approved') notify(['role:accounts'], `Bill ${claim.id} ready for a payment batch`, `${provider(claim.providerId).name}, ${mwk(claim.amount)}.`, '/payments')
  notify(['provider:' + claim.providerId, 'member:' + claim.memberId], `Bill ${claim.id}: ${STATUS[claim.status]}`, `${mwk(claim.amount)} from ${provider(claim.providerId).name} moved to the next stage.`, '/claims/' + claim.id)
}
export function reject(claim, reason) {
  claim.status = 'rejected'
  claim.rejectionReason = reason
  claim.history.push({ at: today(), by: session.user.name, action: 'Rejected: ' + reason })
  log(`Rejected claim ${claim.id}: ${reason}`)
  notify(['provider:' + claim.providerId, 'member:' + claim.memberId], `Bill ${claim.id} was rejected`, `Reason: ${reason}`, '/claims/' + claim.id, 'urgent')
}
export function createBatch(ids) {
  const id = `PB-${String(db.seq.batch++).padStart(3, '0')}`
  db.batches.unshift({ id, created: today(), status: 'Scheduled', claimIds: ids })
  ids.forEach(cid => {
    const c = db.claims.find(x => x.id === cid)
    c.status = 'scheduled'; c.batchId = id
    c.history.push({ at: today(), by: session.user.name, action: `Added to payment batch ${id}` })
  })
  log(`Created payment batch ${id} with ${ids.length} claims`)
  const provs = [...new Set(ids.map(cid => db.claims.find(x => x.id === cid).providerId))]
  notify(provs.map(p => 'provider:' + p), `Payment scheduled (${id})`, `Bills ${ids.join(', ')} are scheduled for payment.`, '/claims')
  return id
}
export function payBatch(batch, ref) {
  batch.status = 'Paid'; batch.paidOn = today(); batch.ref = ref
  batch.claimIds.forEach((cid, i) => {
    const c = db.claims.find(x => x.id === cid)
    c.status = 'paid'; c.paymentRef = `${ref}-${i + 1}`
    c.history.push({ at: today(), by: session.user.name, action: `Paid (${c.paymentRef})` })
  })
  log(`Marked batch ${batch.id} as paid (${ref})`)
  batch.claimIds.forEach(cid => { const c = db.claims.find(x => x.id === cid); notify(['provider:' + c.providerId, 'member:' + c.memberId], `Bill ${c.id} paid`, `${mwk(c.amount)} paid to ${provider(c.providerId).name}, ref ${c.paymentRef}.`, '/claims/' + c.id) })
}

export function toCSV(rows, filename) {
  if (!rows.length) return
  const cols = Object.keys(rows[0])
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [cols.map(esc).join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = filename
  a.click()
}

export const visibleClaims = computed(() => {
  const u = session.user
  if (!u) return []
  if (u.role === 'provider') return db.claims.filter(c => c.providerId === u.providerId)
  if (u.role === 'employee') return db.claims.filter(c => c.memberId === u.memberId)
  return db.claims
})
