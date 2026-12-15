export const MODEL = "gemini-3.5-flash-lite";
export const CATEGORY = "project";
export type IdeaInput = {
  topic: string;
  constraints: string;
  categoryId: string;
};
export type IdeaRecord = IdeaInput & {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  savedAt: string | null;
  modelId: string;
  // 사용자가 제목이나 본문을 직접 고친 시각
  updatedAt?: string;
};
