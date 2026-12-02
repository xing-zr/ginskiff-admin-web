<script setup lang="ts">
import { ref } from "vue";
import ReCol from "@/components/ReCol";
import { formRules } from "./utils/rule";
import { FormProps } from "./utils/types";
import { usePublicHooks } from "../hooks";

const props = withDefaults(defineProps<FormProps>(), {
  formInline: () => ({
    method: "GET",
    pathPattern: "",
    permissionId: undefined,
    name: "",
    status: 1,
    permissionOptions: []
  })
});

const ruleFormRef = ref();
const { switchStyle } = usePublicHooks();
const newFormInline = ref(props.formInline);

function getRef() {
  return ruleFormRef.value;
}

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
        <el-form-item label="方法" prop="method">
          <el-select v-model="newFormInline.method" class="w-full">
            <el-option
              v-for="method in ['GET', 'POST', 'PUT', 'DELETE']"
              :key="method"
              :label="method"
              :value="method"
            />
          </el-select>
        </el-form-item>
      </re-col>
      <re-col :value="12" :xs="24" :sm="24">
        <el-form-item label="状态">
          <el-switch
            v-model="newFormInline.status"
            inline-prompt
            :active-value="1"
            :inactive-value="0"
            active-text="启用"
            inactive-text="停用"
            :style="switchStyle"
          />
        </el-form-item>
      </re-col>
      <re-col>
        <el-form-item label="路径" prop="pathPattern">
          <el-input
            v-model="newFormInline.pathPattern"
            clearable
            placeholder="请输入路径，需以 /api/ 开头"
          />
        </el-form-item>
      </re-col>
      <re-col>
        <el-form-item label="名称" prop="name">
          <el-input
            v-model="newFormInline.name"
            clearable
            placeholder="请输入接口名称"
          />
        </el-form-item>
      </re-col>
      <re-col>
        <el-form-item label="权限" prop="permissionId">
          <el-select
            v-model="newFormInline.permissionId"
            filterable
            class="w-full"
            placeholder="请选择权限"
          >
            <el-option
              v-for="item in newFormInline.permissionOptions"
              :key="item.id"
              :label="`${item.name}（${item.code}）`"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </re-col>
    </el-row>
  </el-form>
</template>
