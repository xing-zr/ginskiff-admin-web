import { http } from "@/utils/http";

type MenuNode = {
  name: string;
  path: string;
  component: string;
  redirect: string;
  icon: string;
  sort: number;
  hidden: boolean;
  perms: string;
  menuType: number;
  children?: MenuNode[];
};

function toIcon(icon: string) {
  if (!icon) return "";
  if (icon.includes(":") || icon.includes("/")) return icon;
  return (
    "ep:" +
    icon
      .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
      .replace(/_/g, "-")
      .toLowerCase()
  );
}

function routeName(path: string) {
  const name = path
    .split("/")
    .filter(Boolean)
    .map(part => part.replace(/(^|-)(\w)/g, (_, _dash, char) => char.toUpperCase()))
    .join("");
  return name || "Root";
}

export function menusToRoutes(menus: MenuNode[] = []) {
  return (menus || [])
    .filter(menu => menu.menuType !== 3 && menu.path !== "/dashboard")
    .map(menu => {
      const children = menusToRoutes(menu.children || []);
      const route: any = {
        path: menu.path,
        name: routeName(menu.path),
        meta: {
          title: menu.name,
          icon: toIcon(menu.icon),
          rank: menu.sort,
          showLink: !menu.hidden,
          auths: (menu.children || [])
            .filter(child => child.menuType === 3)
            .map(child => child.perms)
            .filter(Boolean)
        }
      };
      if (menu.redirect) route.redirect = menu.redirect;
      if (menu.menuType === 2 && menu.component && menu.component !== "Layout") {
        route.component = menu.component;
      }
      if (children.length) route.children = children;
      return route;
    });
}

export const getAsyncRoutes = async () => {
  const res = await http.request<{ data: { menus: MenuNode[] } }>(
    "get",
    "/api/auth/profile"
  );
  return { data: menusToRoutes(res.data?.menus || []) };
};
