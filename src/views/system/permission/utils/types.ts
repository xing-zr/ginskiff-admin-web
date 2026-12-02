interface FormItemProps {
  id?: number;
  code: string;
  name: string;
  module: string;
  permType: number;
  status: number;
  sort: number;
  remark: string;
}

interface FormProps {
  formInline: FormItemProps;
}

export type { FormItemProps, FormProps };
