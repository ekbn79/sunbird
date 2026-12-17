<script setup>
// USSD channel simulator. In production this state machine sits behind an
// Airtel Malawi / TNM USSD gateway callback (POST sessionId, phoneNumber, text)
// and returns "CON …" to continue or "END …" to close the session.
import { ref, nextTick } from 'vue'
import { db, findPerson, usage, mwk, provider, verify, STATUS, log, announcementsFor, notificationsFor, isRead, markRead } from '../store.js'

const CODE = '*384*77#'
const PIN = '1234'
const screen = ref(''), input = ref(''), active = ref(false), ended = ref(false), dialed = ref('')
const st = { step: 'idle', who: null, back: null }
const inp = ref(null)

function con(t) { screen.value = t; ended.value = false; input.value = ''; nextTick(() => inp.value?.focus()) }
function end(t) { screen.value = t; ended.value = true; active.value = false; st.step = 'idle' }

const MAIN = 'Sunbird Staff Medical\n1. Check balance\n2. My family\n3. Status of my bills\n4. Find a hospital/clinic\n5. Verify a patient (hospitals)\n6. Announcements\n7. My alerts\n0. Exit'

function dial() {
  if (dialed.value.replace(/\s/g, '') !== CODE) { end(`Unknown USSD code. Dial ${CODE}`); return }
  active.value = true
  st.step = 'id'
  log('USSD session started')
  con('Welcome to Sunbird Staff Medical.\nEnter your Member ID\n(e.g. SBT-0002):')
}

function send() {
  const v = input.value.trim()
  const s = st.step
  if (s === 'id') {
    const hit = findPerson(v.toUpperCase().startsWith('SBT') ? v : 'SBT-' + v.padStart(4, '0'))
    if (!hit) return end('Member ID not found. Please contact HR.')
    st.who = hit; st.step = 'pin'
    return con(`Hello ${hit.person.name.split(' ')[0]}.\nEnter your 4-digit PIN:\n(demo PIN: 1234)`)
  }
  if (s === 'pin') {
    if (v !== PIN) return end('Wrong PIN. Session ended.')
    st.step = 'main'; return con(MAIN)
  }
  const m = st.who?.member
  if (s === 'main') {
    if (v === '1') {
      const u = usage(m.id)
      return end(`Family medical cover ${new Date().getFullYear()}\nLimit: ${mwk(u.limit)}\nUsed: ${mwk(u.used)}\nPending: ${mwk(u.pending)}\nBalance: ${mwk(u.balance)}`)
    }
    if (v === '2') {
      const fam = [m, ...m.dependants].map(p => `${p.id.replace('SBT-', '')} ${p.name}${p.status !== 'Active' ? ' (' + p.status + ')' : ''}`)
      return end(`Covered family members:\n${fam.join('\n')}`)
    }
    if (v === '3') {
      const cs = db.claims.filter(c => c.memberId === m.id).sort((a, b) => b.submitted.localeCompare(a.submitted)).slice(0, 4)
      if (!cs.length) return end('You have no medical bills yet.')
      return end('Latest bills:\n' + cs.map(c => `${c.id.slice(-4)} ${mwk(c.amount)} ${STATUS[c.status].split(' –')[0]}`).join('\n'))
    }
    if (v === '4') {
      st.step = 'town'
      const towns = [...new Set(db.providers.filter(p => p.status === 'Active').map(p => p.town))]
      st.towns = towns
      return con('Choose town:\n' + towns.map((t, i) => `${i + 1}. ${t}`).join('\n'))
    }
    if (v === '5') { st.step = 'verify'; return con('Enter patient Member ID\nto verify (e.g. SBT-0002-02):') }
    if (v === '6') {
      st.anns = announcementsFor({ role: 'employee', memberId: m.id }).slice(0, 4)
      st.step = 'ann'
      return con('Announcements:\n' + st.anns.map((a, i) => `${i + 1}. ${a.title.slice(0, 32)}`).join('\n') + '\nReply with a number to read')
    }
    if (v === '7') {
      const me = { role: 'employee', memberId: m.id, id: 'ussd' }
      const ns = notificationsFor(me).filter(n => !isRead(me, n)).slice(0, 3)
      markRead(me, ns)
      if (!ns.length) return end('You have no new alerts.')
      return end('New alerts:\n' + ns.map(n => '- ' + n.title).join('\n'))
    }
    if (v === '0') return end('Thank you for using Sunbird Staff Medical.')
    return con('Invalid choice.\n' + MAIN)
  }
  if (s === 'town') {
    const t = st.towns[Number(v) - 1]
    if (!t) return end('Invalid choice.')
    return end(`Approved providers in ${t}:\n` + db.providers.filter(p => p.town === t && p.status === 'Active').map(p => `- ${p.name}`).join('\n'))
  }
  if (s === 'ann') {
    const a = st.anns[Number(v) - 1]
    if (!a) return end('Invalid choice.')
    return end(`${a.category.toUpperCase()}\n${a.title}\n${a.body.slice(0, 120)}${a.body.length > 120 ? '…' : ''}`)
  }
  if (s === 'verify') {
    const r = verify(v, 'P1')
    if (!r.person) return end('Member ID not found.')
    return end(r.ok ? `ELIGIBLE\n${r.person.name}\n(${r.relationship})\nRef: ${r.ref}\nQuote this ref on the bill.` : `NOT ELIGIBLE\n${r.person.name}\n${r.reasons.join('\n')}`)
  }
}
function cancel() { end('Session cancelled.') }
function key(k) { if (active.value) input.value += k; else dialed.value += k }
</script>

