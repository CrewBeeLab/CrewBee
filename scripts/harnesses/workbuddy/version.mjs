export const defaultPreviewVersion = "0.1.0-preview.2";

const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;

export function validVersion(value) {
  if (typeof value !== "string") return false;
  const match = value.match(semver);
  return !!match && !match[4]?.split(".").some((part) => /^0\d+$/.test(part));
}

export const releaseTag = (version) => `workbuddy-v${version}`;
