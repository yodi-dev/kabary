<script setup lang="ts">
withDefaults(
  defineProps<{
    size?: number | string
  }>(),
  {
    size: 36
  }
)
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <rect x="3" y="6" width="26" height="20" rx="3" fill="#0F4C5C" />
    <path
      d="M3 9L16 18L29 9"
      stroke="#F7F5F0"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
    <circle cx="27" cy="24" r="6.5" fill="#B45309" stroke="#F7F5F0" stroke-width="2" />
    <path
      d="M24.5 24L26.2 25.7L29.7 22.2"
      stroke="#FFFFFF"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>
