<script setup>
import { computed } from 'vue'
import { mwk } from '../store.js'
const p = defineProps({ items: Array, money: Boolean })
const max = computed(() => Math.max(1, ...p.items.map(i => i.value)))
</script>
<template>
  <div class="bars">
    <div v-for="i in items" :key="i.label" class="bar">
      <span class="lbl">{{ i.label }}</span>
      <span class="track"><span :style="{ width: (i.value / max * 100) + '%' }"></span></span>
      <span class="val">{{ money ? mwk(i.value) : i.value }}</span>
    </div>
    <p v-if="!items.length" class="muted">No data yet.</p>
  </div>
</template>
