import editForm from "../form.vue";
import { message } from "@/utils/message";
import {
  createUser,
  deleteUser,
  deptsTree,
  fetchUsers,
  getUser,
  rolesAll,
  updateUser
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

export function useUser() {
  const form = reactive({
    keyword: ""
  });
  const formRef = ref();
  const dataList = ref([]);
  const loading = ref(true);
  const deptOptions = ref([]);
  const roleOptions = ref([]);
  const { tagStyle } = usePublicHooks();
  const pagination = createPagination();
  const { isMobile, columns } = useMobileColumns([
    { label: "用户名", prop: "username", minWidth: 120 },
    { label: "昵称", prop: "nickname", minWidth: 120 },
    {
      label: "部门",
      minWidth: 120,
      hideOnMobile: true,
      formatter: ({ dept }) => dept?.name || ""
    },
    {
      label: "角色",
      minWidth: 160,
      hideOnMobile: true,
      formatter: ({ roles }) =>
        (roles || []).map(role => role.name).join("、")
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
      const data = await fetchUsers({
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
      let current: any = row;
      if (row?.id) current = await getUser(row.id);
      openEditor({
      title: `${title}用户`,
      formRef,
      form: editForm,
      formInline: {
        id: current?.id ?? 0,
        username: current?.username ?? "",
        password: "",
        nickname: current?.nickname ?? "",
        status: current?.status ?? 1,
        deptId: current?.deptId || undefined,
        roleIds: (current?.roles || current?.roleIds || []).map(item =>
          typeof item === "number" ? item : item.id
        ),
        deptOptions: deptOptions.value,
        roleOptions: roleOptions.value
      },
      submit: async curData => {
        const payload = {
          username: curData.username,
          password: curData.password || undefined,
          nickname: curData.nickname,
          status: curData.status,
          deptId: curData.deptId || undefined,
          roleIds: curData.roleIds
        };
        if (curData.id) await updateUser(curData.id, payload);
        else await createUser(payload);
        message(`您${title}了用户名为${curData.username}的这条数据`, {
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
      await deleteUser(row.id);
      message(`您删除了用户名为${row.username}的这条数据`, { type: "success" });
      load();
    } catch (error) {
      notifyError(error);
    }
  }

  onMounted(async () => {
    try {
      roleOptions.value = (await rolesAll()) || [];
      deptOptions.value = (await deptsTree()) || [];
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
