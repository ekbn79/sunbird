<script setup>
import { reactive, ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { session, submitClaim, findPerson, provider, today } from '../store.js'
const route = useRoute(), router = useRouter()
const services = ['Consultation', 'Laboratory tests', 'Pharmacy / medication', 'Admission (inpatient)', 'Dental', 'Optical', 'Maternity', 'X-ray / imaging', 'Surgery']
const f = reactive({ patientId: route.query.id || '', verificationRef: route.query.ref || '', invoiceNo: '', serviceDate: today(), service: services[0], diagnosis: '', amount: null, notes: '', documents: [] })
const err = ref('')
const who = computed(() => findPerson(f.patientId))
function files(e) { f.documents = [...e.target.files].map(x => x.name) }
function submit() {
  err.value = ''
  try {
    if (!who.value) throw new Error('Enter a valid member ID')
    if (!f.invoiceNo || !f.amount || f.amount <= 0) throw new Error('Invoice number and amount are required')
    const id = submitClaim({ ...f, amount: Number(f.amount), providerId: session.user.providerId })
    router.push('/claims/' + id)
  } catch (e) { err.value = e.message }
}
</script>

<template>
  <h1>Submit a medical bill</h1>
  <p class="muted">{{ provider(session.user.providerId).name }}. Bills go straight to Sunbird's HR / Medical Officer for review. You can follow the status under Medical Bills.</p>
  <div class="card form">
    <div class="fgrid">
      <label>Member ID of patient<input v-model="f.patientId" class="mono" placeholder="SBT-0002-02" />
        <small v-if="who" class="ok">{{ who.person.name }} ({{ who.relationship }})</small><small v-else-if="f.patientId" class="bad">Unknown ID</small></label>
      <label>Verification reference<input v-model="f.verificationRef" class="mono" placeholder="VR-20000" /><small class="muted">From the patient identification check</small></label>
      <label>Invoice number<input v-model="f.invoiceNo" /></label>
      <label>Date of service<input type="date" v-model="f.serviceDate" /></label>
      <label>Service<select v-model="f.service"><option v-for="s in services">{{ s }}</option></select></label>
      <label>Diagnosis<input v-model="f.diagnosis" /></label>
      <label>Amount (MWK)<input type="number" v-model="f.amount" min="0" /></label>
      <label>Supporting documents<input type="file" multiple @change="files" /><small class="muted">Invoice, prescription, referral (names only in the demo)</small></label>
    </div>
    <label>Notes<textarea v-model="f.notes" rows="2"></textarea></label>
    <p v-if="err" class="error">{{ err }}</p>
    <button @click="submit">Submit bill</button>
  </div>
</template>
