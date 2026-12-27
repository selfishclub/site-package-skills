// install.mjs가 쓰는 파일. 메인(유입 · UTM) 아래에 붙일 칸을 고른 순서대로 적는다.
import type { ComponentType } from "react";

export type Block = { id: string; title: string; Panel: ComponentType<{ days: number }> };
export const BLOCKS: Block[] = [];
