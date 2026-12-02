<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from "vue";
import type { ECharts, EChartsOption } from "echarts";
import {
  DataAnalysis,
  DataLine,
  Histogram,
  Menu as MenuIcon,
  PieChart,
  User,
  UserFilled,
  View
} from "@element-plus/icons-vue";
import { fetchRoles, fetchUsers, menusTree } from "@/api/admin";
import { useUserStoreHook } from "@/store/modules/user";

defineOptions({ name: "Dashboard" });

type MenuNode = {
  id: number;
  parentId: number;
  name: string;
  hidden: boolean;
  menuType: number;
  children?: MenuNode[];
};

const quotes = [
  "把今天的事情做扎实，就是对明天最好的准备。",
  "不必追求一次做完，持续往前走，结果会自己出现。",
  "慢一点也没关系，停下来才会真的落后。",
  "先把眼前这件事做好，机会来的时候才接得住。"
];

const user = useUserStoreHook();
const loading = ref(true);
const userTotal = ref(0);
const roleTotal = ref(0);
const menus = ref<MenuNode[]>([]);
const quote = quotes[Math.floor(Math.random() * quotes.length)];

const lineRef = ref<HTMLDivElement>();
const pieRef = ref<HTMLDivElement>();
const barRef = ref<HTMLDivElement>();
const gaugeRef = ref<HTMLDivElement>();
const charts: ECharts[] = [];

const hiddenMenuCount = computed(
  () => menus.value.filter(item => item.hidden).length
);

const kpis = computed(() => [
  {
    label: "用户总数",
    value: userTotal.value,
    hint: "系统账号",
    icon: User,
    tone: "blue"
  },
  {
    label: "角色总数",
    value: roleTotal.value,
    hint: "RBAC 角色",
    icon: UserFilled,
    tone: "slate"
  },
  {
    label: "菜单项",
    value: menus.value.length,
    hint: "含目录、菜单、按钮",
    icon: MenuIcon,
    tone: "amber"
  },
  {
    label: "隐藏菜单",
    value: hiddenMenuCount.value,
    hint: "不在导航展示",
    icon: View,
    tone: "muted"
  }
]);

function flattenMenus(nodes: MenuNode[] = [], out: MenuNode[] = []) {
  nodes.forEach(node => {
    out.push(node);
    if (node.children?.length) flattenMenus(node.children, out);
  });
  return out;
}

function last7DayLabels() {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return `${date.getMonth() + 1}/${date.getDate()}`;
  });
}

function palette() {
  const primary =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--el-color-primary")
      .trim() || "#409EFF";
  const dark = document.documentElement.classList.contains("dark");
  return {
    primary,
    text: dark ? "#cbd5e1" : "#475569",
    muted: "#94a3b8",
    line: dark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)",
    surface: dark ? "#1d1e1f" : "#ffffff"
  };
}

function menuTypePie() {
  const count = { 目录: 0, 菜单: 0, 按钮: 0 };
  menus.value.forEach(item => {
    if (item.menuType === 1) count.目录 += 1;
    else if (item.menuType === 3) count.按钮 += 1;
    else count.菜单 += 1;
  });
  const data = Object.entries(count)
    .filter(([, value]) => value > 0)
    .map(([name, value]) => ({ name, value }));
  return data.length ? data : [{ name: "暂无", value: 1 }];
}

function topParents() {
  const counts = new Map<number, number>();
  menus.value.forEach(item => {
    if (!item.parentId) return;
    counts.set(item.parentId, (counts.get(item.parentId) || 0) + 1);
  });
  return [...counts.entries()]
    .map(([id, value]) => ({
      name: menus.value.find(item => item.id === id)?.name || `ID ${id}`,
      value
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
}

function lineOption(ec: typeof import("echarts"), color: ReturnType<typeof palette>): EChartsOption {
  return {
    color: [color.primary],
    tooltip: { trigger: "axis" },
    grid: { left: 16, right: 20, top: 28, bottom: 16, containLabel: true },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: last7DayLabels(),
      axisLine: { lineStyle: { color: color.line } },
      axisLabel: { color: color.muted }
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: color.line, type: "dashed" } },
      axisLabel: { color: color.muted }
    },
    series: [
      {
        name: "活跃",
        type: "line",
        smooth: true,
        symbolSize: 8,
        data: [14, 18, 16, 22, 26, 23, 31],
        lineStyle: { width: 3 },
        areaStyle: {
          color: new ec.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: "rgba(64,158,255,0.35)" },
            { offset: 1, color: "rgba(64,158,255,0.02)" }
          ])
        }
      }
    ]
  };
}

