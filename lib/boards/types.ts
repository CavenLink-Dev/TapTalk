export type BoardPack = {
  version: number;
  checksum: string;
  updatedAt: string;
  categoryPresets: Record<string, string[]>;
};

export type BoardPackManifest = {
  version: number;
  checksum: string;
  updatedAt: string;
  path: string;
};
