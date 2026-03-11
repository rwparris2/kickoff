<script setup lang="ts">
</script>

<template>
  <div class="scope-targets">
    <div class="scope-targets-label">SCOPE TARGETS — YOU'LL USE THESE NEXT</div>
    <div class="scope-targets-grid">
      <div v-for="n in 10" :key="n" class="scope-target-box">
        {{ n }}
      </div>
    </div>
    <div class="scope-targets-hint">
      Finish dumping first. Then drag tasks into these boxes to group them.
    </div>
  </div>
</template>

<style scoped>
.scope-targets {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 16px;
}
.scope-targets-label {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: var(--text-placeholder);
  margin-bottom: 12px;
}
.scope-targets-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.scope-target-box {
  width: 56px;
  height: 56px;
  border: 1.5px dashed var(--border);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: var(--border-input);
  opacity: 0.5;
}
.scope-targets-hint {
  font-size: 11px;
  font-style: italic;
  color: var(--text-placeholder);
  margin-top: 16px;
}
</style>