function pieOption(color: ReturnType<typeof palette>): EChartsOption {
  return {
    color: [color.primary, "#79bbff", "#e6a23c", "#67c23a"],
    tooltip: { trigger: "item" },
    legend: { bottom: 0, textStyle: { color: color.muted } },
    series: [
      {
        name: "菜单类型",
        type: "pie",
        radius: ["42%", "68%"],
        center: ["50%", "46%"],
        itemStyle: { borderRadius: 6, borderColor: color.surface, borderWidth: 2 },
        label: { color: color.text },
        data: menuTypePie()
      }
    ]
  };
}

function barOption(color: ReturnType<typeof palette>): EChartsOption {
  const rows = topParents();
  return {
    color: [color.primary],
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
    grid: { left: 16, right: 24, top: 16, bottom: 12, containLabel: true },
    xAxis: {
      type: "value",
      splitLine: { lineStyle: { color: color.line, type: "dashed" } },
      axisLabel: { color: color.muted }
    },
    yAxis: {
      type: "category",
      data: rows.length ? rows.map(item => item.name) : ["—"],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: color.text, width: 88, overflow: "truncate" }
    },
    series: [
      {
        name: "子项数",
        type: "bar",
        barWidth: 14,
        itemStyle: { borderRadius: [0, 6, 6, 0] },
        data: rows.length ? rows.map(item => item.value) : [0]
      }
    ]
  };
}

function gaugeOption(color: ReturnType<typeof palette>): EChartsOption {
  return {
    series: [
      {
        type: "gauge",
        startAngle: 200,
        endAngle: -20,
        min: 0,
        max: 100,
        radius: "90%",
        center: ["50%", "58%"],
        progress: { show: false },
        axisLine: {
          lineStyle: {
            width: 12,
            color: [
              [0.65, color.primary],
              [0.85, "#e6a23c"],
              [1, "#dcdfe6"]
            ]
          }
        },
        pointer: { length: "58%", width: 5, itemStyle: { color: color.primary } },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { color: color.muted, distance: 16, fontSize: 11 },
        detail: {
          valueAnimation: true,
          fontSize: 28,
          fontWeight: 700,
          color: color.text,
          offsetCenter: [0, "22%"],
          formatter: "{value}%"
        },
        data: [{ value: 86 }]
      }
    ]
  };
}

function disposeCharts() {
  charts.forEach(chart => chart.dispose());
  charts.length = 0;
}

async function mountCharts() {
  disposeCharts();
  const ec = await import("echarts");
  const color = palette();
  const pairs: [HTMLElement | undefined, EChartsOption][] = [
    [lineRef.value, lineOption(ec, color)],
    [pieRef.value, pieOption(color)],
    [barRef.value, barOption(color)],
    [gaugeRef.value, gaugeOption(color)]
  ];
  pairs.forEach(([el, option]) => {
    if (!el) return;
    const chart = ec.init(el);
    chart.setOption(option);
    charts.push(chart);
  });
}

function resizeCharts() {
  charts.forEach(chart => chart.resize());
}

async function load() {
  loading.value = true;
  try {
    const [users, roles, tree] = await Promise.all([
      fetchUsers({ page: 1, pageSize: 1 }),
      fetchRoles({ page: 1, pageSize: 1 }),
      menusTree()
    ]);
    userTotal.value = users.total || 0;
    roleTotal.value = roles.total || 0;
    menus.value = flattenMenus(tree || []);
  } catch {
    menus.value = [];
  } finally {
    loading.value = false;
    await nextTick();
    await mountCharts();
  }
}

