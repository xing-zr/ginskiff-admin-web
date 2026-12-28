import editForm from "../form.vue";
import { message } from "@/utils/message";
import { createMenu, deleteMenu, menusTree, updateMenu } from "@/api/admin";
import type { FormItemProps } from "./types";
import {
  filterTree,
  notifyError,
  omitTreeNode,
  openEditor,
  useMobileColumns
} from "../../hooks";
import { reactive, ref, onMounted } from "vue";

const menuTypeText = { 1: "目录", 2: "菜单", 3: "按钮" };

function toIconify(icon = "") {
  if (!icon) return "";
  if (icon.includes(":")) return icon;
  if (icon.includes("/")) return icon.replace("/", ":");
  return (
    "ep:" +
    icon
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/_/g, "-")
      .toLowerCase()
  );
}

export function useMenu() {
  const form = reactive({
    name: ""
  });
  const formRef = ref();
  const dataList = ref([]);
  const treeData = ref([]);
  const loading = ref(true);

  const { isMobile, columns } = useMobileColumns([
    { label: "菜单名称", prop: "name", align: "left", minWidth: 160 },
    {
      label: "类型",
      prop: "menuType",
      minWidth: 80,
      formatter: ({ menuType }) => menuTypeText[menuType] || ""
    },
    { label: "路由路径", prop: "path", minWidth: 160 },
    { label: "组件路径", prop: "component", minWidth: 180, hideOnMobile: true },
    { label: "权限标识", prop: "perms", minWidth: 160, hideOnMobile: true },
    { label: "排序", prop: "sort", minWidth: 70, hideOnMobile: true },
    {
      label: "显示",
      prop: "hidden",
      minWidth: 80,
      hideOnMobile: true,
      formatter: ({ hidden }) => (hidden ? "隐藏" : "显示")
    },
    { label: "操作", fixed: "right", width: 220, slot: "operation" }
  ]);

  async function load() {
    loading.value = true;
    try {
      treeData.value = (await menusTree()) || [];
      dataList.value = filterTree(treeData.value, form.name);
    } catch (error) {
      notifyError(error);
    } finally {
      loading.value = false;
    }
  }

  function onSearch() {
    load();
  }

  function resetForm(formEl) {
    if (!formEl) return;
    formEl.resetFields();
    onSearch();
  }

  function openDialog(title = "新增", row?: Partial<FormItemProps>) {
    const isChild = title === "新增" && row?.id;
    openEditor({
      title: `${title}菜单`,
      width: "640px",
      formRef,
      form: editForm,
      formInline: {
        higherMenuOptions: omitTreeNode(treeData.value, isChild ? 0 : row?.id),
        id: isChild ? 0 : (row?.id ?? 0),
        parentId: isChild ? row?.id : row?.parentId || undefined,
        name: isChild ? "" : (row?.name ?? ""),
        path: isChild ? "" : (row?.path ?? ""),
        component: isChild ? "" : (row?.component ?? ""),
        icon: isChild ? "" : toIconify(row?.icon ?? ""),
        sort: isChild ? 0 : (row?.sort ?? 0),
        hidden: isChild ? false : !!row?.hidden,
        perms: isChild ? "" : (row?.perms ?? ""),
        menuType: isChild ? 2 : (row?.menuType ?? 2)
      },
      submit: async curData => {
        const payload = {
          parentId: curData.parentId || 0,
          name: curData.name,
          path: curData.path,
          component: curData.component,
          icon: curData.icon,
          sort: curData.sort,
          hidden: curData.hidden,
          perms: curData.perms,
          menuType: curData.menuType
        };
        if (curData.id) await updateMenu(curData.id, payload);
        else await createMenu(payload);
        message(`您${title}了菜单名称为${curData.name}的这条数据`, {
          type: "success"
        });
        load();
      }
    });
  }

  async function handleDelete(row) {
    try {
      await deleteMenu(row.id);
      message(`您删除了菜单名称为${row.name}的这条数据`, { type: "success" });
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
    handleDelete
  };
}
