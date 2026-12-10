<script setup lang="ts">
// fallow-ignore-file unused-file
// DISALLOWED: context -> app, an aliased import of a .ts file written inside a .vue file
import { main } from '@/app/main.ts';

const label = main();
</script>

<template>
  <p>{{ label }}</p>
</template>
