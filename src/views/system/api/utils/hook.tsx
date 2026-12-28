import editForm from "../form.vue";
import { message } from "@/utils/message";
import {
  createAPI,
  deleteAPI,
  fetchAPIs,
  permissionsAll,
  reloadAPIs,
  updateAPI
} from "@/api/admin";
import { usePublicHooks } from "../../hooks";
import type { FormItemProps } from "./types";
import {
  bindMobilePagination,
  createPagination,
  notifyError,
  openEditor,
  useMobileColumns
} from "../../hooks";
import { reactive, ref, onMounted } from "vue";

export function useApi() {
  const form = reactive({
    keyword: "",
    method: ""
  });
  const formRef = ref();
  const dataList = ref([]);
  const loading = ref(true);
  const permissionOptions = ref([]);
  const { tagStyle } = usePublicHooks();
  const pagination = createPagination();
  const { isMobile, columns } = useMobileColumns([
    { label: "方法", prop: "method", minWidth: 90 },
    { label: "路径", prop: "pathPattern", minWidth: 220 },
    { label: "名称", prop: "name", minWidth: 160 },
    {
      label: "权限",
      minWidth: 160,
      hideOnMobile: true,
      formatter: ({ permission }) => permission?.name || ""
    },
    {
      label: "状态",
      prop: "status",
      minWidth: 90,
      cellRenderer: ({ row, props }) => (
        <el-tag size={props.size} style={tagStyle.value(row.status)}>
          {row.status === 1 ? "启用" : "停用"}
        </el-tag>
      )
    },
    { label: "操作", fixed: "right", width: 160, slot: "operation" }
  ]);
  bindMobilePagination(pagination, isMobile);

  async function load() {
    loading.value = true;
    try {
      const data = await fetchAPIs({
        page: pagination.currentPage,
        pageSize: pagination.pageSize,
        keyword: form.keyword,
        method: form.method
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

  function openDialog(title = "新增", row?: FormItemProps) {
    openEditor({
      title: `${title}接口`,
      formRef,
      form: editForm,
      formInline: {
        id: row?.id ?? 0,
        method: row?.method ?? "GET",
        pathPattern: row?.pathPattern ?? "",
        permissionId: row?.permissionId || undefined,
        name: row?.name ?? "",
        status: row?.status ?? 1,
        permissionOptions: permissionOptions.value
      },
      submit: async curData => {
        const payload = {
          method: curData.method,
          pathPattern: curData.pathPattern,
          permissionId: curData.permissionId,
          name: curData.name,
          status: curData.status
        };
        if (curData.id) await updateAPI(curData.id, payload);
        else await createAPI(payload);
        message(`您${title}了接口名称为${curData.name}的这条数据`, {
          type: "success"
        });
        load();
      }
    });
  }

  async function handleDelete(row) {
    try {
      await deleteAPI(row.id);
      message(`您删除了接口名称为${row.name}的这条数据`, { type: "success" });
      load();
    } catch (error) {
      notifyError(error);
    }
  }

  async function handleReload() {
    try {
      await reloadAPIs();
      message("接口权限已重新加载", { type: "success" });
    } catch (error) {
      notifyError(error);
    }
  }

  onMounted(async () => {
    try {
      permissionOptions.value = (await permissionsAll()) || [];
    } catch (error) {
      notifyError(error);
    }
    load();
  });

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
    openDialog,
    handleDelete,
    handleReload,
    handleSizeChange,
    handleCurrentChange
  };
}
