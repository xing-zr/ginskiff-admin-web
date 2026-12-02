import type { FormRules } from "element-plus";

export const formRules: FormRules = {
  method: [{ required: true, message: "请选择请求方法", trigger: "change" }],
  pathPattern: [
    { required: true, message: "路径为必填项", trigger: "blur" },
    {
      pattern: /^\/api\//,
      message: "路径需以 /api/ 开头",
      trigger: "blur"
    }
  ],
  name: [{ required: true, message: "名称为必填项", trigger: "blur" }],
  permissionId: [{ required: true, message: "请选择权限", trigger: "change" }]
};