<template>
  <div class="chan-page">
    <div class="chan-info">
      <h1>USSD channel</h1>
      <p>Staff without smartphones or data bundles can dial <b class="mono">{{ CODE }}</b> on any phone, on Airtel or TNM, to check their balance, see their covered family, follow their bills, find an approved clinic, read announcements and get their alerts. Hospitals can also verify a patient by USSD when their internet is down.</p>
      <h3>Try it</h3>
      <ol>
        <li>Dial <b class="mono">{{ CODE }}</b> and press call.</li>
        <li>Enter Member ID <b class="mono">SBT-0002</b> (or just <b class="mono">2</b>).</li>
        <li>Enter PIN <b class="mono">1234</b>, then choose from the menu.</li>
      </ol>
      <p class="muted tiny">In production the menu runs behind a USSD gateway (Africa's Talking or a direct Airtel/TNM short-code), with each member's own PIN. The short code shown is a placeholder.</p>
      <router-link to="/login">← Back to the web system</router-link>
    </div>
    <div class="phone basic">
      <div class="earpiece"></div>
      <div class="lcd">
        <template v-if="!active">
          <pre v-if="screen" class="ussd-msg">{{ screen }}</pre>
          <div v-else class="idle">Airtel MW<br><small>{{ new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</small></div>
          <input v-model="dialed" class="dial mono" placeholder="Dial…" @keyup.enter="dial" />
        </template>
        <template v-else>
          <pre class="ussd-msg">{{ screen }}</pre>
          <input ref="inp" v-model="input" class="reply" @keyup.enter="send" placeholder="Reply" />
          <div class="ussd-btns"><button class="ghost sm" @click="cancel">Cancel</button><button class="sm" @click="send">Send</button></div>
        </template>
      </div>
      <div class="keypad">
        <button v-for="k in ['1','2','3','4','5','6','7','8','9','*','0','#']" :key="k" @click="key(k)">{{ k }}</button>
        <button class="call" @click="active ? send() : dial()">📞</button>
        <button class="hang" @click="active ? cancel() : (dialed = '', screen = '')">✕</button>
        <button @click="active ? input = input.slice(0, -1) : dialed = dialed.slice(0, -1)">⌫</button>
      </div>
    </div>
  </div>
</template>
