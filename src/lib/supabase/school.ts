// Braintiq keeps one Auth directory. Only school-prefixed API objects are used.
export const sharedAuth = () => process.env.NEXT_PUBLIC_SHARED_AUTH === "true";
export const schoolApiSchema = () =>
  sharedAuth() ? "public" : process.env.NEXT_PUBLIC_SCHOOL_SCHEMA || "public";
export function schoolBucket(
  name:
    "public-media" | "restricted-media" | "teaching-materials" | "staff-files",
) {
  return sharedAuth() ? `tebogwana-${name}` : name;
}
export function schoolClient<T extends object>(client: T): T {
  if (!sharedAuth()) return client;
  return new Proxy(client, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if ((key === "from" || key === "rpc") && typeof value === "function")
        return (name: string, ...args: unknown[]) =>
          value.call(target, `tebogwana_${name}`, ...args);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}