onMounted(() => {
  load();
  window.addEventListener("resize", resizeCharts);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", resizeCharts);
  disposeCharts();
});
</script>

<template>
  <div v-loading="loading" class="dashboard">
    <el-card shadow="never" class="welcome">
      <p class="eyebrow">工作台</p>
      <h2>你好，{{ user.nickname || user.username }}</h2>
      <p class="quote">{{ quote }}</p>
    </el-card>

    <div class="kpi-row">
      <el-card
        v-for="item in kpis"
        :key="item.label"
        shadow="never"
        class="kpi"
      >
        <div class="kpi-icon" :class="`tone-${item.tone}`">
          <el-icon :size="22"><component :is="item.icon" /></el-icon>
        </div>
        <div>
          <div class="kpi-value">{{ item.value }}</div>
          <div class="kpi-label">{{ item.label }}</div>
          <div class="kpi-hint">{{ item.hint }}</div>
        </div>
      </el-card>
    </div>

    <div class="chart-grid">
      <el-card shadow="never">
        <template #header>
          <div class="card-head">
            <el-icon><DataLine /></el-icon>
            <span>近 7 日趋势</span>
            <span class="card-sub">示例曲线</span>
          </div>
        </template>
        <div ref="lineRef" class="chart" />
      </el-card>
      <el-card shadow="never">
        <template #header>
          <div class="card-head">
            <el-icon><PieChart /></el-icon>
            <span>菜单类型占比</span>
          </div>
        </template>
        <div ref="pieRef" class="chart" />
      </el-card>
      <el-card shadow="never">
        <template #header>
          <div class="card-head">
            <el-icon><Histogram /></el-icon>
            <span>父级菜单子项数</span>
            <span class="card-sub">按子节点数量</span>
          </div>
        </template>
        <div ref="barRef" class="chart chart-bar" />
      </el-card>
      <el-card shadow="never">
        <template #header>
          <div class="card-head">
            <el-icon><DataAnalysis /></el-icon>
            <span>运行健康度</span>
            <span class="card-sub">示例指标</span>
          </div>
        </template>
        <div ref="gaugeRef" class="chart" />
      </el-card>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.welcome :deep(.el-card__body) {
  padding: 20px 22px;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: var(--el-color-primary);
}

.welcome h2 {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 700;
  color: var(--el-text-color-primary);
}

.quote {
  margin: 0;
  color: var(--el-text-color-secondary);
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.kpi :deep(.el-card__body) {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 18px;
}

.kpi-icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  color: #fff;
  border-radius: 12px;
}

.tone-blue {
  background: linear-gradient(135deg, var(--el-color-primary-dark-2), var(--el-color-primary));
}

.tone-slate {
  background: linear-gradient(135deg, #334155, #1e293b);
}

.tone-amber {
  background: linear-gradient(135deg, #b45309, #e6a23c);
}

.tone-muted {
  background: linear-gradient(135deg, #475569, #94a3b8);
}

.kpi-value {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
  color: var(--el-text-color-primary);
}

.kpi-label {
  margin-top: 4px;
  font-size: 14px;
  font-weight: 600;
}

.kpi-hint {
  margin-top: 2px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.chart-grid {
  display: grid;
  grid-template-columns: 1.6fr 1fr;
  gap: 16px;
}

.card-head {
  display: flex;
  gap: 8px;
  align-items: center;
  font-weight: 600;
}

.card-head .el-icon {
  color: var(--el-color-primary);
}

.card-sub {
  margin-left: auto;
  font-size: 12px;
  font-weight: 400;
  color: var(--el-text-color-secondary);
}

.chart {
  height: 300px;
}

.chart-bar {
  height: 320px;
}

@media (max-width: 1100px) {
  .kpi-row,
  .chart-grid {
    grid-template-columns: 1fr 1fr;
  }
}

@media (max-width: 720px) {
  .kpi-row,
  .chart-grid {
    grid-template-columns: 1fr;
  }
}
</style>
