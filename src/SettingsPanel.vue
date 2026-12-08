<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Switch } from 'tdesign-vue-next'
import { useAction, useViewState } from '@shiqianjiang/ceru-plugin-sdk/vue'

type TraditionalVariant = 'tw' | 'hk' | 't'

type SettingsState = {
  enabled: boolean
  permissionGranted: boolean
  supportsPlacement: boolean
  effectiveEnabled: boolean
  variant: TraditionalVariant
  convertTranslation: boolean
  showInPlayerBar: boolean
  previewSource: string
  previewText: string
}

const VARIANTS: Array<{ value: TraditionalVariant; label: string; tag: string }> = [
  { value: 'tw', label: '台湾正体', tag: 's2tw' },
  { value: 'hk', label: '香港繁体', tag: 's2hk' },
  { value: 't', label: '标准繁体', tag: 's2t' },
]

const state = useViewState<SettingsState>()
const updateSettings = useAction('updateSettings')
const requestPermission = useAction('requestPermission')
const getState = useAction('getState')

onMounted(() => {
  void getState().catch(() => {})
})

const enabled = computed(() => state.value?.enabled ?? true)
const permissionGranted = computed(() => state.value?.permissionGranted ?? true)
const variant = computed<TraditionalVariant>(() => state.value?.variant ?? 'tw')
const convertTranslation = computed(() => state.value?.convertTranslation ?? true)
const hostSupportsPersonalization = computed(() => state.value?.supportsPlacement === true)
const showInPlayerBarChecked = computed(() => state.value?.showInPlayerBar === true)
const previewSource = computed(
  () => state.value?.previewSource ?? '头发凌乱的夜晚，回忆像白云一样飘过',
)
const previewText = computed(
  () => state.value?.previewText ?? '頭髮凌亂的夜晚，回憶像白雲一樣飄過',
)
const activeTag = computed(
  () => VARIANTS.find((item) => item.value === variant.value)?.tag ?? 's2tw',
)

const onToggleEnabled = (value: unknown) => {
  void updateSettings({ enabled: Boolean(value) })
}

const onChangeVariant = (value: TraditionalVariant) => {
  if (!enabled.value || value === variant.value) return
  void updateSettings({ variant: value })
}

const onToggleTranslation = (value: unknown) => {
  void updateSettings({ convertTranslation: Boolean(value) })
}

const onTogglePlayerBar = (value: unknown) => {
  void updateSettings({ showInPlayerBar: Boolean(value) })
}
</script>

<template>
  <div class="traditional-settings-host">
    <div class="traditional-settings">
    <section v-if="!permissionGranted" class="permission-banner">
      <div class="permission-copy">
        <div class="permission-title">尚未授予「处理歌词」权限</div>
        <div class="permission-desc">授权后才能将播放与下载的简体歌词实时转换为繁体。</div>
      </div>
      <button type="button" class="grant-btn" @click="requestPermission()">立即授权</button>
    </section>

    <section class="panel-card">
      <div class="row">
        <div class="row-copy">
          <div class="row-title">简体歌词转繁体</div>
          <div class="row-desc">同步作用于全屏歌词、桌面歌词、菜单栏与下载歌词</div>
        </div>
        <Switch :value="enabled" @change="onToggleEnabled" />
      </div>

      <div class="divider" />

      <div class="row row--vertical" :class="{ disabled: !enabled }">
        <div class="row-head">
          <div class="row-title">字形标准</div>
          <span class="badge">OpenCC {{ activeTag }}</span>
        </div>
        <div class="segmented" role="radiogroup" aria-label="繁体字形标准">
          <button
            v-for="item in VARIANTS"
            :key="item.value"
            type="button"
            role="radio"
            class="seg-btn"
            :class="{ active: variant === item.value }"
            :aria-checked="variant === item.value"
            :disabled="!enabled"
            @click="onChangeVariant(item.value)"
          >
            {{ item.label }}
          </button>
        </div>
      </div>

      <div class="divider" />

      <div class="row" :class="{ disabled: !enabled }">
        <div class="row-copy">
          <div class="row-title">同时转换翻译歌词</div>
          <div class="row-desc">罗马音始终保持原样，不参与转换</div>
        </div>
        <Switch :value="convertTranslation" :disabled="!enabled" @change="onToggleTranslation" />
      </div>

      <template v-if="hostSupportsPersonalization">
        <div class="divider" />

        <div class="row">
          <div class="row-copy">
            <div class="row-title">在底部控制栏显示快捷按钮</div>
            <div class="row-desc">全屏「个性化 → 播放与歌词」已内置开关，开启后同时在底栏显示「繁」快捷按钮</div>
          </div>
          <Switch :value="showInPlayerBarChecked" @change="onTogglePlayerBar" />
        </div>
      </template>
    </section>

    <section class="preview-card">
      <div class="preview-head">
        <span>实时预览</span>
        <span class="preview-pill" :class="{ off: !enabled }">
          {{ enabled ? activeTag : '已关闭' }}
        </span>
      </div>
      <div class="preview-origin">{{ previewSource }}</div>
      <div class="preview-result" :class="{ muted: !enabled }">{{ previewText }}</div>
    </section>

    <p class="footnote">
      按整行词库转换并回填逐字时间轴，不改动原始缓存，关闭后可立即还原简体原文。
    </p>
    </div>
  </div>
