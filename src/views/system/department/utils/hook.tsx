import editForm from "../form.vue";
import { message } from "@/utils/message";
import { createDept, deleteDept, deptsTree, updateDept } from "@/api/admin";
import { usePublicHooks } from "../../hooks";
import type { FormItemProps } from "./types";
import {
  notifyError,
  omitTreeNode,
  openEditor,
  useMobileColumns
} from "../../hooks";
import { reactive, ref, onMounted } from "vue";

export function useDept() {
  const form = reactive({
    name: "",
    status: null as number | null
  });
  const formRef = ref();
  const dataList = ref([]);
  const treeData = ref([]);
  const loading = ref(true);
  const { tagStyle } = usePublicHooks();

  const { isMobile, columns } = useMobileColumns([
    { label: "部门名称", prop: "name", align: "left", minWidth: 180 },
    { label: "排序", prop: "sort", minWidth: 70, hideOnMobile: true },
    {
      label: "状态",
      prop: "status",
      minWidth: 100,
      cellRenderer: ({ row, props }) => (
        <el-tag size={props.size} style={tagStyle.value(row.status)}>
          {row.status === 1 ? "启用" : "停用"}
        </el-tag>
      )
    },
    { label: "备注", prop: "remark", minWidth: 200, hideOnMobile: true },
    { label: "操作", fixed: "right", width: 220, slot: "operation" }
  ]);

  function filterDept(nodes: any[] = []) {
    const name = form.name.trim();
    const status = form.status;
    const walk = (list: any[]): any[] => {
      const out = [];
      (list || []).forEach(node => {
        const children = walk(node.children);
        const nameOk = !name || String(node.name || "").includes(name);
        const statusOk = status === null || status === undefined || node.status === status;
        if ((nameOk && statusOk) || children.length) {
          out.push({ ...node, children });
        }
      });
      return out;
    };
    return walk(nodes);
  }

  function markDisabled(nodes: any[] = []) {
    return (nodes || []).map(node => ({
      ...node,
      disabled: node.status === 0,
      children: markDisabled(node.children)
    }));
  }

  async function load() {
    loading.value = true;
    try {
      treeData.value = (await deptsTree()) || [];
      dataList.value = filterDept(treeData.value);
    } catch (error) {
      notifyError(error);
    } finally {
      loading.value = false;
    }
  }

  function onSearch() {
    dataList.value = filterDept(treeData.value);
  }

  function resetForm(formEl) {
    if (!formEl) return;
    formEl.resetFields();
    onSearch();
  }

  function openDialog(title = "新增", row?: Partial<FormItemProps>) {
    const isChild = title === "新增" && row?.id;
    openEditor({
      title: `${title}部门`,
      formRef,
      form: editForm,
      formInline: {
        higherDeptOptions: markDisabled(
          omitTreeNode(treeData.value, isChild ? 0 : row?.id)
        ),
        id: isChild ? 0 : (row?.id ?? 0),
        parentId: isChild ? row?.id : row?.parentId || undefined,
        name: isChild ? "" : (row?.name ?? ""),
        sort: isChild ? 0 : (row?.sort ?? 0),
        status: isChild ? 1 : (row?.status ?? 1),
        remark: isChild ? "" : (row?.remark ?? "")
      },
      submit: async curData => {
        const payload = {
          parentId: curData.parentId || 0,
          name: curData.name,
          sort: curData.sort,
          status: curData.status,
          remark: curData.remark
        };
        if (curData.id) await updateDept(curData.id, payload);
        else await createDept(payload);
        message(`您${title}了部门名称为${curData.name}的这条数据`, {
          type: "success"
        });
        load();
      }
    });
  }

  async function handleDelete(row) {
    try {
      await deleteDept(row.id);
      message(`您删除了部门名称为${row.name}的这条数据`, { type: "success" });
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
    columns,
    dataList,
    onSearch,
    resetForm,
    openDialog,
    handleDelete,
    load
  };
}
