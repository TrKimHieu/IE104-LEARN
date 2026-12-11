let owner = '';

/** Gọi mỗi khi đổi người đăng nhập, trước khi màn hình của người đó được dựng. */
export function setStorageOwner(userId: string): void {
  owner = userId;
}

/** Khóa localStorage riêng cho người đang đăng nhập: dùng chung trình duyệt không lẫn dữ liệu. */
export function userKey(base: string): string {
  return owner ? `${base}.${owner}` : base;
}
