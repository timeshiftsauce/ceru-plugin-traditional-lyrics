<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Switch, Tooltip } from 'tdesign-vue-next'
import { useAction, useViewState } from '@shiqianjiang/ceru-plugin-sdk/vue'

type TraditionalVariant = 'tw' | 'hk' | 't'

type ToggleState = {
  enabled: boolean
  permissionGranted: boolean
  effectiveEnabled: boolean
  variant: TraditionalVariant
  convertTranslation: boolean
  showInPlayerBar: boolean
}

const VARIANTS: Array<{ value: TraditionalVariant; label: string }> = [
  { value: 'tw', label: '台湾正体' },
  { value: 'hk', label: '香港繁体' },
  { value: 't', label: '标准繁体' },
]

const props = defineProps<{
  slot?: string
  placement?: 'bar' | 'personalization'
}>()

const state = useViewState<ToggleState>()
const toggle = useAction('toggle')
const updateSettings = useAction('updateSettings')
const getState = useAction('getState')

onMounted(() => {
  void getState({ supportsPlacement: props.placement !== undefined }).catch(() => {})
})

const active = computed(() => state.value?.effectiveEnabled ?? false)
const granted = computed(() => state.value?.permissionGranted ?? true)
const variant = computed<TraditionalVariant>(() => state.value?.variant ?? 'tw')
const showInPlayerBar = computed(() => state.value?.showInPlayerBar === true)
const inPersonalization = computed(() => props.placement === 'personalization')
const showBarButton = computed(() =>
  props.placement === undefined
    ? true
    : props.placement === 'bar' && state.value?.showInPlayerBar === true,
)

const onSelectVariant = (next: TraditionalVariant) => {
  if (!active.value || next === variant.value) return
  void updateSettings({ variant: next })
}

const onTogglePlayerBar = (value: unknown) => {
  void updateSettings({ showInPlayerBar: Boolean(value) })
}

const variantLabel = computed(() => {
  if (variant.value === 'hk') return '香港繁体'
  if (variant.value === 't') return '标准繁体'
  return '台湾正体'
})

const tooltipText = computed(() => {
  if (!granted.value) return '繁体歌词（点击授权并开启）'
  return active.value ? `繁体歌词已开启（${variantLabel.value}）` : '开启繁体歌词'
})
</script>

<template>
  <div v-if="inPersonalization" class="personalization-group">
    <div class="personalization-row">
      <span>简体歌词转繁体</span>
      <Switch aria-label="简体歌词转繁体" :value="active" @change="toggle()" />
    </div>

    <div v-if="active" class="personalization-variants" role="radiogroup" aria-label="繁体字形标准">
      <button
        v-for="item in VARIANTS"
        :key="item.value"
        type="button"
        role="radio"
        class="variant-option"
        :class="{ active: variant === item.value }"
        :aria-checked="variant === item.value"
        @click="onSelectVariant(item.value)"
      >
        {{ item.label }}
      </button>
    </div>

    <div class="personalization-row">
      <span>底栏外显「繁」快捷控制</span>
      <Switch
        aria-label="底栏外显「繁」快捷控制"
        :value="showInPlayerBar"
        @change="onTogglePlayerBar"
      />
    </div>
  </div>

  <div v-else-if="showBarButton" class="trad-wrap">
    <Tooltip :content="tooltipText" placement="top">
      <button
        type="button"
        class="trad-btn"
        :class="{ active, ungranted: !granted }"
        :aria-pressed="active"
        :aria-label="tooltipText"
        @click.stop="toggle()"
      >
        <span class="trad-glyph">繁</span>
        <span v-if="active" class="trad-dot" aria-hidden="true" />
      </button>
    </Tooltip>
  </div>
</template>

<style scoped>
.personalization-group {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
  color: inherit;
}

.personalization-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 32px;
  font-size: 13px;
  line-height: 1.5;
  color: inherit;
}

.personalization-variants {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 3px;
  padding: 3px;
  margin: 2px 0 4px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.14);
}

.variant-option {
  appearance: none;
  border: 0;
  border-radius: 5px;
  min-height: 28px;
  padding: 4px 6px;
  font: inherit;
  font-size: 12px;
  line-height: 16px;
  color: rgba(255, 255, 255, 0.65);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.18s ease, color 0.18s ease;
}

.variant-option:hover:not(.active) {
  background: rgba(255, 255, 255, 0.09);
  color: rgba(255, 255, 255, 0.85);
}

.variant-option.active {
  background: rgba(255, 255, 255, 0.2);
  color: rgba(255, 255, 255, 0.96);
  font-weight: 500;
}

.trad-wrap {
  display: flex;
  align-items: center;
  justify-content: center;
}

.trad-btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: inherit;
  opacity: 0.78;
  cursor: pointer;
  transition: opacity 0.18s ease, background-color 0.18s ease, transform 0.15s ease;
}

.trad-btn:hover {
  opacity: 1;
  background: color-mix(in srgb, currentColor 12%, transparent);
}

.trad-btn:active {
  transform: scale(0.92);
}

.trad-btn.active {
  opacity: 1;
}

.trad-glyph {
  font-size: 14px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0;
}

.trad-dot {
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 0 1.5px rgba(0, 0, 0, 0.32);
}
</style>
