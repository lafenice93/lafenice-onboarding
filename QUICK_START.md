# ⚡ 5분 내 LAFENICE 실행하기

## 준비물

- Node.js 18+ 설치됨
- OpenAI API 키 (https://platform.openai.com/account/api-keys)
- 선택: GitHub 계정 (배포용)

## Step 1: 파일 배치 (2분)

모든 생성된 파일을 `lafenice-onboarding/` 폴더에 배치합니다.

```bash
# 프로젝트 폴더 생성
mkdir -p lafenice-onboarding/{api,src/{context,hooks,components,screens,services,styles}}
cd lafenice-onboarding

# 생성된 파일들을 다음과 같이 배치:
# - index.html, package.json, vite.config.js, vercel.json, .env.example, .gitignore, README.md → root
# - api_generate-avatar.js → api/generate-avatar.js
# - src_*.jsx / src_*.js / src_*.css → src/ 구조에 맞게
# (자세한 내용은 PROJECT_STRUCTURE.md 참고)
```

## Step 2: 의존성 설치 (1분)

```bash
npm install
```

## Step 3: 환경변수 설정 (1분)

```bash
cp .env.example .env.local
```

`.env.local` 파일을 열어서 OpenAI API 키를 추가:

```bash
OPENAI_API_KEY=sk_test_YOUR_KEY_HERE
```

## Step 4: 실행 (1분)

```bash
npm run dev
```

브라우저에서 **http://localhost:5173** 열기

---

## 테스트 흐름

1. **Login Screen** - "Continue with Apple" 클릭 (데모)
2. **Camera Screen** - 카메라 허용 → 얼굴 촬영
3. **Generation Screen** - "AI 아바타 생성 중..." 로딩 (30-60초)
4. **Result Screen** - 생성된 아바타 + IDENTITY 점수

---

## 문제 해결

### ❌ "OPENAI_API_KEY is not set"

→ `.env.local`에 키가 제대로 설정되었나요?
→ 개발 서버를 재시작하세요: `npm run dev`

### ❌ 카메라 "Not Allowed" 에러

→ `http://localhost:5173` (HTTPS/localhost만 지원)
→ 브라우저 카메라 권한 확인

### ❌ 생성 실패 "Invalid API key"

→ OpenAI 키가 유효한지 확인
→ 계정 크레딧이 있는지 확인: https://platform.openai.com/account/billing/overview

---

## 다음: Vercel 배포 (5분)

### 1. GitHub에 푸시

```bash
git init
git add .
git commit -m "Initial LAFENICE"
git remote add origin https://github.com/YOUR_USERNAME/lafenice-onboarding.git
git push -u origin main
```

### 2. Vercel에서 배포

1. https://vercel.com 로그인
2. "New Project" → GitHub repo 선택
3. Environment Variables에서 `OPENAI_API_KEY` 추가
4. "Deploy" 클릭

**완료!** 앱이 라이브입니다. https://your-app.vercel.app

---

## 주요 파일

| 파일 | 역할 |
|------|------|
| `src/main.jsx` | React 진입점 + 줌 차단 |
| `src/App.jsx` | 화면 라우팅 |
| `src/context/AppContext.jsx` | 전역 상태 관리 |
| `api/generate-avatar.js` | OpenAI API 호출 (서버) |
| `src/screens/*.jsx` | 4개 화면 컴포넌트 |
| `src/styles/index.css` | 모든 스타일 (디자인 토큰) |

---

## 다음 단계

- [ ] 실제 인증 구현 (Apple/Google/Email)
- [ ] 뷰티 추천 기능
- [ ] 헤어스타일 시뮬레이션
- [ ] 옷 추천 (Cody)
- [ ] 사용자 데이터 저장
- [ ] 분석 대시보드

---

**도움말:** README.md와 PROJECT_STRUCTURE.md에서 더 자세한 정보를 확인하세요!
