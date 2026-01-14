# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Xcap은 X (Twitter) 포스트를 아름다운 그라디언트 배경과 함께 캡쳐하는 Chrome 확장 프로그램입니다.

## Commands

```bash
# 개발 서버 실행 (Hot reload 지원)
npm run dev

# 프로덕션 빌드
npm run build

# 빌드 미리보기
npm run preview
```

빌드 결과물은 `dist/` 폴더에 생성되며, Chrome에서 "압축해제된 확장 프로그램을 로드합니다"로 설치할 수 있습니다.

## Architecture

### Chrome Extension 구조 (Manifest V3)

```
src/
├── background/index.ts   # Service Worker - 화면 캡쳐 및 이미지 처리
├── content/              # X.com에 주입되는 Content Script
│   ├── index.ts          # 진입점, MutationObserver로 새 트윗 감지
│   ├── button.ts         # "..." 메뉴에 Xcap 캡쳐 옵션 주입
│   └── extractor.ts      # 트윗 영역 추출 및 캡쳐 요청
├── editor/               # 에디터 페이지 (React SPA)
│   ├── App.tsx           # 메인 레이아웃 (Preview + Controls)
│   └── components/       # Preview, Controls, GradientPicker, ExportButtons
└── shared/               # 공유 모듈
    ├── types.ts          # TweetData, EditorSettings 타입 정의
    ├── storage.ts        # chrome.storage.local 래퍼
    └── gradients.ts      # 그라디언트 프리셋 정의
```

### 데이터 흐름

1. **Content Script**: X.com에서 트윗의 "..." 버튼 클릭 → "Capture with Xcap" 메뉴 아이템 주입
2. **Capture Request**: `chrome.runtime.sendMessage`로 Background에 캡쳐 요청 (트윗 영역 좌표 포함)
3. **Background Worker**: `chrome.tabs.captureVisibleTab`으로 화면 캡쳐 → OffscreenCanvas로 크롭 및 스케일링 → `chrome.storage.local`에 저장
4. **Editor Page**: 저장된 이미지 로드 → 배경/패딩/라운드 커스터마이징 → PNG 내보내기

### 주요 설계 결정

- **OUTPUT_SCALE = 4**: 고해상도 출력을 위해 캡쳐 이미지를 4배 스케일링
- **WeakRef**: `button.ts`에서 현재 트윗 참조 시 메모리 누수 방지
- **Settings Cache (TTL 5초)**: `storage.ts`에서 설정 읽기 성능 최적화
- **#layers 오버레이 숨김**: 캡쳐 시 드롭다운/모달이 트윗을 가리지 않도록 처리

### Tech Stack

- Vite + @crxjs/vite-plugin (Chrome Extension 번들링)
- React 19 + TypeScript
- Tailwind CSS v4
- Chrome Extension Manifest V3
