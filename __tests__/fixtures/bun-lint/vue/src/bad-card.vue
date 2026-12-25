<script setup lang="ts">
import missing from './missing';
import { load } from "./load";

const props = defineProps<{ items: { id: number, name: string }[] }>()
let count = props.items.length
const q = new Array(2);

load()
// eslint-disable-next-line no-debugger -- the comment hides this finding
debugger;
</script>

<template>
  <div>
    <p v-for="item in props.items" v-if="item">{{item.name}}</p><img src="a.png" class="b" id="c">
    <a v-bind:href="missing" @click='count++'>{{ q }}</a>
  </div>
</template>
