<script setup>
import { STATUS } from '../store.js'
defineProps({ status: String })
</script>
<template><span class="pill" :class="status">{{ STATUS[status] }}</span></template>
