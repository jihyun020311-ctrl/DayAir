# ☀️ DayAir

**AI 기반 날씨 분석 및 스마트 일정 관리 서비스**

장안대학교 AI융합과 | 2026 Capstone Design Project

## 📌 Project Overview

DayAir는 날씨, 대기 환경 정보, 일정 관리 및 인공지능을 하나의 서비스로 통합한 웹 애플리케이션입니다.

단순한 날씨 정보 제공을 넘어 사용자의 일정과 외부 환경을 고려하여 외출 계획과 준비를 돕는 것을 목표로 개발했습니다.

## 🎯 Project Goals

- 날씨와 일정 관리 기능의 통합
- AI를 활용한 외출 쾌적도 분석
- 상황에 따른 외출 준비 및 행동 추천
- 직관적이고 편리한 사용자 인터페이스 제공

## ✨ Main Features

| Feature | Description |
|---|---|
| Weather Information | 현재 날씨 및 시간별 예보 제공 |
| Air Quality | 미세먼지 및 초미세먼지 정보 제공 |
| AI Comfort Score | 환경 데이터를 기반으로 외출 쾌적도 분석 |
| Smart Calendar | 날씨 정보와 연계된 일정 관리 |
| Schedule & Memo | 일정, 메모 및 체크리스트 관리 |
| AI Assistant | Gemma 기반 외출 및 일정 관련 추천 |
| Smart Notification | 등록된 일정에 대한 알림 제공 |
| Multilingual Support | 한국어 및 영어 지원 |
| Responsive Design | PC 및 모바일 환경 지원 |

## 🛠️ Tech Stack

| Category | Technology |
|---|---|
| Frontend | React, JavaScript, HTML, CSS |
| Backend | Node.js |
| Database | SQLite, Oracle |
| AI Model | Gemma 4, MLP |
| AI Runtime | llama.cpp |
| External API | 기상청 API, AirKorea API |
| Build Tool | Vite |
| Development Tools | VS Code, GitHub |

## 🧠 AI System

DayAir는 환경 데이터를 분석하는 MLP 모델과 자연어 추천을 생성하는 Gemma 모델을 활용합니다.

**MLP (Multi-Layer Perceptron)**

기온, 습도, 강수량, 풍속, 미세먼지 등의 환경 정보를 분석하여 0~100점의 외출 쾌적도 점수를 산출합니다.

**Gemma 4**

로컬 환경에서 실행되는 언어 모델을 활용하여 사용자 질문과 환경 정보를 기반으로 외출 준비 및 행동에 관한 추천을 제공합니다.

## ⚙️ System Architecture

```text
Weather API / AirKorea API
            ↓
     Data Preprocessing
            ↓
    MLP Comfort Analysis
            ↓
    Gemma AI Recommendation
            ↓
     DayAir Web Service
```

## 👩‍💻 My Contribution

3인 팀으로 진행한 캡스톤 프로젝트입니다.

**담당 업무**

- DayAir 서비스 기획 및 주요 기능 설계

- 사용자 중심의 UI/UX 설계 및 화면 개선

- PC 및 모바일 환경에 대응하는 반응형 인터페이스 개선

- 날씨 데이터와 AI 추천 기능의 서비스 연동

- 한국어·영어 다국어 지원 및 번역 오류 개선

- 데이터베이스 연동 및 시스템 오류 해결

- 서비스 기능 테스트 및 최종 사용자 경험 개선

## 📂 Project Structure

```text
DayAir/
├── public/
├── scripts/
├── server/
├── src/
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
```

## 🚀 Getting Started

프로젝트 다운로드

```bash
git clone https://github.com/jihyun020311-ctrl/DayAir.git
cd DayAir
```

패키지 설치

```bash
npm install
```

개발 서버 실행

```bash
npm run dev
```

**Note**

전체 기능을 실행하려면 별도의 환경변수 설정, 기상청 및 AirKorea API 키, 데이터베이스 설정, 로컬 Gemma 모델 실행 환경이 필요합니다.

보안 및 파일 용량 문제로 실제 환경설정 파일, 사용자 데이터베이스, AI 모델 파일은 저장소에 포함하지 않았습니다.

## 📷 Screenshots

실제 서비스 실행 화면 첨부 예정

- Home
- Calendar
- Schedule & Memo
- AI Assistant
- Settings

## 📊 Project Status

**Capstone Project Completed**

캡스톤 프로젝트 개발 및 시연을 완료했습니다.

## 🔮 Future Improvements

- AI 추천 정확도 및 응답 속도 개선
- 데이터베이스 연동 안정화
- 사용자 인터페이스 및 접근성 개선
- 서비스 배포 환경 구축

## 🎓 About

- University: Jangan University
- Department: AI Convergence
- Project: Capstone Design
- Year: 2026
- Team: 3 Members

**DayAir — 날씨와 일정을 연결하여 더 편리한 하루를 만드는 AI 서비스**
