<script setup>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { db, session, findPerson, provider, mwk, usage, approve, reject, visibleClaims } from '../store.js'
import StatusPill from '../components/StatusPill.vue'
const route = useRoute()
const c = computed(() => visibleClaims.value.find(x => x.id === route.params.id))
const who = computed(() => c.value && findPerson(c.value.patientId))
const u = computed(() => c.value && usage(c.value.memberId))
const role = session.user.role
const canAct = computed(() => c.value && ((role === 'hr' && c.value.status === 'pending_hr') || (role === 'accounts' && c.value.status === 'pending_accounts')))
const note = ref(''), reason = ref(''), showReject = ref(false)
const REASONS = ['Patient not eligible on date of service', 'Service not covered by the scheme', 'Duplicate bill', 'Amount above agreed tariff', 'Missing or unclear supporting documents', 'Annual limit exceeded']
function doApprove() { approve(c.value, note.value); note.value = '' }
function doReject() { if (!reason.value) return alert('Choose or type a reason'); reject(c.value, reason.value); showReject.value = false }
const steps = ['Submitted', 'HR / Medical', 'Accounts', 'Payment batch', 'Paid']
const stepIdx = computed(() => ({ pending_hr: 1, pending_accounts: 2, approved: 3, scheduled: 4, paid: 5, rejected: -1 })[c.value.status])
</script>

<template>
  <div v-if="!c"><h1>Bill not found</h1></div>
  <template v-else>
    <div class="head"><h1>{{ c.id }} <StatusPill :status="c.status" /></h1><router-link to="/claims">← All bills</router-link></div>
    <div class="steps" v-if="stepIdx > 0"><span v-for="(s, i) in steps" :key="s" :class="{ done: i < stepIdx, now: i === stepIdx }">{{ s }}</span></div>
    <div v-else class="banner bad">Rejected: {{ c.rejectionReason }}</div>

    <div v-if="c.flags.length" class="banner warn"><b>⚑ Needs attention</b><ul><li v-for="f in c.flags">{{ f }}</li></ul></div>

    <div class="grid2">
      <div class="card">
        <h3>Bill</h3>
        <dl>
          <dt>Provider</dt><dd>{{ provider(c.providerId).name }}</dd><dt>Invoice no.</dt><dd>{{ c.invoiceNo }}</dd>
          <dt>Date of service</dt><dd>{{ c.serviceDate }}</dd><dt>Service</dt><dd>{{ c.service }}</dd>
          <dt>Diagnosis</dt><dd>{{ c.diagnosis || '–' }}</dd><dt>Amount</dt><dd><b>{{ mwk(c.amount) }}</b></dd>
          <dt>Verification ref.</dt><dd class="mono">{{ c.verificationRef || '–' }}</dd>
          <dt>Documents</dt><dd><span v-for="d in c.documents" class="doc">📎 {{ d }}</span><span v-if="!c.documents?.length">–</span></dd>
          <dt v-if="c.notes">Notes</dt><dd v-if="c.notes">{{ c.notes }}</dd>
          <dt v-if="c.paymentRef">Payment ref.</dt><dd v-if="c.paymentRef" class="mono">{{ c.paymentRef }} ({{ c.batchId }})</dd>
        </dl>
      </div>
      <div class="card">
        <h3>Patient</h3>
        <dl v-if="who">
          <dt>Name</dt><dd>{{ who.person.name }} <span class="mono muted">{{ who.person.id }}</span></dd>
          <dt>Relationship</dt><dd>{{ who.relationship }}</dd>
          <dt>Employee</dt><dd><router-link v-if="role !== 'provider'" :to="'/members/' + who.member.id">{{ who.member.name }}</router-link><span v-else>{{ who.member.name }}</span></dd>
          <dt>Hotel / dept.</dt><dd>{{ who.member.hotel }} · {{ who.member.department }}</dd>
          <template v-if="role !== 'provider'"><dt>Family balance</dt><dd>{{ mwk(u.balance) }} of {{ mwk(u.limit) }}</dd></template>
        </dl>
      </div>
    </div>

    <div v-if="canAct" class="card action">
      <h3>{{ role === 'hr' ? 'Medical review (level 1)' : 'Accounts review (level 2)' }}</h3>
      <input v-model="note" placeholder="Optional comment" />
      <div class="btns">
        <button class="okbtn" @click="doApprove">Approve{{ role === 'hr' ? ' and send to Accounts' : ' for payment' }}</button>
        <button class="badbtn" @click="showReject = !showReject">Reject…</button>
      </div>
      <div v-if="showReject" class="reject">
        <select v-model="reason"><option value="">Choose a reason</option><option v-for="r in REASONS">{{ r }}</option></select>
        <input v-model="reason" placeholder="…or type a reason" />
        <button class="badbtn" @click="doReject">Confirm rejection</button>
      </div>
    </div>

    <div class="card">
      <h3>History and audit trail</h3>
      <ol class="timeline"><li v-for="(h, i) in c.history" :key="i"><small>{{ h.at }}</small> <b>{{ h.action }}</b> <span class="muted">by {{ h.by }}</span></li></ol>
    </div>
  </template>
</template>
