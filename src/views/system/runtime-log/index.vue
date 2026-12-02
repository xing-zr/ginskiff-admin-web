<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Document, Folder } from "@element-plus/icons-vue";
import {
  fetchRuntimeLogChunk,
  fetchRuntimeLogs,
  type RuntimeLogChunk,
  type RuntimeLogEntry
} from "@/api/admin";

defineOptions({ name: "SystemRuntimeLog" });

type ReadMode = "tail" | "lines" | "bytes";
type LogSegment = {
  lineNo: number;
  raw: string;
  parsed: boolean;
  formatted?: string;
  level?: string;
  time?: string;
  message?: string;
  caller?: string;
};

const loading = ref(false);
const loadingFile = ref(false);
const items = ref<RuntimeLogEntry[]>([]);
const currentPath = ref("");
const selectedFilePath = ref("");
const readMode = ref<ReadMode>("tail");
const chunk = ref<RuntimeLogChunk | null>(null);
const viewMode = ref<"friendly" | "raw">("friendly");
const linePageSize = 150;
const linesPage = ref(1);
const byteOffset = ref(0);
const byteLimit = 65536;
const breadcrumbParts = ref<{ label: string; path: string }[]>([
  { label: "runtime", path: "" }
]);

const segments = computed(() => {
  if (!chunk.value?.content) return [];
  let first = 1;
  if (chunk.value.mode === "lines" && typeof chunk.value.startLine === "number") {
    first = chunk.value.startLine + 1;
  }
  return chunk.value.content.split(/\n/).map((raw, index) => parseLine(raw, first + index));
});

watch(readMode, mode => {
  if (mode === "bytes") viewMode.value = "raw";
});

watch(selectedFilePath, () => {
  linesPage.value = 1;
  byteOffset.value = 0;
  viewMode.value = "friendly";
});

function parseLine(raw: string, lineNo: number): LogSegment {
  const text = raw.trim();
  if (!text.startsWith("{") || !text.endsWith("}")) {
    return { lineNo, raw, parsed: false };
  }
  try {
    const obj = JSON.parse(text) as Record<string, unknown>;
    const asText = (value: unknown) =>
      value == null ? "" : typeof value === "string" ? value : String(value);
    return {
      lineNo,
      raw,
      parsed: true,
      formatted: JSON.stringify(obj, null, 2),
      level: asText(obj.level).toUpperCase() || undefined,
      time: asText(obj.time) || undefined,
      message: asText(obj.message),
      caller: asText(obj.caller) || undefined
    };
  } catch {
    return { lineNo, raw, parsed: false };
  }
}