</template>

<style scoped>
.traditional-settings-host {
  container-type: inline-size;
  width: 100%;
}

.traditional-settings {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  padding: 4px 0 24px;
  color: var(--td-text-color-primary, inherit);
}

@container (max-width: 520px) {
  .traditional-settings {
    gap: 12px;
    padding: 12px 16px 20px;
  }
}

.panel-card,
.preview-card,
.permission-banner {
  border-radius: 12px;
  background: var(--td-bg-color-container, rgba(128, 128, 128, 0.08));
  border: 1px solid var(--td-component-stroke, rgba(128, 128, 128, 0.14));
}

.permission-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-color: rgba(230, 162, 60, 0.4);
  background: rgba(230, 162, 60, 0.1);
}

.permission-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.permission-title {
  font-size: 13px;
  font-weight: 600;
}

.permission-desc {
  font-size: 12px;
  opacity: 0.8;
}

.grant-btn {
  flex: none;
  border: 0;
  border-radius: 8px;
  padding: 6px 12px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  color: #fff;
  background: var(--td-brand-color, #1677ff);
  cursor: pointer;
}

.grant-btn:hover {
  opacity: 0.9;
}

.panel-card {
  padding: 4px 16px;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 13px 0;
  transition: opacity 0.18s ease;
}

.row.disabled {
  opacity: 0.48;
}

.row--vertical {
  flex-direction: column;
  align-items: stretch;
  gap: 10px;
}

.row-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.row-copy {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.row-title {
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.4;
}

.row-desc {
  font-size: 12px;
  color: var(--td-text-color-secondary, rgba(160, 160, 160, 0.85));
  line-height: 1.45;
}

.divider {
  height: 1px;
  background: var(--td-component-stroke, rgba(128, 128, 128, 0.12));
}

.badge {
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  padding: 2px 7px;
  border-radius: 999px;
  color: var(--td-text-color-secondary, rgba(180, 180, 180, 0.9));
  background: rgba(128, 128, 128, 0.14);
}

.segmented {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 3px;
  border-radius: 9px;
  background: rgba(128, 128, 128, 0.12);
}

.seg-btn {
  appearance: none;
  border: 0;
  border-radius: 7px;
  padding: 6px 8px;
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--td-text-color-secondary, rgba(200, 200, 200, 0.8));
  background: transparent;
  cursor: pointer;
  transition: background-color 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
}

.seg-btn:hover:not(:disabled):not(.active) {
  color: var(--td-text-color-primary, inherit);
  background: rgba(128, 128, 128, 0.1);
}

.seg-btn.active {
  color: #fff;
  background: var(--td-brand-color, #1677ff);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.seg-btn:disabled {
  cursor: not-allowed;
}

.preview-card {
  padding: 13px 16px 15px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: var(--td-text-color-secondary, rgba(160, 160, 160, 0.85));
  margin-bottom: 2px;
}

.preview-pill {
  font-size: 11px;
  padding: 1px 8px;
  border-radius: 999px;
  color: var(--td-brand-color, #4ecdc4);
  background: color-mix(in srgb, var(--td-brand-color, #4ecdc4) 15%, transparent);
}

.preview-pill.off {
  color: var(--td-text-color-secondary, rgba(160, 160, 160, 0.85));
  background: rgba(128, 128, 128, 0.14);
}

.preview-origin {
  font-size: 12px;
  color: var(--td-text-color-placeholder, rgba(150, 150, 150, 0.72));
  line-height: 1.5;
}

.preview-result {
  font-size: 15px;
  font-weight: 500;
  line-height: 1.55;
  letter-spacing: 0.01em;
}

.preview-result.muted {
  opacity: 0.6;
}

.footnote {
  margin: 0;
  padding: 0 4px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--td-text-color-placeholder, rgba(150, 150, 150, 0.72));
}
</style>
