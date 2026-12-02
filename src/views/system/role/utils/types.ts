interface OptionItem {
  id: number;
  name: string;
  perms?: string;
  children?: OptionItem[];
}

interface PermissionItem {
  id: number;
  code: string;
  module: string;
}

interface FormItemProps {
  id?: number;
  name: string;
  code: string;
  remark: string;
  status: number;
  permissionIds: number[];
  menuIds: number[];
  permissionList: PermissionItem[];
  menuOptions: OptionItem[];
}

interface FormProps {
  formInline: FormItemProps;
}

export type { FormItemProps, FormProps };
