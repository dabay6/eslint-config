<script setup lang="ts">
import { describeLabel } from "./describe-label.ts"
import type { AppLabelProps } from './types/app-label.type.ts'
const props = defineProps<AppLabelProps>()
const text = `${describeLabel(props.label)} and some more words, so that the line runs long enough for Biome to wrap it`
</script>

<template>
  <p>{{ text }}</p>
</template>
