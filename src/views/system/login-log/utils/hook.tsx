import { fetchLoginLogs } from "@/api/admin";
import { usePublicHooks } from "../../hooks";
import {
  bindMobilePagination,
  createPagination,
  formatTime,
  notifyError,
  useMobileColumns
} from "../../hooks";
import { reactive, ref, onMounted } from "vue";

export function useLoginLog() {
  const form = reactive({
    keyword: ""
  });
  const dataList = ref([]);
  const loading = ref(true);
  const { tagStyle } = usePublicHooks();
  const pagination = createPagination();
  const { isMobile, columns } = useMobileColumns([
    { label: "用户名", prop: "username", minWidth: 120 },
    { label: "IP", prop: "ip", minWidth: 140, hideOnMobile: true },
    {
      label: "结果",
      prop: "status",
      minWidth: 90,
      cellRenderer: ({ row, props }) => (
        <el-tag size={props.size} style={tagStyle.value(row.status)}>
          {row.status === 1 ? "成功" : "失败"}
        </el-tag>
      )
    },
    { label: "说明", prop: "msg", minWidth: 180, hideOnMobile: true },
    {
      label: "时间",
      prop: "createdAt",
      minWidth: 160,
      formatter: ({ createdAt }) => formatTime(createdAt)
    }
  ]);
  bindMobilePagination(pagination, isMobile);

  async function load() {
    loading.value = true;
    try {
      const data = await fetchLoginLogs({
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
    isMobile,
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