function levelClass(level?: string) {
  if (level === "ERROR" || level === "FATAL" || level === "PANIC") return "lv-error";
  if (level === "WARN" || level === "WARNING") return "lv-warn";
  if (level === "INFO") return "lv-info";
  if (level === "DEBUG") return "lv-debug";
  return level ? "lv-other" : "";
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(2)} MB`;
}

function formatTime(iso: string) {
  if (!iso) return "—";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

function rebuildBreadcrumb() {
  const parts = [{ label: "runtime", path: "" }];
  let acc = "";
  currentPath.value.split("/").filter(Boolean).forEach(segment => {
    acc = acc ? `${acc}/${segment}` : segment;
    parts.push({ label: segment, path: acc });
  });
  breadcrumbParts.value = parts;
}

async function loadList() {
  loading.value = true;
  try {
    const res = await fetchRuntimeLogs(currentPath.value);
    items.value = res.items || [];
    rebuildBreadcrumb();
  } finally {
    loading.value = false;
  }
}

function goBreadcrumb(path: string) {
  currentPath.value = path;
  chunk.value = null;
  selectedFilePath.value = "";
  loadList();
}

function goUp() {
  const parts = currentPath.value.split("/").filter(Boolean);
  parts.pop();
  goBreadcrumb(parts.join("/"));
}

async function readChunk(params: Record<string, string | number>) {
  loadingFile.value = true;
  try {
    chunk.value = await fetchRuntimeLogChunk(params);
  } finally {
    loadingFile.value = false;
  }
}

function loadTail() {
  return readChunk({
    path: selectedFilePath.value,
    mode: "tail",
    lineLimit: linePageSize
  });
}

function loadTailOlder() {
  if (chunk.value?.rangeStartByte == null || chunk.value.rangeStartByte <= 0) return;
  return readChunk({
    path: selectedFilePath.value,
    mode: "tail_older",
    beforeByte: chunk.value.rangeStartByte,
    lineLimit: linePageSize
  });
}

function loadLinesPage() {
  return readChunk({
    path: selectedFilePath.value,
    mode: "lines",
    startLine: (linesPage.value - 1) * linePageSize,
    lineLimit: linePageSize
  });
}

function loadBytesPage() {
  return readChunk({
    path: selectedFilePath.value,
    mode: "bytes",
    byteOffset: byteOffset.value,
    byteLimit
  });
}

function applyReadMode() {
  if (!selectedFilePath.value) return;
  if (readMode.value === "tail") return loadTail();
  if (readMode.value === "lines") return loadLinesPage();
  return loadBytesPage();
}

async function openEntry(row: RuntimeLogEntry) {
  if (row.isDir) {
    currentPath.value = row.path;
    chunk.value = null;
    selectedFilePath.value = "";
    await loadList();
    return;
  }
  selectedFilePath.value = row.path;
  readMode.value = "tail";
  linesPage.value = 1;
  byteOffset.value = 0;
  await loadTail();
}

function onReadModeChange() {
  linesPage.value = 1;
  byteOffset.value = 0;
  applyReadMode();
}

function linesPrevPage() {
  if (linesPage.value <= 1) return;
  linesPage.value -= 1;
  loadLinesPage();
}

function linesNextPage() {
  if (!chunk.value?.hasMoreAfter) return;
  linesPage.value += 1;
  loadLinesPage();
}

function bytesPrevPage() {
  byteOffset.value = Math.max(0, byteOffset.value - byteLimit);
  loadBytesPage();
}

function bytesNextPage() {
  if (!chunk.value || chunk.value.byteEof) return;
  byteOffset.value = chunk.value.nextByteOffset ?? byteOffset.value + byteLimit;
  loadBytesPage();
}

onMounted(loadList);
</script>

<template>
  <div class="p-4">
    <el-card shadow="never">
      <div class="toolbar">
        <el-breadcrumb separator="/">
          <el-breadcrumb-item v-for="(item, index) in breadcrumbParts" :key="item.path + index">
            <a @click.prevent="goBreadcrumb(item.path)">{{ item.label }}</a>
          </el-breadcrumb-item>
        </el-breadcrumb>
        <div class="toolbar-actions">
          <el-button :disabled="!currentPath" @click="goUp">上级目录</el-button>
          <el-button type="primary" @click="loadList">刷新</el-button>
        </div>
      </div>
      <p class="hint">日志来自服务端 runtime 目录，大文件按段读取。</p>

      <el-table v-loading="loading" :data="items" class="file-table" @row-click="openEntry">
        <el-table-column label="名称" min-width="220">
          <template #default="{ row }">
            <span class="name-cell">
              <el-icon :size="18"><Folder v-if="row.isDir" /><Document v-else /></el-icon>
              {{ row.name }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="88">
          <template #default="{ row }">{{ row.isDir ? "目录" : "文件" }}</template>
        </el-table-column>
        <el-table-column label="大小" width="120">
          <template #default="{ row }">{{ row.isDir ? "—" : formatBytes(row.size) }}</template>
        </el-table-column>
        <el-table-column label="修改时间" min-width="180">
          <template #default="{ row }">{{ formatTime(row.modTime) }}</template>
        </el-table-column>
      </el-table>

      <div v-if="chunk && selectedFilePath" v-loading="loadingFile" class="preview">
        <div class="preview-head">
          <span class="preview-title">{{ chunk.path }}</span>
          <span class="preview-meta">共 {{ formatBytes(chunk.size) }}</span>
          <el-select v-model="readMode" class="mode-select" @change="onReadModeChange">
            <el-option label="尾部（最新）" value="tail" />
            <el-option label="从文件头按行" value="lines" />
            <el-option label="按字节" value="bytes" />
          </el-select>
        </div>

        <div v-if="readMode === 'tail'" class="pager">
          <el-button @click="loadTail">刷新本段</el-button>
          <el-button type="primary" :disabled="!chunk.hasMoreBefore" @click="loadTailOlder">更早一段</el-button>
          <span v-if="chunk.rangeStartByte != null" class="meta">
            字节范围 [{{ chunk.rangeStartByte }}, {{ chunk.rangeEndByte ?? "?" }})
          </span>
        </div>
        <div v-else-if="readMode === 'lines'" class="pager">
          <el-button :disabled="linesPage <= 1" @click="linesPrevPage">上一页</el-button>
          <span class="meta">第 {{ linesPage }} 段 · 每段 {{ linePageSize }} 行</span>
          <el-button :disabled="!chunk.hasMoreAfter" @click="linesNextPage">下一页</el-button>
          <el-button @click="loadLinesPage">刷新</el-button>
        </div>
        <div v-else class="pager">
          <el-button :disabled="byteOffset <= 0" @click="bytesPrevPage">上一段</el-button>
          <span class="meta">offset {{ byteOffset }} · 长度 {{ chunk.byteLength ?? 0 }}</span>
          <el-button :disabled="!!chunk.byteEof" @click="bytesNextPage">下一段</el-button>
        </div>

        <el-radio-group v-if="readMode !== 'bytes'" v-model="viewMode" class="mb-3">
          <el-radio-button value="friendly">友好视图</el-radio-button>
          <el-radio-button value="raw">原始文本</el-radio-button>
        </el-radio-group>
        <p v-else class="meta mb-3">按字节读取只显示原始文本，可能截断在多字节字符中间。</p>

        <pre v-if="readMode === 'bytes' || viewMode === 'raw'" class="log-raw">{{ chunk.content }}</pre>
        <div v-else class="friendly">
          <div
            v-for="(seg, index) in segments"
            :key="index"
            class="log-row"
            :class="seg.parsed ? levelClass(seg.level) : 'lv-plain'"
          >
            <span class="line-no">{{ seg.lineNo }}</span>
            <div class="line-body">
              <template v-if="seg.parsed">
                <div class="meta-line">
                  <span v-if="seg.level" class="level">{{ seg.level }}</span>
                  <span v-if="seg.time">{{ seg.time }}</span>
                  <span v-if="seg.caller" class="caller">{{ seg.caller }}</span>
                </div>
                <p v-if="seg.message" class="message">{{ seg.message }}</p>
                <pre>{{ seg.formatted }}</pre>
              </template>
              <pre v-else>{{ seg.raw || " " }}</pre>
            </div>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.toolbar a {
  cursor: pointer;
  color: var(--el-color-primary);
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

.hint,
.meta,
.preview-meta {
  color: var(--el-text-color-secondary);
  font-size: 13px;
}

.hint {
  margin: 0 0 16px;
}

.name-cell {
  display: inline-flex;
  gap: 8px;
  align-items: center;
}

.file-table :deep(.el-table__row) {
  cursor: pointer;
}

.preview {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--el-border-color-lighter);
}

.preview-head,
.pager {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-bottom: 12px;
}

.preview-title {
  font-size: 13px;
  font-weight: 600;
  word-break: break-all;
}

.mode-select {
  width: 168px;
  margin-left: auto;
}

.log-raw,
.friendly {
  max-height: calc(100vh - 420px);
  min-height: 220px;
  overflow: auto;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
}

.log-raw,
.line-body pre,
.line-no {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.log-raw,
.line-body pre {
  margin: 0;
  padding: 12px 14px;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}

.friendly {
  border: 1px solid #1e293b;
}

.log-row {
  display: grid;
  grid-template-columns: 3.2rem minmax(0, 1fr);
  border-bottom: 1px solid #1e293b;
  border-left: 3px solid transparent;
}

.lv-error { border-left-color: #f87171; background: rgb(248 113 113 / 8%); }
.lv-warn { border-left-color: #fbbf24; background: rgb(251 191 36 / 8%); }
.lv-info { border-left-color: #38bdf8; background: rgb(56 189 248 / 6%); }
.lv-debug { border-left-color: #94a3b8; }
.lv-other { border-left-color: #a78bfa; }
.lv-plain { border-left-color: #475569; }

.line-no {
  padding: 10px 6px;
  text-align: right;
  font-size: 11px;
  color: #64748b;
  background: #0f172a;
  border-right: 1px solid #1e293b;
}

.line-body {
  min-width: 0;
  padding: 10px 12px;
}

.meta-line {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
  margin-bottom: 6px;
  font-size: 12px;
  color: #94a3b8;
}

.level {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 700;
  background: #334155;
  color: #f8fafc;
}

.lv-error .level { background: #7f1d1d; color: #fecaca; }
.lv-warn .level { background: #713f12; color: #fef08a; }
.lv-info .level { background: #0c4a6e; color: #bae6fd; }

.caller {
  word-break: break-all;
}

.message {
  margin: 0 0 8px;
  white-space: pre-wrap;
  word-break: break-word;
}

.line-body pre {
  padding: 10px 12px;
  border-radius: 6px;
  background: #020617;
  color: #cbd5e1;
}
</style>
