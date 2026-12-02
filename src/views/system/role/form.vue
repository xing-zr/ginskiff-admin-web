<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";
import ReCol from "@/components/ReCol";
import { formRules } from "./utils/rule";
import { FormProps } from "./utils/types";
import { usePublicHooks } from "../hooks";

const props = withDefaults(defineProps<FormProps>(), {
  formInline: () => ({
    name: "",
    code: "",
    remark: "",
    status: 1,
    permissionIds: [],
    menuIds: [],
    permissionList: [],
    menuOptions: []
  })
});

const ruleFormRef = ref();
const menuTreeRef = ref();
const { switchStyle } = usePublicHooks();
const newFormInline = ref(props.formInline);
const treeProps = { label: "name", children: "children" };

function getRef() {
  return ruleFormRef.value;
}

function collectMenus(nodes: any[] = [], out: any[] = []) {
  nodes.forEach(node => {
    out.push(node);
    collectMenus(node.children || [], out);
  });
  return out;
}

function syncChecked() {
  const checked = menuTreeRef.value?.getCheckedKeys?.(false) || [];
  const half = menuTreeRef.value?.getHalfCheckedKeys?.() || [];
  const menuIds = [...checked, ...half];
  newFormInline.value.menuIds = menuIds;

  const selected = new Set(menuIds);
  const codes = new Set(
    collectMenus(newFormInline.value.menuOptions)
      .filter(item => selected.has(item.id) && item.perms)
      .map(item => item.perms)
  );
  const modules = new Set(
    (newFormInline.value.permissionList || [])
      .filter(item => codes.has(item.code))
      .map(item => item.module)
  );
  newFormInline.value.permissionIds = (
    newFormInline.value.permissionList || []
  )
    .filter(item => modules.has(item.module) || codes.has(item.code))
    .map(item => item.id);
}

onMounted(() => {
  nextTick(() => {
    menuTreeRef.value?.setCheckedKeys?.(newFormInline.value.menuIds || []);
    syncChecked();
  });
});

defineExpose({ getRef });
</script>

<template>
  <el-form
    ref="ruleFormRef"
    :model="newFormInline"
    :rules="formRules"
    label-width="82px"
  >
    <el-row :gutter="30">
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="角色名称" prop="name">
          <el-input
            v-model="newFormInline.name"
            clearable
            placeholder="请输入角色名称"
          />
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="角色标识" prop="code">
          <el-input
            v-model="newFormInline.code"
            clearable
            placeholder="请输入角色标识"
            :disabled="newFormInline.code === 'super_admin'"
          />
        </el-form-item>
      </re-col>
      <re-col>
        <el-form-item label="备注">
          <el-input
            v-model="newFormInline.remark"
            placeholder="请输入备注信息"
            type="textarea"
          />
        </el-form-item>
      </re-col>
      <re-col>
        <el-form-item label="状态">
          <el-switch
            v-model="newFormInline.status"
            inline-prompt
            :active-value="1"
            :inactive-value="0"
            active-text="启用"
            inactive-text="停用"
            :disabled="newFormInline.code === 'super_admin'"
            :style="switchStyle"
          />
        </el-form-item>
      </re-col>
      <re-col>
        <el-form-item label="菜单权限">
          <el-tree
            ref="menuTreeRef"
            class="role-perm-tree"
            :data="newFormInline.menuOptions"
            show-checkbox
            node-key="id"
            default-expand-all
            :props="treeProps"
            @check="syncChecked"
          />
        </el-form-item>
      </re-col>
    </el-row>
  </el-form>
</template>

<style lang="scss" scoped>
.role-perm-tree {
  width: 100%;
  max-height: 320px;
  padding: 4px 8px;
  overflow: auto;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;
}
</style>
