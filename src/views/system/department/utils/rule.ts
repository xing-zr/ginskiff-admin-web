import type { FormRules } from "element-plus";

export const formRules: FormRules = {
  name: [{ required: true, message: "部门名称为必填项", trigger: "blur" }]
};
