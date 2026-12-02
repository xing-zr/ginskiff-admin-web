import { http } from "@/utils/http";

type Body<T> = { code: number; message: string; data: T };
type Page<T> = { list: T[]; total: number; page: number; pageSize: number };

async function request<T>(method: "get" | "post" | "put" | "delete", url: string, param?: object) {
  const res = await http.request<Body<T>>(method, url, param);
  return res.data;
}

export const fetchUsers = (params: object) =>
  request<Page<any>>("get", "/api/admin/users", { params });
export const getUser = (id: number) => request<any>("get", `/api/admin/users/${id}`);
export const createUser = (data: object) =>
  request("post", "/api/admin/users", { data });
export const updateUser = (id: number, data: object) =>
  request("put", `/api/admin/users/${id}`, { data });
export const deleteUser = (id: number) =>
  request("delete", `/api/admin/users/${id}`);

export const fetchRoles = (params: object) =>
  request<Page<any>>("get", "/api/admin/roles", { params });
export const rolesAll = () => request<any[]>("get", "/api/admin/roles/all");
export const getRole = (id: number) => request<any>("get", `/api/admin/roles/${id}`);
export const createRole = (data: object) =>
  request("post", "/api/admin/roles", { data });
export const updateRole = (id: number, data: object) =>
  request("put", `/api/admin/roles/${id}`, { data });
export const deleteRole = (id: number) =>
  request("delete", `/api/admin/roles/${id}`);

export const menusTree = () => request<any[]>("get", "/api/admin/menus");
export const createMenu = (data: object) =>
  request("post", "/api/admin/menus", { data });
export const updateMenu = (id: number, data: object) =>
  request("put", `/api/admin/menus/${id}`, { data });
export const deleteMenu = (id: number) =>
  request("delete", `/api/admin/menus/${id}`);

export const deptsTree = () => request<any[]>("get", "/api/admin/depts");
export const createDept = (data: object) =>
  request("post", "/api/admin/depts", { data });
export const updateDept = (id: number, data: object) =>
  request("put", `/api/admin/depts/${id}`, { data });
export const deleteDept = (id: number) =>
  request("delete", `/api/admin/depts/${id}`);

export const permissionsTree = () =>
  request<any[]>("get", "/api/admin/permissions/tree");
export const permissionsAll = () =>
  request<any[]>("get", "/api/admin/permissions/all");
export const fetchPermissions = (params: object) =>
  request<Page<any>>("get", "/api/admin/permissions", { params });
export const createPermission = (data: object) =>
  request("post", "/api/admin/permissions", { data });
export const updatePermission = (id: number, data: object) =>
  request("put", `/api/admin/permissions/${id}`, { data });
export const deletePermission = (id: number) =>
  request("delete", `/api/admin/permissions/${id}`);

export const fetchAPIs = (params: object) =>
  request<Page<any>>("get", "/api/admin/apis", { params });
export const createAPI = (data: object) =>
  request("post", "/api/admin/apis", { data });
export const updateAPI = (id: number, data: object) =>
  request("put", `/api/admin/apis/${id}`, { data });
export const deleteAPI = (id: number) =>
  request("delete", `/api/admin/apis/${id}`);
export const reloadAPIs = () => request("post", "/api/admin/apis/reload");

export const fetchLoginLogs = (params: object) =>
  request<Page<any>>("get", "/api/admin/login-logs", { params });
export const fetchOpLogs = (params: object) =>
  request<Page<any>>("get", "/api/admin/op-logs", { params });
export type RuntimeLogEntry = {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
  modTime: string;
};

export type RuntimeLogChunk = {
  path: string;
  size: number;
  mode: string;
  content: string;
  startLine?: number;
  lineCount?: number;
  hasMoreBefore: boolean;
  hasMoreAfter: boolean;
  rangeStartByte?: number;
  rangeEndByte?: number;
  byteOffset?: number;
  byteLength?: number;
  nextByteOffset?: number;
  byteEof?: boolean;
};

export const fetchRuntimeLogs = (path = "") =>
  request<{ items: RuntimeLogEntry[] }>("get", "/api/admin/runtime-logs", {
    params: { path }
  });

export const fetchRuntimeLogChunk = (params: Record<string, string | number>) =>
  request<RuntimeLogChunk>("get", "/api/admin/runtime-logs/content", { params });
