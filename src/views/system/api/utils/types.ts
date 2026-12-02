interface OptionItem {
  id: number;
  name: string;
  code?: string;
}

interface FormItemProps {
  id?: number;
  method: string;
  pathPattern: string;
  permissionId?: number;
  name: string;
  status: number;
  permissionOptions: OptionItem[];
}

interface FormProps {
  formInline: FormItemProps;
}

export type { FormItemProps, FormProps };
