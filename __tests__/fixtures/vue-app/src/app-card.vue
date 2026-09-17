<script setup lang="ts">
import type { AppCardProps } from './app-card.type.ts';

defineProps<AppCardProps>();
</script>

<template>
  <p>{{ label }}</p>
</template>
