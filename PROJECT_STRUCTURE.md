# 프로젝트 구조 가이드

이 문서는 생성된 파일들을 프로젝트 폴더에 어떻게 배치할지 설명합니다.

## 디렉토리 구조

```
lafenice-onboarding/
│
├── api/
│   └── generate-avatar.js
│
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   │
│   ├── context/
│   │   └── AppContext.jsx
│   │
│   ├── hooks/
│   │   └── useCamera.js
│   │
│   ├── components/
│   │   ├── PhoneFrame.jsx
│   │   ├── StatusBar.jsx
│   │   ├── BrandMark.jsx
│   │   ├── GlassButton.jsx
│   │   ├── BackButton.jsx
│   │   └── FaceMeshOverlay.jsx
│   │
│   ├── screens/
│   │   ├── LoginScreen.jsx
│   │   ├── CameraCaptureScreen.jsx
│   │   ├── AvatarGenerationScreen.jsx
│   │   └── AvatarResultScreen.jsx
│   │
│   ├── services/
│   │   └── avatar.js
│   │
│   └── styles/
│       └── index.css
│
├── index.html
├── vite.config.js
├── vercel.json
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

## 파일 배치 절차

### 1. 기본 파일들 (root)

```bash
# index.html, vite.config.js, vercel.json, package.json 등을 프로젝트 루트에 복사
cp index.html /path/to/lafenice-onboarding/
cp vite.config.js /path/to/lafenice-onboarding/
cp vercel.json /path/to/lafenice-onboarding/
cp package.json /path/to/lafenice-onboarding/
cp .env.example /path/to/lafenice-onboarding/
cp .gitignore /path/to/lafenice-onboarding/
cp README.md /path/to/lafenice-onboarding/
```

### 2. API 함수

```bash
mkdir -p /path/to/lafenice-onboarding/api
cp api_generate-avatar.js /path/to/lafenice-onboarding/api/generate-avatar.js
```

### 3. src 폴더 구조

```bash
mkdir -p /path/to/lafenice-onboarding/src/{context,hooks,components,screens,services,styles}

# main.jsx, App.jsx
cp src_main.jsx /path/to/lafenice-onboarding/src/main.jsx
cp src_App.jsx /path/to/lafenice-onboarding/src/App.jsx

# context
cp src_context_AppContext.jsx /path/to/lafenice-onboarding/src/context/AppContext.jsx

# hooks
cp src_hooks_useCamera.js /path/to/lafenice-onboarding/src/hooks/useCamera.js

# components
cp src_components_PhoneFrame.jsx /path/to/lafenice-onboarding/src/components/PhoneFrame.jsx
cp src_components_StatusBar.jsx /path/to/lafenice-onboarding/src/components/StatusBar.jsx
cp src_components_BrandMark.jsx /path/to/lafenice-onboarding/src/components/BrandMark.jsx
cp src_components_GlassButton.jsx /path/to/lafenice-onboarding/src/components/GlassButton.jsx
cp src_components_BackButton.jsx /path/to/lafenice-onboarding/src/components/BackButton.jsx
cp src_components_FaceMeshOverlay.jsx /path/to/lafenice-onboarding/src/components/FaceMeshOverlay.jsx

# screens
cp src_screens_LoginScreen.jsx /path/to/lafenice-onboarding/src/screens/LoginScreen.jsx
cp src_screens_CameraCaptureScreen.jsx /path/to/lafenice-onboarding/src/screens/CameraCaptureScreen.jsx
cp src_screens_AvatarGenerationScreen.jsx /path/to/lafenice-onboarding/src/screens/AvatarGenerationScreen.jsx
cp src_screens_AvatarResultScreen.jsx /path/to/lafenice-onboarding/src/screens/AvatarResultScreen.jsx

# services
cp src_services_avatar.js /path/to/lafenice-onboarding/src/services/avatar.js

# styles
cp src_styles_index.css /path/to/lafenice-onboarding/src/styles/index.css
```

## 자동 배치 (Bash 스크립트)

다음 스크립트를 실행하면 모든 파일을 자동으로 배치합니다:

```bash
#!/bin/bash

