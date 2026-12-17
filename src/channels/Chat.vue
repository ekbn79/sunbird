<script setup>
import ChatBot from './ChatBot.vue'
</script>
<template>
  <div class="chan-page">
    <div class="chan-info">
      <h1>Chatbot (WhatsApp and web)</h1>
      <p>A self-service assistant for employees, available 24/7 on WhatsApp and inside the mobile app. It answers the questions that today go to HR by phone: <i>How much cover do I have left? Has my bill been paid? Which clinics can I use in Mangochi?</i></p>
      <h3>Try asking</h3>
      <ul><li>“SBT-0002” (to identify yourself)</li><li>“What is my balance?”</li><li>“Status of my bills”</li><li>“Clinic in Lilongwe”</li><li>“Is SBT-0002-03 covered?”</li><li>“How do I claim?”</li></ul>
      <p class="muted tiny">The demo uses rule-based intents and runs entirely in the browser. In production it connects to the WhatsApp Business API, confirms identity with a one-time code to the employee's registered number, and can hand over to the HR medical desk.</p>
      <router-link to="/login">← Back to the web system</router-link>
    </div>
    <div class="phone smart"><ChatBot /></div>
  </div>
</template>
