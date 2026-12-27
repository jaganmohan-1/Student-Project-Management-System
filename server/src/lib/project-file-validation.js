export const maxProjectFileSize = 10 * 1024 * 1024;
export const maxProjectFileBase64Length = Math.ceil(maxProjectFileSize / 3) * 4;
const allowedTypes = {
  ".pdf": {
    contentType: "application/pdf",
    matches: (data) => data.subarray(0, 5).toString("ascii") === "%PDF-",
  },
  ".png": {
    contentType: "image/png",
    matches: (data) => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  },
  ".jpg": {
    contentType: "image/jpeg",
    matches: (data) => data[0] === 255 && data[1] === 216 && data[2] === 255,
  },
  ".jpeg": {
    contentType: "image/jpeg",
    matches: (data) => data[0] === 255 && data[1] === 216 && data[2] === 255,
  },
  ".webp": {
    contentType: "image/webp",
    matches: (data) => data.subarray(0, 4).toString("ascii") === "RIFF"
      && data.subarray(8, 12).toString("ascii") === "WEBP",
  },
};

export function validateProjectFileUpload({ fileName, contentType, size, data }) {
  if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,199}$/.test(fileName) || fileName.includes("..")) {
    return { ok: false, error: "The file name is invalid." };
  }

  if (!Number.isInteger(size) || size < 1 || size > maxProjectFileSize) {
    return { ok: false, error: "Files must be no larger than 10 MB." };
  }

  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(data)) {
    return { ok: false, error: "The file data is invalid." };
  }

  const fileType = allowedTypes[`.${fileName.split(".").pop().toLowerCase()}`];
  if (!fileType || fileType.contentType !== contentType) {
    return { ok: false, error: "Only PDF, PNG, JPEG, or WebP files are supported." };
  }

  const buffer = Buffer.from(data, "base64");
  if (buffer.length !== size || !fileType.matches(buffer)) {
    return { ok: false, error: "The file content does not match its name, type, or size." };
  }

  return { ok: true, buffer };
}
