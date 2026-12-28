import editForm from "../form.vue";
import { message } from "@/utils/message";
import {
  createRole,
  deleteRole,
  fetchRoles,
  getRole,
  menusTree,
  permissionsTree,
  updateRole
} from "@/api/admin";
import { usePublicHooks } from "../../hooks";
import type { FormItemProps } from "./types";
import {
  bindMobilePagination,
  createPagination,
  formatTime,
  notifyError,
  openEditor,
  useMobileColumns
} from "../../hooks";
import { reactive, ref, onMounted } from "vue";

function flattenPermissions(modules: any[] = []) {
  return (modules || []).flatMap(item =>
    (item.permissions || []).map((perm: any) => ({
      id: perm.id,
      code: perm.code,
      module: perm.module || item.module
    }))
  );
}

function collectMenuIdsByPerms(nodes: any[] = [], codes: Set<string>, out: number[] = []) {
  nodes.forEach(node => {
    if (node.perms && codes.has(node.perms)) out.push(node.id);
    collectMenuIdsByPerms(node.children || [], codes, out);
  });
  return out;
}

export function useRole() {
  const form = reactive({
    keyword: ""
  });
  const formRef = ref();
  const dataList = ref([]);
  const loading = ref(true);
  const permissionList = ref([]);
  const menuOptions = ref([]);
  const { tagStyle } = usePublicHooks();
  const pagination = createPagination();
  const { isMobile, columns } = useMobileColumns([
    { label: "角色名称", prop: "name", minWidth: 140 },
    { label: "角色标识", prop: "code", minWidth: 140 },
    { label: "备注", prop: "remark", minWidth: 180, hideOnMobile: true },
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
    {
      label: "创建时间",
      prop: "createdAt",
      minWidth: 160,
      hideOnMobile: true,
      formatter: ({ createdAt }) => formatTime(createdAt)
    },
    { label: "操作", fixed: "right", width: 160, slot: "operation" }
  ]);
  bindMobilePagination(pagination, isMobile);

  async function load() {
    loading.value = true;
    try {
      const data = await fetchRoles({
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

  async function openDialog(title = "新增", row?: FormItemProps) {
    try {
      const current: any = row?.id ? await getRole(row.id) : row;
      const menuIds = (current?.menus || []).map((item: any) => item.id);
      const permissionIds = (current?.permissions || []).map((item: any) => item.id);
      const codes = new Set<string>(
        (current?.permissions || [])
          .map((item: any) => item.code)
          .filter((code): code is string => Boolean(code))
      );
      openEditor({
        title: `${title}角色`,
        width: "520px",
        formRef,
        form: editForm,
        formInline: {
          id: current?.id ?? 0,
          name: current?.name ?? "",
          code: current?.code ?? "",
          remark: current?.remark ?? "",
          status: current?.status ?? 1,
          permissionIds,
          menuIds: menuIds.length
            ? menuIds
            : collectMenuIdsByPerms(menuOptions.value, codes),
          permissionList: permissionList.value,
          menuOptions: menuOptions.value
        },
        submit: async curData => {
          const isSuperAdmin = current?.code === "super_admin";
          const payload = {
            name: curData.name,
            code: isSuperAdmin ? "super_admin" : curData.code,
            remark: curData.remark,
            status: isSuperAdmin ? 1 : curData.status,
            permissionIds: curData.permissionIds,
            menuIds: curData.menuIds
          };
          if (curData.id) await updateRole(curData.id, payload);
          else await createRole(payload);
          message(`您${title}了角色名称为${curData.name}的这条数据`, {
            type: "success"
          });
          load();
        }
      });
    } catch (error) {
      notifyError(error);
    }
  }

  async function handleDelete(row) {
    try {
      await deleteRole(row.id);
      message(`您删除了角色名称为${row.name}的这条数据`, { type: "success" });
      load();
    } catch (error) {
      notifyError(error);
    }
  }

  onMounted(async () => {
    try {
      permissionList.value = flattenPermissions(await permissionsTree());
      menuOptions.value = (await menusTree()) || [];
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
    handleSizeChange,
    handleCurrentChange
  };
}
