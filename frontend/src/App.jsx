import "./App.css";

const nextSteps = [
  "백엔드 Express 서버 생성",
  "/api/v1/health 엔드포인트 추가",
  "인증, 권한, DB 구조 단계별 연결"
];

export default function App() {
  return (
    <main className="app-shell">
      <section className="status-panel" aria-labelledby="app-title">
        <p className="eyebrow">cc_pda MVP</p>
        <h1 id="app-title">공사 일정관리 서비스</h1>
        <p className="summary">
          React + Vite 프론트엔드 기본 구조가 준비되었습니다.
        </p>
        <div className="status-grid" aria-label="현재 구성 상태">
          <div>
            <span>Frontend</span>
            <strong>React + Vite</strong>
          </div>
          <div>
            <span>Backend</span>
            <strong>준비 예정</strong>
          </div>
          <div>
            <span>Demo</span>
            <strong>legacy 보존</strong>
          </div>
        </div>
        <ol className="next-list">
          {nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
    </main>
  );
}
