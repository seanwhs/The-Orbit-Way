import raw from "@/data/book.json"

export type Chapter = (typeof raw.chapters)[number]
export const parts: string[] = raw.parts
export const chapters: Chapter[] = raw.chapters
export const getChapter = (n: number) => chapters.find((c) => c.n === n)
