import type { FormRules } from "element-plus";

export const formRules: FormRules = {
  name: [{ required: true, message: "角色名称为必填项", trigger: "blur" }],
  code: [{ required: true, message: "角色标识为必填项", trigger: "blur" }]
};
