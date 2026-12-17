<script setup>
import { ref, nextTick, onMounted } from 'vue'
import { createBot } from './bot.js'
const p = defineProps({ memberId: String, compact: Boolean })
const bot = createBot(p.memberId || null)
const msgs = ref([]), text = ref(''), typing = ref(false), quick = ref([])
const box = ref(null)
const time = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
async function scroll() { await nextTick(); if (box.value) box.value.scrollTop = box.value.scrollHeight }
function botSay(r) {
  typing.value = true; scroll()
  setTimeout(() => { typing.value = false; msgs.value.push({ from: 'bot', text: r.text, at: time() }); quick.value = r.quick || []; scroll() }, 450)
}
function send(t = text.value) {
  t = t.trim(); if (!t) return
  msgs.value.push({ from: 'me', text: t, at: time() }); text.value = ''
  botSay(bot.reply(t))
}
const fmt = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\*([^*\s\d][^*\n]*?)\*/g, '<b>$1</b>').replace(/\n/g, '<br>')
onMounted(() => botSay(bot.reply('hello')))
</script>

<template>
  <div class="chat" :class="{ compact }">
    <div class="chat-head"><span class="logo sm">✚</span><div><b>Sunbird Medical Assistant</b><small>{{ typing ? 'typing…' : 'online' }}</small></div></div>
    <div class="chat-body" ref="box">
      <div v-for="(m, i) in msgs" :key="i" class="msg" :class="m.from"><span v-html="fmt(m.text)"></span><small>{{ m.at }}</small></div>
      <div v-if="typing" class="msg bot typing"><span>●●●</span></div>
    </div>
    <div class="quick" v-if="quick.length"><button v-for="q in quick" :key="q" class="ghost sm" @click="send(q)">{{ q }}</button></div>
    <form class="chat-in" @submit.prevent="send()"><input v-model="text" placeholder="Type a message" /><button>➤</button></form>
  </div>
</template>
