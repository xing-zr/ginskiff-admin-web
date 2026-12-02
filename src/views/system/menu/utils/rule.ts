import type { FormRules } from "element-plus";

export const formRules: FormRules = {
  name: [{ required: true, message: "菜单名称为必填项", trigger: "blur" }],
  menuType: [{ required: true, message: "请选择菜单类型", trigger: "change" }]
};
