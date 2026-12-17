// Rule-based assistant for the WhatsApp / web chatbot. Intent matching runs on
// keywords so the demo needs no external AI service; in production the same
// intents can sit behind the WhatsApp Business API, with an LLM fallback for
// free-text questions if Sunbird wants one.
import { db, findPerson, usage, mwk, provider, STATUS, checkEligibility, CATEGORIES, log, announcementsFor, notificationsFor, isRead, markRead } from '../store.js'

const has = (t, ...w) => w.some(x => t.includes(x))

export function createBot(memberId = null) {
  const ctx = { memberId }
  const who = () => ctx.memberId && db.members.find(m => m.id === ctx.memberId)
  const QUICK = ['My balance', 'My bills', 'My alerts', 'Announcements', 'Find a clinic', 'How do I claim?']

  function needId() { return { text: 'First, what is your Sunbird Member ID? It is printed on your medical card, e.g. SBT-0002.', quick: [] } }

  function reply(raw) {
    const t = raw.toLowerCase().trim()
    const idMatch = raw.toUpperCase().match(/SBT-?\d{1,4}(-\d{2})?/)
    const clm = raw.toUpperCase().match(/CLM-\d{4}-\d{4}/)

    if (/^(hi|hello|hey|moni|muli bwanji|good (morning|afternoon|evening))\b/.test(t)) {
      const m = who()
      if (m) return { text: `Hello ${m.name.split(' ')[0]} 👋 How can I help with your medical cover today?`, quick: QUICK }
      return { text: 'Hello 👋 I am the Sunbird Staff Medical assistant. I can tell you your balance, the status of your bills, your covered family and the nearest approved clinic.\n\n' + needId().text, quick: ['SBT-0002'] }
    }
    if (idMatch && !clm) {
      const id = idMatch[0].replace(/^SBT-?/, 'SBT-').replace(/SBT-(\d{1,4})/, (_, n) => 'SBT-' + n.padStart(4, '0'))
      const hit = findPerson(id)
      if (!hit) return { text: `I could not find member ${id}. Please check the card or contact HR.` }
      if (!ctx.memberId) {
        ctx.memberId = hit.member.id
        log(`Chatbot: member ${hit.member.id} identified`)
        return { text: `Thanks, ${hit.member.name.split(' ')[0]}. You are linked to ${hit.member.hotel}. (In the live system we confirm with a one-time code sent to your registered phone.) What would you like to know?`, quick: QUICK }
      }
      const e = checkEligibility(id)
      return { text: `${hit.person.name} (${hit.relationship}) is ${e.ok ? '✅ covered and eligible for treatment' : '❌ not eligible: ' + e.reasons.join('; ')}.`, quick: QUICK }
    }
    if (clm) {
      const c = db.claims.find(x => x.id === clm[0] && (!ctx.memberId || x.memberId === ctx.memberId))
      if (!c) return { text: `I can't find bill ${clm[0]} on your account.` }
      return { text: `Bill ${c.id} from ${provider(c.providerId).name} for ${mwk(c.amount)} (${c.service}, ${c.serviceDate}) is: *${STATUS[c.status]}*.${c.rejectionReason ? '\nReason: ' + c.rejectionReason : ''}${c.paymentRef ? '\nPayment ref: ' + c.paymentRef : ''}`, quick: QUICK }
    }
    if (!t.includes('how much') && has(t, 'how', 'process', 'procedure', 'steps') && has(t, 'claim', 'work', 'bill', 'process', 'procedure', 'steps')) {
      return { text: 'How it works:\n1️⃣ Show your Sunbird medical card (or the QR code in the mobile app) at an approved hospital or clinic.\n2️⃣ The hospital verifies you in the system before treatment and gets a verification reference.\n3️⃣ The hospital submits the bill online. You do not pay or carry papers.\n4️⃣ HR / Medical Officer and then Accounts approve it, and Sunbird pays the hospital directly.\nYou can follow each bill here, in the app or on USSD *384*77#.', quick: QUICK }
    }
    if (has(t, 'clinic', 'hospital', 'provider', 'where', 'near')) {
      const towns = [...new Set(db.providers.map(p => p.town))]
      const town = towns.find(x => t.includes(x.toLowerCase()))
      const list = db.providers.filter(p => p.status === 'Active' && (!town || p.town === town))
      return { text: (town ? `Approved providers in ${town}:\n` : 'Approved hospitals and clinics:\n') + list.map(p => `🏥 ${p.name} (${p.town})`).join('\n') + (town ? '' : '\n\nTell me your town to narrow it down.'), quick: town ? QUICK : towns }
    }
    const towns = db.providers.map(p => p.town.toLowerCase())
    if (towns.includes(t)) return reply('clinic in ' + t)
    if (has(t, 'limit', 'rule', 'cover', 'who can', 'dependant rule', 'eligib') && !has(t, 'balance', 'my family')) {
      return { text: 'Scheme rules (demo):\n' + Object.entries(CATEGORIES).map(([k, c]) => `• ${k}: ${mwk(c.annualLimit)} per family per year, up to ${c.maxDependants} dependants`).join('\n') + '\n• Dependants: spouse and children under 21.\n• Changes to dependants are made through HR.', quick: QUICK }
    }

    const m = who()
    if (has(t, 'announce', 'news', 'notice', 'circular')) {
      const as = announcementsFor({ role: 'employee', memberId: m?.id }).slice(0, 4)
      return { text: 'Latest announcements:\n' + as.map(a => `${a.pinned ? '📌' : '•'} *${a.title}* (${a.category})\n${a.body}`).join('\n\n'), quick: QUICK }
    }
    if (has(t, 'alert', 'notification', 'update', 'anything new')) {
      if (!m) return needId()
      const me = { role: 'employee', memberId: m.id, id: 'chat' }
      const ns = notificationsFor(me).filter(n => !isRead(me, n)).slice(0, 5)
      markRead(me, ns)
      if (!ns.length) return { text: 'You have no new alerts. I will message you here when a bill for your family is submitted, approved, rejected or paid.', quick: QUICK }
      return { text: 'Your new alerts:\n' + ns.map(n => `🔔 *${n.title}*\n${n.body}`).join('\n\n'), quick: QUICK }
    }
    if (has(t, 'balance', 'remaining', 'left', 'how much', 'used')) {
      if (!m) return needId()
      const u = usage(m.id)
      return { text: `Your family cover for ${new Date().getFullYear()}:\n• Limit: ${mwk(u.limit)}\n• Used: ${mwk(u.used)}\n• Waiting approval: ${mwk(u.pending)}\n• *Balance: ${mwk(u.balance)}*`, quick: QUICK }
    }
    if (has(t, 'bill', 'claim', 'status', 'paid', 'payment')) {
      if (!m) return needId()
      const cs = db.claims.filter(c => c.memberId === m.id).sort((a, b) => b.submitted.localeCompare(a.submitted)).slice(0, 5)
      if (!cs.length) return { text: 'You have no medical bills yet.', quick: QUICK }
      return { text: 'Your latest bills:\n' + cs.map(c => `• ${c.id} – ${provider(c.providerId).name}, ${mwk(c.amount)}: ${STATUS[c.status]}`).join('\n') + '\n\nSend a bill number for details.', quick: cs.slice(0, 3).map(c => c.id) }
    }
    if (has(t, 'family', 'dependant', 'dependent', 'wife', 'husband', 'child', 'spouse', 'beneficiar')) {
      if (!m) return needId()
      return { text: 'Covered family members:\n' + [m, ...m.dependants].map(p => `• ${p.name} – ${p.id} (${p.relationship || 'you'})${p.status !== 'Active' ? ' – ' + p.status : ''}`).join('\n') + '\n\nTo add or remove a dependant, contact HR with the birth or marriage certificate.', quick: QUICK }
    }
    if (has(t, 'card', 'qr', 'lost')) {
      return { text: 'Your digital card with QR code is on the Home tab of the Sunbird Medical mobile app. If you lost a printed card, ask your hotel HR focal person for a replacement; the old card stops working once it is reissued.', quick: QUICK }
    }
    if (/\b(thanks?|thank you|zikomo|ok|bye)\b/.test(t)) return { text: 'You are welcome. Stay well! 🌞', quick: QUICK }
    if (/\b(human|agent|hr|talk to|complain)/.test(t)) return { text: 'I have passed your request to the HR medical desk. Someone will call you on your registered number within one working day. (Demo: no message is sent.)', quick: QUICK }
    return { text: 'Sorry, I did not get that. You can ask about your balance, your bills, your family, clinics near you or how to claim.', quick: m ? QUICK : [] }
  }

  return { reply, ctx, QUICK }
}
