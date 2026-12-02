interface OptionItem {
  id: number;
  name: string;
  children?: OptionItem[];
}

interface FormItemProps {
  id?: number;
  username: string;
  password: string;
  nickname: string;
  status: number;
  deptId?: number;
  roleIds: number[];
  deptOptions: OptionItem[];
  roleOptions: OptionItem[];
}

interface FormProps {
  formInline: FormItemProps;
}

export type { FormItemProps, FormProps };