# 프로젝트 루트 설정
PROJECT_ROOT="/path/to/lafenice-onboarding"
SOURCE_ROOT="/path/to/outputs"

# 디렉토리 생성
mkdir -p "$PROJECT_ROOT"/{api,src/{context,hooks,components,screens,services,styles}}

# Root 파일들
cp "$SOURCE_ROOT"/{index.html,vite.config.js,vercel.json,package.json,.env.example,.gitignore,README.md} "$PROJECT_ROOT"/

# API
cp "$SOURCE_ROOT"/api_generate-avatar.js "$PROJECT_ROOT"/api/generate-avatar.js

# src 폴더
cp "$SOURCE_ROOT"/src_main.jsx "$PROJECT_ROOT"/src/main.jsx
cp "$SOURCE_ROOT"/src_App.jsx "$PROJECT_ROOT"/src/App.jsx

# context
cp "$SOURCE_ROOT"/src_context_AppContext.jsx "$PROJECT_ROOT"/src/context/AppContext.jsx

# hooks
cp "$SOURCE_ROOT"/src_hooks_useCamera.js "$PROJECT_ROOT"/src/hooks/useCamera.js

# components
cp "$SOURCE_ROOT"/src_components_*.jsx "$PROJECT_ROOT"/src/components/

# screens
cp "$SOURCE_ROOT"/src_screens_*.jsx "$PROJECT_ROOT"/src/screens/

# services
cp "$SOURCE_ROOT"/src_services_avatar.js "$PROJECT_ROOT"/src/services/avatar.js

# styles
cp "$SOURCE_ROOT"/src_styles_index.css "$PROJECT_ROOT"/src/styles/index.css

echo "✓ 모든 파일이 배치되었습니다."
echo "다음을 실행하세요:"
echo "  cd $PROJECT_ROOT"
echo "  npm install"
echo "  npm run dev"
```

## 설치 및 실행

```bash
cd /path/to/lafenice-onboarding

# 의존성 설치
npm install

# 환경변수 설정
cp .env.example .env.local
# .env.local 편집: OPENAI_API_KEY 추가

# 개발 서버 실행
npm run dev

# http://localhost:5173 에서 앱 열기
```

## 빌드 및 배포

```bash
# 프로덕션 빌드
npm run build

# 빌드 미리보기
npm run preview

# GitHub에 푸시 (Vercel 자동 배포)
git init
git add .
git commit -m "Initial LAFENICE commit"
git remote add origin https://github.com/YOUR_USERNAME/lafenice-onboarding.git
git push -u origin main
```

## 파일명 변환 규칙

생성된 파일명의 언더스코어(`_`)는 슬래시(`/`)로 변환됩니다:

- `src_main.jsx` → `src/main.jsx`
- `src_context_AppContext.jsx` → `src/context/AppContext.jsx`
- `src_screens_LoginScreen.jsx` → `src/screens/LoginScreen.jsx`
- `api_generate-avatar.js` → `api/generate-avatar.js`

## 확인 사항

배치 후 다음 구조가 맞는지 확인하세요:

```bash
tree -I 'node_modules|dist' /path/to/lafenice-onboarding
```

출력:

```
lafenice-onboarding/
├── api
│   └── generate-avatar.js
├── src
│   ├── main.jsx
│   ├── App.jsx
│   ├── context
│   │   └── AppContext.jsx
│   ├── hooks
│   │   └── useCamera.js
│   ├── components
│   │   ├── BackButton.jsx
│   │   ├── BrandMark.jsx
│   │   ├── FaceMeshOverlay.jsx
│   │   ├── GlassButton.jsx
│   │   ├── PhoneFrame.jsx
│   │   └── StatusBar.jsx
│   ├── screens
│   │   ├── AvatarGenerationScreen.jsx
│   │   ├── AvatarResultScreen.jsx
│   │   ├── CameraCaptureScreen.jsx
│   │   └── LoginScreen.jsx
│   ├── services
│   │   └── avatar.js
│   └── styles
│       └── index.css
├── index.html
├── vite.config.js
├── vercel.json
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

모두 맞으면 `npm install` 후 `npm run dev`로 실행하면 됩니다!
