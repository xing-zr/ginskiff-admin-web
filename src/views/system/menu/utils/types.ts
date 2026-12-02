interface FormItemProps {
  id?: number;
  higherMenuOptions: Record<string, unknown>[];
  parentId?: number;
  name: string;
  path: string;
  component: string;
  icon: string;
  sort: number;
  hidden: boolean;
  perms: string;
  menuType: number;
}

interface FormProps {
  formInline: FormItemProps;
}

export type { FormItemProps, FormProps };
