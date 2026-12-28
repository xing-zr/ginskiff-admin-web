import dayjs from "dayjs";
import {
  computed,
  h,
  reactive,
  watch,
  type Component,
  type Ref
} from "vue";
import { useDark, deviceDetection } from "@pureadmin/utils";
import type { PaginationProps } from "@pureadmin/table";
import { addDialog } from "@/components/ReDialog";
import { message } from "@/utils/message";
import { useAppStoreHook } from "@/store/modules/app";

export type MobileTableColumn = TableColumnList[number] & {
  hideOnMobile?: boolean;
};

export function useMobile() {
  const appStore = useAppStoreHook();
  return computed(() => appStore.device === "mobile");
}

/** 手机上取消固定列，并按 hideOnMobile 隐藏次要列 */
export function useMobileColumns(columns: MobileTableColumn[]) {
  const isMobile = useMobile();
  const adapted = computed<TableColumnList>(() =>
    columns.map(column => {
      const { hideOnMobile, ...rest } = column;
      return {
        ...rest,
        hide: Boolean(rest.hide) || (isMobile.value && Boolean(hideOnMobile)),
        fixed: isMobile.value ? undefined : rest.fixed
      };
    })
  );
  return { isMobile, columns: adapted };
}

export function bindMobilePagination(
  pagination: PaginationProps,
  isMobile: Ref<boolean>
) {
  watch(
    isMobile,
    mobile => {
      pagination.layout = mobile
        ? "prev, pager, next"
        : "total, sizes, prev, pager, next";
      pagination.align = mobile ? "center" : "right";
    },
    { immediate: true }
  );
}

export function usePublicHooks() {
  const { isDark } = useDark();

  const switchStyle = computed(() => {
    return {
      "--el-switch-on-color": "#6abe39",
      "--el-switch-off-color": "#e84749"
    };
  });

  const tagStyle = computed(() => {
    return (status: number) => {
      return status === 1
        ? {
            "--el-tag-text-color": isDark.value ? "#6abe39" : "#389e0d",
            "--el-tag-bg-color": isDark.value ? "#172412" : "#f6ffed",
            "--el-tag-border-color": isDark.value ? "#274a17" : "#b7eb8f"
          }
        : {
            "--el-tag-text-color": isDark.value ? "#e84749" : "#cf1322",
            "--el-tag-bg-color": isDark.value ? "#2b1316" : "#fff1f0",
            "--el-tag-border-color": isDark.value ? "#58191c" : "#ffa39e"
          };
    };
  });

  return {
    isDark,
    switchStyle,
    tagStyle
  };
}

export function formatTime(value?: string) {
  if (!value) return "";
  const time = dayjs(value);
  return time.isValid() ? time.format("YYYY-MM-DD HH:mm:ss") : String(value);
}

export function notifyError(error: unknown, fallback = "操作失败") {
  const text =
    typeof error === "object" &&
    error &&
    "message" in error &&
    (error as { message?: string }).message
      ? String((error as { message: string }).message)
      : fallback;
  message(text, { type: "error" });
}

export function createPagination() {
  return reactive<PaginationProps>({
    total: 0,
    pageSize: 10,
    currentPage: 1,
    pageSizes: [10, 20, 50, 100],
    background: true,
    align: "right",
    layout: "total, sizes, prev, pager, next"
  });
}

export function filterTree<T extends { name?: string; children?: T[] }>(
  nodes: T[] = [],
  keyword = ""
) {
  const text = keyword.trim();
  if (!text) return nodes || [];
  const walk = (list: T[]): T[] => {
    const out: T[] = [];
    (list || []).forEach(node => {
      const children = walk(node.children || []);
      if ((node.name || "").includes(text) || children.length) {
        out.push({ ...node, children });
      }
    });
    return out;
  };
  return walk(nodes || []);
}

export function omitTreeNode<T extends { id?: number; children?: T[] }>(
  nodes: T[] = [],
  id?: number
): T[] {
  if (!id) return nodes || [];
  return (nodes || [])
    .filter(node => node.id !== id)
    .map(node => ({
      ...node,
      children: omitTreeNode(node.children || [], id)
    }));
}

type EditorOptions = {
  title: string;
  width?: string;
  formInline: Record<string, any>;
  formRef: Ref<any>;
  form: Component;
  submit: (data: any) => Promise<void>;
};

/** 打开新增/修改弹框，表单组件需要暴露 getRef */
export function openEditor(options: EditorOptions) {
  addDialog({
    title: options.title,
    props: { formInline: options.formInline },
    width: options.width ?? "46%",
    draggable: true,
    fullscreen: deviceDetection(),
    fullscreenIcon: true,
    closeOnClickModal: false,
    sureBtnLoading: true,
    contentRenderer: () =>
      h(options.form, {
        ref: options.formRef,
        formInline: options.formInline
      }),
    beforeSure: (done, { closeLoading }) => {
      const formExpose = options.formRef.value?.getRef?.();
      if (!formExpose) {
        closeLoading();
        return;
      }
      formExpose.validate(async (valid: boolean) => {
        if (!valid) {
          closeLoading();
          return;
        }
        try {
          await options.submit(options.formInline);
          done();
        } catch (error) {
          closeLoading();
          notifyError(error, "保存失败");
        }
      });
    }
  });
}
