export interface IStorageAdapter {
  save(
    stream: NodeJS.ReadableStream,
    destinationPath: string,
  ): Promise<{ path: string; url?: string }>;

  move(
    srcPath: string,
    destPath: string,
  ): Promise<{ path: string; url?: string }>;

  // Must be idempotent
  delete(path: string): Promise<void>;

  ensureDir(path: string): Promise<void>;
}
