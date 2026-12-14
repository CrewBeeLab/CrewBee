export function unwrapSdkResponse<T>(value: T | { data: T }): T {
  if (typeof value === "object" && value !== null && "error" in value && value.error != null) {
    throw new Error(`OpenCode request failed: ${JSON.stringify(value.error)}`);
  }
  if (typeof value === "object" && value !== null && "data" in value) {
    return value.data;
  }

  return value;
}
