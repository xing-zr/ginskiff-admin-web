import { fetchOpLogs } from "@/api/admin";
import { createPagination, formatTime, notifyError } from "../../hooks";
import { reactive, ref, onMounted } from "vue";

export function useOpLog() {
  const form = reactive({
    keyword: ""
  });
  const dataList = ref([]);
  const loading = ref(true);
  const pagination = createPagination();

  const columns: TableColumnList = [
    { label: "用户", prop: "username", minWidth: 120 },
    { label: "方法", prop: "method", minWidth: 90 },
    { label: "路径", prop: "path", minWidth: 220 },
    { label: "状态", prop: "statusCode", minWidth: 80 },
    {
      label: "耗时",
      prop: "latencyMs",
      minWidth: 90,
      formatter: ({ latencyMs }) => `${latencyMs ?? 0} ms`
    },
    { label: "IP", prop: "ip", minWidth: 140 },
    {
      label: "时间",
      prop: "createdAt",
      minWidth: 160,
      formatter: ({ createdAt }) => formatTime(createdAt)
    }
  ];

  async function load() {
    loading.value = true;
    try {
      const data = await fetchOpLogs({
        page: pagination.currentPage,
        pageSize: pagination.pageSize,
        keyword: form.keyword
      });
      dataList.value = data?.list || [];
      pagination.total = data?.total || 0;
    } catch (error) {
      notifyError(error);
    } finally {
      loading.value = false;
    }
  }

  function onSearch() {
    pagination.currentPage = 1;
    load();
  }

  function resetForm(formEl) {
    if (!formEl) return;
    formEl.resetFields();
    onSearch();
  }

  function handleSizeChange(val: number) {
    pagination.pageSize = val;
    onSearch();
  }

  function handleCurrentChange(val: number) {
    pagination.currentPage = val;
    load();
  }

  onMounted(load);

  return {
    form,
    loading,
    load,
    columns,
    dataList,
    pagination,
    onSearch,
    resetForm,
    handleSizeChange,
    handleCurrentChange
  };
}
