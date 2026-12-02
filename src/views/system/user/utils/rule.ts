import type { FormRules } from "element-plus";

export function createFormRules(isEdit: boolean): FormRules {
  return {
    username: [{ required: true, message: "用户名为必填项", trigger: "blur" }],
    password: isEdit
      ? []
      : [{ required: true, message: "密码为必填项", trigger: "blur" }]
  };
}
