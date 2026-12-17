<script setup>
import { ref, watchEffect } from 'vue'
import QRCode from 'qrcode'
const p = defineProps({ member: Object, person: Object })
const qr = ref('')
watchEffect(async () => { qr.value = await QRCode.toDataURL(p.person.id, { margin: 1, width: 180, color: { dark: '#1d3557' } }) })
</script>
<template>
  <div class="mcard">
    <div class="mc-top"><span class="logo sm">✚</span><b>SUNBIRD TOURISM PLC</b><small>Staff Medical Scheme</small></div>
    <div class="mc-body">
      <div>
        <small>Name</small><b>{{ person.name }}</b>
        <small>Member ID</small><b class="mono">{{ person.id }}</b>
        <small>{{ person.relationship ? 'Dependant of' : 'Workplace' }}</small>
        <b>{{ person.relationship ? member.name + ' (' + person.relationship + ')' : member.hotel }}</b>
        <small>Status</small><b :class="person.status === 'Active' ? 'ok' : 'bad'">{{ person.status }}</b>
      </div>
      <img :src="qr" alt="QR code" />
    </div>
    <div class="mc-foot">Present this card at the hospital or clinic. Scan or enter the ID to verify.</div>
  </div>
</template>
