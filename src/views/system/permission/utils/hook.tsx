import editForm from "../form.vue";
import { message } from "@/utils/message";
import {
  createPermission,
  deletePermission,
  fetchPermissions,
  updatePermission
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

const permTypeText = { 1: "菜单", 2: "按钮", 3: "API", 4: "其他" };

export function usePermission() {
  const form = reactive({
    keyword: ""
  });
  const formRef = ref();
  const dataList = ref([]);
  const loading = ref(true);
  const { tagStyle } = usePublicHooks();
  const pagination = createPagination();
  const { isMobile, columns } = useMobileColumns([
    { label: "权限名称", prop: "name", minWidth: 140 },
    { label: "权限标识", prop: "code", minWidth: 180 },
    { label: "模块", prop: "module", minWidth: 120, hideOnMobile: true },
    {
      label: "类型",
      prop: "permType",
      minWidth: 80,
      formatter: ({ permType }) => permTypeText[permType] || ""
    },
    { label: "排序", prop: "sort", minWidth: 70, hideOnMobile: true },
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
      const data = await fetchPermissions({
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

  function openDialog(title = "新增", row?: FormItemProps) {
    openEditor({
      title: `${title}权限`,
      formRef,
      form: editForm,
      formInline: {
        id: row?.id ?? 0,
        code: row?.code ?? "",
        name: row?.name ?? "",
        module: row?.module ?? "",
        permType: row?.permType ?? 1,
        status: row?.status ?? 1,
        sort: row?.sort ?? 0,
        remark: row?.remark ?? ""
      },
      submit: async curData => {
        const payload = {
          code: curData.code,
          name: curData.name,
          module: curData.module,
          permType: curData.permType,
          status: curData.status,
          sort: curData.sort,
          remark: curData.remark
        };
        if (curData.id) await updatePermission(curData.id, payload);
        else await createPermission(payload);
        message(`您${title}了权限名称为${curData.name}的这条数据`, {
          type: "success"
        });
        load();
      }
    });
  }

  async function handleDelete(row) {
    try {
      await deletePermission(row.id);
      message(`您删除了权限名称为${row.name}的这条数据`, { type: "success" });
      load();
    } catch (error) {
      notifyError(error);
    }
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
    openDialog,
    handleDelete,
    handleSizeChange,
    handleCurrentChange
  };
}
