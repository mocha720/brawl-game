<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
<title>2D 멀티플레이 액션 게임</title>
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Jua&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    background: #10122b;
    overflow: hidden;
    font-family: var(--font-body);
    color: #fff;
    width: 100%;
    height: 100%;
    touch-action: none;
    overscroll-behavior: none;
    -webkit-user-select: none;
    user-select: none;
  }
  #gameCanvas {
    display: block;
    margin: 20px auto 0 auto;
    background: #2c3e50;
    border: 3px solid #34495e;
    border-radius: 8px;
    cursor: crosshair;
    max-width: calc(100vw - 20px);
    max-height: calc(100vh - 30px);
    width: auto;
    height: auto;
    touch-action: none;
  }
  /* ===== 모바일 가상 조이스틱 ===== */
  .stick-base {
    position: fixed;
    bottom: calc(34px + env(safe-area-inset-bottom, 0px));
    width: 132px;
    height: 132px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.12);
    border: 2px solid rgba(255, 255, 255, 0.35);
    touch-action: none;
    z-index: 5;
    display: none;
    transition: background 0.1s, border-color 0.1s;
  }
  .stick-base.dragging {
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.6);
  }
  #leftStick { left: calc(18px + env(safe-area-inset-left, 0px)); }
  #rightStick { right: calc(18px + env(safe-area-inset-right, 0px)); }
  .stick-nub {
    position: absolute;
    top: 50%;
    left: 50%;
    width: 58px;
    height: 58px;
    margin: -29px 0 0 -29px;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.5);
    pointer-events: none;
    transition: background 0.1s;
  }
  .stick-base.dragging .stick-nub { background: rgba(255, 255, 255, 0.85); }
  /* 공격 스틱: 끄는 동안 가운데에 '공격 취소' 영역(점선 원)이 보이고, 손가락이 그 안에 있으면 붉게 바뀐다 (이 상태로 떼면 공격이 취소됨) */
  #rightStick.dragging::before {
    content: '';
    position: absolute;
    top: 50%; left: 50%;
    width: 23%; height: 23%;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    border: 2px dashed rgba(255, 255, 255, 0.55);
    pointer-events: none;
  }
  #rightStick.cancel { background: rgba(255, 70, 70, 0.22); border-color: rgba(255, 90, 90, 0.85); }
  #rightStick.cancel::before { border-color: rgba(255, 120, 120, 0.95); background: rgba(255, 70, 70, 0.25); }
  #rightStick.cancel .stick-nub { background: rgba(255, 120, 120, 0.85); }
  body.touch-device .stick-base { display: block; }
  body.touch-device #hint { display: none; }
  #mobileHint {
    position: fixed;
    top: 14px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0,0,0,0.55);
    padding: 8px 14px;
    border-radius: 8px;
    font-size: 12px;
    text-align: center;
    z-index: 8;
    display: none;
    pointer-events: none;
    transition: opacity 0.6s ease;
  }
  body.touch-device #mobileHint { display: block; }
  @media (max-width: 480px) {
    .stick-base { width: 112px; height: 112px; bottom: calc(24px + env(safe-area-inset-bottom, 0px)); }
    .stick-nub { width: 50px; height: 50px; margin: -25px 0 0 -25px; }
  }
  #scoreboardToggleBtn {
    position: fixed;
    top: calc(20px + env(safe-area-inset-top, 0px));
    right: calc(20px + env(safe-area-inset-right, 0px));
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font-size: 20px;
    cursor: pointer;
    z-index: 9;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #scoreboardToggleBtn:hover { background: rgba(0, 0, 0, 0.75); }
  #sfxToggleBtn {
    position: fixed;
    top: calc(20px + env(safe-area-inset-top, 0px));
    right: calc(74px + env(safe-area-inset-right, 0px));
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font-size: 20px;
    cursor: pointer;
    z-index: 9;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #sfxToggleBtn:hover { background: rgba(0, 0, 0, 0.75); }
  /* 배경음악 on/off 버튼: 로그인/메뉴 화면 위에서도 눌러서 끌 수 있도록 오버레이보다 위(z-index)에 둠 */
  #bgmToggleBtn {
    position: fixed;
    top: calc(20px + env(safe-area-inset-top, 0px));
    right: calc(128px + env(safe-area-inset-right, 0px));
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font-size: 20px;
    cursor: pointer;
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #bgmToggleBtn:hover { background: rgba(0, 0, 0, 0.75); }
  #scoreboard {
    position: fixed;
    top: calc(72px + env(safe-area-inset-top, 0px));
    right: calc(20px + env(safe-area-inset-right, 0px));
    background: rgba(0, 0, 0, 0.55);
    border-radius: 8px;
    padding: 12px 16px;
    min-width: 160px;
    z-index: 9;
    display: none;
  }
  #scoreboard.open { display: block; }
  #scoreboard h3 {
    margin: 0 0 8px 0;
    font-size: 15px;
    border-bottom: 1px solid #555;
    padding-bottom: 6px;
  }
  #scoreboard ol {
    margin: 0;
    padding-left: 18px;
    font-size: 13px;
    line-height: 1.6;
  }
  #scoreboard ol .team-header {
    list-style: none;
    margin: 6px 0 2px -18px;
    font-size: 12px;
    color: #f1c40f;
  }
  #scoreboard ol .team-header:first-child { margin-top: 0; }
  /* ===== 접속자 수 배지 (항상 표시) ===== */
  #onlineCountBadge {
    position: fixed;
    top: calc(14px + env(safe-area-inset-top, 0px));
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.55);
    border-radius: 999px;
    padding: 6px 14px;
    font-size: 12px;
    z-index: 11;
    pointer-events: none;
    white-space: nowrap;
  }
  @media (max-width: 480px) {
    #onlineCountBadge { top: calc(8px + env(safe-area-inset-top, 0px)); font-size: 11px; padding: 5px 10px; }
  }
  /* =====================================================================
     화면 디자인 (메뉴/창 공통)
     - 색·글꼴·버튼·창(패널)을 아래 토큰으로 통일한다. 색을 바꾸려면 :root 값만 고치면 된다.
     - 만화 컷 같은 굵은 테두리 + 아래로 떨어지는 단색 그림자가 기본 모양이다.
     ===================================================================== */
  :root {
    --ink: #0b0c20;       /* 가장 어두운 테두리/그림자 */
    --night: #1d2046;     /* 창(패널) 바탕 */
    --dusk: #2a2e63;      /* 카드/입력 바탕 */
    --lift: #3f4592;      /* 카드/창 테두리 */
    --paper: #f5f3ff;     /* 기본 글자 */
    --mute: #a9acd6;      /* 보조 글자 */
    --sun: #ffc928;       /* 주 버튼, 코인, 강조 */
    --sun-deep: #b98700;
    --sky: #4cc3ff;       /* 나 / 정보 */
    --berry: #ff5470;     /* 위험 / 상대 / 패배 */
    --berry-deep: #a8243d;
    --mint: #3fe0a0;      /* 성공 / 승리 */
    --plum: #8e6bff;      /* 잠금해제 */
    --plum-deep: #5a3fc2;
    --font-display: 'Jua', 'Noto Sans KR', 'Malgun Gothic', 'Apple SD Gothic Neo', system-ui, sans-serif;
    --font-body: 'Noto Sans KR', 'Malgun Gothic', 'Apple SD Gothic Neo', system-ui, sans-serif;
  }
  button, input { font-family: var(--font-body); }
  :focus-visible { outline: 3px solid var(--sky); outline-offset: 2px; }

  /* ----- 전체 화면 메뉴 (로그인 / 모드 선택 / 캐릭터 선택): 게임 맵의 격자 무늬 위에 올린다 ----- */
  #joinOverlay, #modeOverlay, #characterOverlay {
    position: fixed; inset: 0; z-index: 10;
    flex-direction: column; align-items: center; justify-content: flex-start;
    box-sizing: border-box; text-align: center; color: var(--paper);
    padding: calc(60px + env(safe-area-inset-top, 0px)) 16px calc(24px + env(safe-area-inset-bottom, 0px));
    overflow-y: auto; -webkit-overflow-scrolling: touch;
    background:
      linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px) 0 0 / 50px 50px,
      linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px) 0 0 / 50px 50px,
      radial-gradient(ellipse at 50% -10%, #3b4196 0%, #1d2046 52%, #10122b 100%);
  }
  #joinOverlay { display: flex; }
  #modeOverlay, #characterOverlay { display: none; }
  /* 내용이 화면보다 길어도 위가 잘리지 않게: 첫/마지막 자식에 auto 여백을 줘서 가운데 정렬 + 스크롤 */
  #joinOverlay > :first-child, #modeOverlay > :first-child { margin-top: auto; }
  #joinOverlay > :last-child, #modeOverlay > :last-child { margin-bottom: auto; }

  /* ----- 창(모달) 메뉴 (계정 설정 / 랭킹 / 미션 / 코드 입력) 과 대기·결과·대결 화면: 게임 화면 위에 어둡게 깔린다 ----- */
  #accountOverlay, #rankingOverlay, #missionOverlay, #passOverlay, #titleOverlay, #trophyRoadOverlay, #rankedRoadOverlay, #gemSkinOverlay, #trophyPlusOverlay, #gearShopOverlay, #buffyOverlay, #codeOverlay, #adminOverlay, #noticeOverlay,
  #matchingOverlay, #matchResultOverlay, #versusOverlay {
    position: fixed; inset: 0; display: none;
    flex-direction: column; align-items: center; justify-content: flex-start;
    box-sizing: border-box; text-align: center; color: var(--paper);
    padding: 16px; overflow-y: auto;
    background: rgba(10, 11, 30, 0.86);
    -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
  }
  #accountOverlay, #rankingOverlay, #missionOverlay, #passOverlay, #titleOverlay, #trophyRoadOverlay, #rankedRoadOverlay, #gemSkinOverlay, #trophyPlusOverlay, #gearShopOverlay, #buffyOverlay, #codeOverlay, #adminOverlay, #noticeOverlay { z-index: 40; }
  #matchingOverlay, #matchResultOverlay { z-index: 10; }
  #versusOverlay { z-index: 30; background: rgba(10, 11, 30, 0.92); justify-content: center; }
  #accountOverlay.open, #rankingOverlay.open, #missionOverlay.open, #passOverlay.open, #titleOverlay.open, #trophyRoadOverlay.open, #rankedRoadOverlay.open, #gemSkinOverlay.open, #trophyPlusOverlay.open, #gearShopOverlay.open, #buffyOverlay.open, #codeOverlay.open, #adminOverlay.open, #noticeOverlay.open,
  #matchingOverlay.open, #matchResultOverlay.open, #versusOverlay.open { display: flex; }
  #accountOverlay > .panel, #rankingOverlay > .panel, #missionOverlay > .panel, #passOverlay > .panel, #titleOverlay > .panel, #trophyRoadOverlay > .panel, #rankedRoadOverlay > .panel, #gemSkinOverlay > .panel, #trophyPlusOverlay > .panel, #gearShopOverlay > .panel, #buffyOverlay > .panel, #codeOverlay > .panel, #adminOverlay > .panel, #noticeOverlay > .panel,
  #matchingOverlay > .panel, #matchResultOverlay > .panel { margin: auto; }

  /* ----- 버피 상점 ----- */
  #buffyOverlay > .panel { width: min(560px, 100%); position: relative; overflow: hidden; background: radial-gradient(120% 70% at 50% -10%, #2f6b4f 0%, var(--night) 55%); }
  /* 스크롤 수정: 패널이 화면 높이만큼 줄어들어(flex-shrink) overflow:hidden 으로 잘리던 문제 → 패널은 내용 높이를 유지하고, 바깥 오버레이가 스크롤되게 함 */
  #buffyOverlay { overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; }
  #buffyOverlay > .panel { flex: 0 0 auto; }
  #buffyOverlay > .panel::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 4px; background: linear-gradient(90deg, #58e08a, #3db8ff, #ffc933); }
  #buffyBling { font-size: 16px; margin: 4px 0 8px; }
  #buffyDrawBtn { width: 100%; margin: 6px 0 10px; font-size: 18px; }
  #buffyResult { min-height: 22px; margin: 4px 0 8px; font-size: 15px; }
  .buffy-char { text-align: left; margin: 10px 0; padding: 8px 10px; border-radius: 10px; background: rgba(255,255,255,0.06); }
  .buffy-char h4 { margin: 0 0 6px; font-size: 15px; }
  .buffy-row { display: flex; gap: 8px; align-items: flex-start; padding: 4px 0; font-size: 13px; opacity: 0.55; }
  .buffy-row.owned { opacity: 1; }
  .buffy-row b { min-width: 104px; }
  .gear-cta.buffy-cta { --bg: linear-gradient(135deg, #58e08a 0%, #3db8ff 100%); --deep: #1b5a45; }

  /* ----- 버피를 가진 캐릭터 카드: 1개 = 초록빛 테두리 / 2개 = 무지개 테두리가 빙글빙글 / 3개(풀세트) = 반짝이는 별가루까지 ----- */
  @property --buffy-angle { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
  .char-card.has-buffy { position: relative; }
  .char-card.has-buffy::after {
    content: ''; position: absolute; inset: -4px; border-radius: 26px; padding: 4px; pointer-events: none;
    background: conic-gradient(from var(--buffy-angle), #58e08a, #3db8ff, #ffc933, #ff6bd6, #58e08a);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
    filter: drop-shadow(0 0 6px rgba(88, 224, 138, 0.8));
  }
  .char-card.has-buffy.buffy-1::after { background: linear-gradient(135deg, #58e08a, #2fbf8a); }
  .char-card.has-buffy.buffy-2::after { animation: buffySpin 3.2s linear infinite; }
  .char-card.has-buffy.buffy-3::after { animation: buffySpin 1.8s linear infinite; filter: drop-shadow(0 0 10px rgba(255, 201, 51, 0.9)) drop-shadow(0 0 18px rgba(88, 224, 138, 0.7)); }
  .char-card.has-buffy.buffy-3 { background: radial-gradient(circle at 50% 0%, rgba(88, 224, 138, 0.22), transparent 62%), radial-gradient(circle at 50% 100%, rgba(255, 201, 51, 0.16), transparent 60%), var(--dusk); }
  .char-card.has-buffy:not(.maxlv) .char-avatar { box-shadow: inset 0 -6px 0 rgba(0,0,0,0.22), 0 0 14px 3px rgba(88, 224, 138, 0.8); }
  @keyframes buffySpin { to { --buffy-angle: 360deg; } }
  .buffy-strip { display: flex; justify-content: center; gap: 5px; margin: 0 0 8px; flex-wrap: wrap; }
  .buffy-chip { font-size: 11.5px; padding: 2px 8px; border-radius: 999px; background: rgba(255,255,255,0.08); color: #8b8fbf; border: 1px solid rgba(255,255,255,0.12); }
  .buffy-chip.on { color: #0e2a1c; font-weight: 700; background: linear-gradient(135deg, #8cf0b0, #ffe27a); border-color: #fff8; box-shadow: 0 0 8px rgba(120, 240, 160, 0.85); animation: buffyChip 1.8s ease-in-out infinite; }
  .buffy-chip.on:nth-child(2) { animation-delay: 0.3s; }
  .buffy-chip.on:nth-child(3) { animation-delay: 0.6s; }
  @keyframes buffyChip { 0%, 100% { filter: brightness(1); } 50% { filter: brightness(1.25); } }
  .char-card .buffy-line { margin: 0 0 6px; font-size: 12px; line-height: 1.45; color: #9af5bd; text-align: left; }
  .buffy-sparkles { position: absolute; inset: 0; pointer-events: none; overflow: hidden; border-radius: 22px; }
  .buffy-sparkles i { position: absolute; width: 8px; height: 8px; background: #fff7c2; border-radius: 50%; box-shadow: 0 0 8px 3px rgba(255, 226, 122, 0.9); opacity: 0; animation: buffyTwinkle 2.6s ease-in-out infinite; }
  .buffy-sparkles i:nth-child(1) { left: 8%; top: 12%; animation-delay: 0s; }
  .buffy-sparkles i:nth-child(2) { left: 86%; top: 20%; animation-delay: 0.5s; }
  .buffy-sparkles i:nth-child(3) { left: 14%; top: 48%; animation-delay: 1.1s; }
  .buffy-sparkles i:nth-child(4) { left: 90%; top: 58%; animation-delay: 1.6s; }
  .buffy-sparkles i:nth-child(5) { left: 30%; top: 86%; animation-delay: 0.8s; }
  .buffy-sparkles i:nth-child(6) { left: 72%; top: 90%; animation-delay: 2s; }
  @keyframes buffyTwinkle { 0%, 100% { opacity: 0; transform: scale(0.3); } 45% { opacity: 1; transform: scale(1.2); } 70% { opacity: 0.4; transform: scale(0.7); } }
  @media (prefers-reduced-motion: reduce) { .char-card.has-buffy::after, .buffy-chip.on, .buffy-sparkles i { animation: none; } }

  /* ----- 경쟁전 캐릭터 선택 화면 ----- */
  #rankedDraftOverlay { position: fixed; inset: 0; display: none; flex-direction: column; align-items: center; box-sizing: border-box; text-align: center; color: var(--paper); padding: 16px; overflow-y: auto; background: rgba(10, 11, 30, 0.94); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); z-index: 35; }
  #rankedDraftOverlay.open { display: flex; }
  #rankedDraftOverlay > .panel { margin: auto; width: min(560px, 100%); }
  .rd-players { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 8px 0 12px; }
  .rd-player { flex: 1; padding: 10px 8px; border-radius: 12px; background: rgba(255, 255, 255, 0.07); }
  .rd-player.turn { outline: 3px solid var(--sun); }
  .rd-player .nm { font-weight: 700; word-break: break-all; }
  .rd-player .tr { color: var(--mute); font-size: 13px; margin-top: 2px; }
  .rd-vs { font-family: var(--font-display); font-size: 28px; color: var(--sun); }
  .rd-status { font-size: 18px; margin: 6px 0; }
  .rd-timer { font-family: var(--font-display); font-size: 32px; color: var(--sun); }
  .rd-info { min-height: 20px; font-size: 14px; color: var(--mute); margin: 4px 0; }
  .rd-chars { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; margin-top: 10px; }
  .rd-char { padding: 12px 4px; border-radius: 12px; border: 3px solid var(--ink); color: #fff; font-weight: 700; font-size: 15px; cursor: pointer; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.45); }
  .rd-char:disabled { opacity: 0.4; cursor: default; }
  .rd-char.picked { outline: 3px solid var(--sun); }
  /* ----- 2:2 벤/픽 화면: 우리 팀(파랑, 왼쪽) vs 상대 팀(빨강, 오른쪽)을 색과 글씨로 확실히 구분 ----- */
  #duoDraftOverlay { position: fixed; inset: 0; display: none; flex-direction: column; align-items: center; box-sizing: border-box; text-align: center; color: var(--paper); padding: max(14px, env(safe-area-inset-top, 0px)) max(14px, env(safe-area-inset-right, 0px)) max(14px, env(safe-area-inset-bottom, 0px)) max(14px, env(safe-area-inset-left, 0px)); overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; background: rgba(10, 11, 30, 0.95); z-index: 35; }
  #duoDraftOverlay.open { display: flex; }
  #duoDraftOverlay > .panel { margin: auto; width: min(680px, 100%); }
  .dd-head { display: flex; align-items: center; justify-content: center; gap: 16px; } /* 제목과 타이머를 가운데에 모아서 오른쪽 위 음악/효과음 버튼에 가려지지 않게 */
  .dd-head .panel-title { margin: 0; text-align: left; }
  .dd-timer { font-family: var(--font-display); font-size: 36px; color: var(--sun); min-width: 44px; text-align: left; }
  .dd-timer.urgent { color: #ff5c5c; animation: ddPulse 0.5s infinite alternate; }
  @keyframes ddPulse { to { transform: scale(1.18); } }
  .dd-steps { display: flex; justify-content: center; gap: 6px; margin: 8px 0 10px; font-size: 13px; }
  .dd-step { padding: 3px 12px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); color: var(--mute); }
  .dd-step.on { background: var(--sun); color: #1b1b2f; font-weight: 800; }
  .dd-step.done { opacity: 0.55; }
  .dd-teams { display: grid; grid-template-columns: 1fr auto 1fr; gap: 6px; align-items: stretch; }
  .dd-vs { align-self: center; font-family: var(--font-display); font-size: 24px; color: var(--sun); }
  .dd-team { border-radius: 14px; padding: 8px; text-align: left; }
  .dd-team-mine { background: rgba(60, 140, 255, 0.16); border: 2px solid #4da3ff; }
  .dd-team-enemy { background: rgba(255, 80, 80, 0.16); border: 2px solid #ff6b6b; }
  .dd-team-head { text-align: center; margin-bottom: 4px; }
  .dd-team-name { display: block; font-weight: 800; font-size: 17px; }
  .dd-team-mine .dd-team-name { color: #7fbcff; }
  .dd-team-enemy .dd-team-name { color: #ff8f8f; }
  .dd-team-total { font-size: 12px; color: var(--mute); }
  .dd-first { display: inline-block; margin-top: 3px; font-size: 11px; padding: 1px 9px; border-radius: 999px; background: var(--sun); color: #1b1b2f; font-weight: 800; }
  .dd-card { display: flex; gap: 8px; align-items: center; padding: 7px; margin-top: 6px; border-radius: 10px; background: rgba(0, 0, 0, 0.3); }
  .dd-card.me { background: rgba(77, 163, 255, 0.3); }
  .dd-card.current { outline: 3px solid var(--sun); box-shadow: 0 0 14px rgba(255, 214, 102, 0.55); }
  .dd-order { flex: 0 0 26px; height: 26px; line-height: 26px; text-align: center; border-radius: 50%; background: rgba(255, 255, 255, 0.16); font-weight: 800; font-size: 13px; }
  .dd-card-body { min-width: 0; flex: 1; }
  .dd-card .nm { font-weight: 700; font-size: 14px; word-break: break-all; }
  .dd-me { margin-left: 5px; padding: 0 7px; border-radius: 999px; background: #4da3ff; color: #fff; font-size: 11px; font-weight: 800; }
  .dd-card .tr { font-size: 11px; color: var(--mute); }
  .dd-card .pk { margin-top: 3px; font-size: 12px; min-height: 18px; }
  .dd-pick { display: inline-block; padding: 1px 9px; border-radius: 999px; font-weight: 800; font-size: 12px; color: #fff; text-shadow: 0 1px 0 rgba(0, 0, 0, 0.45); }
  #duoDraftOverlay .rd-status { margin-top: 10px; font-size: 17px; }
  #duoDraftOverlay .rd-status.myturn { color: var(--sun); }
  .dd-bans { margin: 6px 0 2px; min-height: 22px; font-size: 13px; }
  .dd-ban-chip { display: inline-block; margin: 2px 3px; padding: 2px 9px; border-radius: 999px; background: rgba(255, 80, 80, 0.22); border: 1px solid #ff6b6b; color: #ffb0b0; }
  .dd-chars { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; margin-top: 8px; }
  .dd-char { padding: 10px 4px; border-radius: 12px; border: 3px solid var(--ink); color: #fff; font-weight: 700; font-size: 14px; cursor: pointer; text-shadow: 0 2px 0 rgba(0, 0, 0, 0.45); }
  .dd-char small { display: block; font-weight: 600; font-size: 11px; opacity: 0.95; }
  .dd-char:disabled { opacity: 0.35; cursor: default; filter: grayscale(0.7); }
  .dd-char.picked { outline: 3px solid var(--sun); }
  #ddSkipBan { margin-top: 10px; }
  #duoDraftOverlay > .panel { padding-bottom: 24px; }
  /* 매칭 직후 무작위로 정해진 게임 모드 + 맵 (벤/픽은 이걸 보고 함) */
  .dd-match { display: flex; gap: 12px; align-items: center; justify-content: center; margin: 0 0 10px; padding: 8px 10px; border-radius: 12px; background: rgba(255, 255, 255, 0.07); text-align: left; }
  .dd-map-thumb { flex: 0 0 96px; }
  .dd-map-thumb svg { width: 96px; height: auto; display: block; border-radius: 8px; border: 2px solid rgba(255, 255, 255, 0.25); }
  .dd-match-text { min-width: 0; flex: 1; }
  .dd-match-mode { font-weight: 800; color: var(--sun); font-size: 16px; }
  .dd-match-map { font-weight: 700; font-size: 14px; margin-top: 2px; }
  .dd-match-desc { font-size: 11px; color: var(--mute); margin-top: 3px; line-height: 1.35; }
  .dd-match-note { font-size: 11px; color: #8fd3ff; margin-top: 2px; }
  /* 가로 화면(높이가 낮은 모바일): 위쪽(팀 정보)이 한 화면에 더 많이 보이도록 여백을 줄임. 넘치는 부분은 위아래로 스크롤 */
  @media (max-height: 520px) {
    #duoDraftOverlay { padding: max(8px, env(safe-area-inset-top, 0px)) max(8px, env(safe-area-inset-right, 0px)) max(8px, env(safe-area-inset-bottom, 0px)) max(8px, env(safe-area-inset-left, 0px)); } /* 노치가 있는 가로 화면에서 왼쪽/오른쪽 칸이 가려지지 않게 */
    .dd-head .panel-title { font-size: 22px; }
    .dd-timer { font-size: 28px; }
    .dd-steps { margin: 4px 0 6px; }
    .dd-match { margin-bottom: 6px; padding: 5px 8px; }
    .dd-map-thumb { flex-basis: 70px; }
    .dd-map-thumb svg { width: 70px; }
    .dd-match-desc { display: none; }
    .dd-team { padding: 6px; }
    .dd-card { padding: 5px 7px; margin-top: 4px; }
    #duoDraftOverlay .rd-status { margin-top: 6px; font-size: 15px; }
  }

  /* ----- 기어 상점 ----- */
  /* ----- 기어 상점 ----- */
  #gearShopOverlay > .panel { width: min(620px, 100%); position: relative; overflow: hidden; background: radial-gradient(120% 70% at 50% -10%, #3a3f93 0%, var(--night) 55%); }
  /* 스크롤 수정: 패널이 화면 높이만큼 줄어들어(flex-shrink) 안쪽이 overflow:hidden 으로 잘리던 문제 → 패널은 내용 높이를 유지하고, 바깥 오버레이가 스크롤되게 함 (PC: 마우스 휠 / 모바일: 드래그) */
  #gearShopOverlay { overflow-y: auto; overflow-x: hidden; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; touch-action: pan-y; }
  #gearShopOverlay > .panel { flex: 0 0 auto; }
  #gearShopOverlay > .panel::before { content: ''; position: absolute; inset: 0 0 auto 0; height: 4px; background: linear-gradient(90deg, #3db8ff, #b06bff, #ff5a5a, #ffc933); }
  .gear-hero { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 4px; }
  .gear-hero .panel-title { margin: 0; text-shadow: 0 0 18px rgba(255, 201, 40, 0.45); }
  #gearCoins { display: flex; gap: 6px; flex-wrap: wrap; }
  .gear-chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 12px; border-radius: 999px; background: var(--ink); border: 2px solid var(--lift); font-family: var(--font-display); font-size: 15px; }
  .gear-chip.coin { color: var(--sun); border-color: #7a5f12; }
  .gear-chip.gem { color: #7fe3ff; border-color: #1d6b86; }
  .gear-sub { margin: 6px 0 10px; font-size: 12.5px; line-height: 1.55; color: var(--mute); text-align: left; }
  .gear-sub b { color: var(--paper); }
  .gear-tabs { display: flex; gap: 6px; padding: 5px; margin: 0 0 12px; border-radius: 16px; background: var(--ink); }
  .gear-tab { flex: 1; position: relative; padding: 9px 6px; border: 0; border-radius: 12px; background: transparent; color: var(--mute); font-family: var(--font-display); font-size: 16px; cursor: pointer; transition: background .15s, color .15s; }
  .gear-tab:hover { color: var(--paper); }
  .gear-tab.active { background: linear-gradient(180deg, #ffd95a, var(--sun)); color: #2a2100; box-shadow: 0 3px 0 var(--sun-deep); }
  .gear-tab .badge { display: inline-block; min-width: 18px; margin-left: 6px; padding: 0 6px; border-radius: 999px; background: var(--berry); color: #fff; font-family: var(--font-body); font-size: 11px; font-weight: 700; line-height: 18px; }
  .gear-odds { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 12px; }
  .gear-odds span { display: inline-flex; align-items: center; gap: 5px; padding: 2px 9px; border-radius: 999px; background: rgba(0,0,0,0.28); font-size: 12px; }
  .gear-odds i { width: 9px; height: 9px; border-radius: 50%; background: var(--gear-color); box-shadow: 0 0 8px var(--gear-color); }
  #gearOffers { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
  .gear-card { position: relative; overflow: hidden; box-sizing: border-box; padding: 16px 12px 12px; border-radius: 18px; border: 3px solid var(--gear-color, var(--lift)); background: var(--dusk); background: linear-gradient(165deg, color-mix(in srgb, var(--gear-color) 30%, #1b1e45) 0%, #1b1e45 68%); box-shadow: 0 5px 0 var(--ink), 0 0 22px -8px var(--gear-color); text-align: center; display: flex; flex-direction: column; align-items: center; gap: 6px; transition: transform .15s; }
  .gear-card:hover { transform: translateY(-3px); }
  .gear-card .gear-ribbon { position: absolute; top: 0; left: 0; padding: 2px 12px 3px 10px; border-radius: 0 0 14px 0; background: var(--gear-color); color: #14162b; font-size: 12px; font-weight: 800; letter-spacing: .5px; }
  .gear-icon { display: grid; place-items: center; width: 58px; height: 58px; margin-top: 6px; border-radius: 50%; font-size: 29px; background: radial-gradient(circle at 35% 30%, color-mix(in srgb, var(--gear-color) 70%, #fff) 0%, var(--gear-color) 45%, color-mix(in srgb, var(--gear-color) 55%, #000) 100%); box-shadow: 0 0 0 3px rgba(0,0,0,.35), 0 0 20px -2px var(--gear-color); }
  .gear-icon.sm { width: 42px; height: 42px; margin: 0; font-size: 21px; box-shadow: 0 0 0 2px rgba(0,0,0,.35), 0 0 12px -3px var(--gear-color); flex: none; }
  .gear-name { font-family: var(--font-display); font-size: 18px; line-height: 1.2; }
  .gear-desc { font-size: 12.5px; line-height: 1.45; color: #d9dbf5; min-height: 36px; }
  .gear-buy { width: 100%; margin-top: 4px; }
  .gear-buy.cant { filter: grayscale(.4); }
  .gear-card.r-mythic { animation: gearPulse 2.6s ease-in-out infinite; }
  .gear-card.r-legendary { animation: gearPulse 2.2s ease-in-out infinite; }
  .gear-card.r-legendary::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(115deg, transparent 38%, rgba(255,255,255,.28) 50%, transparent 62%); transform: translateX(-120%); animation: gearShine 3.2s ease-in-out infinite; }
  @keyframes gearPulse { 0%, 100% { box-shadow: 0 5px 0 var(--ink), 0 0 20px -8px var(--gear-color); } 50% { box-shadow: 0 5px 0 var(--ink), 0 0 34px -2px var(--gear-color); } }
  @keyframes gearShine { 0% { transform: translateX(-120%); } 55%, 100% { transform: translateX(120%); } }
  .gear-reset-btn { display: block; width: 100%; margin: 14px 0 2px; }
  .gear-reset-note { margin: 4px 0 0; font-size: 12px; color: var(--mute); text-align: center; }
  #gearOwned { display: flex; flex-direction: column; gap: 12px; }
  .gear-group { border-radius: 16px; overflow: hidden; background: rgba(0,0,0,0.22); border: 2px solid var(--lift); }
  .gear-group.unequipped { border-style: dashed; }
  .gear-group-title { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: linear-gradient(90deg, var(--lift), rgba(63,69,146,.25)); font-family: var(--font-display); font-size: 17px; }
  .gear-group-title .lv { padding: 1px 8px; border-radius: 999px; background: var(--ink); color: var(--sun); font-family: var(--font-body); font-size: 11.5px; font-weight: 700; }
  .gear-pips { display: inline-flex; gap: 4px; margin-left: auto; }
  .gear-pips i { width: 12px; height: 12px; border-radius: 4px; border: 2px solid var(--mute); }
  .gear-pips i.on { background: var(--sun); border-color: var(--sun); box-shadow: 0 0 8px rgba(255,201,40,.7); }
  .gear-group-count { margin-left: auto; font-family: var(--font-body); font-size: 12px; color: var(--mute); }
  .gear-group-body { display: flex; flex-direction: column; gap: 6px; padding: 8px; }
  .gear-owned-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 12px; border-left: 5px solid var(--gear-color, #888); background: var(--dusk); text-align: left; }
  .gear-owned-row .gear-info { flex: 1; min-width: 0; }
  .gear-owned-row .gear-name { font-size: 15px; }
  .gear-owned-row .gear-desc { min-height: 0; font-size: 12px; }
  .gear-rarity { display: inline-block; margin-left: 4px; padding: 0 8px; border-radius: 999px; background: var(--gear-color, #888); color: #14162b; font-family: var(--font-body); font-size: 10.5px; font-weight: 800; vertical-align: middle; }
  .gear-actions { display: flex; flex-direction: column; align-items: stretch; gap: 5px; flex: none; width: 138px; }
  #gearOwned .gear-actions select { box-sizing: border-box; width: 100%; height: 34px; padding: 4px 8px; margin: 0; border-radius: 8px; border: 2px solid var(--sun); background: #14162b; color: var(--paper); font-family: var(--font-body); font-size: 12.5px; }
  .gear-locked { text-align: center; font-size: 12px; font-weight: 700; padding: 6px 8px; border-radius: 8px; background: rgba(255,255,255,0.08); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .gear-owned-row .gear-sell { padding: 5px 8px; border-radius: 8px; border: 2px solid var(--lift); background: transparent; color: var(--paper); font: inherit; font-size: 12px; cursor: pointer; white-space: nowrap; }
  .gear-owned-row .gear-sell:hover { border-color: var(--sun); color: var(--sun); }
  .gear-owned-row .gear-sell:disabled { opacity: 0.5; cursor: default; }
  .gear-group-empty { font-size: 12px; opacity: 0.55; padding: 6px 4px; text-align: center; }
  .gear-empty { font-size: 13px; opacity: 0.75; padding: 18px 0; text-align: center; }
  @media (max-width: 460px) {
    #gearOffers { gap: 8px; }
    .gear-owned-row { flex-wrap: wrap; }
    .gear-actions { width: 100%; flex-direction: row; }
    .gear-actions > * { flex: 1; }
  }
  @media (prefers-reduced-motion: reduce) { .gear-card, .gear-card::after { animation: none !important; transition: none; } }

  /* ----- 공지사항 ----- */
  #noticeOverlay > .panel { width: min(480px, 100%); text-align: left; }
  #noticeOverlay .panel-title { text-align: center; }
  #noticeList { display: flex; flex-direction: column; gap: 12px; max-height: 58vh; overflow-y: auto; padding: 2px; -webkit-overflow-scrolling: touch; }
  .notice-item { box-sizing: border-box; padding: 13px 14px; background: var(--dusk); border: 3px solid var(--lift); border-radius: 16px; }
  .notice-item.latest { border-color: var(--sun); }
  .notice-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
  .notice-tag { flex: none; padding: 2px 9px; font-size: 11px; font-weight: 700; color: #fff; background: #5b6094; border-radius: 999px; }
  .notice-tag.new { background: var(--berry); }
  .notice-tag.balance { background: var(--plum); }
  .notice-tag.fix { background: #1f9d6b; }
  .notice-title { flex: 1; min-width: 0; font-family: var(--font-display); font-size: 17px; line-height: 1.3; }
  .notice-date { flex: none; font-size: 11px; color: var(--mute); }
  .notice-items { margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.6; color: #d5d7f2; }
  .notice-items li + li { margin-top: 4px; }
  .notice-empty { padding: 22px 0; text-align: center; font-size: 14px; color: var(--mute); }

  /* ----- 패널(창 본체) ----- */
  .panel {
    width: min(400px, 100%); box-sizing: border-box;
    background: var(--night);
    border: 3px solid var(--lift); border-radius: 22px;
    box-shadow: 0 7px 0 var(--ink);
    padding: 24px 22px 22px;
    display: flex; flex-direction: column; align-items: stretch; gap: 12px;
  }
  .panel-title { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 28px; line-height: 1.2; letter-spacing: 0.01em; }
  .panel-sub { margin: -4px 0 0; font-size: 13px; line-height: 1.55; color: var(--mute); }
  .panel-msg { min-height: 18px; font-size: 13px; line-height: 1.4; color: var(--berry); }
  .panel-msg.ok { color: var(--mint); }
  .panel input {
    width: 100%; box-sizing: border-box; padding: 12px 14px; font-size: 16px;
    color: var(--paper); background: #13152f;
    border: 3px solid #343a86; border-radius: 12px; text-align: left;
  }
  .panel input::placeholder { color: #7378ad; }
  .panel input:focus { outline: none; border-color: var(--sun); }
  .panel-actions { display: flex; gap: 10px; }
  .panel-actions > .btn { flex: 1; }
  .panel-danger { margin-top: 6px; padding-top: 16px; border-top: 2px dashed #343a86; display: flex; flex-direction: column; gap: 10px; align-items: stretch; }
  #authMsg { text-align: left; margin: 0; }

  /* 내 정보 한 줄 (아이디 | 코인 | 승패) */
  .profile-line {
    align-self: center; max-width: 100%; box-sizing: border-box;
    margin: 0; padding: 6px 16px; font-size: 14px; color: var(--sun);
    background: rgba(255,255,255,0.07); border: 2px solid rgba(255,255,255,0.12); border-radius: 999px;
  }
  .profile-line:empty { display: none; }
  .panel .profile-line { margin: 0 auto; }

  /* ----- 버튼 ----- */
  .btn, .char-card button, .mission-item button {
    --bg: var(--sun); --deep: var(--sun-deep); --fg: #2b2000;
    position: relative; box-sizing: border-box; min-height: 44px; padding: 9px 20px;
    font-family: var(--font-display); font-size: 17px; line-height: 1.2; letter-spacing: 0.01em;
    color: var(--fg); background: var(--bg);
    border: 3px solid var(--ink); border-radius: 13px;
    box-shadow: 0 4px 0 var(--deep);
    cursor: pointer; transition: transform 0.08s, box-shadow 0.08s, filter 0.12s;
  }
  .btn:hover:not(:disabled), .char-card button:hover:not(:disabled), .mission-item button:hover:not(:disabled) { filter: brightness(1.08); }
  .btn:active:not(:disabled), .char-card button:active:not(:disabled), .mission-item button:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 1px 0 var(--deep); }
  .btn-ghost { --bg: var(--dusk); --deep: #14163a; --fg: var(--paper); border-color: var(--lift); }
  .btn-danger { --bg: var(--berry); --deep: var(--berry-deep); --fg: #fff; }
  .btn-sm { min-height: 38px; padding: 6px 14px; font-size: 15px; }
  .btn:disabled, .char-card button:disabled, .mission-item button:disabled { --bg: #34376a; --deep: #14163a; --fg: #8b8fbf; border-color: #23265a; cursor: not-allowed; }

  /* ----- 로그인 ----- */
  #joinOverlay .auth-btns { display: flex; gap: 10px; }
  #joinOverlay .auth-btns > .btn { flex: 1; }

  /* ----- 모드 선택 (메인 화면) ----- */
  .screen-title { margin: 0 0 14px; font-family: var(--font-display); font-weight: 400; font-size: 34px; line-height: 1.2; }
  #modeOverlay .profile-line { margin-bottom: 26px; }
  #modeList { display: flex; gap: 18px; flex-wrap: wrap; justify-content: center; }
  .mode-card {
    width: 200px; box-sizing: border-box; padding: 22px 18px 20px; cursor: pointer;
    background: var(--dusk); color: var(--paper);
    border: 3px solid var(--lift); border-radius: 22px; box-shadow: 0 7px 0 var(--ink);
    transition: transform 0.12s, border-color 0.12s, box-shadow 0.12s;
  }
  .mode-card:hover { transform: translateY(-4px); border-color: var(--sun); box-shadow: 0 11px 0 var(--ink); }
  .mode-card:active { transform: translateY(3px); box-shadow: 0 3px 0 var(--ink); }
  .mode-card .mode-title { font-family: var(--font-display); font-size: 54px; line-height: 1.05; color: var(--sun); margin-bottom: 8px; text-shadow: 0 4px 0 var(--ink); }
  .mode-card .mode-desc { font-size: 14px; line-height: 1.45; color: var(--mute); }
  /* 기어 상점 큰 버튼 (메인 화면 맨 위) */
  .gear-cta {
    --bg: linear-gradient(135deg, #3db8ff 0%, #b06bff 55%, #ff5a8a 100%); --deep: #2a2670; --fg: #fff;
    display: flex; align-items: center; gap: 12px; width: min(420px, 100%); margin: 0 0 18px; padding: 12px 18px; text-align: left;
    border-color: #fff3; animation: gearCtaGlow 2.2s ease-in-out infinite;
  }
  .gear-cta { background: var(--bg); }
  .gear-cta-icon { font-size: 34px; line-height: 1; }
  .gear-cta-text { flex: 1; display: flex; flex-direction: column; gap: 2px; }
  .gear-cta-text b { font-weight: 400; font-size: 22px; text-shadow: 0 2px 0 rgba(0,0,0,0.35); }
  .gear-cta-text small { font-family: var(--font-body, inherit); font-size: 12.5px; opacity: 0.92; }
  .gear-cta-go { font-size: 30px; line-height: 1; opacity: 0.9; }
  @keyframes gearCtaGlow { 0%, 100% { box-shadow: 0 4px 0 var(--deep), 0 0 0 rgba(176,107,255,0); } 50% { box-shadow: 0 4px 0 var(--deep), 0 0 18px rgba(176,107,255,0.75); } }
  @media (prefers-reduced-motion: reduce) { .gear-cta { animation: none; } }
  .ai-bonus-banner {
    width: min(420px, 100%); box-sizing: border-box; margin: 0 0 18px; padding: 10px 14px; text-align: center;
    font-size: 14px; line-height: 1.5; color: #ffe7c2; background: linear-gradient(135deg, #4a1d00, #2b0f3d);
    border: 3px solid #ff8a1f; border-radius: 16px; box-shadow: 0 4px 0 var(--ink);
  }
  .ai-bonus-banner b { color: #ffb347; }

  /* ----- 🍫 빼빼로 데이 이벤트 ----- */
  #peperoOverlay { position: fixed; inset: 0; display: none; flex-direction: column; align-items: center; justify-content: flex-start; box-sizing: border-box; text-align: center; color: var(--paper); padding: 16px; overflow-y: auto; background: rgba(10, 11, 30, 0.86); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); z-index: 40; }
  #peperoOverlay.open { display: flex; }
  #peperoOverlay > .panel { margin: auto; width: min(480px, 100%); position: relative; background: radial-gradient(120% 70% at 50% -10%, #7a3b2a 0%, var(--night) 60%); }
  .pepero-card { box-sizing: border-box; padding: 14px 16px; text-align: left; color: #fff; background: linear-gradient(135deg, #8b3a2b, #d2691e); border: 3px solid var(--ink); border-radius: 18px; box-shadow: 0 5px 0 var(--ink); }
  .pepero-card .pepero-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .pepero-card .pepero-title { font-weight: 700; font-size: 17px; }
  .pepero-card .pepero-tag { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: var(--sun); color: var(--ink); }
  .pepero-card .pepero-desc { margin: 6px 0 10px; font-size: 13px; line-height: 1.5; }
  .pepero-card.done { color: var(--mute); background: var(--night); border-color: var(--lift); }
  .pepero-card.done .pepero-tag { background: #3b3f78; color: var(--mute); }
  .pepero-info { margin: 6px 0 2px; font-size: 14px; }
  .pepero-sticks { display: flex; justify-content: center; gap: 8px; margin: 18px 0 8px; }
  .pepero-slot { width: 40px; height: 96px; border-radius: 20px 20px 10px 10px; border: 3px solid var(--lift); background: rgba(255,255,255,0.06); display: flex; align-items: center; justify-content: center; font-size: 24px; transition: transform .25s, background .25s, border-color .25s, box-shadow .25s; }
  .pepero-slot.spin { animation: peperoWiggle .22s infinite alternate; border-color: var(--sun); }
  .pepero-slot.ok { background: linear-gradient(#e8a15b, #8b3a2b); border-color: #ffd28a; box-shadow: 0 0 14px rgba(255, 201, 40, 0.65); transform: translateY(-6px); }
  .pepero-slot.fail { background: rgba(255, 84, 112, 0.18); border-color: #ff5470; filter: grayscale(0.4); }
  @keyframes peperoWiggle { from { transform: rotate(-6deg); } to { transform: rotate(6deg); } }
  .pepero-count { min-height: 28px; font-size: 18px; font-weight: 700; }
  .pepero-result { min-height: 44px; margin: 6px 0 4px; font-size: 26px; font-weight: 700; color: var(--sun); }
  .pepero-result.big { animation: peperoPop .5s ease-out; }
  @keyframes peperoPop { 0% { transform: scale(0.5); opacity: 0; } 70% { transform: scale(1.25); } 100% { transform: scale(1); opacity: 1; } }
  .pepero-table { width: 100%; margin: 10px 0; border-collapse: collapse; font-size: 13px; }
  .pepero-table td { padding: 3px 8px; border-bottom: 1px solid rgba(255,255,255,0.12); }
  .pepero-table td:last-child { text-align: right; font-weight: 700; }
  .pepero-msg { min-height: 18px; margin: 6px 0; font-size: 13px; color: var(--mute); }
  .menu-row { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 30px; max-width: 640px; }
  .menu-row .btn.has-claim::after {
    content: ''; position: absolute; top: -7px; right: -7px; width: 14px; height: 14px;
    background: var(--berry); border: 3px solid var(--ink); border-radius: 50%;
  }

  /* ----- 캐릭터 선택 ----- */
  .screen-head { width: 100%; max-width: 1080px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 12px; margin-bottom: 14px; }
  .screen-head .btn { justify-self: start; }
  .screen-head .screen-title { margin: 0; }
  #characterOverlay > .profile-line { margin-bottom: 22px; }
  #characterList { width: 100%; max-width: 1080px; display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 18px; text-align: center; }
  .char-card {
    position: relative; display: flex; flex-direction: column; box-sizing: border-box; padding: 38px 16px 18px; /* 위쪽 여백: 우측 상단 역할군 배지 자리 */
    background: var(--dusk); border: 3px solid var(--lift); border-radius: 22px; box-shadow: 0 7px 0 var(--ink);
  }
  .char-card.locked { border-color: var(--plum-deep); background: #25285a; }
  /* 11레벨(최고 레벨)을 찍은 캐릭터: 카드 주변에 보랏빛 기운이 은은하게 일렁임 */
  .char-card.maxlv {
    position: relative; border-color: #b46bff;
    background: radial-gradient(circle at 50% 0%, rgba(168, 85, 247, 0.28), transparent 65%), var(--dusk);
    box-shadow: 0 7px 0 var(--ink), 0 0 14px 3px rgba(168, 85, 247, 0.65), 0 0 34px 8px rgba(139, 61, 255, 0.35);
    animation: maxLvAura 2.4s ease-in-out infinite;
  }
  .char-card.maxlv .char-avatar { box-shadow: inset 0 -6px 0 rgba(0,0,0,0.22), 0 0 16px 4px rgba(190, 120, 255, 0.85); }
  @keyframes maxLvAura {
    0%, 100% { box-shadow: 0 7px 0 var(--ink), 0 0 12px 2px rgba(168, 85, 247, 0.55), 0 0 28px 6px rgba(139, 61, 255, 0.28); }
    50% { box-shadow: 0 7px 0 var(--ink), 0 0 20px 5px rgba(190, 120, 255, 0.85), 0 0 44px 12px rgba(139, 61, 255, 0.45); }
  }
  /* 아바타(원) 주변에서 타오르는 보랏빛 불꽃: 캔버스에 불꽃 입자를 그려서 위로 일렁이며 피어오르는 자연스러운 불을 표현 */
  .avatar-wrap { position: relative; width: 68px; height: 68px; margin: 2px auto 8px; }
  .avatar-wrap .char-avatar { position: relative; margin: 0; }
  .avatar-fire-cv { position: absolute; left: 50%; top: 50%; width: 240%; height: 240%; transform: translate(-50%, -50%); pointer-events: none; }
  @media (prefers-reduced-motion: reduce) { .char-card.maxlv { animation: none; } }
  .char-avatar {
    width: 68px; height: 68px; margin: 2px auto 8px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: var(--font-display); font-size: 32px; color: #fff; text-shadow: 0 2px 0 rgba(0,0,0,0.35);
    border: 4px solid var(--ink); box-shadow: inset 0 -6px 0 rgba(0,0,0,0.22), 0 3px 0 rgba(0,0,0,0.3);
  }
  .char-card.locked .char-avatar { filter: grayscale(0.75) brightness(0.8); }
  .char-card h3 { margin: 0 0 8px; font-family: var(--font-display); font-weight: 400; font-size: 22px; line-height: 1.2; word-break: keep-all; } /* 긴 이름(보들보들 민물고기)이 단어 중간에서 끊기지 않고 띄어쓰기에서만 줄바꿈되게 */
  .char-card .role-badge { position: absolute; top: 8px; right: 8px; z-index: 2; margin: 0; padding: 1px 9px; font-size: 11.5px; font-weight: 700; line-height: 1.5; white-space: nowrap; border-radius: 999px; color: #fff; background: #6b6fa8; border: 2px solid rgba(255,255,255,0.28); box-shadow: 0 2px 0 rgba(0,0,0,0.3); }
  .char-card .role-badge.role-sniper { background: #d9486b; }
  .char-card .role-badge.role-dealer { background: #e8832a; }
  .char-card .role-badge.role-support { background: #2fa97c; }
  .char-card .role-badge.role-tank { background: #3d7bd8; }
  .char-card .role-badge.role-controller { background: #8a4fd6; }
  .char-card .role-badge.role-thrower { background: #c49a1c; }
  .char-card .role-badge.role-assassin { background: #4b4f7a; }
  .char-card .trophy-line {
    align-self: center; margin: 0 0 12px; padding: 5px 12px; font-size: 12px; line-height: 1.5; color: var(--sun);
    background: rgba(255, 201, 40, 0.1); border: 2px solid rgba(255, 201, 40, 0.28); border-radius: 12px;
  }
  .char-card .stat-line { margin: 0 0 7px; font-size: 12.5px; line-height: 1.5; color: #d5d7f2; text-align: left; }
  .char-card button { margin-top: auto; width: 100%; }
  .char-card .stat-line:last-of-type { margin-bottom: 14px; }
  .char-card button.locked-btn { --bg: var(--plum); --deep: var(--plum-deep); --fg: #fff; font-size: 15px; }
  .char-card .lv-badge { display: inline-block; margin-left: 6px; padding: 1px 8px; font-size: 13px; vertical-align: middle; color: var(--ink); background: var(--sun); border-radius: 999px; }
  .char-card .lv-badge.max { background: var(--mint); }
  .char-card .bonus-line { margin: 0 0 7px; font-size: 12px; line-height: 1.5; color: var(--sun); text-align: left; }
  .char-actions { display: flex; flex-direction: column; gap: 8px; margin-top: auto; }
  .char-actions button { margin-top: 0; }
  .char-card button.detail-btn { margin-top: 4px; margin-bottom: 12px; min-height: 34px; padding: 4px 10px; font-size: 13px; --bg: #3a3d78; --deep: #1c1e4a; --fg: #e8eaff; }
  .char-card .char-details { margin: 0 0 12px; }
  .char-card .char-details[hidden] { display: none; }
  .char-card button.upgrade-btn { --bg: var(--sky); --deep: #1f6fa8; --fg: var(--ink); font-size: 14px; }
  .hyper-box { margin: 0 0 12px; padding: 8px 10px; border: 2px solid rgba(168, 85, 247, 0.55); border-radius: 12px; background: rgba(120, 50, 200, 0.14); text-align: left; }
  .hyper-box .hyper-title { font-size: 13px; font-weight: 700; color: #d9b3ff; margin-bottom: 4px; }
  .hyper-box .hyper-desc { font-size: 12px; line-height: 1.5; color: #d5d7f2; margin-bottom: 6px; }
  .hyper-box .hyper-state { font-size: 12px; color: #d9b3ff; }
  .char-card button.hyper-btn { margin-top: 0; min-height: 38px; padding: 6px 12px; font-size: 13px; --bg: #9d4edd; --deep: #5a189a; --fg: #fff; }
  .skin-box { display: flex; flex-direction: column; gap: 6px; margin: 0 0 12px; padding: 8px 10px; border: 2px dashed rgba(255,255,255,0.22); border-radius: 12px; }
  .skin-box .skin-title { font-size: 12px; line-height: 1.4; color: var(--mute); text-align: left; }
  .char-card button.skin-btn { margin-top: 0; min-height: 38px; padding: 6px 12px; font-size: 13px; --bg: var(--plum); --deep: var(--plum-deep); --fg: #fff; }
  .char-card button.skin-btn.on { --bg: var(--mint); --deep: #2a9d74; --fg: var(--ink); }

  /* ----- 매칭 대기 ----- */
  .matching-spinner {
    align-self: center; width: 52px; height: 52px; border-radius: 50%; margin: 6px 0;
    border: 6px solid rgba(255,255,255,0.14); border-top-color: var(--sun);
    animation: matchSpin 0.9s linear infinite;
  }
  @keyframes matchSpin { to { transform: rotate(360deg); } }
  #matchingStatus { margin: 0; font-size: 14px; color: var(--mute); }

  /* ----- 대결(VS) 화면 ----- */
  .vs-title { margin-bottom: 20px; font-family: var(--font-display); font-size: 28px; color: var(--sun); }
  .vs-teams { display: flex; align-items: center; justify-content: center; gap: 18px; flex-wrap: wrap; }
  .vs-side { display: flex; flex-direction: column; gap: 10px; }
  .vs-side-label { font-size: 13px; color: var(--mute); }
.vs-side.compact { gap: 6px; }
.vs-side.compact .vs-card { padding: 8px 6px; }
  .vs-card { width: 156px; box-sizing: border-box; padding: 14px 8px; background: var(--dusk); border: 3px solid var(--lift); border-radius: 18px; box-shadow: 0 6px 0 var(--ink); }
  .vs-card.me { border-color: var(--sky); }
  .vs-card.enemy { border-color: var(--berry); }
  .vs-avatar {
    width: 62px; height: 62px; margin: 0 auto 8px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-family: var(--font-display); font-size: 28px; color: #fff;
    border: 4px solid var(--ink); box-shadow: inset 0 -5px 0 rgba(0,0,0,0.22);
  }
  .vs-name { font-family: var(--font-display); font-size: 17px; word-break: break-all; }
  .vs-char { margin-top: 2px; font-size: 12px; color: var(--mute); }
  .vs-trophy { margin-top: 6px; font-size: 13px; color: var(--sun); }
  .vs-mark { font-family: var(--font-display); font-size: 48px; color: var(--berry); text-shadow: 0 4px 0 var(--ink); }
  /* 게임 모드 투표 (대결 화면 안) */
  #vsVote { display: none; margin-top: 18px; width: min(520px, 100%); }
  #vsVote.open { display: block; }
  .vote-title { font-family: var(--font-display); font-size: 20px; color: var(--sun); margin-bottom: 8px; }
  .vote-options { display: flex; gap: 10px; flex-wrap: wrap; }
  .vote-btn { flex: 1 1 130px; box-sizing: border-box; padding: 10px 8px; border-radius: 14px; border: 3px solid var(--lift); background: var(--dusk); color: var(--paper); cursor: pointer; font: inherit; text-align: center; }
  .vote-btn .vote-name { display: block; font-family: var(--font-display); font-size: 20px; }
  .vote-btn .vote-desc { display: block; font-size: 12px; opacity: 0.8; margin-top: 2px; }
  .vote-btn .vote-count { display: block; margin-top: 6px; font-size: 16px; font-weight: 700; color: var(--sun); }
  .vote-btn.mine { border-color: var(--sun); box-shadow: 0 0 0 2px rgba(255, 214, 90, 0.35); }
  .vote-btn.chosen { border-color: #2ecc71; background: rgba(46, 204, 113, 0.18); }
  .vote-btn:disabled { cursor: default; }
  .vote-note { margin-top: 8px; font-size: 13px; opacity: 0.85; }
  /* 맵 투표 (게임 모드 투표 아래) */
  .vote-sub-title { margin: 12px 0 6px; font-family: var(--font-display); font-size: 17px; color: var(--sun); }
  .map-options { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .map-btn { box-sizing: border-box; padding: 6px 4px; border-radius: 12px; border: 3px solid var(--lift); background: var(--dusk); color: var(--paper); cursor: pointer; font: inherit; text-align: center; }
  .map-btn svg { display: block; width: 100%; max-width: 84px; height: auto; margin: 0 auto 4px; border-radius: 6px; }
  .map-btn .map-name { display: block; font-family: var(--font-display); font-size: 14px; }
  .map-btn .vote-count { display: block; margin-top: 2px; font-size: 13px; font-weight: 700; color: var(--sun); }
  .map-btn.mine { border-color: var(--sun); box-shadow: 0 0 0 2px rgba(255, 214, 90, 0.35); }
  .map-btn.chosen { border-color: #2ecc71; background: rgba(46, 204, 113, 0.18); }
  .map-btn:disabled { cursor: default; }
  /* 경기 시작 때 크게 뜨는 안내 문구 (문지기 모드) */
  #startBanner { display: none; position: fixed; left: 50%; top: 32%; transform: translate(-50%, -50%); z-index: 25; pointer-events: none; width: min(92vw, 640px); box-sizing: border-box; padding: 14px 18px; text-align: center; font-family: var(--font-display); font-size: clamp(22px, 5.6vw, 40px); line-height: 1.25; color: #fff; background: rgba(120, 20, 20, 0.82); border: 4px solid #ffd35a; border-radius: 18px; text-shadow: 0 3px 0 #000; box-shadow: 0 8px 30px rgba(0, 0, 0, 0.55); }
  #startBanner.show { display: block; animation: startBannerPop 3s ease-out forwards; }
  @keyframes startBannerPop {
    0% { opacity: 0; transform: translate(-50%, -50%) scale(0.6); }
    10% { opacity: 1; transform: translate(-50%, -50%) scale(1.08); }
    18% { transform: translate(-50%, -50%) scale(1); }
    80% { opacity: 1; }
    100% { opacity: 0; transform: translate(-50%, -50%) scale(1); }
  }
  /* 경기 중 상단 모드/문 체력 표시 */
  #trainingBar { display: none; position: fixed; top: 8px; right: 8px; z-index: 16; gap: 6px; }
  #trainingBar .btn { padding: 6px 10px; font-size: 13px; }
  #gateHud { display: none; position: fixed; top: 8px; left: 50%; transform: translateX(-50%); z-index: 15; pointer-events: none; flex-direction: column; align-items: center; gap: 4px; color: #fff; text-shadow: 0 1px 3px #000; font-size: 13px; }
  #gateHud .gate-mode { padding: 2px 10px; border-radius: 999px; background: rgba(10, 11, 30, 0.7); font-weight: 700; }
  #gateHud .gate-bars { display: flex; gap: 10px; }
  #gateHud .gate-bar { width: 150px; }
  #gateHud .gate-bar-label { display: flex; justify-content: space-between; margin-bottom: 1px; }
  #gateHud .gate-bar-track { height: 10px; border-radius: 6px; background: rgba(0, 0, 0, 0.6); overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.5); }
  #gateHud .gate-bar-fill { height: 100%; }
  #gateHud .boss-bar { width: min(360px, 82vw); }
  #gateHud .boss-bar .gate-bar-track { height: 16px; }
  #gateHud .boss-bar-fill { height: 100%; background: linear-gradient(90deg, #8e24aa, #e53935); transition: width 0.12s linear; }
  #gateHud .boss-lives { font-size: 18px; letter-spacing: 3px; line-height: 1.1; }
  .mode-card.boss-used { opacity: 0.55; }
  #gateHud .gate-bar.mine .gate-bar-fill { background: #2ecc71; }
  #gateHud .gate-bar.enemy .gate-bar-fill { background: #e74c3c; }
  #gateHud .gem-hold { margin-top: 6px; padding: 4px 8px; border-radius: 8px; font-size: 12px; font-weight: 700; text-align: center; }
  #gateHud .gem-hold.mine { background: rgba(142, 68, 255, 0.35); color: #f0e0ff; }
  #gateHud .gem-hold.enemy { background: rgba(255, 70, 70, 0.35); color: #ffe0e0; animation: gemHoldBlink 0.8s infinite alternate; }
  @keyframes gemHoldBlink { from { opacity: 1; } to { opacity: 0.55; } }
  #gateHud .gate-bar.gemb .gate-bar-fill { background: linear-gradient(90deg, #c58bff, #8e44ff); } /* 쨍그랩: 팀 보석 진행바는 보라색 */
  #vsCountdown { margin-top: 24px; font-family: var(--font-display); font-size: 64px; line-height: 1; text-shadow: 0 5px 0 var(--ink); }
  @media (max-width: 560px) {
    .vs-card { width: 124px; padding: 10px 6px; }
    .vs-avatar { width: 46px; height: 46px; font-size: 22px; }
    .vs-mark { font-size: 32px; }
    .vs-teams { gap: 10px; }
  }

  /* ----- 매치 결과 ----- */
  #matchResultTitle { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 46px; line-height: 1.1; text-shadow: 0 5px 0 var(--ink); }
  #matchResultTitle.win { color: var(--mint); }
  #matchResultTitle.lose { color: var(--berry); }
  #matchResultDesc { margin: 0; font-size: 14px; line-height: 1.6; color: #d5d7f2; }

  /* ----- 일일 미션 ----- */
  .pass-scroll { display: flex; flex-direction: column; gap: 10px; max-height: 52vh; overflow-y: auto; padding: 2px; -webkit-overflow-scrolling: touch; }
  #missionScroll { display: flex; flex-direction: column; gap: 10px; max-height: 52vh; overflow-y: auto; padding: 2px; -webkit-overflow-scrolling: touch; }
  .mission-section-title { margin-top: 4px; font-family: var(--font-display); font-size: 17px; }
  .mission-section-title small { margin-left: 6px; font-family: var(--font-body, inherit); font-size: 12px; color: var(--mute); }
  #missionList, #repeatMissionList { display: flex; flex-direction: column; gap: 10px; }
  .mission-item { box-sizing: border-box; padding: 12px 14px; text-align: left; background: var(--dusk); border: 3px solid var(--lift); border-radius: 16px; }
  .pass-card { box-sizing: border-box; padding: 14px 16px; text-align: left; color: #fff; background: linear-gradient(135deg, #5b2bd6, #e84393); border: 3px solid var(--ink); border-radius: 18px; box-shadow: 0 5px 0 var(--ink); }
  .pass-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-weight: 800; }
  .pass-tag { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: var(--sun); color: var(--ink); }
  .pass-desc { margin: 6px 0 8px; font-size: 13px; line-height: 1.45; }
  .pass-bar { height: 12px; overflow: hidden; background: rgba(0,0,0,.35); border-radius: 999px; margin-bottom: 10px; }
  .pass-bar > div { height: 100%; background: var(--sun); border-radius: 999px; }
  .pass-btns { display: flex; gap: 8px; }
  .pass-btns .btn { flex: 1; }
  .vs-title { margin-top: 2px; font-size: 12px; font-weight: 800; color: #ffd34e; text-shadow: 0 0 6px rgba(255,211,78,.5); }
  .title-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
  .title-row select { max-width: 55%; min-height: 34px; padding: 4px 8px; font-size: 14px; color: #fff; background: #13152f; border: 2px solid var(--lift); border-radius: 10px; }
  .mission-item.done { border-color: var(--sun); }
  .mission-item.claimed { opacity: 0.5; }
  .mission-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; font-size: 15px; }
  .mission-reward { font-family: var(--font-display); font-size: 15px; color: var(--sun); white-space: nowrap; }
  .mission-bar { height: 10px; margin: 10px 0 8px; overflow: hidden; background: #13152f; border-radius: 999px; }
  .mission-bar > div { height: 100%; background: var(--sun); border-radius: 999px; }
  .mission-foot { display: flex; justify-content: space-between; align-items: center; font-size: 13px; color: var(--mute); }
  .mission-item button { min-height: 34px; padding: 4px 14px; font-size: 14px; border-radius: 11px; }

  /* ----- 트로피 로드 ----- */
  #trophyPlusOverlay > .panel { width: min(440px, 100%); }
  #trophyPlusChar { width: 100%; padding: 8px 10px; border-radius: 10px; border: 2px solid var(--lift); background: #14162b; color: var(--paper); font: inherit; font-size: 15px; margin-bottom: 10px; }
  #trophyPlusSummary { margin: 0 0 10px; font-size: 14px; line-height: 1.6; color: #d5d7f2; }
  #trophyPlusSummary b { color: var(--sun); font-family: var(--font-display); font-weight: 400; font-size: 20px; }
  #trophyPlusList { display: flex; flex-direction: column; gap: 10px; max-height: 44vh; overflow-y: auto; padding: 2px; -webkit-overflow-scrolling: touch; }
  #trophyPlusAllBtn { margin: 0 0 10px; }
  #gemSkinOverlay > .panel { width: min(420px, 100%); }
  #gemExchangeBox { margin: 0 0 12px; padding: 10px 12px; text-align: center; background: var(--dusk); border: 3px solid var(--lift); border-radius: 14px; }
  #gemExchangeBox .gem-ex-title { margin-bottom: 8px; font-size: 14px; color: #d5d7f2; }
  #gemExchangeBox button { width: 100%; }
  #gemSkinList { display: flex; flex-direction: column; gap: 14px; max-height: 52vh; overflow-y: auto; padding: 2px; -webkit-overflow-scrolling: touch; }
  .gemskin-card { box-sizing: border-box; padding: 12px; text-align: center; background: linear-gradient(160deg, #3a3170, #1f1a45); border: 3px solid #f0b429; border-radius: 18px; box-shadow: 0 0 18px rgba(240, 180, 41, 0.35); }
  .gemskin-card canvas { width: 160px; height: 160px; display: block; margin: 0 auto 4px; }
  .gemskin-card.ultra { border: 3px solid transparent; background: linear-gradient(160deg, #3a1f5c, #1a1038) padding-box, linear-gradient(120deg, #ff5f6d, #ffd23f, #5dffb0, #5db9ff, #c77dff, #ff5f6d) border-box; background-size: 100% 100%, 300% 300%; animation: ultraBorder 4s linear infinite; box-shadow: 0 0 24px rgba(255, 210, 63, 0.55), 0 0 44px rgba(199, 125, 255, 0.4); }
  @keyframes ultraBorder { 0% { background-position: 0 0, 0% 50%; } 100% { background-position: 0 0, 300% 50%; } }
  .gemskin-ultra-badge { display: inline-block; margin-bottom: 6px; padding: 3px 14px; border-radius: 999px; font-family: var(--font-display); font-size: 15px; letter-spacing: 1px; color: #2a1200; background: linear-gradient(90deg, #ffd23f, #ff9f43, #ff6b9a, #c77dff, #5db9ff); box-shadow: 0 0 12px rgba(255, 210, 63, 0.8); }
  .gemskin-name { font-family: var(--font-display); font-size: 22px; color: #ffd23f; }
  .gemskin-char { font-size: 12px; color: var(--mute); margin-bottom: 6px; }
  .gemskin-desc { font-size: 13px; line-height: 1.55; color: #d5d7f2; margin-bottom: 10px; }
  .gemskin-card button { width: 100%; }
  #rankedRoadOverlay > .panel { width: min(420px, 100%); }
  #rankedRoadSummary { margin: 0 0 12px; font-size: 14px; line-height: 1.6; color: #d5d7f2; }
  #rankedRoadSummary b { color: var(--sun); font-family: var(--font-display); font-weight: 400; font-size: 20px; }
  #rankedRoadList { display: flex; flex-direction: column; gap: 10px; max-height: 44vh; overflow-y: auto; padding: 2px; -webkit-overflow-scrolling: touch; }
  #rankedRoadAllBtn { margin: 0 0 10px; }
  #trophyRoadOverlay > .panel { width: min(420px, 100%); }
  #trophyRoadSummary { margin: 0 0 12px; font-size: 14px; line-height: 1.6; color: #d5d7f2; }
  #trophyRoadSummary b { color: var(--sun); font-family: var(--font-display); font-weight: 400; font-size: 20px; }
  #trophyRoadList { display: flex; flex-direction: column; gap: 10px; max-height: 50vh; overflow-y: auto; padding: 2px; -webkit-overflow-scrolling: touch; }

  /* ----- 랭킹 ----- */
  #rankingList { max-height: 50vh; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; padding: 2px; }
  .rank-row { display: flex; align-items: center; gap: 10px; padding: 8px 12px; text-align: left; font-size: 15px; background: var(--dusk); border: 3px solid transparent; border-radius: 13px; }
  .rank-row.me { border-color: var(--sun); background: #343a80; }
  .rank-no { width: 40px; text-align: center; font-family: var(--font-display); font-size: 18px; }
  .rank-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .rank-score { font-family: var(--font-display); color: var(--sun); white-space: nowrap; }
  .rank-empty { padding: 22px 0; font-size: 14px; line-height: 1.6; color: var(--mute); }
  #rankingMe { min-height: 20px; font-size: 14px; color: var(--sun); }
  #rankingMsg { min-height: 18px; font-size: 13px; color: var(--berry); }

  /* ----- 이벤트 카드 (메인화면) ----- */
  #eventList { width: min(420px, 100%); display: flex; flex-direction: column; gap: 10px; margin-top: 18px; }
  #eventList:empty { display: none; }
  .event-card { box-sizing: border-box; padding: 14px 16px; text-align: left; color: var(--ink); background: linear-gradient(135deg, var(--sun), #ff9f43); border: 3px solid var(--ink); border-radius: 18px; box-shadow: 0 5px 0 var(--ink); }
  .event-card.claimed { color: var(--mute); background: var(--night); border-color: var(--lift); box-shadow: 0 5px 0 var(--ink); }
  .event-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
  .event-title { font-family: var(--font-display); font-size: 20px; line-height: 1.2; }
  .event-tag { flex: none; padding: 2px 9px; font-size: 11px; font-weight: 700; color: #fff; background: var(--berry); border-radius: 999px; }
  .event-card.claimed .event-tag { background: #3b3f78; color: var(--mute); }
  .event-desc { margin: 6px 0 10px; font-size: 13px; line-height: 1.5; }
  .event-card button { width: 100%; }
  .event-card:not(.claimed) button { animation: eventPulse 1.8s ease-in-out infinite; }
  @keyframes eventPulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.03); } }

  /* ----- 개발자 모드 / 서버 점검 배너 ----- */
  #pauseBanner { position: fixed; top: 0; left: 0; right: 0; z-index: 60; display: none; padding: 10px 14px; text-align: center; font-size: 14px; line-height: 1.4; color: #fff; background: var(--berry); border-bottom: 3px solid var(--ink); }
  #pauseBanner.open { display: block; }
  #pauseBanner.resumed { background: #1f9d6b; }
  #adminOverlay > .panel { width: min(480px, 100%); text-align: left; }
  #adminOverlay .panel-title { text-align: center; }
  .admin-section { display: flex; flex-direction: column; gap: 8px; padding: 12px; background: var(--dusk); border-radius: 14px; }
  .admin-section h3 { margin: 0; font-family: var(--font-display); font-weight: 400; font-size: 18px; }
  .admin-status { font-size: 13px; line-height: 1.6; color: var(--paper); }
  .admin-row { display: flex; gap: 8px; }
  .admin-row > * { flex: 1; min-width: 0; }
  .panel select { width: 100%; box-sizing: border-box; padding: 12px 10px; font-size: 15px; color: var(--paper); background: #13152f; border: 3px solid #343a86; border-radius: 12px; }
  .panel select:focus { outline: none; border-color: var(--sun); }
  .panel textarea { width: 100%; box-sizing: border-box; min-height: 96px; padding: 12px 14px; font-family: var(--font-body); font-size: 14px; line-height: 1.5; color: var(--paper); background: #13152f; border: 3px solid #343a86; border-radius: 12px; resize: vertical; }
  .panel textarea::placeholder { color: #7378ad; }
  .panel textarea:focus { outline: none; border-color: var(--sun); }
  #adminNoticeList { display: flex; flex-direction: column; gap: 6px; max-height: 180px; overflow-y: auto; }
  .panel input[type="checkbox"] { width: auto; margin-right: 8px; accent-color: var(--sun); }
  .admin-check { display: flex; align-items: center; font-size: 13px; color: var(--paper); text-align: left; }
  #adminBannedList { display: flex; flex-direction: column; gap: 6px; max-height: 180px; overflow-y: auto; }
  .admin-banned-row { display: flex; align-items: center; gap: 8px; padding: 7px 10px; font-size: 13px; background: #13152f; border-radius: 10px; }
  .admin-banned-row .who { flex: 1; min-width: 0; line-height: 1.4; overflow-wrap: anywhere; }
  .admin-banned-row .until { display: block; font-size: 11px; color: var(--mute); }
  .admin-banned-row button { flex: none; min-height: 32px; padding: 4px 10px; font-size: 13px; }

  /* ----- 유저 현황 (메인화면) ----- */
  .presence-card { width: min(420px, 100%); box-sizing: border-box; margin-top: 22px; padding: 14px 14px 12px; text-align: left; background: var(--night); border: 3px solid var(--lift); border-radius: 18px; box-shadow: 0 5px 0 var(--ink); }
  .presence-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
  .presence-title { font-family: var(--font-display); font-size: 19px; }
  .presence-refresh { min-width: 34px; min-height: 34px; padding: 0; font-size: 18px; line-height: 1; color: var(--paper); background: var(--dusk); border: 2px solid var(--lift); border-radius: 10px; cursor: pointer; }
  .presence-refresh:disabled { opacity: 0.5; cursor: default; }
  .presence-summary { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-bottom: 10px; font-size: 13px; color: var(--mute); }
  .presence-summary b { color: var(--paper); font-family: var(--font-display); font-weight: 400; }
  .presence-list { max-height: 210px; overflow-y: auto; display: flex; flex-direction: column; gap: 5px; -webkit-overflow-scrolling: touch; }
  .presence-row { display: flex; align-items: center; gap: 8px; padding: 6px 10px; font-size: 14px; background: var(--dusk); border: 2px solid transparent; border-radius: 11px; }
  .presence-row.me { border-color: var(--sun); }
  .presence-dot { flex: none; width: 10px; height: 10px; border-radius: 50%; background: #6b6f9c; }
  .presence-row.online .presence-dot { background: var(--mint); box-shadow: 0 0 6px var(--mint); }
  .presence-row.battle .presence-dot { background: var(--berry); box-shadow: 0 0 6px var(--berry); }
  .presence-row.offline { opacity: 0.7; }
  .presence-name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .presence-device { flex: none; font-size: 14px; }
  .presence-state { flex: none; font-size: 12px; color: var(--mute); white-space: nowrap; }
  .presence-row.online .presence-state { color: var(--mint); }
  .presence-row.battle .presence-state { color: var(--berry); }
  .presence-empty { padding: 14px 0; text-align: center; font-size: 13px; color: var(--mute); }

  /* ----- 대결 화면 / 점수판의 접속 기기 표시 ----- */
  .vs-device { display: inline-block; margin-top: 6px; padding: 2px 10px; font-size: 12px; color: var(--paper); background: rgba(255, 255, 255, 0.1); border: 1px solid rgba(255, 255, 255, 0.18); border-radius: 999px; }
  .vs-device.mobile { color: var(--sky); border-color: var(--sky); }
  .vs-device.desktop { color: var(--plum); border-color: var(--plum); }

  /* ----- 일일 뽑기 (스타드롭 스타일) ----- */
  #drawOverlay {
    position: fixed; inset: 0; z-index: 40; display: none;
    flex-direction: column; align-items: center; justify-content: flex-start;
    box-sizing: border-box; text-align: center; color: var(--paper);
    padding: 16px; overflow-y: auto;
    background: radial-gradient(ellipse at 50% 38%, rgba(66, 72, 160, 0.92), rgba(10, 11, 30, 0.95));
    -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px);
  }
  #drawOverlay.open { display: flex; }
  #drawOverlay > .panel { margin: auto; width: min(420px, 100%); }
  #drawOverlay > .panel.fx-shake { animation: fxShake 0.5s ease-out; }
  /* 팡팡 터지는 입자 효과를 그리는 전체 화면 캔버스 (클릭은 그대로 통과) */
  #drawFx { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 45; pointer-events: none; display: none; }
  #drawFx.on { display: block; }
  #drawStage { --pod-glow: rgba(142, 107, 255, 0.55); position: relative; height: 260px; display: flex; align-items: center; justify-content: center; }
  #drawGlow {
    position: absolute; left: 50%; top: 50%; width: 250px; height: 250px; margin: -125px 0 0 -125px; border-radius: 50%; pointer-events: none;
    background: radial-gradient(circle, var(--pod-glow) 0%, transparent 68%); animation: drawGlowPulse 2s ease-in-out infinite;
  }
  #drawPod {
    --pod: #8e6bff; position: relative; width: 128px; height: 128px; border-radius: 50%; cursor: pointer; box-sizing: border-box;
    display: flex; align-items: center; justify-content: center;
    background: radial-gradient(circle at 32% 26%, rgba(255, 255, 255, 0.7), rgba(255, 255, 255, 0) 32%), var(--pod);
    border: 5px solid var(--ink);
    box-shadow: inset 0 -14px 0 rgba(0, 0, 0, 0.2), inset 0 8px 0 rgba(255, 255, 255, 0.18), 0 8px 0 var(--ink), 0 0 42px var(--pod-glow);
    transition: background 0.08s;
  }
  #drawPod .pod-star { font-size: 64px; line-height: 1; color: #fff; text-shadow: 0 3px 0 rgba(0, 0, 0, 0.3), 0 0 16px rgba(255, 255, 255, 0.75); pointer-events: none; }
  #drawPod.idle { animation: podFloat 2.4s ease-in-out infinite; }
  #drawPod.shaking { animation: podShake 1.5s linear forwards; }
  #drawPod.gone { animation: podGone 0.35s ease-in forwards; pointer-events: none; }
  #drawPod.hidden { opacity: 0; pointer-events: none; animation: none; }
  #drawRarity, #drawAmount { position: absolute; left: 0; right: 0; text-align: center; font-family: var(--font-display); opacity: 0; pointer-events: none; }
  #drawRarity { top: 38px; font-size: 40px; line-height: 1.1; text-shadow: 0 4px 0 var(--ink), 0 0 18px rgba(255, 255, 255, 0.25); }
  #drawAmount { top: 112px; font-size: 56px; line-height: 1.1; color: var(--sun); text-shadow: 0 5px 0 var(--ink); }
  #drawRarity.show { animation: rarityPop 0.55s cubic-bezier(0.2, 1.6, 0.4, 1) forwards; }
  #drawRarity.still, #drawAmount.show, #drawAmount.still { opacity: 1; }
  #drawAmount.pop { animation: amountPop 0.35s ease-out; }
  #drawOdds { display: flex; flex-direction: column; gap: 5px; text-align: left; font-size: 12.5px; }
  .odds-row { display: flex; align-items: center; gap: 8px; padding: 5px 10px; background: var(--dusk); border-radius: 10px; }
  .odds-dot { flex: none; width: 10px; height: 10px; border-radius: 50%; }
  .odds-name { flex: 1; font-family: var(--font-display); font-size: 14px; }
  .odds-range { color: var(--mute); }
  .odds-chance { width: 46px; text-align: right; }
  @keyframes podFloat { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-12px) rotate(4deg); } }
  @keyframes podShake {
    0% { transform: translate(0, 0) rotate(0) scale(1); }
    10% { transform: translate(-2px, 1px) rotate(-3deg) scale(1.01); }
    20% { transform: translate(3px, -1px) rotate(4deg) scale(1.03); }
    30% { transform: translate(-4px, 1px) rotate(-6deg) scale(1.06); }
    40% { transform: translate(5px, -2px) rotate(8deg) scale(1.09); }
    50% { transform: translate(-6px, 2px) rotate(-10deg) scale(1.12); }
    60% { transform: translate(7px, -2px) rotate(12deg) scale(1.15); }
    70% { transform: translate(-8px, 3px) rotate(-14deg) scale(1.19); }
    80% { transform: translate(9px, -3px) rotate(16deg) scale(1.23); }
    90% { transform: translate(-10px, 3px) rotate(-18deg) scale(1.28); }
    100% { transform: translate(0, 0) rotate(0) scale(1.32); }
  }
  @keyframes podGone { 0% { transform: scale(1.32); opacity: 1; } 100% { transform: scale(2.4); opacity: 0; } }
  @keyframes rarityPop { 0% { transform: scale(0.2) rotate(-8deg); opacity: 0; } 70% { transform: scale(1.25) rotate(3deg); opacity: 1; } 100% { transform: scale(1) rotate(0); opacity: 1; } }
  @keyframes amountPop { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.18); } }
  @keyframes fxShake { 0%, 100% { transform: translate(0, 0); } 15% { transform: translate(-9px, 4px); } 30% { transform: translate(8px, -5px); } 45% { transform: translate(-7px, -3px); } 60% { transform: translate(6px, 4px); } 75% { transform: translate(-3px, 2px); } }
  @keyframes drawGlowPulse { 0%, 100% { transform: scale(0.92); opacity: 0.6; } 50% { transform: scale(1.08); opacity: 0.95; } }
  @media (prefers-reduced-motion: reduce) {
    #drawPod.idle, #drawGlow { animation: none; }
    #drawOverlay > .panel.fx-shake { animation: none; }
  }

  /* ----- 안내 문구 / 기타 ----- */
  #hint { position: fixed; bottom: 12px; left: 20px; font-size: 12px; color: var(--mute); }
  @media (max-width: 480px) {
    .panel { padding: 20px 16px 18px; border-radius: 20px; }
    .panel-title { font-size: 24px; }
    .screen-title { font-size: 26px; }
    .mode-card { width: 100%; max-width: 300px; }
    .mode-card .mode-title { font-size: 44px; }
    .screen-head { grid-template-columns: 1fr; justify-items: center; gap: 10px; }
    .screen-head .btn { justify-self: start; }
    #characterList { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .char-card { padding: 34px 10px 14px; border-radius: 18px; }
    .char-card .role-badge { top: 7px; right: 7px; font-size: 10.5px; padding: 1px 7px; }
    .char-avatar { width: 54px; height: 54px; font-size: 24px; }
    .avatar-wrap { width: 54px; height: 54px; }
    .char-card h3 { font-size: 18px; }
    .char-card .stat-line { font-size: 11px; }
    .char-card button { min-height: 40px; padding: 6px 8px; font-size: 14px; }
    .char-card button.locked-btn { font-size: 12px; }
    .char-card button.upgrade-btn { font-size: 12px; }
    .char-card .bonus-line { font-size: 11px; }
    #matchResultTitle { font-size: 38px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .btn, .mode-card, .char-card button, .mission-item button { transition: none; }
    .matching-spinner { animation-duration: 2.4s; }
    .event-card:not(.claimed) button { animation: none; }
  }
  /* ===== 궁극기 버튼 ===== */
  #ultimateButton {
    position: fixed;
    bottom: calc(185px + env(safe-area-inset-bottom, 0px));
    right: calc(30px + env(safe-area-inset-right, 0px));
    width: 74px;
    height: 74px;
    border-radius: 50%;
    z-index: 6;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background: conic-gradient(#f1c40f 0%, rgba(255,255,255,0.15) 0%);
  }
  /* 차차: 궁극기가 다 충전되면 버튼 밑에 이번에 뽑힌 궁극기 이름이 나옴 */
  #ultimateLabel {
    display: none;
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    margin-top: 6px;
    padding: 3px 9px;
    border-radius: 10px;
    background: rgba(20, 20, 30, 0.88);
    border: 1.5px solid #f1c40f;
    color: #fff;
    font-size: 13px;
    font-weight: bold;
    white-space: nowrap;
    pointer-events: none;
    text-shadow: 0 1px 2px rgba(0,0,0,0.8);
  }
  #ultimateLabel b { color: #f1c40f; font-size: 16px; margin-right: 4px; }
  #ultimateButton.ready { animation: ultPulse 1s infinite; }
  #ultimateButton.armed { box-shadow: 0 0 0 4px rgba(231, 76, 60, 0.9); animation: none; }
  #ultimateButton .ult-inner {
    width: 60px;
    height: 60px;
    border-radius: 50%;
    background: #1e1e2e;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 26px;
  }
  #ultimateButton.armed .ult-inner { background: #7a1f1f; }
  #ultimateButton .ult-stock { position: absolute; right: -4px; top: -4px; min-width: 22px; height: 22px; padding: 0 5px; box-sizing: border-box; border-radius: 11px; background: #e74c3c; color: #fff; font-size: 13px; font-weight: 800; line-height: 22px; text-align: center; pointer-events: none; box-shadow: 0 0 0 2px rgba(0,0,0,0.35); }
  @keyframes ultPulse {
    0%, 100% { box-shadow: 0 0 0px rgba(241, 196, 15, 0.8); }
    50% { box-shadow: 0 0 18px rgba(241, 196, 15, 0.9); }
  }
  /* ===== 하이퍼 차지 버튼 (궁극기 버튼 위쪽, 보랏빛). 하이퍼 차지를 획득한 캐릭터일 때만 표시 ===== */
  #hyperButton {
    position: fixed;
    bottom: calc(272px + env(safe-area-inset-bottom, 0px));
    right: calc(36px + env(safe-area-inset-right, 0px));
    width: 62px;
    height: 62px;
    border-radius: 50%;
    z-index: 6;
    display: none;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background: conic-gradient(#a855f7 0%, rgba(255,255,255,0.15) 0%);
  }
  #hyperButton.ready { animation: hyperPulse 0.9s infinite; }
  #hyperButton.active { animation: hyperPulse 0.5s infinite; }
  #hyperButton .hyper-inner {
    width: 50px; height: 50px; border-radius: 50%; background: #1e1230;
    display: flex; align-items: center; justify-content: center; font-size: 22px; color: #fff; font-weight: 700;
  }
  #hyperButton.ready .hyper-inner, #hyperButton.active .hyper-inner { background: #4a1d8a; }
  @keyframes hyperPulse {
    0%, 100% { box-shadow: 0 0 6px rgba(168, 85, 247, 0.7); }
    50% { box-shadow: 0 0 22px rgba(200, 130, 255, 1); }
  }
  /* ===== 가젯 버튼 (궁극기 버튼 왼쪽, 핀란드 국기 무늬) ===== */
  #gadgetButton {
    position: fixed;
    bottom: calc(192px + env(safe-area-inset-bottom, 0px));
    right: calc(116px + env(safe-area-inset-right, 0px));
    width: 60px;
    height: 60px;
    border-radius: 50%;
    z-index: 6;
    display: none;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    background: conic-gradient(#003580 100%, rgba(255,255,255,0.15) 100%);
  }
  #gadgetButton.ready { animation: gadPulse 1s infinite; }
  #gadgetButton.armed { box-shadow: 0 0 0 4px rgba(231, 76, 60, 0.9); animation: none; }
  #gadgetButton .gad-inner {
    position: relative;
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background:
      linear-gradient(#003580, #003580) 0 50% / 100% 22% no-repeat,
      linear-gradient(#003580, #003580) 30% 0 / 22% 100% no-repeat,
      #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }
  #gadgetButton .gad-cd {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.55);
    color: #fff;
    font-weight: 700;
    font-size: 18px;
    opacity: 0;
  }
  #gadgetButton .gad-cd:not(:empty) { opacity: 1; }
  @keyframes gadPulse {
    0%, 100% { box-shadow: 0 0 0px rgba(0, 53, 128, 0.8); }
    50% { box-shadow: 0 0 16px rgba(0, 120, 255, 0.9); }
  }
  @media (max-width: 480px) {
    #gadgetButton { right: calc(98px + env(safe-area-inset-right, 0px)); bottom: calc(165px + env(safe-area-inset-bottom, 0px)); width: 52px; height: 52px; }
    #gadgetButton .gad-inner { width: 42px; height: 42px; }
    #gadgetButton .gad-cd { font-size: 15px; }
  }
  @media (max-width: 480px) {
    #scoreboardToggleBtn { top: calc(10px + env(safe-area-inset-top, 0px)); right: calc(10px + env(safe-area-inset-right, 0px)); width: 36px; height: 36px; font-size: 16px; }
    #sfxToggleBtn { top: calc(10px + env(safe-area-inset-top, 0px)); right: calc(56px + env(safe-area-inset-right, 0px)); width: 36px; height: 36px; font-size: 16px; }
    #bgmToggleBtn { top: calc(10px + env(safe-area-inset-top, 0px)); right: calc(102px + env(safe-area-inset-right, 0px)); width: 36px; height: 36px; font-size: 16px; }
    #scoreboard { top: calc(54px + env(safe-area-inset-top, 0px)); right: calc(10px + env(safe-area-inset-right, 0px)); min-width: 120px; padding: 8px 10px; }
    #scoreboard h3 { font-size: 12px; }
    #scoreboard ol { font-size: 11px; }
    #ultimateButton { right: calc(26px + env(safe-area-inset-right, 0px)); bottom: calc(160px + env(safe-area-inset-bottom, 0px)); width: 62px; height: 62px; }
    #ultimateButton .ult-inner { width: 50px; height: 50px; font-size: 22px; }
    #hyperButton { right: calc(30px + env(safe-area-inset-right, 0px)); bottom: calc(230px + env(safe-area-inset-bottom, 0px)); width: 52px; height: 52px; }
    #hyperButton .hyper-inner { width: 42px; height: 42px; font-size: 18px; }
  }
  /* ===== 오토에임 버튼 (모바일) ===== */
  #autoAimButton { position: fixed; bottom: calc(262px + env(safe-area-inset-bottom, 0px)); right: calc(116px + env(safe-area-inset-right, 0px)); width: 56px; height: 56px; border-radius: 50%; z-index: 6; display: none; align-items: center; justify-content: center; font-size: 26px; cursor: pointer; background: rgba(11,12,32,0.72); border: 3px solid #ff5470; box-shadow: 0 0 10px rgba(255,84,112,0.6); touch-action: none; user-select: none; -webkit-user-select: none; }
  #autoAimButton:active { background: #7a1f2f; }
  @media (max-width: 480px) { #autoAimButton { right: calc(98px + env(safe-area-inset-right, 0px)); bottom: calc(227px + env(safe-area-inset-bottom, 0px)); width: 48px; height: 48px; font-size: 22px; } }
  #autoAimStatus { position: fixed; left: 50%; bottom: calc(24px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); z-index: 6; display: none; padding: 6px 14px; border-radius: 16px; font-size: 14px; font-weight: 700; color: #fff; background: rgba(122,31,47,0.85); border: 2px solid #ff5470; pointer-events: none; white-space: nowrap; }
  /* ===== 사망 화면: 죽으면 화면이 검게 변하고 부활까지 남은 시간만 보여준다 (죽은 동안 적 위치를 알 수 없게) ===== */
  #deathOverlay { position: fixed; inset: 0; z-index: 9; display: none; flex-direction: column; align-items: center; justify-content: center; gap: 10px; background: #000; color: #fff; text-align: center; pointer-events: none; user-select: none; -webkit-user-select: none; }
  #deathOverlay .death-skull { font-size: 44px; line-height: 1; opacity: 0.9; }
  #deathOverlay .death-text { font-size: clamp(26px, 6vw, 44px); font-weight: 900; letter-spacing: 1px; text-shadow: 0 0 14px rgba(255,255,255,0.35); }
  #deathOverlay .death-sub { font-size: 14px; color: rgba(255,255,255,0.55); }
  /* 팀전(2대2/3대3) 관전: 검은 화면 대신 투명하게 두고, 위쪽에 관전 중인 팀원 정보만 표시 */
  #deathOverlay.spectating { background: transparent; justify-content: flex-start; padding-top: 10px; gap: 6px; }
  #deathOverlay.spectating .death-skull, #deathOverlay.spectating .death-sub { display: none; }
  #deathOverlay.spectating .death-text { font-size: 15px; letter-spacing: 0; text-shadow: 0 1px 4px #000; }
  #deathOverlay .spectate-bar { display: none; align-items: center; gap: 10px; padding: 6px 10px; border-radius: 12px; background: rgba(0,0,0,0.6); font-size: 14px; font-weight: 700; pointer-events: auto; }
  #deathOverlay.spectating .spectate-bar { display: flex; }
  #deathOverlay .spectate-bar button { border: 0; border-radius: 8px; padding: 6px 12px; font-size: 16px; font-weight: 900; background: rgba(255,255,255,0.18); color: #fff; cursor: pointer; touch-action: manipulation; }
  #deathOverlay .spectate-bar button:active { background: rgba(255,255,255,0.35); }
  #deathOverlay .spectate-hint { font-size: 12px; color: rgba(255,255,255,0.7); text-shadow: 0 1px 3px #000; display: none; }
  #deathOverlay.spectating .spectate-hint { display: block; }
  /* ===== 탄창(탄약) 표시 ===== */
  #ammoDisplay {
    position: fixed;
    bottom: calc(45px + env(safe-area-inset-bottom, 0px));
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 8px;
    z-index: 6;
  }
  #ammoDisplay .ammo-dot {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #f39c12;
    border: 2px solid #7a4e0a;
    transition: background 0.15s, opacity 0.15s;
  }
  #ammoDisplay .ammo-dot.empty {
    background: rgba(255,255,255,0.12);
    border-color: rgba(255,255,255,0.25);
  }
  /* ===== 충전 게이지 (똥파리 전용, 탄창 표시 자리에 대신 표시) ===== */
  #chargeBar {
    position: fixed;
    bottom: calc(40px + env(safe-area-inset-bottom, 0px));
    left: 50%;
    transform: translateX(-50%);
    width: 150px;
    height: 20px;
    border-radius: 999px;
    background: rgba(11, 12, 32, 0.72);
    border: 2px solid rgba(255, 255, 255, 0.25);
    overflow: hidden;
    z-index: 6;
    display: none;
  }
  #chargeBar .charge-fill { position: absolute; top: 0; bottom: 0; left: 0; width: 0; background: linear-gradient(90deg, #ffc928, #ff5470); }
  #chargeBar .charge-text { position: relative; display: block; text-align: center; font-size: 12px; line-height: 16px; font-weight: 700; text-shadow: 0 1px 2px #000; }
  @media (max-width: 480px) { #chargeBar { width: 110px; } }
  /* ===== 채팅 (좌측 상단) ===== */
  #chatContainer {
    position: fixed;
    left: calc(18px + env(safe-area-inset-left, 0px));
    top: calc(64px + env(safe-area-inset-top, 0px));
    width: 300px;
    max-width: calc(100vw - 40px);
    z-index: 7;
    display: flex;
    flex-direction: column;
    gap: 6px;
    pointer-events: none; /* 빈 여백 부분은 터치를 그대로 통과시켜 조이스틱을 가리지 않게 함 */
  }
  #chatLog {
    display: flex;
    flex-direction: column;
    gap: 3px;
    max-height: min(150px, 22vh); /* 화면이 낮은(가로 모드) 기기에서 왼쪽 조이스틱까지 내려오지 않도록 제한 */
    overflow-y: auto;
    pointer-events: none;
  }
  #chatLog::-webkit-scrollbar { width: 0; }
  #chatLog .chat-line {
    background: rgba(0,0,0,0.5);
    border-radius: 6px;
    padding: 4px 9px;
    font-size: 12px;
    line-height: 1.4;
    width: fit-content;
    max-width: 100%;
    word-break: break-word;
  }
  #chatLog .chat-line .chat-name { font-weight: bold; margin-right: 4px; }
  #chatInputRow { display: flex; gap: 6px; pointer-events: auto; }
  #chatInput {
    display: none;
    flex: 1;
    padding: 8px 10px;
    font-size: 13px;
    border-radius: 6px;
    border: none;
    outline: none;
    background: rgba(0,0,0,0.65);
    color: #fff;
    box-sizing: border-box;
  }
  #chatInput.active { display: block; }
  #chatInput::placeholder { color: rgba(255,255,255,0.5); }
  #chatToggleBtn {
    position: fixed;
    left: calc(18px + env(safe-area-inset-left, 0px));
    top: calc(16px + env(safe-area-inset-top, 0px));
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: none;
    background: rgba(0,0,0,0.5);
    color: #fff;
    font-size: 18px;
    cursor: pointer;
    z-index: 7;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  #chatToggleBtn:hover { background: rgba(0,0,0,0.7); }
  @media (max-width: 480px) {
    #chatContainer { top: calc(54px + env(safe-area-inset-top, 0px)); width: 220px; }
    #chatToggleBtn { top: calc(12px + env(safe-area-inset-top, 0px)); width: 34px; height: 34px; font-size: 15px; }
  }
  /* 가로 모드처럼 화면 세로 길이가 짧을 때: 채팅 영역을 더 압축해 왼쪽 조이스틱과 절대 겹치지 않게 함 */
  @media (max-height: 480px) {
    #chatToggleBtn { top: calc(8px + env(safe-area-inset-top, 0px)); width: 32px; height: 32px; font-size: 14px; }
    #chatContainer { top: calc(44px + env(safe-area-inset-top, 0px)); width: 200px; }
    #chatLog { max-height: min(80px, 18vh); }
    #chatLog .chat-line { font-size: 11px; padding: 3px 7px; }
  }
  /* ===== 인게임 화면(HUD) 색 통일 - 위치/크기는 그대로, 색과 테두리만 위 토큰에 맞춘다 ===== */
  #gameCanvas { border: 3px solid var(--lift); border-radius: 14px; background: #2b3158; box-shadow: 0 6px 0 var(--ink); }
  #scoreboardToggleBtn, #sfxToggleBtn, #bgmToggleBtn { background: rgba(11, 12, 32, 0.72); border: 2px solid rgba(255, 255, 255, 0.18); }
  #scoreboardToggleBtn:hover, #sfxToggleBtn:hover, #bgmToggleBtn:hover { background: rgba(42, 46, 99, 0.95); }
  #scoreboard { background: rgba(11, 12, 32, 0.8); border: 2px solid rgba(255, 255, 255, 0.14); border-radius: 14px; }
  #scoreboard h3 { font-family: var(--font-display); font-weight: 400; border-bottom-color: rgba(255, 255, 255, 0.18); }
  #scoreboard ol .team-header { color: var(--sun); }
  #onlineCountBadge { background: rgba(11, 12, 32, 0.72); border: 2px solid rgba(255, 255, 255, 0.14); }
  #ammoDisplay .ammo-dot { background: var(--sun); border-color: var(--sun-deep); }
  #ammoDisplay .ammo-dot.empty { background: rgba(255, 255, 255, 0.12); border-color: rgba(255, 255, 255, 0.25); }
  /* 탄창별 게이지 (보들보들 민물고기): 점 대신 막대로 바꾸고, 채워지는 중인 탄창은 --fill 만큼 채워 보여줌. 물/덤불 위(재장전 느려짐)에서는 청록색 */
  #ammoDisplay.gauge { gap: 6px; }
  #ammoDisplay.gauge .ammo-dot { width: 36px; height: 12px; border-radius: 7px; background: linear-gradient(to right, var(--sun) var(--fill, 100%), rgba(255, 255, 255, 0.12) var(--fill, 100%)); }
  #ammoDisplay.gauge .ammo-dot.empty { background: linear-gradient(to right, rgba(255, 210, 63, 0.85) var(--fill, 0%), rgba(255, 255, 255, 0.12) var(--fill, 0%)); border-color: rgba(255, 255, 255, 0.35); }
  #ammoDisplay.gauge.many { gap: 4px; }
  #ammoDisplay.gauge.many .ammo-dot { width: 22px; }
  #ammoDisplay.gauge.slow .ammo-dot.empty { background: linear-gradient(to right, rgba(74, 192, 216, 0.9) var(--fill, 0%), rgba(255, 255, 255, 0.12) var(--fill, 0%)); border-color: rgba(120, 225, 245, 0.55); }
  #ultimateButton .ult-inner { background: var(--night); }
  #chatLog .chat-line { background: rgba(11, 12, 32, 0.66); }
  #chatToggleBtn { background: rgba(11, 12, 32, 0.72); border: 2px solid rgba(255, 255, 255, 0.18); }
  #chatToggleBtn:hover { background: rgba(42, 46, 99, 0.95); }
  #chatInput { background: rgba(11, 12, 32, 0.8); border: 2px solid rgba(255, 255, 255, 0.18); }
  #mobileHint { background: rgba(11, 12, 32, 0.72); }
</style>
</head>
<body>

<div id="onlineCountBadge">🟢 접속자 수 확인 중...</div>

<div id="joinOverlay">
  <div class="panel">
    <h2 class="panel-title">로그인</h2>
    <input id="nameInput" maxlength="12" placeholder="아이디 (2~12자)" autocomplete="username" />
    <input id="pwInput" type="password" maxlength="64" placeholder="비밀번호 (4자 이상)" autocomplete="current-password" />
    <div id="authMsg" class="panel-msg"></div>
    <div class="auth-btns">
      <button id="loginBtn" class="btn">로그인</button>
      <button id="registerBtn" class="btn btn-ghost">회원가입</button>
    </div>
  </div>
</div>

<div id="modeOverlay">
  <h2 class="screen-title">모드를 선택하세요</h2>
  <div class="profile-line"></div>
  <button id="openGearShopBtn" class="btn gear-cta" aria-label="기어 상점 열기">
    <span class="gear-cta-icon">🛠</span>
    <span class="gear-cta-text"><b>기어 상점</b><small>코인으로 기어를 사서 캐릭터를 더 강하게!</small></span>
    <span class="gear-cta-go">›</span>
  </button>
  <button id="openBuffyBtn" class="btn gear-cta buffy-cta" aria-label="버피 상점 열기">
    <span class="gear-cta-icon">🧪</span>
    <span class="gear-cta-text"><b>버피 상점</b><small>블링으로 캐릭터 전용 버피를 뽑아 더 강하게!</small></span>
    <span class="gear-cta-go">›</span>
  </button>
  <div id="aiBonusBanner" class="ai-bonus-banner" style="display:none"></div>
  <div id="modeList">
    <div class="mode-card" data-mode="1v1">
      <div class="mode-title">1 : 1</div>
      <div class="mode-desc">상대 한 명과 맞대결</div>
    </div>
    <div class="mode-card" data-mode="2v2">
      <div class="mode-title">2 : 2</div>
      <div class="mode-desc">팀원과 함께 2대2 협동전 · 매칭 후 벤/픽으로 캐릭터를 골라요<br>참가 조건: 캐릭터 8개 이상 보유<br><b id="duoReqText"></b></div>
    </div>
    <div class="mode-card" data-mode="ranked">
      <div class="mode-title">🏆 경쟁전</div>
      <div class="mode-desc">1:1 티어전 · 티어가 높은 사람이 캐릭터를 먼저 골라요<br>참가 조건: Lv.9 이상 캐릭터 2개 이상<br>승리 +50~100점 / 패배 -25~50점<br><b id="rankedTierText"></b></div>
    </div>
    <div class="mode-card" data-mode="ai" data-difficulty="hard">
      <div class="mode-title">🤖 AI전</div>
      <div class="mode-desc">접속자가 없어도 AI와 대결 (강한 AI)<br>이기면 🪙 50코인 + 🏆 트로피 30<br>(전적·연승에는 영향이 없어요)</div>
    </div>
    <div class="mode-card" data-mode="ai2v2">
      <div class="mode-title">🤖 AI 2 : 2</div>
      <div class="mode-desc">나 + AI 팀원 한 명이 AI 두 명과 2대2<br>이기면 🪙 50코인 + 🏆 트로피 30<br>(전적·연승에는 영향이 없어요)</div>
    </div>
    <div class="mode-card" data-mode="showdown">
      <div class="mode-title">🥤 쏘우다운</div>
      <div class="mode-desc">5명이 모이면 시작하는 개인전 · 아주 큰 맵의 상자를 부수고 에너지 드링크를 모아요 (마실 때마다 체력·공격력 +10%)<br>1등 🏆+40 / 2등 +15 / 3등 +5 / 4등 -10 / 5등 -25</div>
    </div>
    <div class="mode-card" data-mode="aiShowdown">
      <div class="mode-title">🤖 AI 쏘우다운</div>
      <div class="mode-desc">나 + AI 4명이 겨루는 개인전<br>1등을 하면 🪙 50코인 + 🏆 트로피 30<br>(전적·연승에는 영향이 없어요)</div>
    </div>
    <div class="mode-card" data-mode="training">
      <div class="mode-title">🎯 훈련장</div>
      <div class="mode-desc">혼자서 허수아비를 치며 자유롭게 연습<br>궁극기·하이퍼·가젯을 마음껏 · 보상/트로피/전적은 없어요</div>
    </div>
    <div class="mode-card" data-mode="boss">
      <div class="mode-title">👹 보스전</div>
      <div class="mode-desc">혼자서 오늘의 보스에 도전! 목숨 3개 · 하루 1번</div>
    </div>
  </div>
  <div id="passCard"></div>
  <div id="peperoCard"></div>
  <div id="eventList"></div>
  <div id="presenceCard" class="presence-card">
    <div class="presence-head">
      <span class="presence-title">👥 유저 현황</span>
      <button id="presenceRefreshBtn" class="presence-refresh" title="새로고침" aria-label="유저 현황 새로고침">⟳</button>
    </div>
    <div id="presenceSummary" class="presence-summary">불러오는 중...</div>
    <div id="presenceList" class="presence-list"></div>
  </div>
  <div class="menu-row">
    <button id="openAdminBtn" class="btn btn-ghost" style="display:none">🛠 개발자 모드</button>
    <button id="openNoticeBtn" class="btn btn-ghost">📢 공지사항</button>
    <button id="openDrawBtn" class="btn btn-ghost">🎁 일일 뽑기</button>
    <button id="openRankingBtn" class="btn btn-ghost">랭킹</button>
    <button id="openMissionBtn" class="btn btn-ghost">미션</button>
    <button id="openTrophyRoadBtn" class="btn btn-ghost">🏆 트로피 로드</button>
    <button id="openTrophyPlusBtn" class="btn btn-ghost">🏆 트로피 로드+</button>
    <button id="openRankedRoadBtn" class="btn btn-ghost">🏅 경쟁전 로드</button>
    <button id="openGemSkinBtn" class="btn btn-ghost">💎 스킨 상점</button>
    <button id="openCodeBtn" class="btn btn-ghost">코드 입력</button>
    <button id="openAccountBtn" class="btn btn-ghost">계정 설정</button>
    <button id="logoutBtn" class="btn btn-ghost">로그아웃</button>
  </div>
</div>

<div id="accountOverlay">
  <div class="panel">
    <h2 class="panel-title">계정 설정</h2>
    <div class="profile-line"></div>
    <p class="panel-sub">바꾸고 싶은 항목만 입력하세요. 변경하려면 현재 비밀번호가 필요하고, 매치 중에는 변경할 수 없습니다.</p>
    <input id="accCurrentPw" type="password" maxlength="64" placeholder="현재 비밀번호 (필수)" autocomplete="current-password" />
    <input id="accNewName" maxlength="12" placeholder="새 아이디 (2~12자, 선택)" autocomplete="off" />
    <input id="accNewPw" type="password" maxlength="64" placeholder="새 비밀번호 (4자 이상, 선택)" autocomplete="new-password" />
    <input id="accNewPw2" type="password" maxlength="64" placeholder="새 비밀번호 확인" autocomplete="new-password" />
    <div id="accountMsg" class="panel-msg"></div>
    <div class="panel-actions">
      <button id="accountSubmitBtn" class="btn">변경하기</button>
      <button id="accountCloseBtn" class="btn btn-ghost">닫기</button>
    </div>
    <div class="panel-danger">
      <p class="panel-sub">계정을 삭제하면 코인·트로피·캐릭터·미션 기록이 모두 사라지고 되돌릴 수 없습니다. 위에 현재 비밀번호를 입력한 뒤 누르세요.</p>
      <button id="accountDeleteBtn" class="btn btn-danger">계정 삭제</button>
    </div>
  </div>
</div>

<div id="pauseBanner" role="status"></div>

<div id="adminOverlay">
  <div class="panel">
    <h2 class="panel-title">🛠 개발자 모드</h2>
    <div class="admin-section">
      <h3>서버 상태</h3>
      <div id="adminStatus" class="admin-status">불러오는 중...</div>
    </div>
    <div class="admin-section">
      <h3>⏸ 서버 일시정지 (점검)</h3>
      <p class="panel-sub" style="margin:0">켜면 새 매칭이 막히고 대기 중인 사람은 내보내집니다. 모든 접속자에게 안내 배너가 뜹니다.</p>
      <input id="adminPauseMsg" maxlength="60" placeholder="안내 문구 (비우면 기본 문구)" autocomplete="off" />
      <div class="admin-row">
        <select id="adminPauseMinutes" aria-label="자동 해제 시간">
          <option value="0">수동으로 재개</option>
          <option value="5">5분 뒤 자동 재개</option>
          <option value="10">10분 뒤 자동 재개</option>
          <option value="30">30분 뒤 자동 재개</option>
          <option value="60">1시간 뒤 자동 재개</option>
        </select>
      </div>
      <label class="admin-check"><input id="adminPauseEnd" type="checkbox" />진행 중인 매치도 즉시 취소 (결과 기록 안 됨)</label>
      <button id="adminPauseBtn" class="btn">⏸ 서버 정지</button>
    </div>
    <div class="admin-section">
      <h3>🚫 유저 정지</h3>
      <input id="adminBanName" maxlength="12" placeholder="정지할 아이디" autocomplete="off" />
      <div class="admin-row">
        <select id="adminBanDuration" aria-label="정지 기간">
          <option value="10">10분</option>
          <option value="60">1시간</option>
          <option value="1440" selected>1일</option>
          <option value="10080">7일</option>
          <option value="43200">30일</option>
          <option value="permanent">영구</option>
        </select>
      </div>
      <input id="adminBanReason" maxlength="60" placeholder="사유 (선택, 정지된 유저에게 보여요)" autocomplete="off" />
      <button id="adminBanBtn" class="btn btn-danger">정지하기</button>
      <div id="adminBannedList"></div>
    </div>
    <div class="admin-section">
      <h3>🪙 코인 보내기</h3>
      <p class="panel-sub" style="margin:0">원하는 유저에게 코인을 바로 지급해요. 접속 중이면 바로 반영되고 알림이 가요. (한 번에 최대 1,000,000)</p>
      <input id="adminGiftName" maxlength="12" placeholder="받을 아이디" autocomplete="off" />
      <input id="adminGiftAmount" type="number" inputmode="numeric" min="1" max="1000000" step="1" placeholder="보낼 코인 (1 ~ 1,000,000)" autocomplete="off" />
      <button id="adminGiftBtn" class="btn">🪙 코인 보내기</button>
    </div>
    <div class="admin-section">
      <h3>📢 공지사항 올리기</h3>
      <p class="panel-sub" style="margin:0">올리면 접속 중인 모두에게 바로 공지사항 버튼에 빨간 점이 뜨고, 서버를 다시 켜도 남아 있어요.</p>
      <select id="adminNoticeTag" aria-label="공지 종류">
        <option value="new">신규</option>
        <option value="balance">밸런스</option>
        <option value="fix">수정</option>
        <option value="etc" selected>공지</option>
      </select>
      <input id="adminNoticeTitle" maxlength="40" placeholder="제목 (최대 40자)" autocomplete="off" />
      <textarea id="adminNoticeText" maxlength="1500" placeholder="내용 (한 줄이 항목 하나, 최대 10줄)"></textarea>
      <button id="adminNoticeBtn" class="btn">📢 공지 올리기</button>
      <div id="adminNoticeList"></div>
    </div>
    <div id="adminMsg" class="panel-msg"></div>
    <div class="panel-actions">
      <button id="adminRefreshBtn" class="btn">새로고침</button>
      <button id="adminCloseBtn" class="btn btn-ghost">닫기</button>
    </div>
  </div>
</div>

<div id="rankingOverlay">
  <div class="panel">
    <h2 class="panel-title">랭킹</h2>
    <p class="panel-sub">모든 캐릭터의 트로피 총합 기준 · 상위 50명</p>
    <div id="rankingList"></div>
    <div id="rankingMe"></div>
    <div id="rankingMsg"></div>
    <div class="panel-actions">
      <button id="rankingRefreshBtn" class="btn">새로고침</button>
      <button id="rankingCloseBtn" class="btn btn-ghost">닫기</button>
    </div>
  </div>
</div>

<div id="passOverlay">
  <div class="panel">
    <h2 class="panel-title">🎫 짭브롤 패스</h2>
    <p class="panel-sub" id="passSub"></p>
    <div id="passScroll" class="pass-scroll"></div>
    <div id="passMsg" class="panel-msg"></div>
    <button id="passClaimAllBtn" class="btn">받을 수 있는 보상 모두 받기</button>
    <button id="passCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="titleOverlay">
  <div class="panel">
    <h2 class="panel-title">🏷️ 칭호 설정</h2>
    <p class="panel-sub">캐릭터마다 칭호를 정해요. 장착하면 대결 시작 화면에서 닉네임 밑에 보여요.</p>
    <div id="titleScroll" class="pass-scroll"></div>
    <div id="titleMsg" class="panel-msg"></div>
    <button id="titleCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="missionOverlay">
  <div class="panel">
    <h2 class="panel-title">미션</h2>
    <p class="panel-sub">정상 종료된 매치만 인정돼요.</p>
    <div class="profile-line"></div>
    <div id="missionScroll">
      <div class="mission-section-title">📅 오늘의 미션<small>매일 0시(한국 시간) 초기화</small></div>
      <div id="missionList"></div>
      <div class="mission-section-title">♾️ 무한 미션<small>클리어하면 새 미션으로 새로고침!</small></div>
      <div id="repeatMissionList"></div>
    </div>
    <div id="missionMsg" class="panel-msg"></div>
    <button id="missionCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="trophyPlusOverlay">
  <div class="panel">
    <h2 class="panel-title">🏆 트로피 로드+</h2>
    <p class="panel-sub">캐릭터마다 티어(실버·골드·다이아·마스터…)가 올라갈 때마다 코인과 보석을 한 번씩 받을 수 있어요. 받은 보상은 트로피가 줄어도 유지돼요.</p>
    <div class="profile-line"></div>
    <select id="trophyPlusChar"></select>
    <div id="trophyPlusSummary"></div>
    <button id="trophyPlusAllBtn" class="btn btn-sm">모두 받기</button>
    <div id="trophyPlusList"></div>
    <div id="trophyPlusMsg" class="panel-msg"></div>
    <button id="trophyPlusCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="gemSkinOverlay">
  <div class="panel">
    <h2 class="panel-title">💎 스킨 상점</h2>
    <p class="panel-sub">보석으로 살 수 있는 특별한 스킨이에요. 구매한 뒤 캐릭터 선택 화면에서 장착하면 적용돼요. (외형만 바뀌고 성능은 그대로예요)</p>
    <div class="profile-line"></div>
    <div id="gemExchangeBox"></div>
    <div id="gemSkinList"></div>
    <div id="gemSkinMsg" class="panel-msg"></div>
    <button id="gemSkinCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="rankedRoadOverlay">
  <div class="panel">
    <h2 class="panel-title">🏅 경쟁전 로드</h2>
    <p class="panel-sub">경쟁전 점수가 목표에 닿으면 코인과 보석 보상을 한 번 받을 수 있어요. 받은 보상은 점수가 줄어도 유지돼요.</p>
    <div class="profile-line"></div>
    <div id="rankedRoadSummary"></div>
    <button id="rankedRoadAllBtn" class="btn">🎁 받을 수 있는 보상 모두 받기</button>
    <div id="rankedRoadList"></div>
    <div id="rankedRoadMsg" class="panel-msg"></div>
    <button id="rankedRoadCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="trophyRoadOverlay">
  <div class="panel">
    <h2 class="panel-title">🏆 트로피 로드</h2>
    <p class="panel-sub">모든 캐릭터의 트로피 총합이 목표에 닿으면 코인 보상을 한 번 받을 수 있어요. 받은 보상은 트로피가 줄어도 유지돼요.</p>
    <div class="profile-line"></div>
    <div id="trophyRoadSummary"></div>
    <div id="trophyRoadList"></div>
    <div id="trophyRoadMsg" class="panel-msg"></div>
    <button id="trophyRoadCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="buffyOverlay">
  <div class="panel">
    <h2 class="panel-title">🧪 버피 상점</h2>
    <div id="buffyBling"></div>
    <p class="gear-sub">버피는 캐릭터마다 전용으로 있어요. <b>가지고만 있으면 그 캐릭터에 자동으로 적용</b>돼요. 아직 없는 버피 중에서 무작위로 나와요!</p>
    <button id="buffyDrawBtn" class="btn">✨ 버피 뽑기</button>
    <div id="buffyResult"></div>
    <div id="buffyList"></div>
    <div id="buffyMsg" class="panel-msg"></div>
    <button id="buffyCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="gearShopOverlay">
  <div class="panel">
    <div class="gear-hero">
      <h2 class="panel-title">🛠 기어 상점</h2>
      <div id="gearCoins"></div>
    </div>
    <p class="gear-sub">기어를 장착하면 능력치가 올라요. 한 캐릭터에 최대 <b><span id="gearMaxText">3</span>개</b>, 같은 기어는 하나만 달 수 있어요. <b>한 번 장착하면 바꿀 수 없으니</b> 신중하게 골라요!</p>
    <div class="gear-tabs">
      <button class="gear-tab active" data-gear-tab="shop">🛒 상점</button>
      <button class="gear-tab" data-gear-tab="owned">🎒 내 기어<span class="badge" id="gearOwnedBadge" style="display:none"></span></button>
    </div>
    <div id="gearTabShop">
      <div id="gearOdds" class="gear-odds"></div>
      <div id="gearOffers"></div>
      <button id="gearResetBtn" class="btn btn-ghost btn-sm gear-reset-btn">🔄 상점 리셋 💎5</button>
      <p class="gear-reset-note">하나를 사면 그 칸은 새 기어로 바뀌어요</p>
    </div>
    <div id="gearTabOwned" style="display:none">
      <div id="gearOwned"></div>
    </div>
    <div id="gearMsg" class="panel-msg"></div>
    <button id="gearShopCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="peperoOverlay">
  <div class="panel">
    <h2 class="panel-title">🍫 빼빼로 강화 뽑기</h2>
    <div class="pepero-info">남은 뽑기 <b id="peperoLeft">0</b> / <span id="peperoTotal">11</span>번</div>
    <div class="pepero-sticks" id="peperoSticks"></div>
    <div class="pepero-count" id="peperoCount">&nbsp;</div>
    <div class="pepero-result" id="peperoResult">&nbsp;</div>
    <button id="peperoDrawBtn" class="btn">🍫 뽑기!</button>
    <div class="pepero-msg" id="peperoMsg"></div>
    <table class="pepero-table" id="peperoTable"></table>
    <div class="pepero-info" id="peperoEarned"></div>
    <button id="peperoCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="noticeOverlay">
  <div class="panel">
    <h2 class="panel-title">📢 공지사항</h2>
    <div id="noticeList"></div>
    <button id="noticeCloseBtn" class="btn btn-ghost">닫기</button>
  </div>
</div>

<div id="codeOverlay">
  <div class="panel">
    <h2 class="panel-title">코드 입력</h2>
    <div class="profile-line"></div>
    <input id="codeInput" maxlength="40" placeholder="코드를 입력하세요" autocomplete="off" autocapitalize="characters" spellcheck="false" />
    <div id="codeMsg" class="panel-msg"></div>
    <div class="panel-actions">
      <button id="codeSubmitBtn" class="btn">확인</button>
      <button id="codeCloseBtn" class="btn btn-ghost">닫기</button>
    </div>
  </div>
</div>

<div id="drawOverlay">
  <div class="panel">
    <h2 class="panel-title">🎁 일일 뽑기</h2>
    <p class="panel-sub" id="drawSub"></p>
    <div id="drawStage">
      <div id="drawGlow"></div>
      <div id="drawPod" class="idle"><span class="pod-star">★</span></div>
      <div id="drawRarity"></div>
      <div id="drawAmount"></div>
    </div>
    <div class="profile-line"></div>
    <div id="drawMsg" class="panel-msg"></div>
    <div id="drawOdds"></div>
    <div class="panel-actions">
      <button id="drawBtn" class="btn">🎁 뽑기!</button>
      <button id="drawCloseBtn" class="btn btn-ghost">닫기</button>
    </div>
  </div>
</div>
<canvas id="drawFx"></canvas>

<div id="characterOverlay">
  <div class="screen-head">
    <button id="backToModeBtn" class="btn btn-ghost btn-sm">← 메인으로</button>
    <h2 class="screen-title">캐릭터를 선택하세요</h2>
    <span></span>
  </div>
  <div class="profile-line"></div>
  <div id="characterList"></div>
</div>

<div id="matchingOverlay">
  <div class="panel">
    <h2 class="panel-title">상대를 찾는 중...</h2>
    <div class="matching-spinner"></div>
    <div id="matchingStatus">대기열에 참가했습니다</div>
    <button id="cancelMatchBtn" class="btn btn-ghost">취소</button>
  </div>
</div>

<div id="rankedDraftOverlay">
  <div class="panel">
    <h2 class="panel-title">🏆 경쟁전 캐릭터 선택</h2>
    <div class="rd-players"><div class="rd-player" id="rdYou"></div><div class="rd-vs">VS</div><div class="rd-player" id="rdOpp"></div></div>
    <div class="rd-status" id="rdStatus"></div>
    <div class="rd-timer" id="rdTimer"></div>
    <div class="rd-info" id="rdInfo"></div>
    <div class="rd-chars" id="rdChars"></div>
  </div>
</div>

<div id="duoDraftOverlay">
  <div class="panel">
    <div class="dd-head">
      <h2 class="panel-title" id="ddTitle">⚔️ 2:2 벤 · 픽</h2>
      <div class="dd-timer" id="ddTimer"></div>
    </div>
    <div class="dd-steps" id="ddSteps"></div>
    <div class="dd-match" id="ddMatch"></div>
    <div class="dd-teams">
      <div class="dd-team dd-team-mine" id="ddTeamMine"></div>
      <div class="dd-vs">VS</div>
      <div class="dd-team dd-team-enemy" id="ddTeamEnemy"></div>
    </div>
    <div class="rd-status" id="ddStatus"></div>
    <div class="rd-info" id="ddInfo"></div>
    <div class="dd-bans" id="ddBans"></div>
    <div class="dd-chars" id="ddChars"></div>
    <button id="ddSkipBan" class="btn btn-ghost" style="display:none">벤하지 않기</button>
  </div>
</div>

<div id="versusOverlay">
  <div class="vs-title">상대가 정해졌습니다!</div>
  <div class="vs-teams">
    <div class="vs-side" id="vsMySide"></div>
    <div class="vs-mark">VS</div>
    <div class="vs-side" id="vsEnemySide"></div>
  </div>
  <div id="vsVote"></div>
  <div id="vsCountdown"></div>
</div>

<div id="matchResultOverlay">
  <div class="panel">
    <h2 id="matchResultTitle"></h2>
    <div id="matchResultDesc"></div>
    <div class="profile-line"></div>
    <div class="panel-actions">
      <button id="rematchBtn" class="btn">다시 매칭하기</button>
      <button id="backToMenuBtn" class="btn btn-ghost">모드 다시 선택</button>
    </div>
  </div>
</div>

<div id="gateHud"></div>
<div id="trainingBar">
  <button id="trainingRefillBtn" class="btn">🔄 충전</button>
  <button id="trainingLeaveBtn" class="btn btn-ghost">🚪 나가기</button>
</div>
<div id="startBanner"></div>

<button id="sfxToggleBtn" title="효과음 켜기/끄기">🔊</button>
<button id="bgmToggleBtn" title="배경음악 켜기/끄기">🎵</button>
<button id="scoreboardToggleBtn" title="전적">🏆</button>
<div id="scoreboard">
  <h3>🏆 1:1 전적</h3>
  <ol id="scoreList"></ol>
</div>

<canvas id="gameCanvas"></canvas>
<div id="deathOverlay"><div class="death-skull">💀</div><div class="death-text" id="deathText"></div><div class="death-sub" id="deathSub">곧 다시 돌아와요</div><div class="spectate-bar" id="spectateBar"><button id="spectatePrev" type="button">◀</button><span id="spectateInfo"></span><button id="spectateNext" type="button">▶</button></div><div class="spectate-hint" id="spectateHint">Tab / ← → 로 다른 팀원 보기</div></div>
<div id="hint">WASD / 방향키: 이동 &nbsp;|&nbsp; 마우스: 조준 &nbsp;|&nbsp; 좌클릭: 기본 공격(탄창 3발) &nbsp;|&nbsp; 우클릭 누른 채 좌클릭: 오토에임 &nbsp;|&nbsp; E 또는 궁극기 버튼: 궁극기 장전 후 클릭으로 조준 발사</div>
<div id="mobileHint">왼쪽 스틱: 이동 &nbsp;|&nbsp; 오른쪽 스틱: 당겨서 조준, 손을 떼면 발사 &nbsp;|&nbsp; 조준 스틱 짧게 탭: 오토에임 &nbsp;|&nbsp; 🤡 버튼: 궁극기</div>

<!-- 모바일 전용 가상 조이스틱: 왼쪽=이동, 오른쪽=조준+발사 -->
<div id="leftStick" class="stick-base"><div class="stick-nub" id="leftNub"></div></div>
<div id="rightStick" class="stick-base"><div class="stick-nub" id="rightNub"></div></div>

<!-- 탄창 표시: 남은 총알 수만큼 채워진 점으로 표시 -->
<div id="ammoDisplay">
  <div class="ammo-dot" id="ammoDot0"></div>
  <div class="ammo-dot" id="ammoDot1"></div>
  <div class="ammo-dot" id="ammoDot2"></div>
  <div class="ammo-dot" id="ammoDot3" style="display:none"></div>
  <div class="ammo-dot" id="ammoDot4" style="display:none"></div>
  <div class="ammo-dot" id="ammoDot5" style="display:none"></div>
  <div class="ammo-dot" id="ammoDot6" style="display:none"></div>
  <div class="ammo-dot" id="ammoDot7" style="display:none"></div>
  <div class="ammo-dot" id="ammoDot8" style="display:none"></div>
  <div class="ammo-dot" id="ammoDot9" style="display:none"></div>
</div>

<!-- 충전 게이지: 똥파리처럼 탄창이 없는 충전 공격 캐릭터일 때만 표시 -->
<div id="chargeBar"><div class="charge-fill"></div><span class="charge-text"></span></div>

<!-- 궁극기 버튼: 게이지가 차면 클릭/탭으로 발동 (PC/모바일 공용) -->
<div id="ultimateButton"><div class="ult-inner">🤡</div><div id="ultimateLabel"></div></div>

<!-- 하이퍼 차지 버튼: 하이퍼 차지를 획득한 캐릭터일 때만 표시. 게이지가 차면 탭(모바일) 또는 스페이스바/Q키(PC)로 발동 -->
<div id="hyperButton"><div class="hyper-inner">⚡</div></div>

<!-- 가젯 버튼: 캐릭터에게 가젯이 있을 때만 표시. 쿨다운이 끝나면 탭(모바일) 또는 F키(PC)로 장전 -->
<div id="gadgetButton"><div class="gad-inner"><div class="gad-cd"></div></div></div>
<div id="autoAimButton" title="오토에임">🎯</div>
<div id="autoAimStatus">🎯 오토에임 — 우클릭을 누른 채 좌클릭: 자동 조준 공격</div>

<!-- 채팅: Enter 또는 💬 버튼으로 입력창 열기, Enter로 전송, Esc로 취소 -->
<button id="chatToggleBtn" title="채팅 (Enter)">💬</button>
<div id="chatContainer">
  <div id="chatLog"></div>
  <div id="chatInputRow">
    <input id="chatInput" type="text" maxlength="120" placeholder="메시지를 입력하고 Enter (Esc: 취소)" autocomplete="off" />
  </div>
</div>

<script src="/socket.io/socket.io.js"></script>
<script>
// 접속 기기(모바일/컴퓨터): 서버에 알려줘서 유저 현황과 대결 화면에 표시한다.
// 터치스크린 노트북이 모바일로 잡히지 않도록, 터치 지원 여부가 아니라 브라우저가 알려주는 기기 종류로 판단한다.
function detectDeviceType() {
  try {
    if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
      return navigator.userAgentData.mobile ? 'mobile' : 'desktop';
    }
    const ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|Windows Phone/i.test(ua)) return 'mobile';
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return 'mobile'; // 데스크톱 모드로 접속한 iPad
  } catch (e) {}
  return 'desktop';
}
const MY_DEVICE = detectDeviceType();
const DEVICE_ICON = { mobile: '📱', desktop: '💻' };
const DEVICE_LABEL = { mobile: '📱 모바일', desktop: '💻 컴퓨터' };
const matchDevices = {}; // 이번 매치 참가자의 기기 { socketId: 'mobile' | 'desktop' } (점수판 표시용)

// delta: 1 = 서버가 변경분만 보내는 방식('st')을 쓰겠다는 표시 (전송량 절약). websocket 을 먼저 시도해서 접속 때 오가는 데이터도 줄임
const socket = io({ auth: { device: MY_DEVICE, delta: 1 }, transports: ['websocket', 'polling'] });

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let myId = null;
let ARENA_WIDTH = 770;
let ARENA_HEIGHT = 700;
let PLAYER_RADIUS = 20;
let WALLS = [];
let BUSHES = [];
let currentMapId = null; // 서버가 정해준 맵 id (맵별 바닥/벽 테마 선택용)

// ===== 카메라 =====
// 카메라는 더 이상 플레이어를 따라다니지 않고, 맵 중앙에 고정된다.
// camera.x, camera.y는 현재 화면 좌상단에 해당하는 '월드 좌표'.
const camera = { x: 0, y: 0 };
// 화면(캔버스) 크기가 얼마든 맵 전체가 항상 한 화면에 다 보이도록 하는 축소 배율.
// (모바일 세로화면처럼 가로폭이 좁아도 맵이 잘리지 않고 전체가 축소되어 보임)
let cameraScale = 1;
// ===== 2.5D 카메라 (브롤스타즈처럼 비스듬히 내려다보는 시점) =====
// 바닥(맵/장판/이펙트)은 세로로 TILT 배 눌러서 그리고, 캐릭터·벽·터렛은 눌리지 않게 '세워서' 그린다.
// camera.y 는 '눌린 화면 좌표' 기준 값이므로, 화면 -> 월드 y 로 바꿀 때는 TILT 로 나눠야 한다.
const TILT = 0.92;      // 바닥의 세로 압축 비율 (1에 가까울수록 위에서 수직으로 내려다보는 느낌, 작을수록 더 낮은 각도)
const WALL_H = 18;      // 벽 높이 (화면 픽셀) - 시점이 위로 올라간 만큼 낮춤
// 눌린(바닥) 좌표계 안에서 y 지점을 기준으로 눌림을 풀어 '세워서' 그리기 위한 변환 (ctx.save/restore 로 감싸서 사용)
function uprightAt(y) { ctx.translate(0, y); ctx.scale(1, 1 / TILT); ctx.translate(0, -y); }
// 월드 방향각을 화면에 보이는 방향각으로 변환 (세워 그린 캐릭터의 조준선 방향용)
function projAngle(a) { return Math.atan2(Math.sin(a) * TILT, Math.cos(a)); }
// 마우스(화면) 세로 좌표 -> 월드 y
function mouseWorldY() { return (mouseY / cameraScale + camera.y) / TILT; }

// 캔버스 실제 해상도를 맵 크기가 아니라 '화면에 보이는 크기'로 맞춘다 (넓은 맵을 한눈에 다 보여주지 않기 위함)
function resizeCanvas() {
  canvas.width = Math.max(320, window.innerWidth - 20);
  canvas.height = Math.max(240, window.innerHeight - 30);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// 고정 카메라: 플레이어를 따라가지 않고, 맵 전체의 중앙이 항상 화면 중앙에 오도록 고정한다
// 가로/세로 중 더 많이 축소해야 하는 쪽에 맞춰 배율을 정해서, 화면 비율(모바일/PC 어느 쪽이든)과
// 상관없이 맵 전체(경계 포함)가 항상 한 화면 안에 들어오도록 한다.
// ===== 큰 맵(쏘우다운) 카메라: 내 캐릭터를 부드럽게 따라가고, 맵 가장자리에서는 맵 밖이 보이지 않게 멈춘다 =====
let camFollow = null, camLastT = 0;
function isBigMap() { return ARENA_WIDTH > 1600 || ARENA_HEIGHT > 1500; }
function updateCameraFollow() {
  const nowT = performance.now();
  const dt = Math.min(0.1, Math.max(0, (nowT - camLastT) / 1000));
  camLastT = nowT;
  // 고정 배율: 가로 약 900 월드 단위가 보이도록 (세로가 모자라면 세로 기준). 화면이 작아도 너무 작아지지 않게 하한을 둠
  cameraScale = Math.max(0.4, Math.min(canvas.width / 900, canvas.height / (620 * TILT + WALL_H + 12)));
  const viewW = canvas.width / cameraScale;
  const viewH = canvas.height / cameraScale;
  const me = latestState.players && latestState.players[myId];
  let tx = ARENA_WIDTH / 2, ty = ARENA_HEIGHT / 2;
  const watchId = (me && me.alive === false && typeof spectateId === 'string' && spectateId) ? spectateId : myId;
  const rp = renderPos[watchId] || renderPos[myId];
  if (rp) { tx = rp.x; ty = rp.y; } else if (me && typeof me.x === 'number') { tx = me.x; ty = me.y; }
  if (!camFollow || Math.hypot(camFollow.x - tx, camFollow.y - ty) > 900) camFollow = { x: tx, y: ty }; // 첫 프레임/순간이동은 바로 붙음
  const k = 1 - Math.exp(-dt * 9); // 부드럽게 따라가되 뒤처지지 않도록
  camFollow.x += (tx - camFollow.x) * k;
  camFollow.y += (ty - camFollow.y) * k;
  const m = 40; // 맵 테두리 벽이 보이는 정도의 여유
  let cx = camFollow.x - viewW / 2;
  let cy = camFollow.y * TILT - 10 - viewH / 2;
  cx = Math.max(-m, Math.min(ARENA_WIDTH + m - viewW, cx));
  cy = Math.max(-m - WALL_H, Math.min(ARENA_HEIGHT * TILT + m - viewH, cy));
  camera.x = cx;
  camera.y = cy;
}
function updateCamera() {
  if (isBigMap()) { updateCameraFollow(); return; }
  cameraScale = Math.min(canvas.width / ARENA_WIDTH, canvas.height / (ARENA_HEIGHT * TILT + WALL_H + 12));
  const viewW = canvas.width / cameraScale;
  const viewH = canvas.height / cameraScale;
  camera.x = (ARENA_WIDTH - viewW) / 2;
  camera.y = (ARENA_HEIGHT * TILT - WALL_H) / 2 - viewH / 2; // 벽이 위로 솟은 높이까지 감안해 화면 중앙에 맞춤
}

let latestState = { players: {}, bullets: [], effects: [], waterPools: [], turrets: [], bombs: [], chickens: [] };

// ===== 캐릭터 역할군 (선택 화면에 표시) =====
const ROLE_INFO = {
  sniper: { label: '저격수', icon: '🎯' },
  dealer: { label: '대미지 딜러', icon: '💥' },
  support: { label: '서포터', icon: '💚' },
  tank: { label: '탱커', icon: '🛡️' },
  controller: { label: '컨트롤러', icon: '🌀' },
  thrower: { label: '투척수', icon: '💣' },
  assassin: { label: '어쌔신', icon: '🗡️' },
};
const CHARACTER_ROLES = {
  minam: 'sniper', ddongpari: 'sniper', guji: 'sniper',
  jigi: 'dealer', syu: 'dealer', seongseureopda: 'dealer', yeoddongi: 'dealer', jinwoopark: 'dealer',
  wonhyo: 'support', jinjeong: 'support',
  byeongitong: 'tank', uphal: 'tank', baechu: 'tank',
  bobae: 'controller', geunsuni: 'controller', chacha: 'controller',
  ekhe: 'thrower', nai: 'thrower',
  gwari: 'assassin', jungan: 'assassin', mocha: 'assassin', system: 'assassin', jjapsae: 'assassin', dol: 'assassin', minmulgogi: 'assassin', danghwang: 'controller',
};

// ===== 캐릭터 정의 (선택 화면 표시용 - 실제 능력치는 서버가 검증/적용) =====
const CHARACTERS = [
  {
    id: 'minam',
    name: '미남',
    color: '#3498db',
    maxHp: 7000,
    basic: { name: '총 쏘기', damage: 1540 },
    ultimate: { name: '피에로 발사', damage: 3500, desc: '조준한 방향으로 발사' },
    gadget: { name: '연발 사격', desc: '조준한 방향으로 총알 3발을 빠르게 연달아 발사, 발당 750 피해 (15초마다 사용 가능)' },
  },
  {
    id: 'jigi',
    name: '지기',
    color: '#2ecc71',
    maxHp: 6000,
    basic: { name: '던지기', damage: 2000 },
    ultimate: { name: '벼락지기', damage: 3500, desc: '주변 고정된 위치에 번개 5회 낙하 (조준 불필요)' },
    gadget: { name: '탄창 충전', desc: '즉시 탄창을 가득 채움 (15초마다 사용 가능)' },
  },
  {
    id: 'syu',
    name: '슈',
    color: '#e67e22',
    maxHp: 6000,
    basic: { name: '샷건 발사 (펠릿 7발, 사거리 짧음)', damage: 350 },
    ultimate: { name: '메가 샷건', damage: 600, desc: '큰 총알 10발 발사, 사거리 더 짧음' },
    gadget: { name: '보호막', desc: '2,500 피해를 막아주는 보호막을 두름, 다 막으면 사라짐 (15초마다 사용 가능)' },
  },
  {
    id: 'wonhyo',
    name: '원효대사',
    color: '#9b59b6',
    maxHp: 5000,
    basic: { name: '해골물 뿌리기', desc: '적 직접 적중 시 700 피해 + 그 자리에 물웅덩이 생성 (적 0.5초마다 1000 피해 / 아군 0.5초마다 300 회복, 1.5초 후 소멸, 적 터렛도 파괴 가능)' },
    ultimate: { name: '은신', desc: '5초 동안 적에게 보이지 않음' },
    gadget: { name: '초인적인 힘', desc: '2초 동안 이동속도 1.3배 (15초마다 사용 가능)' },
  },
  {
    id: 'byeongitong',
    name: '변기통',
    color: '#7f8c8d',
    maxHp: 6800,
    basic: { name: '뚫어뻥 휘두르기', damage: 2000, desc: '전방 120도 부채꼴 범위를 뚫어뻥으로 휘둘러 2000 피해를 주고 뒤로 밀쳐냄' },
    ultimate: { name: '변기 돌진', desc: '바라보는 방향으로 매우 빠르게 돌진, 적을 관통하며 지나간 모든 적에게 2500 피해 + 1.5초 기절' },
  },
  {
    id: 'seongseureopda',
    name: '성스럽다',
    color: '#1abc9c',
    maxHp: 6000,
    basic: { name: '칼 던지기', damage: 2000, desc: '벽(장애물)을 그대로 통과해서 날아감' },
    ultimate: { name: '저격 터렛 설치', desc: '조준 불필요, 체력 6,000의 자동 사격 터렛을 설치 (사거리 441, 0.5초마다 1,000 피해 저격탄 발사)' },
    gadget: { name: '저격 사격', desc: '조준한 방향으로 탄속이 매우 빠른 총알 1발을 발사 (사거리 약 846), 2,000 피해 (15초마다 사용 가능)' },
  },
  {
    id: 'yeoddongi',
    name: '여똥이',
    color: '#8e5a2d',
    maxHp: 5000,
    basic: { name: '똥가루 뿌리기', desc: '똥 3개 동시 발사, 벽/적 적중 시 똥가루 구름 생성 (닿은 적에게 0.2초마다 140 피해, 1초 후 소멸, 적 터렛도 파괴 가능)' },
    ultimate: { name: '간식 처먹기', desc: '조준 불필요, 즉시 체력을 가득 채움' },
    gadget: { name: '프링글스', desc: '조준한 방향으로 큼직한 감자칩 1개를 던져 1,600 피해를 주고, 맞은 적을 140px 뒤로 밀쳐냄 (사거리 약 595) (15초마다 사용 가능)' },
  },
  {
    id: 'bobae',
    name: '보배',
    color: '#d63384',
    maxHp: 7000,
    basic: { name: '보배 던지기', damage: 1400 },
    ultimate: { name: '보배 폭발', desc: '조준 불필요, 자신의 위치에 설치. 즉시 보배의 잔소리로 1초 후 주변에 500 피해를 주고, 2초 뒤 3500 피해로 폭발' },
    gadget: { name: '보조배터리 충전', desc: '2초 동안 이동/공격 불가 상태가 되지만, 이후 5초 동안 공격력 1.5배 (15초마다 사용 가능)' },
  },
  {
    id: 'ekhe',
    name: '엑헤',
    color: '#f5b041',
    maxHp: 6500,
    basic: { name: '계란 던지기', desc: '계란을 포물선으로 던져 땅에 떨어지면 깨짐 (벽을 넘어감, 조준한 거리 100~546px에 1초 뒤 착지). 깨진 자리에 흰자가 반경 85로 퍼져, 닿은 적은 처음 1,440 피해를 받고 이후 0.2초마다 176 피해 (1초 후 소멸), 흰자 지속 피해로도 궁극기 충전' },
    ultimate: { name: '닭 소환', desc: '조준 불필요, 체력 5,000의 닭을 소환. 8초 동안 적을 추격하다가 적에게 돌격해서 1,500 피해 (1.5초마다 돌격 가능)' },
  },
  {
    id: 'gwari',
    name: '꽈리',
    color: '#e74c3c',
    maxHp: 5500,
    basic: { name: '돌진 박치기', damage: 2000, desc: '바라보는 방향으로 약 198px를 돌진, 적을 관통하며 지나간 모든 적에게 2,000 피해, 재장전 시간 30% 증가' },
    ultimate: { name: '고추 발사', desc: '조준한 방향으로 고추 3개를 연달아 발사 (개당 1,500 피해, 사거리 약 960)' },
    gadget: { name: '쌈장 변신', desc: '조준한 방향으로 몸이 쌈장(스킨을 장착하면 먹구름)으로 변해 2초 동안 이동, 변해 있는 동안 어떤 피해도 받지 않고 벽을 통과함 (맵 끝은 넘지 못함) (15초마다 사용 가능)' },
  },
  {
    id: 'mocha',
    name: '모카',
    color: '#6c5ce7',
    maxHp: 4800,
    basic: { name: '양손 찌르기', damage: 450, desc: '양손으로 4번 빠르게 찌름 (한 번당 450 피해, 사거리 짧음, 재장전 속도 50% 빠름)' },
    ultimate: { name: '도약 강습', desc: '조준한 방향으로 벽을 무시하고 점프, 거리는 조준으로 100~304px 조절 (PC: 마우스 위치 / 모바일: 스틱을 당긴 정도), 착지 지점 주변 적에게 1,000 피해. 가만히 있어도 1초에 궁극기 게이지가 5%씩 자동으로 충전됨' },
    gadget: { name: '밧줄 돌진', desc: '조준한 방향으로 밧줄을 발사 (사거리 450), 벽에 맞으면 그 벽 바로 앞까지, 적에게 맞으면 그 적 바로 앞까지 순식간에 돌진 (아무것도 맞지 않으면 쿨다운 없이 취소)' },
  },
  {
    id: 'uphal',
    name: '업할',
    color: '#e67e22',
    maxHp: 10000,
    basic: { name: '망치 지진', damage: 2000, desc: '망치를 내려쳐 조준 방향 전방 33.6도 부채꼴(사거리 196)에 지진을 일으켜 2,000 피해 + 0.3초 기절 (체력이 가득 차면 공격 후 1.5초 뒤에 발동, 체력이 적을수록 비례해서 더 빨리 발동(최소 0.2초), 그동안 이동 불가 + 공격 방향 고정)' },
    ultimate: { name: '대지 강타', damage: 3000, desc: '망치를 매우 강하게 내리쳐 조준 방향 전방 100도 부채꼴(사거리 430)의 적에게 3,000 피해 + 2초 기절' },
    gadget: { name: '방어막', desc: '3,000 피해를 막아주는 보호막을 두름 (다 막으면 사라짐) (15초마다 사용 가능)' },
  },
  {
    id: 'jinwoopark',
    name: '진우Park',
    color: '#ff5fa2',
    maxHp: 6500,
    basic: { name: '하트 발사하기', desc: '하트를 발사해 적의 현재 체력의 30% 피해 (보호막이 있으면 보호막까지 합친 체력 기준), 맞은 적의 체력이 750 이하면 즉사, 사거리 약 500' },
    ultimate: { name: '소다Bang', damage: 2000, desc: '조준한 방향으로 벽을 무시하고 점프, 거리는 조준으로 100~180px 조절 (공중에서는 피격 불가), 착지 지점 주변 적에게 2,000 피해 + 220만큼 밀쳐냄' },
    gadget: { name: '소다 마시기', desc: '체력을 즉시 2,000 회복 (최대 체력까지) (15초마다 사용 가능)' },
  },
  {
    id: 'system',
    name: '시스템',
    color: '#5b7cff',
    maxHp: 5700,
    basic: { name: '시스템 콤보', desc: '1번째 탄창: 원거리 구슬 (1,000 피해, 사거리 약 560) / 2번째 탄창: 던지는 구슬 (1,500 피해, 사거리 약 336) / 3번째 탄창: 큰 소용돌이 1개를 발사해 지나가는 범위 안의 모든 적에게 광역 피해 (한 명당 3,000 피해, 사거리 약 150). 공격할 때마다 이동 중인 방향으로 약 96px 돌진한 뒤 그 자리에서 현재 조준 방향으로 공격 (가만히 서 있으면 돌진 없이 바로 공격). 탄창 3개를 모두 사용하면 4초 뒤에 한꺼번에 재장전' },
    ultimate: { name: '거대 소용돌이', desc: '조준한 방향으로 거대한 소용돌이를 발사 (사거리 약 532), 벽을 통과함. 맞은 적들(관통)은 1.2초 동안 하늘로 떠올라 조작 불가가 되고, 땅에 떨어질 때 1,500 피해' },
    gadget: { name: '파괴 바람', desc: '조준한 방향으로 작은 바람을 발사, 맞은 적의 보호막을 피해 없이 즉시 파괴 (15초마다 사용 가능)' },
  },
  {
    id: 'ddongpari',
    name: '똥파리',
    color: '#6b8e23',
    maxHp: 5500,
    basic: { name: '똥 날리기', desc: '탄창 없는 충전 공격: 누르고 있는 동안 최대 2초까지 충전, 충전할수록 800~3,000 피해, 충전 중 이동속도 10% 감소, 발사 후 0.5초 동안 다음 발사 불가, 사거리 약 672' },
    ultimate: { name: '가시 발사', damage: 2500, desc: '조준한 방향으로 발사 (사거리 약 988), 벽을 통과함' },
    gadget: { name: '폭탄 똥', desc: '조준한 방향으로 폭발하는 똥을 발사 (사거리 약 572). 적이나 벽에 닿으면 폭발해서 반경 130 안의 적에게 1,500 피해 (15초마다 사용 가능)' },
  },
  {
    id: 'nai',
    name: '나이',
    color: '#fd79a8',
    maxHp: 6000,
    basic: { name: '실내화 던지기', damage: 2500, desc: '실내화를 포물선으로 던져 땅에 착지하면 폭발 (벽을 넘어감), 던지는 거리는 조준으로 100~364px 조절 (거리와 상관없이 1.25초 뒤에 착지), 폭발 반경 64 안의 적에게 2,500 피해 (폭발 범위 안에 자신이 있으면 피해 없이 날아감), 재장전 시간 8% 증가' },
    ultimate: { name: '슛', damage: 1500, desc: '조준한 방향으로 벽을 무시하고 점프, 거리는 조준으로 100~320px 조절 (공중에서는 피격 불가), 착지 지점 반경 100 안의 적에게 1,500 피해 + 1초 기절' },
    gadget: { name: '반사 방어막', desc: '2초 동안 반사 방어막을 둘러 자신에게 날아오는 모든 투사체를 원래 쏜 사람 쪽으로 튕겨냄 (15초마다 사용 가능)' },
  },
  {
    id: 'geunsuni',
    name: '근수니',
    color: '#8e5bd9',
    maxHp: 5500,
    basic: { name: '가시 발사', damage: 1500, desc: '가시 3개를 탄퍼짐 60도로 발사 (개당 1,500 피해), 가시는 직선이 아니라 구불구불한 궤도를 그리며 느리게 날아감' },
    ultimate: { name: '중력 덩어리', desc: '거대한 중력 구체를 벽을 무시하고 던져 착지 지점에 블랙홀을 만듦. 블랙홀 범위에 들어간 적은 즉시 가운데로 빨려 들어가고, 블랙홀이 사라질 때까지 계속 가운데로 끌려감. 범위 안의 모든 투사체는 중앙으로 모여 그곳의 적을 맞히면 바로 사라짐' },
    gadget: { name: '순간이동', desc: '조준한 방향으로 260px를 즉시 순간이동 (벽을 넘어갈 수 있고, 도착 지점이 벽 안이면 가까운 빈 자리로 이동)' },
  },
  {
    id: 'jjapsae',
    name: '짭새',
    color: '#3b82f6',
    maxHp: 6000,
    basic: { name: '가시 발사', damage: 1500, desc: '멋진 가시를 날려 1,500 피해 (사거리 약 250). 가시를 3번 적중시키면 몸 주위에 원 3개가 생겨서 계속 돌고 (죽으면 사라지고 다시 3번 맞혀야 함), 원에 닿은 적은 1,500 피해 (같은 적은 1초에 한 번만 맞음). 원에 맞춰도 궁극기가 충전되고, 궁극기 충전 속도는 1.4배' },
    ultimate: { name: '질주', damage: 2000, desc: '바라보는 방향으로 약 200px를 빠르게 돌진, 적을 관통하며 지나간 모든 적에게 2,000 피해. 궁극기를 쓰기 전에도 충전이 멈추지 않고 최대 3개까지 모아둘 수 있음' },
    gadget: { name: '은신', desc: '조준 불필요, 2초 동안 적에게 보이지 않는 은신 상태가 됨 (15초마다 사용 가능)' },
  },
  {
    id: 'dol',
    name: '미지의 돌',
    color: '#8b8f98',
    maxHp: 5500,
    basic: { name: '돌 던지기', damage: 2000, desc: '짧은 거리를 날아가는 돌 (갈라지기 전 적중 2,000 피해). 사거리 끝에서 5조각으로 100도 퍼지며 조각 1개당 400 피해' },
    ultimate: { name: '바위 돌진', damage: 1500, desc: '앞으로 돌진해 닿은 적에게 1,500 피해, 적은 돌진이 끝날 때까지 밀려가며 0.5초마다 500 피해' },
    gadget: { name: '충격파', desc: '주변에 충격파를 일으켜 반경 200 안의 적을 200px 밀쳐냄, 피해는 주지 않음 (15초마다 사용 가능)' },
  },
  {
    id: 'chacha',
    name: '차차',
    color: '#ff7a45',
    maxHp: 6000,
    basic: { name: '로켓 발사', desc: '로켓 3발 동시 발사 (발당 1,250 피해, 탄퍼짐 60도)' },
    ultimate: { name: '랜덤 궁극기', desc: '궁극기가 다 충전되면 [이] [서] [황] [문] 중 하나가 무작위로 정해지고, 어떤 궁극기인지 궁극기 버튼 밑에 표시됨' },
  },
  {
    id: 'guji',
    name: '구지',
    color: '#8d6e63',
    maxHp: 5500,
    basic: { name: '포격', desc: '멀리 날아갈수록 피해가 강해짐 (가까이 500 ~ 사거리 끝 3,000 피해)' },
    ultimate: { name: '폭탄 점프', desc: '서 있던 자리에 폭탄을 남기고 천천히 점프, 1초 뒤 폭탄이 터져 2,000 피해' },
    gadget: { name: '밀쳐내기', desc: '반경 150 안의 적에게 100 피해를 주고 200px 밀쳐냄 (15초마다 사용 가능)' },
  },
  {
    id: 'baechu',
    name: '배추',
    color: '#5fbf4a',
    maxHp: 11000,
    basic: { name: '배추 회오리', damage: 250, desc: '자신을 중심으로 반경 130의 원을 그리며 범위 안의 모든 적에게 250 피해 (광역 공격), 탄창 10개, 0.1초에 탄창 1개씩 소비하며 연사, 재장전은 탄창 1개당 0.5초' },
    ultimate: { name: '배추 순간이동', desc: '배추를 포물선으로 느리게 던져(1.8초) 착지하는 순간 그 위치로 순간이동' },
    gadget: { name: '배춧잎 치유', desc: '이후 기본공격 10번 동안 공격할 때마다 원 안의 아군(자신 제외)의 체력을 각각 200씩 회복 (15초마다 사용 가능)' },
  },
  {
    id: 'jinjeong',
    name: '진정',
    color: '#f5b83d',
    maxHp: 5500,
    basic: { name: '광역 휘두르기', damage: 1300, desc: '전방 75도 부채꼴 범위(사거리 170)를 휘둘러 1,300 피해를 주고 범위 안의 모든 적을 맞힘 (광역 피해). 같은 범위 안의 아군(자신 제외)은 700씩 회복' },
    ultimate: { name: '단체 회복', desc: '조준 불필요, 자신을 포함한 모든 아군의 체력을 즉시 2,000씩 회복 (최대 체력까지)' },
    gadget: { name: '뿔피리 불기', desc: '조준 불필요, 뿔피리를 불어 4초 동안 자신을 포함한 모든 아군의 이동속도가 25% 빨라짐' },
  },
  {
    id: 'jungan',
    name: '중간',
    color: '#9b5de5',
    maxHp: 5500,
    basic: { name: '양팔 모으기', damage: 1500, desc: '전방 250도 부채꼴 범위(사거리 130)에 양팔을 벌렸다 모아 범위 안의 모든 적에게 1,500 피해 (광역 피해). 양팔이 모이는 조준 방향 정면(약 30도)에서 맞은 적은 광역 피해 대신 3,000 피해. 공격 버튼을 누르고 0.5초 뒤에 발동 (기다리는 동안 이동 가능, 공격 방향은 누른 순간으로 고정)' },
    ultimate: { name: '잡아 찢기', desc: '조준한 방향으로 손을 뻗어(사거리 750, 벽은 무시하고 지나감) 처음 닿은 적을 끌어옴. 적은 벽을 뚫고 끌려오다가 벽에 박을 때마다 1,000 피해를 받고, 끌려온 뒤 양손으로 붙잡혀 찢기며 2,500 피해를 받음 (잡고 있는 동안 중간도 움직일 수 없음)' },
    gadget: { name: '질주 보호막', desc: '조준 불필요, 5초 동안 이동속도 5% 증가 + 받는 피해 10% 감소 (보호막) (15초마다 사용 가능)' },
  },
  {
    id: 'minmulgogi',
    name: '보들보들 민물고기',
    color: '#4ac0d8',
    maxHp: 5300,
    basic: { name: '파닥 돌진', damage: 2000, desc: '[패시브] 물 위를 걸어서 건널 수 있음. 일반 땅에서는 바라보는 방향으로 약 180px를 돌진해 지나간 모든 적에게 2,000 피해, 물이나 덤불 속에서 쓰면 조준한 거리만큼(최대 180px, 돌진 거리와 같음) 점프해서 착지한 곳 반경 85px 안의 모든 적에게 2,000 피해 (점프 중에는 피해를 받지 않음). 재장전은 탄창 1개당 3.5초 (물이나 덤불 위에서는 4초), 화면의 탄창 게이지로 얼마나 찼는지 볼 수 있음' },
    ultimate: { name: '물속 숨기', desc: '조준 불필요, 4초 동안 적에게 보이지 않는 은신 상태가 됨. 은신 중 첫 기본공격은 맞힌 적의 현재 체력의 25%만큼 추가 피해를 줌 (은신이 끝나면 사라짐)' },
    gadget: { name: '분노의 파닥', desc: '조준 불필요, 4초 동안 이동속도가 20%, 재장전 속도가 25% 빨라지고 몸 주변에 붉은 기운이 나옴 (15초마다 사용 가능)' },
  },
  {
    id: 'danghwang',
    name: '당황',
    color: '#ff9fc6',
    maxHp: 5000,
    basic: { name: '당 투척', damage: 2000, desc: '[컨트롤러] "당"으로 시작해요 (체력 5000). 바라보는 방향으로 덩어리를 던져 2000 피해를 줘요. 내 몸이 "황"일 때는 사거리 300에 600 피해 총알을 3연사해요 (체력 5000).' },
    ultimate: { name: '짝꿍 소환', desc: '조준 불필요, AI가 조종하는 짝꿍을 불러 같이 싸워요. 내가 당이면 황이, 황이면 당이 나와요. 이미 짝꿍이 있으면 쓸 수 없어요. 짝꿍이 쓰러지는 건 사망이 아니지만, 내가 쓰러지면 짝꿍이 살아 있어도 사망이에요.' },
    gadget: { name: '육체 교환', desc: '조준 불필요, 즉시 나와 짝꿍의 위치와 몸이 바뀌어서 이제 반대쪽으로 플레이해요. 사용하면 당과 황 모두 체력 1500 회복 (당과 황이 둘 다 있을 때만 사용 가능, 15초마다 사용 가능)' },
  },
];
let selectedCharacterId = CHARACTERS[0].id;

// ===== 효과음 (Web Audio API로 직접 합성 - 별도 파일 필요 없음) =====
const SFX = (() => {
  let ctx = null;
  function ensureCtx() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  let enabled = localStorage.getItem('sfxEnabled') !== 'off';
  function setEnabled(v) { enabled = v; localStorage.setItem('sfxEnabled', v ? 'on' : 'off'); }
  function isEnabled() { return enabled; }

  // 단순 톤(삐- 소리) 하나를 재생. freqEnd를 주면 주파수가 시간에 따라 미끄러지듯 변함
  function beep({ freq = 440, freqEnd = null, duration = 0.1, type = 'square', volume = 0.2, delay = 0 }) {
    if (!enabled) return;
    try {
      const ac = ensureCtx();
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.03);
    } catch (e) { /* 오디오를 지원하지 않는 환경은 조용히 무시 */ }
  }

  // 짧은 백색소음(타격감/폭발감을 위한 노이즈)
  function noiseBurst({ duration = 0.15, volume = 0.2, delay = 0 }) {
    if (!enabled) return;
    try {
      const ac = ensureCtx();
      const size = Math.max(1, Math.floor(ac.sampleRate * duration));
      const buffer = ac.createBuffer(1, size, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const gain = ac.createGain();
      const t0 = ac.currentTime + delay;
      gain.gain.setValueAtTime(volume, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
      src.connect(gain);
      gain.connect(ac.destination);
      src.start(t0);
    } catch (e) {}
  }

  return {
    setEnabled, isEnabled,
    shoot() { beep({ freq: 750, freqEnd: 320, duration: 0.07, type: 'square', volume: 0.12 }); },
    ultimate() { beep({ freq: 200, freqEnd: 850, duration: 0.35, type: 'sawtooth', volume: 0.18 }); noiseBurst({ duration: 0.3, volume: 0.08 }); },
    hit() { noiseBurst({ duration: 0.1, volume: 0.22 }); beep({ freq: 160, freqEnd: 70, duration: 0.1, type: 'square', volume: 0.12 }); },
    death() { beep({ freq: 420, freqEnd: 50, duration: 0.6, type: 'sawtooth', volume: 0.22 }); },
    gem() { beep({ freq: 880, duration: 0.07, type: 'triangle', volume: 0.16 }); beep({ freq: 1320, duration: 0.12, type: 'triangle', volume: 0.16, delay: 0.07 }); },
    kill() { beep({ freq: 520, duration: 0.1, type: 'square', volume: 0.18 }); beep({ freq: 780, duration: 0.16, type: 'square', volume: 0.18, delay: 0.1 }); },
    gadget() { beep({ freq: 500, freqEnd: 950, duration: 0.14, type: 'triangle', volume: 0.16 }); },
    ultimateReady() { beep({ freq: 600, duration: 0.1, type: 'sine', volume: 0.12 }); beep({ freq: 900, duration: 0.15, type: 'sine', volume: 0.12, delay: 0.1 }); },
    matchStart() { beep({ freq: 440, duration: 0.15, type: 'square', volume: 0.18 }); beep({ freq: 660, duration: 0.2, type: 'square', volume: 0.18, delay: 0.15 }); },
    win() { [523, 659, 784, 1046].forEach((f, i) => beep({ freq: f, duration: 0.18, type: 'square', volume: 0.18, delay: i * 0.13 })); },
    lose() { [400, 350, 300, 250].forEach((f, i) => beep({ freq: f, duration: 0.22, type: 'sawtooth', volume: 0.18, delay: i * 0.15 })); },
    respawn() { beep({ freq: 300, freqEnd: 700, duration: 0.2, type: 'sine', volume: 0.12 }); },
    drawTick(i) { beep({ freq: 260 + i * 60, duration: 0.06, type: 'square', volume: 0.09 }); },
    drawCoin() { beep({ freq: 1320, freqEnd: 1760, duration: 0.07, type: 'triangle', volume: 0.1 }); },
    drawBurst(level) {
      noiseBurst({ duration: 0.4, volume: 0.24 });
      beep({ freq: 180, freqEnd: 800 + level * 250, duration: 0.45, type: 'sawtooth', volume: 0.18 });
      [523, 659, 784, 1046, 1318].slice(0, 3 + Math.min(2, level)).forEach((f, i) => beep({ freq: f, duration: 0.22, type: 'square', volume: 0.15, delay: 0.1 + i * 0.09 }));
    },
  };
})();

const sfxToggleBtn = document.getElementById('sfxToggleBtn');
function updateSfxButton() { sfxToggleBtn.textContent = SFX.isEnabled() ? '🔊' : '🔇'; }
sfxToggleBtn.addEventListener('click', () => { SFX.setEnabled(!SFX.isEnabled()); updateSfxButton(); });
updateSfxButton();

// ===== 배경음악 =====
// bgm.mp3 를 반복 재생한다. 브라우저 정책상 소리는 사용자가 화면을 처음 누른/키를 친 뒤에야 재생할 수 있어서,
// 첫 입력이 들어오는 순간 시작한다. 켜기/끄기 설정은 브라우저에 저장된다.
const BGM_VOLUME = 0.3; // 0~1, 효과음보다 작게 (너무 크면 이 값을 낮추면 됨)
const bgm = new Audio('bgm.mp3');
bgm.loop = true;
bgm.volume = BGM_VOLUME;
bgm.preload = 'auto';
let bgmEnabled = localStorage.getItem('bgmEnabled') !== 'off';
const bgmToggleBtn = document.getElementById('bgmToggleBtn');
function updateBgmButton() { bgmToggleBtn.textContent = bgmEnabled ? '🎵' : '🔇'; }
function tryPlayBgm() {
  if (!bgmEnabled) return;
  const p = bgm.play();
  if (p && p.catch) p.catch(() => { /* 아직 사용자 입력이 없어서 막힌 경우 - 다음 입력 때 다시 시도 */ });
}
bgmToggleBtn.addEventListener('click', () => {
  bgmEnabled = !bgmEnabled;
  localStorage.setItem('bgmEnabled', bgmEnabled ? 'on' : 'off');
  if (bgmEnabled) tryPlayBgm(); else bgm.pause();
  updateBgmButton();
});
updateBgmButton();
['pointerdown', 'keydown', 'touchstart'].forEach((evt) => {
  const startOnce = () => {
    tryPlayBgm();
    if (!bgmEnabled || !bgm.paused) window.removeEventListener(evt, startOnce, true);
  };
  window.addEventListener(evt, startOnce, true);
});

// ===== 로컬 입력 상태 =====
const keys = { w: false, a: false, s: false, d: false, up: false, down: false, left: false, right: false };
// 서버가 보내는 '~Until' 시각은 서버 시계 기준이라, 내 PC 시계와 직접 비교하면 시계가 어긋난 PC에서 기절/무적/선딜이 안 풀린 것처럼 보임 -> 서버 시각 오프셋으로 보정
let serverTimeOffset = 0;
function sNow() { return Date.now() + serverTimeOffset; }
let mouseX = 0, mouseY = 0;
let myAngle = 0;

// 자신의 로컬 위치(부드러운 이동을 위해 클라이언트에서 계산 후 서버로 전송)
let myX = 0, myY = 0;
let joined = false;
const MOVE_SPEED = 106.4; // px/초 (기존 152에서 30% 감소). 서버의 AI_MOVE_SPEED / BOSS_PLAYER_SPEED 와 같은 값으로 유지

// ===== 모바일(터치) 지원 =====
const isTouchDevice = ('ontouchstart' in window)
  || navigator.maxTouchPoints > 0
  || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
if (isTouchDevice) {
  document.body.classList.add('touch-device');
}

// 왼쪽 조이스틱(이동) 입력값 (-1~1)
let touchMoveX = 0, touchMoveY = 0;
let touchMoveActive = false;

// 오른쪽 조이스틱(조준+발사): 당기는 동안 사거리를 보여주고, 손을 떼는 순간 발사
let touchAimActive = false;
let touchAimAngle = 0;
let touchAimMag = 1; // 오른쪽 스틱을 당긴 정도(0~1). 점프형 궁극기(모카)의 거리 조절에 사용
let rightStickDragged = false;
let shiftHeld = false; // PC: 쉬프트를 누르고 있는 동안 모바일처럼 사거리(조준선)를 표시

// 궁극기 '장전' 상태: 조준이 필요한 궁극기를 공격 조준(마우스/오른쪽 조이스틱)으로 발사하기 위한 모드
let ultimateArmed = false;

// 가젯 '장전' 상태: 조준이 필요한 가젯(예: 미남의 연발 사격)을 공격 조준으로 발사하기 위한 모드
let gadgetArmed = false;
const GADGET_COOLDOWN_SEC = 15; // server.js의 GADGET_COOLDOWN_SEC와 동일하게 유지

// 기본 공격 발사 지점(마우스 클릭, 오른쪽 조이스틱 release)이 공통으로 거치는 함수.
// 궁극기가 장전된 상태면 궁극기를, 아니면 기본 공격을 발사한다.
// 점프형 궁극기(모카)의 현재 조준 거리(px)
// - 모바일: 오른쪽 스틱을 당긴 정도(0~1)에 비례해 최소~최대 거리 사이로 정해진다 (끝까지 당기면 최대)
// - PC: 내 캐릭터에서 마우스 커서까지의 거리 (최소~최대로 제한)
// 서버도 같은 범위로 다시 제한하므로, 여기 값은 '조준한 의도'를 전달하는 용도다.
function getLeapAimDistance(me) {
  return getAimDistanceFor(me, me.ultimate);
}
// 거리를 조절하는 공격(점프 궁극기, 나이의 실내화 던지기)의 현재 조준 거리 - spec.minDistance ~ spec.distance 사이
function getAimDistanceFor(me, u) {
  // 하이퍼 차지 발동 중 궁극기 점프 거리 증가 (모카): 서버도 같은 배율로 최대 거리를 늘림
  const hyperDist = me.hyperLeft > 0 && me.hyper && me.hyper.ultimateDistanceMultiplier && me.ultimate === u ? me.hyper.ultimateDistanceMultiplier : 1;
  const maxD = u.distance * hyperDist;
  const minD = Math.min(maxD, u.minDistance || 0);
  if (autoAimActive()) return Math.max(minD, Math.min(maxD, autoAimOverride.dist));
  if (touchAimActive) return minD + Math.max(0, Math.min(1, touchAimMag)) * (maxD - minD);
  const worldMouseX = mouseX / cameraScale + camera.x;
  const worldMouseY = mouseWorldY();
  const d = Math.hypot(worldMouseX - me.x, worldMouseY - me.y);
  return Math.max(minD, Math.min(maxD, d));
}
function isLeapGadgetArmed(me) {
  return !!(gadgetArmed && me && me.alive && me.gadget && me.gadget.type === 'leap' && !(me.gadgetCooldownLeft > 0)); // 점프 가젯(시스템): 조준한 거리만큼 점프
}
function isLobBasic(me) {
  return !!(me && me.basic && me.basic.type === 'lob');
}
function isLeapUltimateArmed(me) {
  return !!(ultimateArmed && me && me.alive && me.ultimate && (me.ultimate.type === 'leap' || me.ultimate.type === 'blackhole' || me.ultimate.type === 'fireLob' || me.ultimate.type === 'teleportLob')); // 거리를 조준하는 궁극기: 모카의 점프, 근수니의 중력 덩어리, 차차의 불덩이, 배추의 순간이동 배추
}

function fireAttack() {
  if (!joined || inCountdown()) return;
  const me = latestState.players[myId];
  if (ultimateArmed && me && me.ultimateCharge >= 100) {
    if (me.ultimate && (me.ultimate.type === 'leap' || me.ultimate.type === 'blackhole' || me.ultimate.type === 'fireLob' || me.ultimate.type === 'teleportLob')) socket.emit('ultimate', { distance: Math.round(getLeapAimDistance(me)) });
    else socket.emit('ultimate');
    // 짭새(holdLoad): 장전을 직접 해제하거나 모아둔 궁극기가 떨어질 때까지(updateUltimateButton에서 해제) 장전 상태를 유지해서 연달아 사용
    if (!(me.ultimate && me.ultimate.holdLoad)) ultimateArmed = false;
    updateUltimateButton();
    SFX.ultimate();
  } else if (gadgetArmed && me && me.gadget && !(me.gadgetCooldownLeft > 0) && gadgetAmmoOk(me)) {
    if (me.gadget.type === 'leap') socket.emit('gadget', { distance: Math.round(getAimDistanceFor(me, me.gadget)) }); // 점프 가젯: 조준한 거리만큼 점프
    else socket.emit('gadget');
    gadgetArmed = false;
    updateGadgetButton();
    SFX.gadget();
  } else if (!isChargeCharacter(me)) { // 충전 공격 캐릭터(똥파리)는 shoot 대신 아래의 beginCharge/endCharge를 사용
    if (isLobBasic(me)) socket.emit('shoot', { distance: Math.round(getAimDistanceFor(me, me.basic)) }); // 나이: 조준한 거리만큼 던짐 (서버가 범위를 다시 제한)
    else if (isTerrainJumpBasic(me)) socket.emit('shoot', { distance: Math.round(getAimDistanceFor(me, jumpAimSpec(me.basic))) }); // 보들보들 민물고기: 물/덤불 속이면 조준한 거리만큼 점프 (땅에서는 서버가 거리를 무시하고 돌진)
    else socket.emit('shoot');
    SFX.shoot();
  }
}

// ===== 충전 공격 (똥파리) =====
// 공격 입력(마우스 버튼 / 오른쪽 스틱)을 누르는 동안 충전하고, 떼는 순간 발사한다.
// 충전 시간 계산과 피해량은 모두 서버가 하고, 클라이언트는 누름/뗌 이벤트만 알려준다.
let chargeLocal = false; // 내가 지금 공격 버튼을 누르고 있어서 충전을 요청한 상태인지
function isChargeCharacter(me) {
  return !!(me && me.basic && me.basic.type === 'charge');
}
// 충전을 시작했으면 true. 궁극기/가젯이 장전되어 있거나 충전 캐릭터가 아니면 false (이때는 기존처럼 fireAttack이 처리)
function beginCharge() {
  if (!joined || inCountdown() || ultimateArmed || gadgetArmed) return false;
  const me = latestState.players[myId];
  if (!me || !me.alive || !isChargeCharacter(me)) return false;
  if (!chargeLocal) {
    chargeLocal = true;
    socket.emit('chargeStart');
  }
  return true;
}
// 충전 중이었으면 발사 요청을 보내고 true
function endCharge() {
  if (!chargeLocal) return false;
  chargeLocal = false;
  socket.emit('chargeRelease', { angle: myAngle });
  SFX.shoot();
  return true;
}
function cancelCharge() {
  if (!chargeLocal) return;
  chargeLocal = false;
  socket.emit('chargeCancel');
}
// ===== 연사: 기본공격에 shotInterval 이 있는 캐릭터(배추)는 공격 버튼을 누르고 있는 동안 그 간격으로 계속 공격 =====
// 실제 공격 간격 제한과 탄창 소모는 서버가 처리한다 (여기서는 요청만 반복해서 보냄).
let holdFireTimer = null;
let holdFireDelay = null;
let holdFireStarted = false;
function holdFireGapMs() {
  const me = latestState.players[myId];
  return me && me.alive && me.basic && me.basic.shotInterval > 0 ? me.basic.shotInterval * 1000 : 0;
}
function stopHoldFire() { // 연사가 실제로 시작된 상태였으면 true
  if (holdFireDelay) { clearTimeout(holdFireDelay); holdFireDelay = null; }
  if (holdFireTimer) { clearInterval(holdFireTimer); holdFireTimer = null; }
  const was = holdFireStarted;
  holdFireStarted = false;
  return was;
}
function startHoldFire(fireNow) {
  stopHoldFire();
  const gap = holdFireGapMs();
  if (!gap || !joined || ultimateArmed || gadgetArmed) return;
  holdFireStarted = true;
  if (fireNow) fireAttack();
  holdFireTimer = setInterval(() => {
    if (!joined || holdFireGapMs() <= 0 || ultimateArmed || gadgetArmed) { stopHoldFire(); return; } // 죽었거나 궁극기/가젯을 장전하면 연사 중단
    if (inCountdown()) return;
    if (rightStickCancel) return; // 모바일: 취소 구역에서는 발사하지 않음
    fireAttack();
  }, gap);
}
window.addEventListener('mouseup', (e) => { if (e.button === 2) setAutoAimArmed(false); if (e.button === 0) stopHoldFire(); if (e.button === 0 && !autoAimBusy) endCharge(); });
window.addEventListener('blur', stopHoldFire);
window.addEventListener('blur', () => { shiftHeld = false; }); // 창을 벗어나면 쉬프트 해제 (keyup을 못 받는 경우 대비)
window.addEventListener('blur', () => setAutoAimArmed(false)); // 오토에임 충전 중에는 autoAim이 알아서 발사
window.addEventListener('blur', cancelCharge);

// follow=true 이면 '따라다니는 조이스틱': 손가락이 스틱 가장자리를 넘어 더 멀리 가면 스틱 베이스가 손가락을 따라 같이 움직이고,
// 손가락을 떼면 원래 자리로 돌아간다. (이동 스틱에 사용: 엄지가 조금씩 밀려도 스틱 밖으로 벗어나 조작이 끊기는 일이 없음)
function setupStick(baseId, nubId, onMove, onEnd, onStart, follow) {
  const base = document.getElementById(baseId);
  const nub = document.getElementById(nubId);
  let activeTouchId = null;
  let offX = 0, offY = 0;      // 베이스가 원래 자리에서 이동한 거리(px)
  let homeRect = null;         // 터치를 시작할 때의 베이스 원래 위치/크기 (이동 전)

  // CSS 미디어쿼리에 따라 조이스틱 크기가 달라지므로, 매번 실제 렌더링된 크기로 최대 반경을 계산
  function getGeometry() {
    const rect = base.getBoundingClientRect();
    return {
      cx: rect.left + rect.width / 2,
      cy: rect.top + rect.height / 2,
      maxDist: rect.width / 2 - 6, // 베이스 가장자리에 살짝 여유를 둠
    };
  }

  function handleMove(clientX, clientY) {
    let { cx, cy, maxDist } = getGeometry();
    let dx = clientX - cx;
    let dy = clientY - cy;
    let dist = Math.sqrt(dx * dx + dy * dy);
    if (follow && homeRect && dist > maxDist) {
      // 손가락이 벗어난 만큼 베이스를 손가락 쪽으로 옮긴다 (화면 밖/오른쪽 조준 스틱 쪽으로는 나가지 않게 제한)
      const excess = dist - maxDist;
      const minL = 4;
      const maxL = Math.max(minL, Math.min(window.innerWidth - homeRect.width - 4, window.innerWidth * 0.55 - homeRect.width));
      const minT = 4;
      const maxT = Math.max(minT, window.innerHeight - homeRect.height - 4);
      const newL = Math.min(maxL, Math.max(minL, homeRect.left + offX + (dx / dist) * excess));
      const newT = Math.min(maxT, Math.max(minT, homeRect.top + offY + (dy / dist) * excess));
      offX = newL - homeRect.left;
      offY = newT - homeRect.top;
      base.style.transform = `translate(${offX}px, ${offY}px)`;
      const g = getGeometry();
      cx = g.cx; cy = g.cy;
      dx = clientX - cx;
      dy = clientY - cy;
      dist = Math.sqrt(dx * dx + dy * dy);
    }
    if (dist > maxDist) {
      dx = (dx / dist) * maxDist;
      dy = (dy / dist) * maxDist;
    }
    nub.style.transform = `translate(${dx}px, ${dy}px)`;
    onMove(dx / maxDist, dy / maxDist, dx, dy);
  }

  function resetNub() {
    nub.style.transform = 'translate(0px, 0px)';
    if (follow) { // 손가락을 떼면 스틱도 원래 자리로
      offX = 0; offY = 0; homeRect = null;
      base.style.transform = '';
    }
  }

  base.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    activeTouchId = t.identifier;
    base.classList.add('dragging');
    if (follow) {
      // 이전에 옮겨진 흔적을 지우고, 원래 자리 기준 위치를 기억해 둔다
      offX = 0; offY = 0;
      base.style.transform = '';
      const r = base.getBoundingClientRect();
      homeRect = { left: r.left, top: r.top, width: r.width, height: r.height };
    }
    if (onStart) onStart();
    handleMove(t.clientX, t.clientY);
  }, { passive: false });

  base.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (t.identifier === activeTouchId) {
        handleMove(t.clientX, t.clientY);
      }
    }
  }, { passive: false });

  function onTouchEnd(e) {
    for (const t of e.changedTouches) {
      if (t.identifier === activeTouchId) {
        activeTouchId = null;
        base.classList.remove('dragging');
        resetNub();
        onEnd();
      }
    }
  }
  base.addEventListener('touchend', onTouchEnd, { passive: false });
  base.addEventListener('touchcancel', onTouchEnd, { passive: false });
}

setupStick('leftStick', 'leftNub',
  (nx, ny) => {
    // 스틱을 당긴 정도와 상관없이 항상 최고 속도로 이동: 방향만 쓰고 세기는 1로 고정 (아주 살짝 건드린 경우는 무시)
    const mlen = Math.hypot(nx, ny);
    if (mlen < 0.08) {
      touchMoveActive = false;
      touchMoveX = 0;
      touchMoveY = 0;
      return;
    }
    touchMoveActive = true;
    touchMoveX = nx / mlen;
    touchMoveY = ny / mlen;
  },
  () => {
    touchMoveActive = false;
    touchMoveX = 0;
    touchMoveY = 0;
  },
  null,
  true // 이동 스틱은 손가락을 따라다님
);

// ===== 조준 스틱: 짧은 탭 = 오토에임 / 끌거나 오래 누르면 = 수동 조준 =====
// 예전에는 스틱 '정중앙'이 아닌 곳을 살짝만 눌러도(4px 이상) 드래그로 판정돼서, 빠르게 연타하면 오토에임이 안 나가고
// 손가락이 닿은 쪽으로 엉뚱하게 발사됐다. 이제는 '처음 터치한 지점'에서 충분히 움직였을 때만 드래그로 본다.
const STICK_TAP_MS = 450;    // 이 시간 안에 (많이 움직이지 않고) 떼면 탭 → 오토에임
const STICK_DRAG_PX = 14;    // 처음 터치한 지점에서 이만큼 움직이면 드래그 → 수동 조준
const STICK_CANCEL_NORM = 0.25; // 조준하려고 끌었다가 손가락을 스틱 중심 쪽(스틱 반경의 25% 안)으로 되돌리면 '공격 취소' 구역
let rightStickCancel = false;   // 지금 손가락이 공격 취소 구역 안에 있는가 (이 상태로 떼면 발사하지 않음)
function setRightStickCancel(on) {
  if (rightStickCancel === on) return;
  rightStickCancel = on;
  const el = document.getElementById('rightStick');
  if (el) el.classList.toggle('cancel', on);
  if (on) touchAimActive = false; // 취소 구역에서는 조준선도 숨김 (다시 바깥으로 끌면 applyStickAim 이 조준선을 되살림)
}
let rightStickDownAt = 0;    // 조준 스틱을 누른 시각
let rightStickStart = null;  // 처음 터치한 지점 { dx, dy } (스틱 중심 기준)
let rightStickLast = null;   // 가장 최근 손가락 위치 { nx, ny, dx, dy }
let rightStickHoldTimer = null;
function applyStickAim(nx, ny, dx, dy) {
  touchAimActive = true;
  rightStickDragged = true;
  touchAimAngle = Math.atan2(dy / TILT, dx); // 화면 방향 -> 월드 방향
  touchAimMag = Math.min(1, Math.hypot(nx, ny));
}
function resetRightStickTap() {
  if (rightStickHoldTimer) { clearTimeout(rightStickHoldTimer); rightStickHoldTimer = null; }
  rightStickStart = null;
  rightStickLast = null;
}
setupStick('rightStick', 'rightNub',
  (nx, ny, dx, dy) => {
    rightStickLast = { nx, ny, dx, dy };
    if (rightStickDragged) {
      // 이미 조준 중이었는데 손가락이 스틱 중심으로 돌아오면 공격 취소 구역
      if (Math.hypot(nx, ny) < STICK_CANCEL_NORM) { setRightStickCancel(true); return; }
      setRightStickCancel(false);
    }
    if (!rightStickDragged) {
      if (!rightStickStart) rightStickStart = { dx, dy };
      // 처음 터치한 지점에서 거의 안 움직였으면 아직 '탭'으로 본다 (연타할 때 손가락이 살짝 흔들려도 OK)
      if (Math.hypot(dx - rightStickStart.dx, dy - rightStickStart.dy) < STICK_DRAG_PX) return;
    } else if (Math.abs(dx) < 4 && Math.abs(dy) < 4) {
      return; // 아주 작은 움직임은 무시(오조준 방지)
    }
    applyStickAim(nx, ny, dx, dy);
  },
  () => {
    if (stopHoldFire()) { // 배추: 누르고 있어서 연사 중이었으면 뗄 때 따로 발사하지 않고 끝냄
      resetRightStickTap();
      setRightStickCancel(false);
      touchAimActive = false;
      rightStickDragged = false;
      touchAimMag = 1;
      return;
    }
    const wasTap = !rightStickDragged; // 끌지 않고 뗐으면 탭 (오래 눌렀어도 조준을 안 했다면 오토에임)
    const cancelled = !wasTap && rightStickCancel; // 조준하다가 중심(취소 구역)으로 되돌린 채 뗐으면 공격 취소
    resetRightStickTap();
    if (cancelled) {
      cancelCharge(); // 충전 공격 캐릭터는 충전도 취소 (발사 안 함)
      setRightStickCancel(false);
      touchAimActive = false;
      rightStickDragged = false;
      touchAimMag = 1;
      return;
    }
    if (wasTap) {
      autoAim(); // 가장 가까운 표적을 자동 조준해서 공격
      touchAimActive = false;
      rightStickDragged = false;
      touchAimMag = 1;
      return;
    }
    // 손가락을 떼는 순간 마지막으로 조준한 방향으로 발사 (궁극기가 장전되어 있으면 궁극기가 나감)
    if (!endCharge()) fireAttack(); // 충전 공격 캐릭터는 충전한 만큼 발사
    touchAimActive = false;
    rightStickDragged = false;
    touchAimMag = 1;
  },
  () => {
    resetRightStickTap();
    rightStickDownAt = Date.now();
    rightStickDragged = false; // 이전 터치의 상태가 남아 있어도 새 터치는 항상 '탭 후보'로 시작
    setRightStickCancel(false);
    touchAimActive = false;
    // 움직이지 않고 길게 누르고 있으면, 손가락이 닿은 방향으로 수동 조준 전환 (오토에임이 아니라 직접 조준하고 싶은 경우)
    rightStickHoldTimer = setTimeout(() => {
      rightStickHoldTimer = null;
      const l = rightStickLast;
      if (!rightStickDragged && l && (Math.abs(l.dx) >= 4 || Math.abs(l.dy) >= 4)) applyStickAim(l.nx, l.ny, l.dx, l.dy);
    }, STICK_TAP_MS);
    beginCharge(); // 스틱을 잡는 순간 충전 시작 (충전 공격 캐릭터만)
    stopHoldFire();
    if (holdFireGapMs() > 0) holdFireDelay = setTimeout(() => { holdFireDelay = null; startHoldFire(true); }, 250); // 짧은 탭은 기존처럼 1발, 길게 누르면 연사
  }
);

// ===== 조인 처리: 닉네임 입력 -> 모드 선택 -> 캐릭터 선택 -> 매칭 대기 =====
// ===== 로그인 / 회원가입 =====
let currentProfile = null; // 서버가 알려주는 내 계정 정보 { username, coins, wins, losses, unlocked, prices }

function renderBossCard() {
  const card = document.querySelector('.mode-card[data-mode="boss"]');
  if (!card) return;
  const desc = card.querySelector('.mode-desc');
  const b = currentProfile && currentProfile.boss;
  if (!b) { desc.textContent = '혼자서 오늘의 보스에 도전! 목숨 3개 · 하루 1번 무료 (이후 💎 10개로 추가 도전)'; card.classList.remove('boss-used'); return; }
  desc.innerHTML = `오늘의 보스: ${escapeHtml(b.emoji || '👹')} <b>${escapeHtml(b.name)}</b> (체력 ${Number(b.hp).toLocaleString()})<br>혼자서 도전 · 목숨 ${b.lives}개 · 하루 1번<br>쓰러뜨리면 ✨ ${Number(b.rewardBling || 0).toLocaleString()} 블링${b.used ? `<br><b>✅ 오늘 도전 완료 · 내일 다시 도전할 수 있어요!</b>` : ''}`;
  card.classList.toggle('boss-used', !!b.used);
}

function updateProfileUI() {
  const text = currentProfile
    ? `👤 ${currentProfile.username}  |  🪙 ${currentProfile.coins.toLocaleString()} 코인  |  💎 ${(currentProfile.gems || 0).toLocaleString()} 보석  |  ✨ ${(currentProfile.bling || 0).toLocaleString()} 블링  |  🏆 ${currentProfile.wins}승 ${currentProfile.losses}패`
    : '';
  document.querySelectorAll('.profile-line').forEach((el) => { el.textContent = text; });
  const adminBtn = document.getElementById('openAdminBtn');
  if (adminBtn) adminBtn.style.display = currentProfile && currentProfile.isAdmin ? '' : 'none'; // 개발자 버튼은 서버가 개발자라고 알려준 계정에만 보인다 (실제 권한 검사는 서버가 함)
  if (!currentProfile || !currentProfile.isAdmin) closeAdminDialog();
  if (!currentProfile) closeDrawDialog();
  updateDrawBadge();
  renderPeperoCard();
  if (pEl('peperoOverlay') && pEl('peperoOverlay').classList.contains('open')) renderPeperoDialog();
  renderEventCards();
  renderPassCard();
  renderPassDialog();
  renderTitleDialog();
  renderAiBonusBanner();
  renderBossCard();
  updateMissionUI();
  updateTrophyRoadUI();
  updateRankedRoadUI();
  updateTrophyPlusUI();
  updateNoticeBadge();
  updateRankedCard();
}

// ===== 🎃 할로윈 이벤트 배너: AI전 승리 보너스 (진행 여부/금액 범위는 서버가 profile.aiBonusEvent 로 알려줌) =====
function renderAiBonusBanner() {
  const el = document.getElementById('aiBonusBanner');
  if (!el) return;
  const ev = currentProfile && currentProfile.aiBonusEvent;
  if (!ev) { el.style.display = 'none'; el.textContent = ''; return; }
  el.style.display = '';
  el.innerHTML = `🎃 <b>할로윈 이벤트!</b> AI 대결에서 이길 때마다<br>🪙 <b>${Number(ev.min).toLocaleString()}~${Number(ev.max).toLocaleString()}코인</b>을 추가로 받아요!`;
}

// ===== 🍫 빼빼로 데이 이벤트: 빼빼로 강화 뽑기 =====
// 뽑기 횟수/결과/코인은 전부 서버가 정하고(profile.pepero, 'peperoDraw'), 클라이언트는 받은 결과를 연출로만 보여준다.
let peperoBusy = false;
let peperoPendingProfile = null;
let peperoTimers = [];
function pEl(id) { return document.getElementById(id); }
function peperoClearTimers() { peperoTimers.forEach(clearTimeout); peperoTimers = []; }
function peperoInfo() { return currentProfile && currentProfile.pepero; }
function renderPeperoCard() {
  const box = pEl('peperoCard');
  if (!box) return;
  const p = peperoInfo();
  if (!p) { box.innerHTML = ''; return; }
  const done = p.remaining <= 0;
  box.innerHTML = `
    <div class="pepero-card${done ? ' done' : ''}">
      <div class="pepero-head">
        <span class="pepero-title">🍫 빼빼로 데이 이벤트</span>
        <span class="pepero-tag">${done ? '모두 사용' : `남은 뽑기 ${p.remaining}번`}</span>
      </div>
      <p class="pepero-desc">빼빼로를 ${p.steps}번 강화해요! 강화 성공마다 빼빼로가 하나씩 늘어나요 (성공 확률 ${p.chance}%).<br>최대 🪙 ${Number(p.table[p.table.length - 1].coins).toLocaleString()}코인!${p.earned ? `<br>지금까지 받은 코인: 🪙 ${Number(p.earned).toLocaleString()}` : ''}</p>
      <button class="btn" id="peperoOpenBtn">${done ? '결과 보기' : '🍫 뽑으러 가기'}</button>
    </div>`;
  pEl('peperoOpenBtn').addEventListener('click', openPeperoDialog);
}
function renderPeperoDialog() {
  const p = peperoInfo();
  if (!p) { closePeperoDialog(); return; }
  pEl('peperoLeft').textContent = p.remaining;
  pEl('peperoTotal').textContent = p.total;
  pEl('peperoDrawBtn').disabled = peperoBusy || p.remaining <= 0;
  pEl('peperoDrawBtn').textContent = p.remaining <= 0 ? '뽑기 기회를 모두 썼어요' : (peperoBusy ? '강화 중...' : `🍫 뽑기! (${p.remaining}번 남음)`);
  pEl('peperoTable').innerHTML = p.table.map((t) => `<tr><td>${t.successes}번 성공</td><td>🪙 ${Number(t.coins).toLocaleString()}</td></tr>`).join('');
  pEl('peperoEarned').textContent = p.earned ? `이벤트로 받은 코인 합계: 🪙 ${Number(p.earned).toLocaleString()}` : '';
}
function resetPeperoSticks(state) {
  const p = peperoInfo();
  const n = (p && p.steps) || 6;
  pEl('peperoSticks').innerHTML = Array.from({ length: n }, () => `<div class="pepero-slot${state ? ' ' + state : ''}">${state === 'spin' ? '🍫' : ''}</div>`).join('');
}
function openPeperoDialog() {
  if (!peperoInfo()) return;
  peperoClearTimers();
  peperoBusy = false;
  peperoPendingProfile = null;
  resetPeperoSticks();
  pEl('peperoCount').innerHTML = '&nbsp;';
  pEl('peperoResult').innerHTML = '&nbsp;';
  pEl('peperoMsg').textContent = '';
  renderPeperoDialog();
  pEl('peperoOverlay').classList.add('open');
}
function closePeperoDialog() {
  peperoClearTimers();
  pEl('peperoOverlay').classList.remove('open');
  if (peperoPendingProfile) { if (currentProfile) { currentProfile = peperoPendingProfile; updateProfileUI(); } peperoPendingProfile = null; }
  peperoBusy = false;
}
function peperoDraw() {
  const p = peperoInfo();
  if (peperoBusy || !p || p.remaining <= 0) return;
  peperoBusy = true;
  pEl('peperoMsg').textContent = '';
  pEl('peperoCount').textContent = '빼빼로 강화 중...';
  pEl('peperoResult').innerHTML = '&nbsp;';
  pEl('peperoResult').classList.remove('big');
  resetPeperoSticks('spin');
  renderPeperoDialog();
  const startedAt = Date.now();
  socket.timeout(8000).emit('peperoDraw', {}, (err, res) => {
    if (err || !res || !res.ok) {
      peperoBusy = false;
      if (res && res.profile) { currentProfile = res.profile; updateProfileUI(); }
      if (pEl('peperoOverlay').classList.contains('open')) {
        resetPeperoSticks();
        pEl('peperoCount').innerHTML = '&nbsp;';
        pEl('peperoMsg').textContent = err || !res ? '서버 응답이 없습니다. 잠시 후 다시 시도해주세요.' : (res.message || '뽑기에 실패했습니다.');
        renderPeperoDialog();
      }
      return;
    }
    peperoPendingProfile = res.profile;
    if (!pEl('peperoOverlay').classList.contains('open')) { currentProfile = res.profile; peperoPendingProfile = null; peperoBusy = false; updateProfileUI(); return; }
    // 서버가 정한 6번의 강화 결과를 한 칸씩 차례로 공개
    const STEP_MS = 650;
    let okCount = 0;
    const slots = pEl('peperoSticks').children;
    res.steps.forEach((ok, i) => {
      peperoTimers.push(setTimeout(() => {
        const el = slots[i];
        if (!el) return;
        el.classList.remove('spin');
        el.classList.add(ok ? 'ok' : 'fail');
        el.textContent = ok ? '🍫' : '✖';
        if (ok) okCount++;
        pEl('peperoCount').textContent = `🍫 빼빼로 ${okCount}개 (강화 ${i + 1}/${res.steps.length})`;
      }, Math.max(0, 900 - (Date.now() - startedAt)) + i * STEP_MS));
    });
    peperoTimers.push(setTimeout(() => {
      const r = pEl('peperoResult');
      r.textContent = res.coins > 0 ? `🪙 ${Number(res.coins).toLocaleString()} 코인 획득!` : '아쉽지만 0코인... 다음엔 꼭!';
      r.classList.remove('big'); void r.offsetWidth; r.classList.add('big');
      pEl('peperoCount').textContent = `🍫 빼빼로 ${res.successes}개 성공!`;
      currentProfile = peperoPendingProfile; peperoPendingProfile = null;
      peperoBusy = false;
      updateProfileUI();
      renderPeperoDialog();
    }, Math.max(0, 900 - (Date.now() - startedAt)) + res.steps.length * STEP_MS + 300));
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pEl('peperoOverlay').classList.contains('open')) closePeperoDialog();
});
pEl('peperoDrawBtn').addEventListener('click', peperoDraw);
pEl('peperoCloseBtn').addEventListener('click', closePeperoDialog);

// ===== 이벤트 (메인화면 카드) =====
// 진행 중인 이벤트 목록과 '이미 받았는지'는 서버가 profile.events 로 알려주고, 실제 지급도 서버가 판단한다.
function renderEventCards() {
  const box = document.getElementById('eventList');
  if (!box) return;
  const events = (currentProfile && currentProfile.events) || [];
  box.innerHTML = events.map((e) => `
    <div class="event-card${e.claimed ? ' claimed' : ''}">
      <div class="event-head">
        <span class="event-title">🎉 ${escapeHtml(e.name)} 이벤트</span>
        <span class="event-tag">${e.claimed ? '수령 완료' : 'EVENT'}</span>
      </div>
      <p class="event-desc">${escapeHtml(e.desc || '')}${e.endsAt ? `<br>~ ${new Date(e.endsAt).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' })}까지` : ''}</p>
      <button class="btn" data-event-id="${escapeHtml(e.id)}" ${e.claimed ? 'disabled' : ''}>${e.claimed ? '✅ 받았어요' : `${[e.coins ? `🪙 ${Number(e.coins).toLocaleString()} 코인` : '', e.gems ? `💎 ${Number(e.gems).toLocaleString()} 보석` : '', e.bling ? `✨ ${Number(e.bling).toLocaleString()} 블링` : ''].filter(Boolean).join(' + ')} 받기`}</button>
    </div>`).join('');
  box.querySelectorAll('button[data-event-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.disabled = true;
      socket.timeout(8000).emit('claimEvent', { eventId: btn.getAttribute('data-event-id') }, (err, res) => {
        if (err || !res) { alert('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderEventCards(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        alert(res.message || (res.ok ? '완료!' : '실패했습니다.'));
      });
    });
  });
}

// ===== 🎫 짭브롤 패스 / 🏷️ 칭호 =====
// 킬 수·단계·보상 수령·칭호 보유는 전부 서버가 판단한다 (profile.pass / profile.titles). 클라이언트는 보여주고 요청만 보낸다.
function passInfo() { return currentProfile && currentProfile.pass; }
function passFmtReward(r) {
  return [r.bling ? `✨ ${r.bling.toLocaleString()}` : '', r.coins ? `🪙 ${r.coins.toLocaleString()}` : '', r.gems ? `💎 ${r.gems.toLocaleString()}` : '', r.title ? `🏷️ ${r.title}` : ''].filter(Boolean).join(' · ');
}
function passNextInfo(p) {
  const into = p.kills - p.level * p.killsPerLevel;
  return p.level >= p.maxLevel ? { into: p.killsPerLevel, pct: 100, done: true } : { into, pct: Math.round((into / p.killsPerLevel) * 100), done: false };
}
function renderPassCard() {
  const box = document.getElementById('passCard');
  if (!box) return;
  const p = passInfo();
  if (!p) { box.innerHTML = ''; return; }
  const n = passNextInfo(p);
  const claimable = p.rewards.filter((r) => r.level <= p.level && !r.claimed).length;
  box.innerHTML = `<div class="pass-card">
    <div class="pass-head"><span>🎫 ${escapeHtml(p.name)}</span><span class="pass-tag">${claimable ? `받을 보상 ${claimable}개` : `${p.level}/${p.maxLevel}단계`}</span></div>
    <p class="pass-desc">사람과 하는 모드에서 적을 처치하면 킬이 쌓여요. 킬 ${p.killsPerLevel}개마다 1단계! 20단계를 마치면 칭호 <b>앙기모찌</b>를 얻어요.<br>
    ${n.done ? '모든 단계 달성!' : `다음 단계까지 ${n.into}/${p.killsPerLevel}킬`}</p>
    <div class="pass-bar"><div style="width:${n.pct}%"></div></div>
    <div class="pass-btns"><button class="btn" id="passOpenBtn">🎫 보상 보기</button><button class="btn btn-ghost" id="titleOpenBtn">🏷️ 칭호 설정</button></div>
  </div>`;
  document.getElementById('passOpenBtn').addEventListener('click', openPassDialog);
  document.getElementById('titleOpenBtn').addEventListener('click', openTitleDialog);
}
function setPassMsg(text, ok) { const el = document.getElementById('passMsg'); el.textContent = text || ''; el.classList.toggle('ok', !!ok); }
function renderPassDialog() {
  const ov = document.getElementById('passOverlay');
  if (!ov || !ov.classList.contains('open')) return;
  const p = passInfo();
  if (!p) { ov.classList.remove('open'); return; }
  const n = passNextInfo(p);
  document.getElementById('passSub').textContent = `누적 킬 ${p.kills} · 현재 ${p.level}단계 (킬 ${p.killsPerLevel}개마다 1단계, AI전/훈련장/보스전 킬은 제외)`;
  document.getElementById('passClaimAllBtn').disabled = !p.rewards.some((r) => r.level <= p.level && !r.claimed);
  document.getElementById('passScroll').innerHTML = p.rewards.map((r) => {
    const reached = r.level <= p.level;
    const need = r.level * p.killsPerLevel;
    const pct = reached ? 100 : (r.level === p.level + 1 ? n.pct : 0);
    const btn = r.claimed ? '<button disabled>✅ 수령 완료</button>' : `<button data-pass-level="${r.level}" ${reached ? '' : 'disabled'}>${reached ? '🎁 받기' : `🔒 ${need}킬`}</button>`;
    return `<div class="mission-item${reached ? ' done' : ''}${r.claimed ? ' claimed' : ''}">
      <div class="mission-row"><span>${r.level}단계${r.title ? ' 👑' : ''}</span><span class="mission-reward">${escapeHtml(passFmtReward(r))}</span></div>
      <div class="mission-bar"><div style="width:${pct}%"></div></div>${btn}</div>`;
  }).join('');
  document.querySelectorAll('#passScroll button[data-pass-level]').forEach((b) => b.addEventListener('click', () => claimPassLevel(Number(b.getAttribute('data-pass-level')))));
}
function claimPassLevel(level) {
  return new Promise((resolve) => {
    socket.timeout(8000).emit('claimPass', { level }, (err, res) => {
      if (err || !res) { setPassMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderPassDialog(); return resolve(false); }
      if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
      setPassMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
      resolve(!!res.ok);
    });
  });
}
async function claimPassAll() {
  const p = passInfo();
  if (!p) return;
  const btn = document.getElementById('passClaimAllBtn');
  btn.disabled = true;
  const levels = p.rewards.filter((r) => r.level <= p.level && !r.claimed).map((r) => r.level);
  let got = 0;
  for (const lv of levels) { if (await claimPassLevel(lv)) got += 1; else break; }
  if (got) setPassMsg(`🎫 ${got}개 단계의 보상을 받았어요!`, true);
}
function openPassDialog() { setPassMsg(''); document.getElementById('passOverlay').classList.add('open'); renderPassDialog(); }
document.getElementById('passCloseBtn').addEventListener('click', () => document.getElementById('passOverlay').classList.remove('open'));
document.getElementById('passClaimAllBtn').addEventListener('click', claimPassAll);

function renderTitleDialog() {
  const ov = document.getElementById('titleOverlay');
  if (!ov || !ov.classList.contains('open')) return;
  const t = (currentProfile && currentProfile.titles) || { owned: [], equipped: {} };
  const unlocked = new Set((currentProfile && currentProfile.unlocked) || []);
  const chars = CHARACTERS.filter((c) => unlocked.has(c.id));
  document.getElementById('titleScroll').innerHTML = t.owned.length === 0
    ? '<div class="mission-item">아직 얻은 칭호가 없어요. 짭브롤 패스 20단계 보상을 받으면 <b>앙기모찌</b> 칭호를 얻어요!</div>'
    : chars.map((c) => `<div class="mission-item title-row"><span>${escapeHtml(c.name)}</span>
      <select data-title-char="${escapeHtml(c.id)}"><option value="">칭호 없음</option>${t.owned.map((o) => `<option value="${escapeHtml(o.id)}"${t.equipped[c.id] === o.id ? ' selected' : ''}>${escapeHtml(o.name)}</option>`).join('')}</select></div>`).join('');
  document.querySelectorAll('#titleScroll select[data-title-char]').forEach((sel) => sel.addEventListener('change', () => {
    sel.disabled = true;
    socket.timeout(8000).emit('setTitle', { characterId: sel.getAttribute('data-title-char'), titleId: sel.value || null }, (err, res) => {
      const m = document.getElementById('titleMsg');
      if (err || !res) { m.textContent = '서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'; m.classList.remove('ok'); renderTitleDialog(); return; }
      if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
      m.textContent = res.message || ''; m.classList.toggle('ok', !!res.ok);
      renderTitleDialog();
    });
  }));
}
function openTitleDialog() { document.getElementById('titleMsg').textContent = ''; document.getElementById('titleOverlay').classList.add('open'); renderTitleDialog(); }
document.getElementById('titleCloseBtn').addEventListener('click', () => document.getElementById('titleOverlay').classList.remove('open'));

// ===== 일일 미션 =====
// 진행도/달성/수령 여부는 전부 서버가 판단하고, 클라이언트는 profile.missions를 그대로 보여주기만 한다
function updateMissionUI() {
  const missions = (currentProfile && currentProfile.missions) || [];
  const repeats = (currentProfile && currentProfile.repeatMissions) || [];
  const claimable = missions.some((m) => m.progress >= m.goal && !m.claimed) || repeats.some((m) => m.progress >= m.goal);
  const openBtn = document.getElementById('openMissionBtn');
  if (openBtn) openBtn.classList.toggle('has-claim', claimable); // 받을 보상이 있으면 버튼 모서리에 빨간 점

  const listEl = document.getElementById('missionList');
  if (!listEl) return;
  listEl.innerHTML = missions.map((m) => {
    const done = m.progress >= m.goal;
    const pct = Math.round((Math.min(m.progress, m.goal) / m.goal) * 100);
    const btn = m.claimed
      ? '<button disabled>✅ 수령 완료</button>'
      : `<button data-mission-id="${escapeHtml(m.id)}" ${done ? '' : 'disabled'}>${done ? '🪙 보상 받기' : '진행 중'}</button>`;
    return `<div class="mission-item${done ? ' done' : ''}${m.claimed ? ' claimed' : ''}">
      <div class="mission-row"><span>${escapeHtml(m.name)}</span><span class="mission-reward">🪙 ${m.reward.toLocaleString()}</span></div>
      <div class="mission-bar"><div style="width:${pct}%"></div></div>
      <div class="mission-foot"><span>${m.progress} / ${m.goal}</span>${btn}</div>
    </div>`;
  }).join('');

  listEl.querySelectorAll('button[data-mission-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.disabled = true;
      socket.timeout(8000).emit('claimMission', { missionId: btn.getAttribute('data-mission-id') }, (err, res) => {
        if (err || !res) { setMissionMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); updateMissionUI(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setMissionMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
      });
    });
  });

  // 무한 미션: 달성하면 '보상 받기' → 코인을 받고 곧바로 새 미션으로 바뀐다 (서버가 새 목표를 정해서 내려줌)
  const repeatEl = document.getElementById('repeatMissionList');
  if (repeatEl) {
    repeatEl.innerHTML = repeats.map((m) => {
      const done = m.progress >= m.goal;
      const pct = Math.round((Math.min(m.progress, m.goal) / m.goal) * 100);
      const btn = `<button data-repeat-id="${escapeHtml(m.id)}" ${done ? '' : 'disabled'}>${done ? '🪙 보상 받기' : '진행 중'}</button>`;
      return `<div class="mission-item${done ? ' done' : ''}">
        <div class="mission-row"><span>${escapeHtml(m.name)}</span><span class="mission-reward">🪙 ${m.reward.toLocaleString()}</span></div>
        <div class="mission-bar"><div style="width:${pct}%"></div></div>
        <div class="mission-foot"><span>${m.progress} / ${m.goal} · 누적 ${m.cleared.toLocaleString()}회 클리어</span>${btn}</div>
      </div>`;
    }).join('');
    repeatEl.querySelectorAll('button[data-repeat-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        btn.disabled = true;
        socket.timeout(8000).emit('claimRepeatMission', { missionId: btn.getAttribute('data-repeat-id') }, (err, res) => {
          if (err || !res) { setMissionMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); updateMissionUI(); return; }
          if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
          setMissionMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
        });
      });
    });
  }
}
function setMissionMsg(text, ok) {
  const el = document.getElementById('missionMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function openMissionDialog() {
  setMissionMsg('');
  updateProfileUI();
  document.getElementById('missionOverlay').classList.add('open');
}
function closeMissionDialog() { document.getElementById('missionOverlay').classList.remove('open'); }
document.getElementById('openMissionBtn').addEventListener('click', openMissionDialog);
document.getElementById('missionCloseBtn').addEventListener('click', closeMissionDialog);

// ===== 기어 상점 =====
// 상점 칸/가격/보유/장착 가능 여부는 전부 서버가 판단하고, 클라이언트는 profile 의 gearShop / gears 를 보여주고 요청만 보낸다
function gearInfoOf(id) { return ((currentProfile && currentProfile.gearCatalog) || []).find((g) => g.id === id) || null; }
const GEAR_ICONS = { lifesteal: '🧛', long_shot: '🎯', comeback_power: '🔥', heal_boost: '💚', fast_ult: '⚡', fast_projectile: '🚀', quick_reload: '🔄', regen_shield: '🛡️', quick_gadget: '🧰', desperate_dash: '👟', overwhelming: '⚔️', sacrifice: '🩸', bandage: '🩹', full_hp_guard: '🏰', assassin: '🥷', big_mag: '🎒' };
function gearIconOf(id) { return GEAR_ICONS[id] || '⚙️'; }
let gearTab = 'shop'; // 'shop' | 'owned'
function gearRarityOf(id) { return ((currentProfile && currentProfile.gearRarities) || []).find((r) => r.id === id) || { name: '', color: '#888', price: 0 }; }
function setGearMsg(text, ok) {
  const el = document.getElementById('gearMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function renderGearShop() {
  const p = currentProfile;
  if (!p) return;
  const max = p.gearMax || 3;
  document.getElementById('gearMaxText').textContent = String(max);
  document.getElementById('gearCoins').innerHTML = `<span class="gear-chip coin">🪙 ${(p.coins || 0).toLocaleString()}</span><span class="gear-chip gem">💎 ${(p.gems || 0).toLocaleString()}</span>`;
  document.getElementById('gearTabShop').style.display = gearTab === 'shop' ? '' : 'none';
  document.getElementById('gearTabOwned').style.display = gearTab === 'owned' ? '' : 'none';
  document.querySelectorAll('.gear-tab').forEach((b) => b.classList.toggle('active', b.getAttribute('data-gear-tab') === gearTab));
  // 등급별 등장 확률 (카탈로그에 기어가 있는 등급끼리만 비교)
  const catRarities = (p.gearRarities || []).filter((r) => (p.gearCatalog || []).some((g) => g.rarity === r.id));
  const wSum = catRarities.reduce((a, r) => a + (r.weight || 0), 0) || 1;
  document.getElementById('gearOdds').innerHTML = catRarities.map((r) => `<span style="--gear-color:${escapeHtml(r.color)}"><i></i>${escapeHtml(r.name)} ${Math.round(((r.weight || 0) / wSum) * 100)}%</span>`).join('');
  const resetCost = p.gemResetCost || 5;
  const resetBtn = document.getElementById('gearResetBtn');
  resetBtn.textContent = `🔄 상점 리셋 💎${resetCost}`;
  resetBtn.disabled = (p.gems || 0) < resetCost;
  resetBtn.title = resetBtn.disabled ? '보석이 부족해요' : '';

  const offersEl = document.getElementById('gearOffers');
  const shop = p.gearShop || [];
  offersEl.innerHTML = shop.length ? shop.map((o) => {
    const g = gearInfoOf(o.gearId);
    if (!g) return '';
    const r = gearRarityOf(g.rarity);
    const can = (p.coins || 0) >= o.price;
    return `<div class="gear-card r-${escapeHtml(g.rarity)}" style="--gear-color:${escapeHtml(r.color)}">
      <span class="gear-ribbon">${escapeHtml(r.name)}</span>
      <div class="gear-icon">${gearIconOf(g.id)}</div>
      <div class="gear-name">${escapeHtml(g.name)}</div>
      <div class="gear-desc">${escapeHtml(g.desc)}</div>
      <button class="btn btn-sm gear-buy${can ? '' : ' cant'}" data-gear-buy="${o.slot}" ${can ? '' : 'disabled'}>🪙 ${o.price.toLocaleString()}${can ? '' : ' (코인 부족)'}</button>
    </div>`;
  }).join('') : '<div class="gear-empty">상점을 불러오는 중...</div>';

  const ownedEl = document.getElementById('gearOwned');
  const gears = p.gears || [];
  const myChars = CHARACTERS.filter((c) => (p.unlocked || []).includes(c.id));
  const sellRatio = p.gearSellRatio != null ? p.gearSellRatio : 0.5;
  const lvOf = (id) => (p.levels && p.levels[id]) || 1; // 캐릭터의 현재 레벨
  const maxLv = p.maxLevel || 0;
  const lvText = (id) => `Lv.${lvOf(id)}${maxLv && lvOf(id) >= maxLv ? ' MAX' : ''}`;
  const rarityOrder = (currentProfile.gearRarities || []).map((r) => r.id);
  const gearRow = (g) => {
    const info = gearInfoOf(g.gearId);
    if (!info) return '';
    const r = gearRarityOf(info.rarity);
    const sellPrice = Math.floor((r.price || 0) * sellRatio);
    const opts = myChars.map((c) => {
      const n = gears.filter((x) => x.charId === c.id).length; // 이 캐릭터에 지금 장착된 기어 수 (이 기어 포함)
      const dup = gears.some((x) => x.charId === c.id && x.uid !== g.uid && x.gearId === g.gearId); // 같은 기어가 이미 장착됨
      const blocked = (info.excludeChars || []).includes(c.id); // 이 기어를 달 수 없는 캐릭터 (큰 탄창 + 탄창 3개 고정인 시스템)
      const full = (n >= max && g.charId !== c.id) || dup || blocked;
      return `<option value="${escapeHtml(c.id)}" ${g.charId === c.id ? 'selected' : ''} ${full ? 'disabled' : ''}>${escapeHtml(c.name)} ${lvText(c.id)} (${n}/${max})${blocked ? ' - 장착 불가' : ''}</option>`;
    }).join('');
    return `<div class="gear-owned-row" style="--gear-color:${escapeHtml(r.color)}">
      <div class="gear-icon sm">${gearIconOf(info.id)}</div>
      <div class="gear-info"><div class="gear-name">${escapeHtml(info.name)}<span class="gear-rarity">${escapeHtml(r.name)}</span></div><div class="gear-desc">${escapeHtml(info.desc)}</div></div>
      <div class="gear-actions">
        ${g.charId
          ? `<span class="gear-locked" title="한 번 장착한 기어는 바꿀 수 없어요">🔒 ${escapeHtml((CHARACTERS.find((c) => c.id === g.charId) || {}).name || '')} 고정</span>`
          : `<select data-gear-uid="${escapeHtml(g.uid)}"><option value="">캐릭터 선택</option>${opts}</select>`}
        <button class="gear-sell" data-gear-sell="${escapeHtml(g.uid)}">판매 🪙${sellPrice.toLocaleString()}</button>
      </div>
    </div>`;
  };
  // 보기 좋게 정렬: 미장착 묶음 → 캐릭터 순서대로 묶음. 묶음 안에서는 높은 등급 → 이름 순
  const sortGears = (list) => list.slice().sort((a, b) => {
    const ia = gearInfoOf(a.gearId), ib = gearInfoOf(b.gearId);
    const ra = ia ? rarityOrder.indexOf(ia.rarity) : 99, rb = ib ? rarityOrder.indexOf(ib.rarity) : 99;
    return (rb - ra) || String(ia ? ia.name : '').localeCompare(String(ib ? ib.name : ''), 'ko');
  });
  const knownIds = new Set(CHARACTERS.map((c) => c.id));
  const groupChars = CHARACTERS.filter((c) => (p.unlocked || []).includes(c.id) || gears.some((g) => g.charId === c.id));
  // right: 묶음 제목 오른쪽 표시 (캐릭터는 장착 칸 표시, 미장착은 개수)
  const groupHtml = (title, right, list, emptyText, cls = '') => `<div class="gear-group ${cls}"><div class="gear-group-title">${title}${right}</div><div class="gear-group-body">${list.length ? sortGears(list).map(gearRow).join('') : `<div class="gear-group-empty">${emptyText}</div>`}</div></div>`;
  if (!gears.length) {
    ownedEl.innerHTML = '<div class="gear-empty">아직 가진 기어가 없어요. 상점에서 구매해 보세요!</div>';
  } else {
    const unequipped = gears.filter((g) => !g.charId || !knownIds.has(g.charId) || !groupChars.some((c) => c.id === g.charId));
    let html = groupHtml('📦 미장착', `<span class="gear-group-count">${unequipped.length}개</span>`, unequipped, '미장착 기어가 없어요', 'unequipped');
    for (const c of groupChars) {
      const list = gears.filter((g) => g.charId === c.id);
      const pips = `<span class="gear-pips" title="장착 ${list.length}/${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < list.length ? 'on' : ''}"></i>`).join('')}</span>`;
      html += groupHtml(`${escapeHtml(c.name)}<span class="lv">${lvText(c.id)}</span>`, pips, list, '장착한 기어가 없어요');
    }
    ownedEl.innerHTML = html;
  }
  const badge = document.getElementById('gearOwnedBadge');
  const unequippedCount = gears.filter((g) => !g.charId).length; // 아직 장착하지 않은 기어 수를 탭에 표시
  badge.textContent = String(unequippedCount);
  badge.style.display = unequippedCount ? '' : 'none';

  offersEl.querySelectorAll('button[data-gear-buy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slot = Number(btn.getAttribute('data-gear-buy'));
      const o = (currentProfile.gearShop || []).find((x) => x.slot === slot);
      const g = o && gearInfoOf(o.gearId);
      if (!o || !g) return;
      if (!confirm(`${gearRarityOf(g.rarity).name} 기어 '${g.name}'을(를) 🪙 ${o.price.toLocaleString()} 코인으로 구매할까요?\n${g.desc}\n(구매하면 이 칸은 다른 기어로 바뀌어요)`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('buyGear', { slot }, (err, res) => {
        if (err || !res) { setGearMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderGearShop(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setGearMsg(res.message || (res.ok ? '구매 완료!' : '기어 구매에 실패했습니다.'), !!res.ok);
        renderGearShop();
      });
    });
  });
  ownedEl.querySelectorAll('button[data-gear-sell]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = btn.getAttribute('data-gear-sell');
      const g = (currentProfile.gears || []).find((x) => x.uid === uid);
      const info = g && gearInfoOf(g.gearId);
      if (!info) return;
      const refund = Math.floor((gearRarityOf(info.rarity).price || 0) * (currentProfile.gearSellRatio != null ? currentProfile.gearSellRatio : 0.5));
      if (!confirm(`${gearRarityOf(info.rarity).name} 기어 '${info.name}'을(를) 판매할까요?\n🪙 ${refund.toLocaleString()} 코인을 돌려받아요 (구매 가격의 ${Math.round((currentProfile.gearSellRatio != null ? currentProfile.gearSellRatio : 0.5) * 100)}%).`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('sellGear', { uid }, (err, res) => {
        if (err || !res) { setGearMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderGearShop(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setGearMsg(res.message || (res.ok ? '판매 완료!' : '기어 판매에 실패했습니다.'), !!res.ok);
        renderGearShop();
      });
    });
  });
  ownedEl.querySelectorAll('select[data-gear-uid]').forEach((sel) => {
    sel.addEventListener('change', () => {
      if (sel.value) {
        const cname = (CHARACTERS.find((c) => c.id === sel.value) || {}).name || '이 캐릭터';
        if (!confirm(`이 기어를 '${cname}'에 장착할까요?\n한 번 장착하면 다른 캐릭터로 옮기거나 해제할 수 없어요! (판매는 가능해요)`)) { renderGearShop(); return; }
      }
      sel.disabled = true;
      socket.timeout(8000).emit('equipGear', { uid: sel.getAttribute('data-gear-uid'), characterId: sel.value || null }, (err, res) => {
        if (err || !res) { setGearMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderGearShop(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setGearMsg(res.ok ? '' : (res.message || '기어 장착에 실패했습니다.'), false);
        renderGearShop();
      });
    });
  });
}
// ===== 버피 상점 =====
function renderBuffyShop() {
  const p = currentProfile || {};
  const price = p.buffyPrice || 2000;
  const owned = new Set(p.buffies || []);
  const cat = p.buffyCatalog || [];
  document.getElementById('buffyBling').textContent = `✨ 내 블링: ${(p.bling || 0).toLocaleString()}`;
  const btn = document.getElementById('buffyDrawBtn');
  const allOwned = cat.length > 0 && cat.every((b) => owned.has(b.id));
  btn.textContent = allOwned ? '🎉 모든 버피를 모았어요!' : `✨ 버피 뽑기 (✨ ${price.toLocaleString()})`;
  btn.disabled = allOwned;
  const byChar = {};
  cat.forEach((b) => { (byChar[b.charId] = byChar[b.charId] || { name: b.charName, items: [] }).items.push(b); });
  document.getElementById('buffyList').innerHTML = Object.keys(byChar).map((cid) => {
    const g = byChar[cid];
    return `<div class="buffy-char"><h4>${escapeHtml(g.name)}</h4>` + g.items.map((b) => `<div class="buffy-row ${owned.has(b.id) ? 'owned' : ''}"><b>${owned.has(b.id) ? '✅' : '🔒'} ${escapeHtml(b.name)}</b><span>${escapeHtml(b.desc)}</span></div>`).join('') + '</div>';
  }).join('');
}
function openBuffyShop() {
  document.getElementById('buffyMsg').textContent = '';
  document.getElementById('buffyResult').textContent = '';
  document.getElementById('buffyOverlay').classList.add('open');
  renderBuffyShop();
}
function closeBuffyShop() { document.getElementById('buffyOverlay').classList.remove('open'); }
document.getElementById('openBuffyBtn').addEventListener('click', openBuffyShop);
document.getElementById('buffyCloseBtn').addEventListener('click', closeBuffyShop);
document.getElementById('buffyDrawBtn').addEventListener('click', () => {
  const price = (currentProfile && currentProfile.buffyPrice) || 2000;
  if (!confirm(`✨ 블링 ${price.toLocaleString()}개를 내고 버피를 뽑을까요?`)) return;
  const btn = document.getElementById('buffyDrawBtn');
  btn.disabled = true;
  socket.timeout(8000).emit('drawBuffy', {}, (err, res) => {
    btn.disabled = false;
    if (err || !res) { document.getElementById('buffyMsg').textContent = '서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'; renderBuffyShop(); return; }
    if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
    document.getElementById('buffyMsg').textContent = res.ok ? '' : (res.message || '버피를 뽑지 못했습니다.');
    document.getElementById('buffyResult').textContent = res.ok ? `🎉 ${res.message}` : '';
    renderBuffyShop();
  });
});

function openGearShop() {
  gearTab = 'shop';
  setGearMsg('');
  document.getElementById('gearShopOverlay').classList.add('open');
  renderGearShop();
  // 상점 칸이 아직 없으면 서버가 만들어 줌 (이미 있으면 그대로)
  socket.timeout(8000).emit('gearShopInit', {}, (err, res) => {
    if (err || !res || !res.ok) { setGearMsg((res && res.message) || '서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); return; }
    currentProfile = res.profile;
    updateProfileUI();
    renderGearShop();
  });
}
function closeGearShop() { document.getElementById('gearShopOverlay').classList.remove('open'); }
document.querySelectorAll('.gear-tab').forEach((b) => b.addEventListener('click', () => { gearTab = b.getAttribute('data-gear-tab'); renderGearShop(); }));
document.getElementById('openGearShopBtn').addEventListener('click', openGearShop);
document.getElementById('gearResetBtn').addEventListener('click', () => {
  const cost = (currentProfile && currentProfile.gemResetCost) || 5;
  if (!confirm(`💎 보석 ${cost}개를 써서 기어 상점의 4칸을 모두 새로 뽑을까요?`)) return;
  const btn = document.getElementById('gearResetBtn');
  btn.disabled = true;
  socket.timeout(8000).emit('resetGearShop', {}, (err, res) => {
    if (err || !res) { setGearMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderGearShop(); return; }
    if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
    setGearMsg(res.message || (res.ok ? '상점을 새로 고쳤어요!' : '상점 리셋에 실패했습니다.'), !!res.ok);
    renderGearShop();
  });
});
document.getElementById('gearShopCloseBtn').addEventListener('click', closeGearShop);

// ===== 트로피 로드 =====
// 트로피 총합/달성/수령 여부는 전부 서버가 판단하고, 클라이언트는 profile.trophyRoad 를 그대로 보여주기만 한다
function updateTrophyRoadUI() {
  const road = (currentProfile && currentProfile.trophyRoad) || { total: 0, rewards: [] };
  const claimable = road.rewards.some((r) => !r.claimed && road.total >= r.trophies);
  const openBtn = document.getElementById('openTrophyRoadBtn');
  if (openBtn) openBtn.classList.toggle('has-claim', claimable); // 받을 보상이 있으면 버튼 모서리에 빨간 점

  const sumEl = document.getElementById('trophyRoadSummary');
  const listEl = document.getElementById('trophyRoadList');
  if (!sumEl || !listEl) return;
  const next = road.rewards.find((r) => road.total < r.trophies);
  sumEl.innerHTML = `내 트로피 총합 <b>🏆 ${road.total.toLocaleString()}</b>`
    + (next ? `<br>다음 목표까지 🏆 ${(next.trophies - road.total).toLocaleString()} 남았어요` : '<br>모든 목표를 달성했어요! 🎉');
  const prevScroll = listEl.scrollTop; // 보상을 받아서 목록을 다시 그려도 스크롤 위치를 유지
  listEl.innerHTML = road.rewards.map((r) => {
    const reached = road.total >= r.trophies;
    const pct = Math.round((Math.min(road.total, r.trophies) / r.trophies) * 100);
    const btn = r.claimed
      ? '<button disabled>✅ 수령 완료</button>'
      : `<button data-trophy-reward="${escapeHtml(r.id)}" ${reached ? '' : 'disabled'}>${reached ? '🪙 보상 받기' : '🔒 잠김'}</button>`;
    return `<div class="mission-item${reached ? ' done' : ''}${r.claimed ? ' claimed' : ''}">
      <div class="mission-row"><span>🏆 ${r.trophies.toLocaleString()}</span><span class="mission-reward">🪙 ${r.coins.toLocaleString()}</span></div>
      <div class="mission-bar"><div style="width:${pct}%"></div></div>
      <div class="mission-foot"><span>${Math.min(road.total, r.trophies).toLocaleString()} / ${r.trophies.toLocaleString()}</span>${btn}</div>
    </div>`;
  }).join('');
  listEl.scrollTop = prevScroll;

  listEl.querySelectorAll('button[data-trophy-reward]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.disabled = true;
      socket.timeout(8000).emit('claimTrophyReward', { rewardId: btn.getAttribute('data-trophy-reward') }, (err, res) => {
        if (err || !res) { setTrophyRoadMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); updateTrophyRoadUI(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setTrophyRoadMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
      });
    });
  });
}
function setTrophyRoadMsg(text, ok) {
  const el = document.getElementById('trophyRoadMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function openTrophyRoadDialog() {
  setTrophyRoadMsg('');
  updateProfileUI();
  document.getElementById('trophyRoadOverlay').classList.add('open');
  // 보상이 많아졌으니, 열 때 지금 받을 수 있는 보상(없으면 다음 목표) 위치로 스크롤
  const listEl = document.getElementById('trophyRoadList');
  const road = (currentProfile && currentProfile.trophyRoad) || { total: 0, rewards: [] };
  let idx = road.rewards.findIndex((r) => !r.claimed && road.total >= r.trophies);
  if (idx < 0) idx = road.rewards.findIndex((r) => road.total < r.trophies);
  if (idx < 0) idx = road.rewards.length - 1;
  const item = listEl.children[idx];
  if (item) listEl.scrollTop = Math.max(0, item.offsetTop - listEl.offsetTop - 4);
}
function closeTrophyRoadDialog() { document.getElementById('trophyRoadOverlay').classList.remove('open'); }

// ===== 💎 스킨 상점 =====
// 가격/보유/잠금해제 판단은 전부 서버가 하고, 클라이언트는 profile.skinCatalog(gemPrice 가 있는 스킨)를 그대로 보여주기만 한다
let gemSkinPreviewTimer = null;
function renderGemSkinShop() {
  const listEl = document.getElementById('gemSkinList');
  if (!listEl) return;
  const exBox = document.getElementById('gemExchangeBox');
  const ex = (currentProfile && currentProfile.gemExchange) || null;
  if (exBox && ex) {
    const canEx = !!currentProfile && currentProfile.coins >= ex.coins;
    exBox.innerHTML = `<div class="gem-ex-title">코인으로 보석 사기</div><button id="gemExchangeBtn" ${canEx ? '' : 'disabled'}>🪙 ${ex.coins.toLocaleString()} → 💎 ${ex.gems.toLocaleString()} 교환${canEx ? '' : ' (코인 부족)'}</button>`;
    document.getElementById('gemExchangeBtn').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      if (!confirm(`🪙 ${ex.coins.toLocaleString()} 코인을 💎 ${ex.gems.toLocaleString()} 보석으로 교환할까요?`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('exchangeGems', {}, (err, res) => {
        if (err || !res) { setGemSkinMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderGemSkinShop(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setGemSkinMsg(res.message || (res.ok ? '교환 완료!' : '교환에 실패했습니다.'), res.ok);
        renderGemSkinShop();
      });
    });
  }
  const catalog = ((currentProfile && currentProfile.skinCatalog) || []).filter((k) => k.gemPrice);
  const ownedSkins = (currentProfile && currentProfile.skins) || [];
  const unlocked = (currentProfile && currentProfile.unlocked) || [];
  const gems = (currentProfile && currentProfile.gems) || 0;
  if (!catalog.length) { listEl.innerHTML = '<div class="rank-empty">준비 중이에요!</div>'; return; }
  listEl.innerHTML = catalog.map((k) => {
    const ch = CHARACTERS.find((c) => c.id === k.characterId);
    const have = ownedSkins.includes(k.id);
    const hasChar = unlocked.includes(k.characterId);
    const btn = have ? '<button disabled>✅ 보유 중 — 캐릭터 선택 화면에서 장착하세요</button>'
      : !hasChar ? `<button disabled>🔒 먼저 ${escapeHtml(ch ? ch.name : '캐릭터')}를 잠금해제하세요</button>`
      : `<button data-gemskin-buy="${escapeHtml(k.id)}" ${gems >= k.gemPrice ? '' : 'disabled'}>💎 ${k.gemPrice.toLocaleString()} 구매${gems >= k.gemPrice ? '' : ' (보석 부족)'}</button>`;
    const ultra = k.tier === 'ultra';
    return `<div class="gemskin-card${ultra ? ' ultra' : ''}">
      ${ultra ? '<div class="gemskin-ultra-badge">✨ 울트라 전설 ✨</div>' : ''}
      <canvas width="320" height="320" data-gemskin-preview="${escapeHtml(k.id)}"></canvas>
      <div class="gemskin-name">${escapeHtml(k.name)}</div>
      <div class="gemskin-char">${escapeHtml(ch ? ch.name : '')} 전용 스킨</div>
      <div class="gemskin-desc">${escapeHtml(k.desc)}</div>
      ${btn}
    </div>`;
  }).join('');
  listEl.querySelectorAll('button[data-gemskin-buy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-gemskin-buy');
      const k = catalog.find((x) => x.id === id);
      if (!k) return;
      if (!confirm(`${k.name} 스킨을 💎 ${k.gemPrice.toLocaleString()} 보석으로 구매할까요?`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('buyGemSkin', { skinId: id }, (err, res) => {
        if (err || !res) { setGemSkinMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderGemSkinShop(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setGemSkinMsg(res.message || (res.ok ? '구매 완료!' : '구매에 실패했습니다.'), res.ok);
        renderGemSkinShop();
      });
    });
  });
}
function animateGemSkinPreviews() {
  document.querySelectorAll('#gemSkinList canvas[data-gemskin-preview]').forEach((cv) => {
    const pid = cv.getAttribute('data-gemskin-preview');
    if (pid === 'minam_legend') drawLegendPreview(cv);
    else if (pid === 'jigi_storm') drawStormPreview(cv);
    else if (pid === 'system_jiujitsu') drawJiujitsuPreview(cv);
    else if (pid === 'system_comedown') drawComedownPreview(cv);
    else if (pid === 'minmulgogi_devil') drawDevilPreview(cv);
    else if (pid === 'jjapsae_police') drawPolicePreview(cv);
  });
}
function setGemSkinMsg(text, ok) {
  const el = document.getElementById('gemSkinMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function openGemSkinDialog() {
  setGemSkinMsg('');
  updateProfileUI();
  renderGemSkinShop();
  document.getElementById('gemSkinOverlay').classList.add('open');
  animateGemSkinPreviews();
  clearInterval(gemSkinPreviewTimer);
  gemSkinPreviewTimer = setInterval(animateGemSkinPreviews, 60);
}
function closeGemSkinDialog() {
  document.getElementById('gemSkinOverlay').classList.remove('open');
  clearInterval(gemSkinPreviewTimer);
  gemSkinPreviewTimer = null;
}
document.getElementById('openGemSkinBtn').addEventListener('click', openGemSkinDialog);
document.getElementById('gemSkinCloseBtn').addEventListener('click', closeGemSkinDialog);

// ===== 🏅 경쟁전 로드 =====
// 점수/달성/수령 여부는 전부 서버가 판단하고, 클라이언트는 profile.rankedRoad 를 그대로 보여주기만 한다
function updateRankedRoadUI() {
  const road = (currentProfile && currentProfile.rankedRoad) || { score: 0, rewards: [] };
  const claimable = road.rewards.some((r) => !r.claimed && road.score >= r.score);
  const openBtn = document.getElementById('openRankedRoadBtn');
  if (openBtn) openBtn.classList.toggle('has-claim', claimable);
  const sumEl = document.getElementById('rankedRoadSummary');
  const listEl = document.getElementById('rankedRoadList');
  const allBtn = document.getElementById('rankedRoadAllBtn');
  if (!sumEl || !listEl) return;
  const next = road.rewards.find((r) => road.score < r.score);
  sumEl.innerHTML = `내 경쟁전 점수 <b>🏅 ${road.score.toLocaleString()}</b>`
    + (next ? `<br>다음 목표까지 ${(next.score - road.score).toLocaleString()}점 남았어요` : '<br>모든 목표를 달성했어요! 🎉');
  allBtn.disabled = !claimable;
  const prevScroll = listEl.scrollTop;
  listEl.innerHTML = road.rewards.map((r) => {
    const reached = road.score >= r.score;
    const pct = Math.round((Math.min(road.score, r.score) / r.score) * 100);
    const rewardText = `🪙 ${r.coins.toLocaleString()}${r.gems ? ` · 💎 ${r.gems.toLocaleString()}` : ''}`;
    const btn = r.claimed
      ? '<button disabled>✅ 수령 완료</button>'
      : `<button data-ranked-reward="${escapeHtml(r.id)}" ${reached ? '' : 'disabled'}>${reached ? '🎁 보상 받기' : '🔒 잠김'}</button>`;
    return `<div class="mission-item${reached ? ' done' : ''}${r.claimed ? ' claimed' : ''}">
      <div class="mission-row"><span>🏅 ${r.score.toLocaleString()}점</span><span class="mission-reward">${rewardText}</span></div>
      <div class="mission-bar"><div style="width:${pct}%"></div></div>
      <div class="mission-foot"><span>${Math.min(road.score, r.score).toLocaleString()} / ${r.score.toLocaleString()}</span>${btn}</div>
    </div>`;
  }).join('');
  listEl.scrollTop = prevScroll;
  listEl.querySelectorAll('button[data-ranked-reward]').forEach((btn) => {
    btn.addEventListener('click', () => claimRankedRoad(btn.getAttribute('data-ranked-reward'), btn));
  });
}
function claimRankedRoad(rewardId, btn) {
  if (btn) btn.disabled = true;
  socket.timeout(8000).emit('claimRankedRoad', rewardId ? { rewardId } : {}, (err, res) => {
    if (err || !res) { setRankedRoadMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); updateRankedRoadUI(); return; }
    if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
    setRankedRoadMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
  });
}
function setRankedRoadMsg(text, ok) {
  const el = document.getElementById('rankedRoadMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function openRankedRoadDialog() {
  setRankedRoadMsg('');
  updateProfileUI();
  document.getElementById('rankedRoadOverlay').classList.add('open');
  const listEl = document.getElementById('rankedRoadList');
  const road = (currentProfile && currentProfile.rankedRoad) || { score: 0, rewards: [] };
  let idx = road.rewards.findIndex((r) => !r.claimed && road.score >= r.score);
  if (idx < 0) idx = road.rewards.findIndex((r) => road.score < r.score);
  if (idx < 0) idx = road.rewards.length - 1;
  const item = listEl.children[idx];
  if (item) listEl.scrollTop = Math.max(0, item.offsetTop - listEl.offsetTop - 4);
}
function closeRankedRoadDialog() { document.getElementById('rankedRoadOverlay').classList.remove('open'); }
document.getElementById('openRankedRoadBtn').addEventListener('click', openRankedRoadDialog);
document.getElementById('rankedRoadCloseBtn').addEventListener('click', closeRankedRoadDialog);
document.getElementById('rankedRoadAllBtn').addEventListener('click', () => claimRankedRoad(null, document.getElementById('rankedRoadAllBtn')));

// ===== 트로피 로드+ (캐릭터별 티어 보상) =====
// 캐릭터별 트로피/달성/수령 여부는 전부 서버가 판단하고, 클라이언트는 profile.trophyRoadPlus 를 그대로 보여주기만 한다
let trophyPlusSel = null; // 지금 보고 있는 캐릭터 id
function trophyPlusRewardText(t) { return `${t.coins ? `🪙 ${t.coins.toLocaleString()}` : ''}${t.coins && t.gems ? ' · ' : ''}${t.gems ? `💎 ${t.gems.toLocaleString()}` : ''}`; }
function setTrophyPlusMsg(text, ok) {
  const el = document.getElementById('trophyPlusMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function updateTrophyPlusUI() {
  const road = (currentProfile && currentProfile.trophyRoadPlus) || { tiers: [], chars: [] };
  const claimableAny = road.chars.some((c) => road.tiers.some((t) => c.trophies >= t.trophies && !c.claimed.includes(t.id)));
  const openBtn = document.getElementById('openTrophyPlusBtn');
  if (openBtn) openBtn.classList.toggle('has-claim', claimableAny); // 받을 보상이 있으면 버튼 모서리에 빨간 점

  const selEl = document.getElementById('trophyPlusChar');
  const sumEl = document.getElementById('trophyPlusSummary');
  const listEl = document.getElementById('trophyPlusList');
  const allBtn = document.getElementById('trophyPlusAllBtn');
  if (!selEl || !sumEl || !listEl) return;
  if (!road.chars.length) { selEl.innerHTML = ''; sumEl.textContent = ''; listEl.innerHTML = ''; allBtn.style.display = 'none'; return; }
  if (!road.chars.some((c) => c.id === trophyPlusSel)) trophyPlusSel = road.chars[0].id;
  const nameOf = (id) => { const c = CHARACTERS.find((x) => x.id === id); return c ? c.name : id; };
  const canClaim = (c) => road.tiers.filter((t) => c.trophies >= t.trophies && !c.claimed.includes(t.id)).length;
  selEl.innerHTML = road.chars.map((c) => { const n = canClaim(c); return `<option value="${escapeHtml(c.id)}" ${c.id === trophyPlusSel ? 'selected' : ''}>${escapeHtml(nameOf(c.id))} · 🏆 ${c.trophies.toLocaleString()}${n ? ` · 🎁 ${n}` : ''}</option>`; }).join('');

  const cur = road.chars.find((c) => c.id === trophyPlusSel);
  const rk = rankInfo(cur.trophies);
  const next = road.tiers.find((t) => cur.trophies < t.trophies);
  sumEl.innerHTML = `${escapeHtml(nameOf(cur.id))} 트로피 <b>🏆 ${cur.trophies.toLocaleString()}</b> · ${rk.cur.icon || ''} ${escapeHtml(rk.cur.name || '')}`
    + (next ? `<br>다음 티어 ${next.icon} ${escapeHtml(next.name)}까지 🏆 ${(next.trophies - cur.trophies).toLocaleString()} 남았어요` : '<br>모든 티어 보상을 달성했어요! 🎉');
  const myClaimable = canClaim(cur);
  allBtn.style.display = '';
  allBtn.disabled = !myClaimable;
  allBtn.textContent = myClaimable ? `🎁 ${nameOf(cur.id)} 보상 모두 받기 (${myClaimable})` : '받을 수 있는 보상이 없어요';

  const prevScroll = listEl.scrollTop;
  listEl.innerHTML = road.tiers.map((t) => {
    const reached = cur.trophies >= t.trophies;
    const claimed = cur.claimed.includes(t.id);
    const pct = Math.round((Math.min(cur.trophies, t.trophies) / t.trophies) * 100);
    const btn = claimed
      ? '<button disabled>✅ 수령 완료</button>'
      : `<button data-tplus-tier="${escapeHtml(t.id)}" ${reached ? '' : 'disabled'}>${reached ? '🎁 보상 받기' : '🔒 잠김'}</button>`;
    return `<div class="mission-item${reached ? ' done' : ''}${claimed ? ' claimed' : ''}">
      <div class="mission-row"><span>${t.icon} ${escapeHtml(t.name)} · 🏆 ${t.trophies.toLocaleString()}</span><span class="mission-reward">${trophyPlusRewardText(t)}</span></div>
      <div class="mission-bar"><div style="width:${pct}%"></div></div>
      <div class="mission-foot"><span>${Math.min(cur.trophies, t.trophies).toLocaleString()} / ${t.trophies.toLocaleString()}</span>${btn}</div>
    </div>`;
  }).join('');
  listEl.scrollTop = prevScroll;

  listEl.querySelectorAll('button[data-tplus-tier]').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.disabled = true;
      socket.timeout(8000).emit('claimTrophyPlus', { characterId: trophyPlusSel, tierId: btn.getAttribute('data-tplus-tier') }, (err, res) => {
        if (err || !res) { setTrophyPlusMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); updateTrophyPlusUI(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        setTrophyPlusMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
      });
    });
  });
}
document.getElementById('trophyPlusChar').addEventListener('change', (e) => { trophyPlusSel = e.target.value; document.getElementById('trophyPlusList').scrollTop = 0; updateTrophyPlusUI(); scrollTrophyPlusToNext(); });
document.getElementById('trophyPlusAllBtn').addEventListener('click', () => {
  const btn = document.getElementById('trophyPlusAllBtn');
  btn.disabled = true;
  socket.timeout(8000).emit('claimTrophyPlusAll', { characterId: trophyPlusSel }, (err, res) => {
    if (err || !res) { setTrophyPlusMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); updateTrophyPlusUI(); return; }
    if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
    setTrophyPlusMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
  });
});
function scrollTrophyPlusToNext() {
  const listEl = document.getElementById('trophyPlusList');
  const road = (currentProfile && currentProfile.trophyRoadPlus) || { tiers: [], chars: [] };
  const cur = road.chars.find((c) => c.id === trophyPlusSel);
  if (!cur) return;
  let idx = road.tiers.findIndex((t) => cur.trophies >= t.trophies && !cur.claimed.includes(t.id)); // 받을 수 있는 첫 보상
  if (idx < 0) idx = road.tiers.findIndex((t) => cur.trophies < t.trophies); // 없으면 다음 목표
  if (idx < 0) idx = road.tiers.length - 1;
  const item = listEl.children[idx];
  if (item) listEl.scrollTop = Math.max(0, item.offsetTop - listEl.offsetTop - 4);
}
function openTrophyPlusDialog() {
  setTrophyPlusMsg('');
  updateProfileUI();
  document.getElementById('trophyPlusOverlay').classList.add('open');
  scrollTrophyPlusToNext();
}
function closeTrophyPlusDialog() { document.getElementById('trophyPlusOverlay').classList.remove('open'); }
document.getElementById('openTrophyPlusBtn').addEventListener('click', openTrophyPlusDialog);
document.getElementById('trophyPlusCloseBtn').addEventListener('click', closeTrophyPlusDialog);
document.getElementById('openTrophyRoadBtn').addEventListener('click', openTrophyRoadDialog);
document.getElementById('trophyRoadCloseBtn').addEventListener('click', closeTrophyRoadDialog);

// ===== 공지사항 =====
// 공지 내용은 서버가 profile.announcements 로 내려준다 (서버의 ANNOUNCEMENTS 만 고치면 됨).
// 가장 최신 공지의 id 를 브라우저에 기억해두고, 아직 안 읽은 공지가 있으면 공지사항 버튼에 빨간 점을 띄운다.
const NOTICE_TAG_LABEL = { new: '신규', balance: '밸런스', fix: '수정', etc: '공지' };
function noticeLatestId() {
  const list = (currentProfile && currentProfile.announcements) || [];
  return list.length ? list[0].id : null;
}
function updateNoticeBadge() {
  const btn = document.getElementById('openNoticeBtn');
  if (!btn) return;
  let seen = null;
  try { seen = localStorage.getItem('noticeSeenId'); } catch (e) {}
  const latest = noticeLatestId();
  btn.classList.toggle('has-claim', !!latest && latest !== seen);
}
function renderNoticeList() {
  const list = (currentProfile && currentProfile.announcements) || [];
  document.getElementById('noticeList').innerHTML = list.length
    ? list.map((n, i) => `<div class="notice-item${i === 0 ? ' latest' : ''}">
        <div class="notice-head">
          <span class="notice-tag ${escapeHtml(n.tag || 'etc')}">${escapeHtml(NOTICE_TAG_LABEL[n.tag] || NOTICE_TAG_LABEL.etc)}</span>
          <span class="notice-title">${escapeHtml(n.title)}</span>
          <span class="notice-date">${escapeHtml(n.date || '')}</span>
        </div>
        <ul class="notice-items">${(n.items || []).map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul>
      </div>`).join('')
    : '<div class="notice-empty">등록된 공지사항이 없습니다.</div>';
}
function openNoticeDialog() {
  renderNoticeList();
  document.getElementById('noticeList').scrollTop = 0;
  document.getElementById('noticeOverlay').classList.add('open');
  const latest = noticeLatestId();
  if (latest) { try { localStorage.setItem('noticeSeenId', latest); } catch (e) {} }
  updateNoticeBadge(); // 읽었으니 빨간 점 제거
}
function closeNoticeDialog() { document.getElementById('noticeOverlay').classList.remove('open'); }
document.getElementById('openNoticeBtn').addEventListener('click', openNoticeDialog);
document.getElementById('noticeCloseBtn').addEventListener('click', closeNoticeDialog);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.getElementById('noticeOverlay').classList.contains('open')) closeNoticeDialog();
});

// ===== 계정 설정: 아이디 / 비밀번호 변경 =====
function setAccountMsg(text, ok) {
  const el = document.getElementById('accountMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function clearAccountInputs() {
  ['accCurrentPw', 'accNewName', 'accNewPw', 'accNewPw2'].forEach((id) => { document.getElementById(id).value = ''; });
}
function openAccountDialog() {
  clearAccountInputs();
  setAccountMsg('');
  updateProfileUI();
  document.getElementById('accountOverlay').classList.add('open');
  document.getElementById('accCurrentPw').focus();
}
function closeAccountDialog() {
  clearAccountInputs(); // 비밀번호가 화면에 남지 않게 닫을 때 항상 비움
  document.getElementById('accountOverlay').classList.remove('open');
}
function submitAccount() {
  const currentPassword = document.getElementById('accCurrentPw').value;
  const newUsername = document.getElementById('accNewName').value.trim();
  const newPassword = document.getElementById('accNewPw').value;
  const newPassword2 = document.getElementById('accNewPw2').value;
  if (!currentPassword) { setAccountMsg('현재 비밀번호를 입력하세요.'); return; }
  if (!newUsername && !newPassword) { setAccountMsg('변경할 아이디나 새 비밀번호를 입력하세요.'); return; }
  if (newPassword && newPassword !== newPassword2) { setAccountMsg('새 비밀번호와 확인이 서로 다릅니다.'); return; }
  const btn = document.getElementById('accountSubmitBtn');
  btn.disabled = true;
  setAccountMsg('');
  socket.timeout(8000).emit('updateAccount', { currentPassword, newUsername, newPassword }, (err, res) => {
    btn.disabled = false;
    if (err || !res) { setAccountMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); return; }
    if (!res.ok) { setAccountMsg(res.message || '변경에 실패했습니다.'); return; }
    if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
    try { localStorage.setItem('lastUsername', currentProfile.username); } catch (e) {}
    clearAccountInputs();
    setAccountMsg(res.message || '변경되었습니다.', true);
  });
}
// 계정 삭제: 현재 비밀번호 + 확인창을 거친 뒤 서버에 요청. 성공하면 로그인 화면으로 돌아간다
function deleteAccount() {
  const currentPassword = document.getElementById('accCurrentPw').value;
  if (!currentPassword) { setAccountMsg('계정을 삭제하려면 현재 비밀번호를 입력하세요.'); return; }
  const name = currentProfile ? currentProfile.username : '';
  if (!confirm(`정말 '${name}' 계정을 삭제할까요?\n코인, 트로피, 캐릭터, 미션 기록이 모두 사라지고 되돌릴 수 없습니다.`)) return;
  const btn = document.getElementById('accountDeleteBtn');
  btn.disabled = true;
  setAccountMsg('');
  socket.timeout(8000).emit('deleteAccount', { currentPassword }, (err, res) => {
    btn.disabled = false;
    if (err || !res) { setAccountMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); return; }
    if (!res.ok) { setAccountMsg(res.message || '삭제에 실패했습니다.'); return; }
    try { localStorage.removeItem('lastUsername'); } catch (e) {}
    forceReLogin(res.message || '계정이 삭제되었습니다.');
    showAuthMsg(res.message || '계정이 삭제되었습니다.', true);
  });
}
document.getElementById('accountDeleteBtn').addEventListener('click', deleteAccount);

// ===== 서버 점검 배너 / 정지 알림 =====
let serverPauseInfo = { on: false };
let pauseResumedTimer = null;
function renderPauseBanner() {
  const el = document.getElementById('pauseBanner');
  clearTimeout(pauseResumedTimer);
  el.classList.remove('resumed');
  if (serverPauseInfo.on) {
    const until = serverPauseInfo.resumeAt ? ` · ${new Date(serverPauseInfo.resumeAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}경 재개 예정` : '';
    el.textContent = `🔧 ${serverPauseInfo.message || '서버 점검 중입니다.'}${until}`;
    el.classList.add('open');
  } else {
    el.classList.remove('open');
  }
}
socket.on('serverPause', (info) => {
  const wasOn = serverPauseInfo.on;
  serverPauseInfo = info && info.on ? info : { on: false };
  renderPauseBanner();
  if (wasOn && !serverPauseInfo.on) { // 점검이 끝났을 때 잠깐 알려줌
    const el = document.getElementById('pauseBanner');
    el.textContent = '✅ 서버가 다시 열렸습니다. 이제 매칭할 수 있어요!';
    el.classList.add('open', 'resumed');
    pauseResumedTimer = setTimeout(() => { el.classList.remove('open', 'resumed'); }, 5000);
  }
});
// 개발자가 이 계정을 정지하면 서버가 연결을 끊기 전에 사유를 알려준다
socket.on('banned', (data) => {
  const msg = (data && data.message) || '정지된 계정입니다.';
  forceReLogin(msg);
  alert(msg);
});

// ===== 개발자 모드 (개발자 계정 전용 화면) =====
// 화면은 개발자 계정에만 보이지만, 모든 기능의 권한 검사는 서버가 한다.
var adminTimer = null; // var: 로그인 상태 갱신이 이 줄보다 먼저 실행돼도 안전하게
function setAdminMsg(text, ok) {
  const el = document.getElementById('adminMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function fmtBanUntil(b) {
  if (b.permanent) return '영구 정지';
  return `~ ${new Date(b.bannedUntil).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}`;
}
function renderAdminStatus(st) {
  if (!st) return;
  const pauseText = st.pause && st.pause.on
    ? `⏸ <b>정지 중</b> (${escapeHtml(st.pause.message || '')}${st.pause.resumeAt ? ` · ${new Date(st.pause.resumeAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}경 자동 재개` : ''})`
    : '▶ 정상 운영 중';
  document.getElementById('adminStatus').innerHTML =
    `${pauseText}<br>🌐 접속 ${st.connected}명 · 👤 로그인 ${st.loggedIn}명<br>⚔️ 진행 중 매치 ${st.activeMatches}개 · ⏳ 매칭 대기 ${st.queued}명`;
  const pauseBtn = document.getElementById('adminPauseBtn');
  const paused = !!(st.pause && st.pause.on);
  pauseBtn.textContent = paused ? '▶ 서버 재개' : '⏸ 서버 정지';
  pauseBtn.classList.toggle('btn-danger', !paused);
  pauseBtn.dataset.paused = paused ? '1' : '';
  const banned = st.banned || [];
  document.getElementById('adminBannedList').innerHTML = banned.length
    ? banned.map((b) => `<div class="admin-banned-row"><span class="who">${escapeHtml(b.name)}<span class="until">${fmtBanUntil(b)}${b.reason ? ` · ${escapeHtml(b.reason)}` : ''}</span></span><button class="btn btn-ghost" data-unban="${escapeHtml(b.name)}">해제</button></div>`).join('')
    : '<div class="presence-empty">정지된 유저가 없습니다.</div>';
  document.querySelectorAll('#adminBannedList button[data-unban]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.getAttribute('data-unban');
      if (!confirm(`${name} 님의 정지를 해제할까요?`)) return;
      adminCall('adminUnban', { username: name });
    });
  });
}
// 관리자 이벤트 공통 호출: 결과 메시지와 최신 상태를 화면에 반영
function adminCall(event, payload, after) {
  socket.timeout(8000).emit(event, payload || {}, (err, res) => {
    if (err || !res) { setAdminMsg('서버 응답이 없습니다.'); return; }
    if (res.status) renderAdminStatus(res.status);
    if (res.announcements) applyAnnouncements(res.announcements);
    if (event !== 'adminStatus' || !res.ok) setAdminMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
    if (res.ok && after) after();
  });
}
function openAdminDialog() {
  setAdminMsg('');
  renderAdminNotices();
  document.getElementById('adminOverlay').classList.add('open');
  adminCall('adminStatus');
  clearInterval(adminTimer);
  adminTimer = setInterval(() => { if (!document.hidden) adminCall('adminStatus'); }, 5000);
}
function closeAdminDialog() {
  const ov = document.getElementById('adminOverlay');
  if (ov) ov.classList.remove('open');
  clearInterval(adminTimer);
  adminTimer = null;
}
document.getElementById('openAdminBtn').addEventListener('click', openAdminDialog);
document.getElementById('adminCloseBtn').addEventListener('click', closeAdminDialog);
document.getElementById('adminRefreshBtn').addEventListener('click', () => adminCall('adminStatus'));
document.getElementById('adminPauseBtn').addEventListener('click', (e) => {
  const paused = !!e.currentTarget.dataset.paused;
  if (paused) {
    if (!confirm('서버를 다시 시작할까요? 이제 모두 매칭할 수 있게 됩니다.')) return;
    adminCall('adminSetPause', { on: false });
    return;
  }
  const endMatches = document.getElementById('adminPauseEnd').checked;
  if (!confirm(`서버를 일시정지할까요?\n- 새 매칭이 막히고 대기 중인 사람은 내보내집니다.\n${endMatches ? '- 진행 중인 매치도 모두 취소됩니다 (결과 기록 안 됨).' : '- 진행 중인 매치는 끝까지 진행됩니다.'}`)) return;
  adminCall('adminSetPause', {
    on: true,
    message: document.getElementById('adminPauseMsg').value,
    minutes: Number(document.getElementById('adminPauseMinutes').value),
    endMatches,
  });
});
document.getElementById('adminBanBtn').addEventListener('click', () => {
  const username = document.getElementById('adminBanName').value.trim();
  if (!username) { setAdminMsg('정지할 아이디를 입력하세요.'); return; }
  const sel = document.getElementById('adminBanDuration');
  const label = sel.options[sel.selectedIndex].text;
  if (!confirm(`${username} 님을 ${label} 동안 정지할까요?\n접속 중이면 바로 내보내집니다.`)) return;
  adminCall('adminBan', {
    username,
    minutes: sel.value === 'permanent' ? 'permanent' : Number(sel.value),
    reason: document.getElementById('adminBanReason').value,
  }, () => {
    document.getElementById('adminBanName').value = '';
    document.getElementById('adminBanReason').value = '';
  });
});
document.getElementById('adminGiftBtn').addEventListener('click', () => {
  const username = document.getElementById('adminGiftName').value.trim();
  const amount = Number(document.getElementById('adminGiftAmount').value);
  if (!username) { setAdminMsg('코인을 받을 아이디를 입력하세요.'); return; }
  if (!Number.isInteger(amount) || amount < 1 || amount > 1000000) { setAdminMsg('보낼 코인은 1 ~ 1,000,000 사이의 정수로 입력하세요.'); return; }
  if (!confirm(`${username} 님에게 🪙 ${amount.toLocaleString()} 코인을 보낼까요?`)) return;
  adminCall('adminGiveCoins', { username, amount }, () => {
    document.getElementById('adminGiftAmount').value = '';
  });
});
// 개발자에게 코인을 받으면 화면을 가리지 않는 작은 알림을 잠깐 띄운다 (매치 중에도 방해되지 않게 alert 대신 사용)
socket.on('coinGift', (data) => {
  const coins = data && Number(data.coins);
  if (!coins) return;
  const el = document.createElement('div');
  el.textContent = `🪙 개발자에게 ${coins.toLocaleString()} 코인을 받았어요!`;
  el.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 14px);left:50%;transform:translateX(-50%);z-index:99999;padding:10px 18px;border-radius:999px;background:#f1c40f;color:#2b2200;font-weight:700;box-shadow:0 4px 0 rgba(0,0,0,0.35);transition:opacity .5s;pointer-events:none;';
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; }, 3500);
  setTimeout(() => el.remove(), 4100);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.getElementById('adminOverlay').classList.contains('open')) closeAdminDialog();
});

// ===== 개발자 모드: 공지사항 올리기 / 삭제 =====
// 공지 목록이 바뀌면(내가 올렸거나, 다른 곳에서 바뀌었거나) 서버가 전체 목록을 보내준다
function applyAnnouncements(list) {
  if (!Array.isArray(list)) return;
  if (currentProfile) currentProfile.announcements = list;
  updateNoticeBadge();
  if (document.getElementById('noticeOverlay').classList.contains('open')) renderNoticeList();
  renderAdminNotices();
}
function renderAdminNotices() {
  const box = document.getElementById('adminNoticeList');
  if (!box) return;
  const mine = ((currentProfile && currentProfile.announcements) || []).filter((n) => n.custom);
  box.innerHTML = mine.length
    ? mine.map((n) => `<div class="admin-banned-row"><span class="who">${escapeHtml(n.title)}<span class="until">${escapeHtml(NOTICE_TAG_LABEL[n.tag] || '공지')} · ${escapeHtml(n.date || '')}</span></span><button class="btn btn-ghost" data-del-notice="${escapeHtml(n.id)}">삭제</button></div>`).join('')
    : '<div class="presence-empty">개발자 모드로 올린 공지가 없습니다.</div>';
  box.querySelectorAll('button[data-del-notice]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!confirm('이 공지를 삭제할까요? 모든 유저에게서 사라집니다.')) return;
      adminCall('adminDeleteNotice', { id: btn.getAttribute('data-del-notice') });
    });
  });
}
socket.on('announcementsUpdate', (data) => { if (data) applyAnnouncements(data.announcements); });
document.getElementById('adminNoticeBtn').addEventListener('click', () => {
  const title = document.getElementById('adminNoticeTitle').value.trim();
  const text = document.getElementById('adminNoticeText').value;
  if (!title) { setAdminMsg('공지 제목을 입력하세요.'); return; }
  if (!text.trim()) { setAdminMsg('공지 내용을 입력하세요.'); return; }
  if (!confirm(`"${title}" 공지를 올릴까요?\n접속 중인 모든 유저에게 바로 보입니다.`)) return;
  adminCall('adminPostNotice', { tag: document.getElementById('adminNoticeTag').value, title, text }, () => {
    document.getElementById('adminNoticeTitle').value = '';
    document.getElementById('adminNoticeText').value = '';
  });
});

// ===== 유저 현황 (메인화면) =====
// 서버가 알려주는 '전투 중 / 접속 중 / 오프라인' 목록을 메인화면에 보여준다.
// 메인화면이 보이는 동안에만 5초마다 갱신한다 (화면 밖이거나 탭이 숨겨져 있으면 요청하지 않음).
const PRESENCE_POLL_MS = 5000;
const PRESENCE_STATE_TEXT = { battle: '⚔️ 전투 중', online: '접속 중' };
let presenceLastFetch = 0;
let presenceBusy = false;

function formatAgo(ms) {
  if (ms == null) return '오프라인';
  const min = Math.floor(ms / 60000);
  if (min < 1) return '방금 전 접속';
  if (min < 60) return `${min}분 전 접속`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour}시간 전 접속`;
  return `${Math.floor(hour / 24)}일 전 접속`;
}

function renderPresence(res) {
  const c = res.counts || { battle: 0, online: 0, offline: 0 };
  document.getElementById('presenceSummary').innerHTML =
    `<span>⚔️ 전투 중 <b>${c.battle}</b></span><span>🟢 접속 중 <b>${c.online}</b></span><span>⚫ 오프라인 <b>${c.offline}</b></span>`;
  const users = res.users || [];
  document.getElementById('presenceList').innerHTML = users.length
    ? users.map((u) => {
        const state = u.status === 'offline' ? formatAgo(u.agoMs) : (PRESENCE_STATE_TEXT[u.status] || '접속 중');
        const device = u.status === 'offline' ? '' : `<span class="presence-device" title="${u.device === 'mobile' ? '모바일' : '컴퓨터'}">${DEVICE_ICON[u.device] || ''}</span>`;
        return `<div class="presence-row ${u.status}${u.isMe ? ' me' : ''}">
          <span class="presence-dot"></span>
          <span class="presence-name">${escapeHtml(u.name)}${u.isMe ? ' (나)' : ''}</span>
          ${device}
          <span class="presence-state">${state}</span>
        </div>`;
      }).join('')
    : '<div class="presence-empty">표시할 유저가 없습니다.</div>';
}

function fetchPresence(force) {
  if (presenceBusy || !currentProfile) return;
  const now = Date.now();
  if (!force && now - presenceLastFetch < PRESENCE_POLL_MS) return;
  presenceBusy = true;
  presenceLastFetch = now;
  const btn = document.getElementById('presenceRefreshBtn');
  btn.disabled = true;
  socket.timeout(6000).emit('getPresence', {}, (err, res) => {
    presenceBusy = false;
    btn.disabled = false;
    if (err || !res || !res.ok) return; // 실패해도 이전 목록을 그대로 두고 다음 주기에 다시 시도
    renderPresence(res);
  });
}

function isMainMenuVisible() {
  return !!currentProfile && !document.hidden && getComputedStyle(document.getElementById('modeOverlay')).display !== 'none';
}
setInterval(() => { if (isMainMenuVisible()) fetchPresence(false); }, 1000);
document.getElementById('presenceRefreshBtn').addEventListener('click', () => fetchPresence(true));

// ===== 일일 뽑기 (스타드롭 스타일) =====
// 등급/코인은 서버가 정하고(profile.dailyDraw, 'dailyDraw' 이벤트), 클라이언트는 받은 결과를 연출로 보여주기만 한다.
const DRAW_STYLE = {
  rare:      { color: '#5bd16b', glow: 'rgba(91, 209, 107, 0.6)',  particles: 70,  bursts: 1, coins: 10 },
  superrare: { color: '#4cc3ff', glow: 'rgba(76, 195, 255, 0.6)',  particles: 110, bursts: 2, coins: 16 },
  epic:      { color: '#b05bff', glow: 'rgba(176, 91, 255, 0.65)', particles: 160, bursts: 3, coins: 24 },
  mythic:    { color: '#ff5470', glow: 'rgba(255, 84, 112, 0.65)', particles: 220, bursts: 4, coins: 34 },
  legendary: { color: '#ffc928', glow: 'rgba(255, 201, 40, 0.75)', particles: 300, bursts: 6, coins: 48 },
};
const DRAW_NEUTRAL = { color: '#8e6bff', glow: 'rgba(142, 107, 255, 0.55)' };
const DRAW_ORDER = ['rare', 'superrare', 'epic', 'mythic', 'legendary'];
const DRAW_SHAKE_MS = 1500;

// 팡팡 터지는 입자 효과 (색종이 / 별 / 불꽃 / 충격파 고리 / 떨어지는 코인 / 화면 번쩍임)
const drawFx = (() => {
  const cv = document.getElementById('drawFx');
  const c = cv.getContext('2d');
  let parts = [];
  let raf = 0;
  let last = 0;
  let flashA = 0;
  let flashColor = '#ffffff';
  const rnd = (a, b) => a + Math.random() * (b - a);

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(window.innerWidth * dpr);
    cv.height = Math.floor(window.innerHeight * dpr);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', () => { if (raf) resize(); });
  function start() {
    cv.classList.add('on');
    if (!raf) { resize(); last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function add(p) { if (parts.length < 900) { p.max = p.life; parts.push(p); } }

  function burst(x, y, color, count) {
    const palette = [color, color, '#ffffff', '#ffc928', '#ff7ac8', '#7affd9'];
    for (let i = 0; i < Math.round(count * 0.5); i++) {
      const a = rnd(0, Math.PI * 2), s = rnd(160, 640);
      add({ type: 'confetti', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 260, g: 780, drag: 1.2, life: rnd(1.1, 1.9), size: rnd(6, 12), rot: rnd(0, 6.28), vr: rnd(-12, 12), color: palette[Math.floor(Math.random() * palette.length)] });
    }
    for (let i = 0; i < Math.round(count * 0.18); i++) {
      const a = rnd(0, Math.PI * 2), s = rnd(140, 480);
      add({ type: 'star', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g: 260, drag: 1.0, life: rnd(0.9, 1.5), size: rnd(10, 22), rot: rnd(0, 6.28), vr: rnd(-6, 6), color: [color, '#ffffff', '#ffe066'][i % 3] });
    }
    for (let i = 0; i < Math.round(count * 0.35); i++) {
      const a = rnd(0, Math.PI * 2), s = rnd(380, 980);
      add({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 120, drag: 2.4, life: rnd(0.35, 0.7), color: i % 2 ? color : '#ffffff' });
    }
    add({ type: 'ring', x, y, rad: 250, life: 0.65, color });
    add({ type: 'ring', x, y, rad: 170, life: 0.5, color: '#ffffff' });
    flashA = Math.max(flashA, 0.55);
    flashColor = color;
    start();
  }

  // 흔들리는 동안 상자 주변에서 튀는 작은 불꽃
  function sparkle(x, y, color, n) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, Math.PI * 2), s = rnd(120, 360);
      add({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 60, drag: 2.2, life: rnd(0.25, 0.45), color: i % 2 ? color : '#ffffff' });
    }
    start();
  }

  // 위에서 쏟아지는 코인 (바닥에 한 번 튕김)
  function coinShower(n) {
    for (let i = 0; i < n; i++) {
      add({ type: 'coin', x: rnd(20, window.innerWidth - 20), y: rnd(-window.innerHeight * 0.6, -20), vx: rnd(-40, 40), vy: rnd(120, 360), g: 900, life: 4, size: rnd(11, 17), rot: rnd(0, 6.28), vr: rnd(6, 14), bounces: 0 });
    }
    start();
  }

  function starPath(r) {
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      if (i) c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath();
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const W = window.innerWidth, H = window.innerHeight;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);

    const alive = [];
    for (const p of parts) {
      p.life -= dt;
      if (p.life <= 0) continue;
      if (p.type !== 'ring') {
        p.vy += (p.g || 0) * dt;
        const k = Math.exp(-(p.drag || 0) * dt);
        p.vx *= k;
        p.vy *= k;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot = (p.rot || 0) + (p.vr || 0) * dt;
        if (p.type === 'coin' && p.vy > 0 && p.y > H - 14) {
          if (p.bounces >= 1) continue;
          p.bounces += 1;
          p.y = H - 14;
          p.vy *= -0.5;
        }
      }
      const fade = Math.min(1, p.life / 0.4);
      if (p.type === 'confetti') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = fade;
        c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
        c.restore();
      } else if (p.type === 'star') {
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.globalAlpha = fade;
        starPath(p.size); c.fillStyle = p.color; c.fill();
        c.restore();
      } else if (p.type === 'spark') {
        c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = fade;
        c.strokeStyle = p.color; c.lineWidth = 3; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); c.stroke();
        c.restore();
      } else if (p.type === 'coin') {
        const w = Math.max(1.5, Math.abs(Math.cos(p.rot)) * p.size);
        c.save(); c.translate(p.x, p.y);
        c.fillStyle = '#ffc928'; c.strokeStyle = '#b98700'; c.lineWidth = 2;
        c.beginPath(); c.ellipse(0, 0, w, p.size, 0, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.5)';
        c.beginPath(); c.ellipse(-w * 0.2, -p.size * 0.25, w * 0.3, p.size * 0.22, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      } else if (p.type === 'ring') {
        const q = 1 - p.life / p.max;
        const r = 12 + (p.rad - 12) * (1 - Math.pow(1 - q, 3));
        c.save(); c.globalAlpha = 1 - q; c.strokeStyle = p.color; c.lineWidth = 12 * (1 - q) + 1;
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.stroke();
        c.restore();
      }
      alive.push(p);
    }
    parts = alive;

    if (flashA > 0) {
      c.globalAlpha = Math.min(1, flashA) * 0.8;
      c.fillStyle = flashColor;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
      flashA -= dt * 1.8;
    }

    if (parts.length || flashA > 0) raf = requestAnimationFrame(frame);
    else { raf = 0; cv.classList.remove('on'); }
  }

  function clear() { parts = []; flashA = 0; }
  return { burst, sparkle, coinShower, clear };
})();

let drawOpen = false;
let drawBusy = false;            // 뽑는 중(흔들림 ~ 결과 공개)
let drawPendingProfile = null;   // 서버가 보내준 뽑기 후 프로필. 코인이 미리 보이지 않게 연출이 끝난 뒤에 반영한다
let drawTimers = [];
let drawCycle = 0;
let drawCountdownTimer = 0;
const dEl = (id) => document.getElementById(id);
function drawLater(fn, ms) { drawTimers.push(setTimeout(fn, ms)); }
function clearDrawTimers() { drawTimers.forEach(clearTimeout); drawTimers = []; }

function kstDay() { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10); }
function msUntilKstMidnight() { return 86400000 - ((Date.now() + 9 * 3600 * 1000) % 86400000); }
// 서버가 알려준 뽑기 정보. 서버가 준 '남은 시간(remainingMs)'을 받은 시각부터 줄여가며 계산하므로, 기기 시계가 틀려도 정확하다.
// 대기 시간이 끝났는데 화면을 안 갱신한 경우에도 '뽑을 수 있음'으로 보여준다 (실제 판단은 서버가 함)
let drawInfoSrc = null, drawInfoAt = 0; // 마지막으로 본 서버 뽑기 정보와, 그걸 처음 본 시각
function drawRemainingMs() {
  const dd = currentProfile && currentProfile.dailyDraw;
  if (!dd) return 0;
  if (dd !== drawInfoSrc) { drawInfoSrc = dd; drawInfoAt = Date.now(); } // 프로필이 새로 오면 그 시점부터 다시 카운트
  return Math.max(0, (dd.remainingMs || 0) - (Date.now() - drawInfoAt));
}
function drawInfo() {
  const dd = currentProfile && currentProfile.dailyDraw;
  if (!dd) return null;
  const remaining = drawRemainingMs();
  const available = dd.available || remaining <= 0;
  return { ...dd, available, remaining };
}
function updateDrawBadge() {
  const b = dEl('openDrawBtn');
  const info = drawInfo();
  if (b) b.classList.toggle('has-claim', !!(info && info.available));
}
setInterval(updateDrawBadge, 10000);

function setDrawMsg(text, ok) {
  const el = dEl('drawMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function setDrawColor(st) {
  dEl('drawPod').style.setProperty('--pod', st.color);
  dEl('drawStage').style.setProperty('--pod-glow', st.glow);
}
function fmtHMS(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}

function renderDrawDialog() {
  const info = drawInfo();
  if (!info) return;
  dEl('drawOdds').innerHTML = info.tiers.map((t) => {
    const st = DRAW_STYLE[t.id] || DRAW_NEUTRAL;
    return `<div class="odds-row"><span class="odds-dot" style="background:${st.color}"></span><span class="odds-name" style="color:${st.color}">${escapeHtml(t.name)}</span><span class="odds-range">🪙 ${t.min.toLocaleString()} ~ ${t.max.toLocaleString()}</span><span class="odds-chance">${t.chance}%</span></div>`;
  }).join('');
  if (drawBusy) return; // 연출 중에는 화면을 건드리지 않는다
  clearInterval(drawCountdownTimer);
  const pod = dEl('drawPod'), btn = dEl('drawBtn'), rarity = dEl('drawRarity'), amount = dEl('drawAmount');
  if (info.available) {
    pod.className = 'idle';
    setDrawColor(DRAW_NEUTRAL);
    rarity.className = ''; rarity.textContent = '';
    amount.className = ''; amount.textContent = '';
    btn.disabled = false;
    btn.textContent = '🎁 뽑기!';
    dEl('drawSub').textContent = '2시간마다 한 번! 50 ~ 1,000 코인이 나와요. 상자를 눌러도 열려요.';
  } else {
    const today = info.last; // 마지막으로 뽑은 결과
    const st = (today && DRAW_STYLE[today.tier]) || DRAW_NEUTRAL;
    const tier = today && info.tiers.find((t) => t.id === today.tier);
    pod.className = 'hidden';
    setDrawColor(st);
    if (today) {
      rarity.textContent = tier ? tier.name : '';
      rarity.style.color = st.color;
      rarity.className = 'still';
      amount.textContent = `🪙 +${today.coins.toLocaleString()}`;
      amount.className = 'still';
    }
    btn.disabled = true;
    btn.textContent = '⏳ 대기 중';
    const tick = () => {
      const left = drawRemainingMs();
      if (left <= 0) { updateDrawBadge(); renderDrawDialog(); return; } // 대기 시간이 끝났으면 새 뽑기 준비
      dEl('drawSub').textContent = `뽑기 완료! 다음 뽑기까지 ${fmtHMS(left)}`;
    };
    tick();
    drawCountdownTimer = setInterval(tick, 1000);
  }
}

function openDrawDialog() {
  drawOpen = true;
  drawBusy = false;
  setDrawMsg('');
  updateProfileUI();
  dEl('drawOverlay').classList.add('open');
  renderDrawDialog();
}
function closeDrawDialog() {
  const ov = dEl('drawOverlay');
  if (!ov) return;
  ov.classList.remove('open');
  drawOpen = false;
  clearDrawTimers();
  clearInterval(drawCycle);
  clearInterval(drawCountdownTimer);
  drawFx.clear();
  drawBusy = false;
  if (drawPendingProfile) { currentProfile = drawPendingProfile; drawPendingProfile = null; updateProfileUI(); }
}

function podCenter() {
  const r = dEl('drawPod').getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function doDraw() {
  if (drawBusy) return;
  const info = drawInfo();
  if (!info || !info.available) return;
  drawBusy = true;
  dEl('drawBtn').disabled = true;
  setDrawMsg('');

  // 흔들림 시작: 상자 색이 등급 색으로 빠르게 바뀌면서 점점 세게 흔들리고 불꽃이 튄다
  const pod = dEl('drawPod');
  pod.className = '';
  void pod.offsetWidth; // 애니메이션 재시작
  pod.className = 'shaking';
  let n = 0;
  clearInterval(drawCycle);
  drawCycle = setInterval(() => {
    n += 1;
    const st = DRAW_STYLE[DRAW_ORDER[n % DRAW_ORDER.length]];
    setDrawColor(st);
    SFX.drawTick(n % 12);
    const p = podCenter();
    drawFx.sparkle(p.x, p.y, st.color, 2 + Math.floor(n / 3));
  }, 120);

  const startedAt = Date.now();
  socket.timeout(8000).emit('dailyDraw', {}, (err, res) => {
    if (err || !res || !res.ok) {
      clearInterval(drawCycle);
      clearDrawTimers();
      drawBusy = false;
      if (res && res.profile) { currentProfile = res.profile; updateProfileUI(); }
      if (drawOpen) {
        setDrawMsg(err || !res ? '서버 응답이 없습니다. 잠시 후 다시 시도해주세요.' : (res.message || '뽑기에 실패했습니다.'));
        renderDrawDialog();
      }
      return;
    }
    drawPendingProfile = res.profile;
    if (!drawOpen) { currentProfile = res.profile; drawPendingProfile = null; updateProfileUI(); return; }
    drawLater(() => revealDraw(res), Math.max(0, DRAW_SHAKE_MS - (Date.now() - startedAt)));
  });
}

function revealDraw(res) {
  clearInterval(drawCycle);
  const info = drawInfo();
  const st = DRAW_STYLE[res.tier] || DRAW_STYLE.rare;
  const tier = info && info.tiers.find((t) => t.id === res.tier);
  const level = Math.max(0, DRAW_ORDER.indexOf(res.tier));
  const pod = dEl('drawPod');
  const { x: cx, y: cy } = podCenter();

  // 펑! 상자가 터지면서 등급 색으로 번쩍이고 입자가 사방으로 튄다
  setDrawColor(st);
  SFX.drawBurst(level);
  drawFx.burst(cx, cy, st.color, st.particles);
  pod.className = 'gone';
  const panel = dEl('drawOverlay').querySelector('.panel');
  panel.classList.remove('fx-shake');
  void panel.offsetWidth;
  panel.classList.add('fx-shake');

  // 높은 등급일수록 폭죽이 더 많이 연달아 터진다
  for (let b = 1; b < st.bursts; b++) {
    drawLater(() => {
      const x = cx + (Math.random() - 0.5) * Math.min(window.innerWidth * 0.8, 440);
      const y = cy + (Math.random() - 0.5) * 280;
      drawFx.burst(x, y, st.color, Math.round(st.particles * 0.55));
      SFX.drawCoin();
    }, 280 * b);
  }

  // 등급 이름이 팡 튀어나오고, 코인 액수가 올라가며 코인이 쏟아진다
  const rarity = dEl('drawRarity');
  drawLater(() => {
    rarity.textContent = tier ? tier.name : '';
    rarity.style.color = st.color;
    rarity.className = 'show';
  }, 220);

  const amount = dEl('drawAmount');
  drawLater(() => {
    drawFx.coinShower(st.coins);
    amount.className = 'show';
    const t0 = performance.now();
    const step = (now) => {
      if (!drawOpen) return;
      const q = Math.min(1, (now - t0) / 1000);
      amount.textContent = `🪙 +${Math.round(res.coins * (1 - Math.pow(1 - q, 3))).toLocaleString()}`;
      if (q < 1) requestAnimationFrame(step); else amount.classList.add('pop');
    };
    requestAnimationFrame(step);
  }, 450);
  for (let i = 0; i < 6; i++) drawLater(() => SFX.drawCoin(), 450 + i * 150);

  // 연출이 끝나면 코인/프로필을 반영하고 '대기 중' 상태로 전환
  drawLater(() => {
    drawBusy = false;
    if (drawPendingProfile) { currentProfile = drawPendingProfile; drawPendingProfile = null; updateProfileUI(); }
    renderDrawDialog();
  }, 1900 + 150 * st.bursts);
}

dEl('openDrawBtn').addEventListener('click', openDrawDialog);
dEl('drawCloseBtn').addEventListener('click', closeDrawDialog);
dEl('drawBtn').addEventListener('click', doDraw);
dEl('drawPod').addEventListener('click', doDraw);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && drawOpen) closeDrawDialog();
});

// ===== 랭킹 =====
// 순위/총합 계산은 전부 서버가 하고, 클라이언트는 받은 목록을 그대로 보여주기만 한다
function loadRanking() {
  const refreshBtn = document.getElementById('rankingRefreshBtn');
  const listEl = document.getElementById('rankingList');
  refreshBtn.disabled = true;
  document.getElementById('rankingMsg').textContent = '';
  socket.timeout(8000).emit('getRanking', {}, (err, res) => {
    refreshBtn.disabled = false;
    if (err || !res) { document.getElementById('rankingMsg').textContent = '서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'; return; }
    if (!res.ok) { document.getElementById('rankingMsg').textContent = res.message || '랭킹을 불러오지 못했습니다.'; return; }
    const medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
    listEl.innerHTML = res.top.length
      ? res.top.map((r) => `<div class="rank-row${r.isMe ? ' me' : ''}">
          <span class="rank-no">${medals[r.rank] || r.rank}</span>
          <span class="rank-name">${escapeHtml(r.name)}${r.isMe ? ' (나)' : ''}</span>
          <span class="rank-score">🏆 ${r.total.toLocaleString()}</span>
        </div>`).join('')
      : '<div class="rank-empty">아직 랭킹에 오른 플레이어가 없습니다.<br>매치에서 이겨 트로피를 모아보세요!</div>';
    const me = res.me;
    document.getElementById('rankingMe').textContent = !me ? ''
      : me.total > 0 ? `내 순위: ${me.rank.toLocaleString()}위 (🏆 ${me.total.toLocaleString()}) · 전체 ${res.players.toLocaleString()}명`
      : '내 순위: 아직 없음 (트로피를 얻으면 랭킹에 오릅니다)';
  });
}
function openRankingDialog() {
  document.getElementById('rankingList').innerHTML = '<div class="rank-empty">불러오는 중...</div>';
  document.getElementById('rankingMe').textContent = '';
  document.getElementById('rankingOverlay').classList.add('open');
  loadRanking();
}
function closeRankingDialog() { document.getElementById('rankingOverlay').classList.remove('open'); }
document.getElementById('openRankingBtn').addEventListener('click', openRankingDialog);
document.getElementById('rankingRefreshBtn').addEventListener('click', loadRanking);
document.getElementById('rankingCloseBtn').addEventListener('click', closeRankingDialog);

document.getElementById('openAccountBtn').addEventListener('click', openAccountDialog);
document.getElementById('accountCloseBtn').addEventListener('click', closeAccountDialog);
document.getElementById('accountSubmitBtn').addEventListener('click', submitAccount);
['accCurrentPw', 'accNewName', 'accNewPw', 'accNewPw2'].forEach((id) => {
  document.getElementById(id).addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitAccount();
    if (e.key === 'Escape') closeAccountDialog();
  });
});

// 캐릭터의 트로피 수로 현재 등급과 다음 등급을 구한다 (등급표는 서버가 내려줌)
function rankInfo(trophies) {
  const ranks = (currentProfile && currentProfile.ranks) || [];
  let cur = ranks[0] || { name: '', icon: '', min: 0 };
  let next = null;
  for (const r of ranks) {
    if (trophies >= r.min) cur = r;
    else if (!next) next = r;
  }
  // 단계 등급(마스터): min부터 step마다 1단계씩 올라가 끝이 없다 (1000 → 마스터1, 2000 → 마스터2, ...)
  if (cur.step && trophies >= cur.min) {
    const level = Math.floor((trophies - cur.min) / cur.step) + 1;
    cur = { ...cur, name: `${cur.name}${level}`, level };
    next = { ...cur, name: `${cur.name.replace(/\d+$/, '')}${level + 1}`, min: cur.min + level * cur.step };
  }
  return { cur, next };
}

function isCharacterUnlocked(id) {
  return !!currentProfile && currentProfile.unlocked.includes(id);
}

function showAuthMsg(text, ok) {
  const el = document.getElementById('authMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}

function setAuthBusy(busy) {
  document.getElementById('loginBtn').disabled = busy;
  document.getElementById('registerBtn').disabled = busy;
}

function submitAuth(eventName) {
  const username = document.getElementById('nameInput').value.trim();
  const password = document.getElementById('pwInput').value;
  if (!username || !password) { showAuthMsg('아이디와 비밀번호를 입력하세요.'); return; }
  showAuthMsg('');
  setAuthBusy(true);
  socket.timeout(8000).emit(eventName, { username, password }, (err, res) => {
    setAuthBusy(false);
    if (err || !res) { showAuthMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); return; }
    if (!res.ok) { showAuthMsg(res.message || '요청에 실패했습니다.'); return; }
    try { localStorage.setItem('lastUsername', username); } catch (e) {}
    currentProfile = res.profile;
    document.getElementById('pwInput').value = '';
    showAuthMsg('');
    updateProfileUI();
    goToModeSelect();
  });
}

document.getElementById('loginBtn').addEventListener('click', () => submitAuth('login'));
document.getElementById('registerBtn').addEventListener('click', () => submitAuth('register'));
['nameInput', 'pwInput'].forEach((id) => {
  document.getElementById(id).addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitAuth('login');
  });
});
try {
  const lastUsername = localStorage.getItem('lastUsername');
  if (lastUsername) document.getElementById('nameInput').value = lastUsername;
} catch (e) {}

// ===== 코드 입력창 =====
function setCodeMsg(text, ok) {
  const el = document.getElementById('codeMsg');
  el.textContent = text || '';
  el.classList.toggle('ok', !!ok);
}
function openCodeDialog() {
  setCodeMsg('');
  document.getElementById('codeInput').value = '';
  document.getElementById('codeOverlay').classList.add('open');
  updateProfileUI();
  document.getElementById('codeInput').focus();
}
function closeCodeDialog() { document.getElementById('codeOverlay').classList.remove('open'); }
function submitCode() {
  const input = document.getElementById('codeInput');
  const btn = document.getElementById('codeSubmitBtn');
  const code = input.value.trim();
  if (!code) { setCodeMsg('코드를 입력해주세요.'); return; }
  btn.disabled = true;
  socket.timeout(8000).emit('redeemCode', { code }, (err, res) => {
    btn.disabled = false;
    if (err || !res) { setCodeMsg('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); return; }
    if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
    setCodeMsg(res.message || (res.ok ? '완료!' : '실패했습니다.'), res.ok);
    if (res.ok) input.value = '';
  });
}
document.getElementById('openCodeBtn').addEventListener('click', openCodeDialog);
document.getElementById('codeCloseBtn').addEventListener('click', closeCodeDialog);
document.getElementById('codeSubmitBtn').addEventListener('click', submitCode);
document.getElementById('codeInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') submitCode();
  if (e.key === 'Escape') closeCodeDialog();
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  socket.timeout(5000).emit('logout', (err, res) => {
    if (err || !res || !res.ok) return;
    currentProfile = null;
    updateProfileUI();
    closeCodeDialog();
    closeMissionDialog();
    closeTrophyRoadDialog();
  closeRankedRoadDialog();
  closeGemSkinDialog();
    closeTrophyPlusDialog();
    closeAccountDialog();
    closeRankingDialog();
    closeNoticeDialog();
    closePeperoDialog();
    closeAdminDialog();
    document.getElementById('modeOverlay').style.display = 'none';
    document.getElementById('joinOverlay').style.display = 'flex';
    showAuthMsg('로그아웃되었습니다.', true);
  });
});

// 서버 연결이 끊겼다가 다시 연결되면 서버 쪽 로그인 상태가 사라지므로, 로그인 화면으로 돌려보낸다
function forceReLogin(message) {
  currentProfile = null;
  joined = false;
  ultimateArmed = false;
  gadgetArmed = false;
  updateProfileUI();
  closeCodeDialog();
  closeMissionDialog();
  closeTrophyRoadDialog();
  closeRankedRoadDialog();
  closeGemSkinDialog();
  closeTrophyPlusDialog();
  closeAccountDialog();
  closeRankingDialog();
  closeNoticeDialog();
  closePeperoDialog();
  closeAdminDialog();
  closeBuffyShop();
  ['modeOverlay', 'characterOverlay'].forEach((id) => { document.getElementById(id).style.display = 'none'; });
  ['matchingOverlay', 'matchResultOverlay', 'scoreboard'].forEach((id) => { document.getElementById(id).classList.remove('open'); });
  { const tb = document.getElementById('trainingBar'); if (tb) tb.style.display = 'none'; }
  document.getElementById('joinOverlay').style.display = 'flex';
  showAuthMsg(message);
}
let hadConnection = false;
socket.on('connect', () => {
  if (hadConnection && currentProfile) forceReLogin('연결이 끊어졌습니다. 다시 로그인해주세요.');
  hadConnection = true;
});

// 매치 정산 후 서버가 보내주는 최신 코인/전적/잠금해제 정보
socket.on('profileUpdate', (data) => {
  const before = (currentProfile && currentProfile.trophies) || {};
  const beforeStreaks = (currentProfile && currentProfile.streaks) || {};
  currentProfile = data;
  updateProfileUI();
  // 방금 끝난 매치에서 쓴 캐릭터의 트로피 증감(승리 +, 패배 -)을 결과 화면에 표시
  const id = data.lastResult && data.lastResult.characterId;
  const resultOpen = document.getElementById('matchResultOverlay').classList.contains('open');
  if (id && resultOpen) {
    const diff = ((data.trophies && data.trophies[id]) || 0) - (before[id] || 0);
    const lr = data.lastResult;
    const descEl = document.getElementById('matchResultDesc');
    if (diff !== 0) {
      descEl.textContent += `  |  🏆 ${diff > 0 ? '+' : ''}${diff} 트로피`;
      if (lr.streakBonus > 0) descEl.textContent += ` (연승 보너스 +${lr.streakBonus})`;
    }
    if (lr.won && lr.streak >= 2) descEl.textContent += `  |  🔥 ${lr.streak}연승!`;
    else if (!lr.won && (beforeStreaks[id] || 0) > 0 && lr.streak === 0) descEl.textContent += '  |  연승 종료';
  }
});


// ===== 🏆 경쟁전 =====
function rankedTierOfScore(score) {
  const tiers = (currentProfile && currentProfile.rankedTiers) || [];
  let t = tiers[0] || { name: '브론즈', icon: '🥉', min: 0 };
  for (const x of tiers) if ((score || 0) >= x.min) t = x;
  return t;
}
function updateDuoCard() { // 2:2 카드에 현재 보유 캐릭터 수와 참가 가능 여부 표시
  const el = document.getElementById('duoReqText');
  if (!el) return;
  const e = currentProfile && currentProfile.duoEligibility;
  el.textContent = e ? (e.ok ? `✅ 참가 가능 (보유 ${e.have}개)` : `❌ 캐릭터 ${e.have}/${e.need}개 · ${e.need - e.have}개 더 필요`) : '';
}
function updateRankedCard() {
  updateDuoCard();
  const el = document.getElementById('rankedTierText');
  if (!el) return;
  if (!currentProfile) { el.textContent = ''; return; }
  const score = currentProfile.rankedScore || 0;
  const t = rankedTierOfScore(score);
  const elig = currentProfile.rankedEligibility;
  el.textContent = `내 티어: ${t.icon} ${t.name} (${score.toLocaleString()}점)` + (elig ? (elig.ok ? '' : ` · 🔒 Lv.${elig.level}↑ 캐릭터 ${elig.need}개 필요 (${elig.have}/${elig.need})`) : '');
}

let rdEndsAt = 0;
let rdTimerInterval = null;
function closeRankedDraft() {
  document.getElementById('rankedDraftOverlay').classList.remove('open');
  if (rdTimerInterval) { clearInterval(rdTimerInterval); rdTimerInterval = null; }
}
// 서버가 캐릭터 선택 상태를 보낼 때마다 화면을 다시 그린다 (매칭 직후 / 먼저 고른 뒤 상대 차례로 넘어갈 때)
socket.on('rankedDraft', (d) => {
  if (!d) return;
  document.getElementById('matchingOverlay').classList.remove('open');
  document.getElementById('modeOverlay').style.display = 'none';
  document.getElementById('rankedDraftOverlay').classList.add('open');
  const card = (p, turn, me) => `<div class="rd-player${turn ? ' turn' : ''}"><div class="nm">${escapeHtml(p.name)}${me ? ' (나)' : ''}</div><div class="tr">${escapeHtml(p.icon)} ${escapeHtml(p.tier)} · ${Number(p.score || 0).toLocaleString()}점</div></div>`;
  document.getElementById('rdYou').outerHTML = card(d.you, d.yourTurn, true).replace('class="rd-player', 'id="rdYou" class="rd-player');
  document.getElementById('rdOpp').outerHTML = card(d.opponent, !d.yourTurn, false).replace('class="rd-player', 'id="rdOpp" class="rd-player');
  document.getElementById('rdStatus').textContent = d.yourTurn ? '내가 캐릭터를 고를 차례예요!' : `${d.opponent.name} 님이 캐릭터를 고르는 중...`;
  const nameOf = (id) => { const ch = CHARACTERS.find((x) => x.id === id); return ch ? ch.name : id; };
  document.getElementById('rdInfo').textContent = d.opponentPick
    ? `상대가 먼저 고른 캐릭터: ${nameOf(d.opponentPick)}`
    : (d.youFirst ? '티어가 더 높아서 먼저 골라요. 상대는 내 선택을 보고 골라요.' : '');
  const box = document.getElementById('rdChars');
  box.innerHTML = '';
  if (d.yourTurn) {
    (d.options || []).forEach((id) => {
      const ch = CHARACTERS.find((x) => x.id === id);
      const btn = document.createElement('button');
      btn.className = 'rd-char';
      btn.style.background = ch ? ch.color : '#555';
      btn.textContent = ch ? ch.name : id;
      btn.addEventListener('click', () => {
        socket.emit('rankedPick', { characterId: id });
        box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        btn.classList.add('picked');
      });
      box.appendChild(btn);
    });
  }
  rdEndsAt = Date.now() + (d.endsInMs || 0);
  const tick = () => {
    const sec = Math.max(0, Math.ceil((rdEndsAt - Date.now()) / 1000));
    document.getElementById('rdTimer').textContent = `${sec}`;
  };
  tick();
  if (rdTimerInterval) clearInterval(rdTimerInterval);
  rdTimerInterval = setInterval(tick, 250);
});
// 상대가 나가는 등으로 경쟁전이 시작 전에 취소됨 (점수 변화 없음)
socket.on('rankedCancelled', (d) => {
  closeRankedDraft();
  document.getElementById('matchingOverlay').classList.remove('open');
  document.getElementById('modeOverlay').style.display = 'flex';
  alert((d && d.message) || '경쟁전이 취소됐어요. 점수는 변하지 않아요.');
});
// ===== 사람과 하는 2:2: 매칭 후 벤 -> 픽 =====
// 서버가 상태를 보낼 때마다(매칭 직후 / 누가 벤을 끝냈을 때 / 벤이 끝나 픽으로 넘어갈 때 / 누가 고를 때마다) 화면을 다시 그린다.
// 화면은 왼쪽 '우리 팀'(파랑)과 오른쪽 '상대 팀'(빨강)으로 나뉘고, 각 칸에 선택 순서/총 트로피/고른 캐릭터가 표시된다.
let ddEndsAt = 0;
let ddTimerInterval = null;
function closeDuoDraft() {
  document.getElementById('duoDraftOverlay').classList.remove('open');
  if (ddTimerInterval) { clearInterval(ddTimerInterval); ddTimerInterval = null; }
}
socket.on('duoDraft', (d) => {
  if (!d) return;
  document.getElementById('matchingOverlay').classList.remove('open');
  document.getElementById('modeOverlay').style.display = 'none';
  document.getElementById('duoDraftOverlay').classList.add('open');
  const charOf = (id) => CHARACTERS.find((x) => x.id === id);
  const nameOf = (id) => { const ch = charOf(id); return ch ? ch.name : id; };
  const isBan = d.phase === 'ban';
  document.getElementById('ddTitle').textContent = isBan ? '🚫 벤 단계' : '⚔️ 캐릭터 선택';
  document.getElementById('ddSteps').innerHTML = ['① 벤', '② 선택', '③ 시작'].map((t, i) => {
    const cur = isBan ? 0 : 1;
    return `<span class="dd-step${i === cur ? ' on' : (i < cur ? ' done' : '')}">${t}</span>`;
  }).join('');

  // 매칭 직후 무작위로 정해진 게임 모드와 맵 (맵 미리보기는 투표 화면과 같은 그리기 함수를 씀)
  if (d.arena) { ARENA_WIDTH = d.arena.width; ARENA_HEIGHT = d.arena.height; } // mapThumbSvg 가 아레나 크기를 쓰므로 먼저 맞춤 (경기가 시작될 때 다시 설정됨)
  const gm = d.gameMode || {};
  const mp = d.map || {};
  document.getElementById('ddMatch').innerHTML = `<div class="dd-map-thumb">${mp.id ? mapThumbSvg(mp) : ''}</div><div class="dd-match-text"><div class="dd-match-mode">🎮 ${escapeHtml(gm.name || '')} 모드</div><div class="dd-match-map">🗺 ${escapeHtml(mp.name || '')} 맵</div><div class="dd-match-desc">${escapeHtml(gm.desc || '')}</div><div class="dd-match-note">🎲 무작위로 정해졌어요</div></div>`;

  const players = d.players || [];
  const card = (p) => {
    let pk;
    if (isBan) pk = p.banned ? '✅ 벤 완료' : '<span style="color:var(--mute)">벤 고르는 중...</span>';
    else if (p.characterId) { const ch = charOf(p.characterId); pk = `<span class="dd-pick" style="background:${ch ? ch.color : '#555'}">${escapeHtml(nameOf(p.characterId))}</span>`; }
    else pk = p.current ? '<b style="color:var(--sun)">고르는 중...</b>' : '<span style="color:var(--mute)">대기</span>';
    return `<div class="dd-card${p.side === 'me' ? ' me' : ''}${p.current ? ' current' : ''}">
      <div class="dd-order" title="캐릭터를 고르는 순서">${p.order}</div>
      <div class="dd-card-body"><div class="nm">${escapeHtml(p.name)}${p.side === 'me' ? '<span class="dd-me">나</span>' : ''}</div><div class="tr">🏆 ${Number(p.total).toLocaleString()}</div><div class="pk">${pk}</div></div>
    </div>`;
  };
  const mine = players.filter((p) => p.side === 'me' || p.side === 'ally').sort((x, y) => (x.side === 'me' ? -1 : 0) - (y.side === 'me' ? -1 : 0)); // 내가 맨 위
  const enemy = players.filter((p) => p.side === 'enemy').sort((x, y) => x.order - y.order);
  const tt = d.teamTotals || { mine: 0, enemy: 0 };
  const head = (label, icon, total, first) => `<div class="dd-team-head"><span class="dd-team-name">${icon} ${label}</span><div class="dd-team-total">총 🏆 ${Number(total).toLocaleString()}</div>${first ? '<span class="dd-first">⭐ 먼저 선택</span>' : ''}</div>`;
  document.getElementById('ddTeamMine').innerHTML = head('우리 팀', '🔵', tt.mine, d.firstSide === 'mine') + mine.map(card).join('');
  document.getElementById('ddTeamEnemy').innerHTML = head('상대 팀', '🔴', tt.enemy, d.firstSide === 'enemy') + enemy.map(card).join('');

  const statusEl = document.getElementById('ddStatus');
  const infoEl = document.getElementById('ddInfo');
  const box = document.getElementById('ddChars');
  const skipBtn = document.getElementById('ddSkipBan');
  box.innerHTML = '';
  skipBtn.style.display = 'none';
  skipBtn.onclick = null;
  statusEl.classList.toggle('myturn', !!d.yourTurn);
  document.getElementById('ddBans').innerHTML = (d.bans && d.bans.length)
    ? '🚫 벤된 캐릭터: ' + d.bans.map((id) => `<span class="dd-ban-chip">${escapeHtml(nameOf(id))}</span>`).join('')
    : (isBan ? '' : '🚫 벤된 캐릭터가 없어요');

  // 캐릭터 버튼 (내가 행동할 차례일 때만 표시). 고를 수 없는 캐릭터는 이유와 함께 흐리게 보여줌
  const optSet = new Set(d.options || []);
  const takenSet = new Set(players.map((p) => p.characterId).filter(Boolean));
  const bannedSet = new Set(d.bans || []);
  const addButtons = (onPick) => {
    CHARACTERS.forEach((ch) => {
      const enabled = optSet.has(ch.id);
      let why = '';
      if (!enabled) why = bannedSet.has(ch.id) ? '🚫 벤' : (takenSet.has(ch.id) ? '선택됨' : '🔒 미보유');
      const btn = document.createElement('button');
      btn.className = 'dd-char';
      btn.style.background = ch.color;
      btn.disabled = !enabled;
      btn.innerHTML = `${escapeHtml(ch.name)}${why ? `<small>${why}</small>` : ''}`;
      btn.addEventListener('click', () => {
        onPick(ch.id);
        box.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        btn.classList.add('picked');
      });
      box.appendChild(btn);
    });
  };
  if (isBan) {
    if (d.yourTurn) {
      statusEl.textContent = '🚫 벤할 캐릭터를 1개 고르세요! (모두에게 선택 금지)';
      infoEl.textContent = '벤은 4명이 동시에 해요. 같은 캐릭터를 두 사람이 벤할 수 없어서, 먼저 벤한 캐릭터는 바로 표시되고 고를 수 없어요. 시간이 지나면 벤 없이 넘어가요.';
      addButtons((id) => socket.emit('duoBan', { characterId: id }));
      skipBtn.style.display = 'inline-block';
      skipBtn.onclick = () => { socket.emit('duoBan', { characterId: '' }); skipBtn.style.display = 'none'; box.innerHTML = ''; };
    } else {
      statusEl.textContent = d.myBan ? `내 벤: ${nameOf(d.myBan)} · 다른 사람을 기다리는 중...` : '벤하지 않고 다른 사람을 기다리는 중...';
      infoEl.textContent = '';
    }
  } else {
    const cur = players.find((p) => p.current);
    const curTeam = cur ? (cur.side === 'enemy' ? '상대 팀' : '우리 팀') : '';
    statusEl.textContent = d.yourTurn ? '🎯 내가 캐릭터를 고를 차례예요!' : (cur ? `${curTeam} ${cur.name} 님이 고르는 중...` : '');
    infoEl.textContent = `고르는 순서(번호): ${d.firstSide === 'mine' ? '우리 팀' : '상대 팀'} 1명 → ${d.firstSide === 'mine' ? '상대 팀' : '우리 팀'} 2명 → 마지막은 처음 고른 팀의 남은 1명 · 이미 뽑힌/벤된 캐릭터는 고를 수 없어요`;
    if (d.yourTurn) addButtons((id) => socket.emit('duoPick', { characterId: id }));
  }
  ddEndsAt = Date.now() + (d.endsInMs || 0);
  const timerEl = document.getElementById('ddTimer');
  const tick = () => {
    const sec = Math.max(0, Math.ceil((ddEndsAt - Date.now()) / 1000));
    timerEl.textContent = sec;
    timerEl.classList.toggle('urgent', sec <= 5);
  };
  tick();
  if (ddTimerInterval) clearInterval(ddTimerInterval);
  ddTimerInterval = setInterval(tick, 250);
});
// 거의 동시에 같은 캐릭터를 벤해서 내 요청이 거절됨: 서버가 최신 벤 목록을 다시 보내 주므로(버튼이 다시 켜짐) 안내만 표시
socket.on('duoBanRejected', (d) => {
  const infoEl = document.getElementById('ddInfo');
  if (infoEl) { infoEl.textContent = '⚠ ' + ((d && d.message) || '다른 캐릭터를 골라 주세요.'); infoEl.style.color = '#ff9d9d'; setTimeout(() => { infoEl.style.color = ''; }, 3000); }
});
// 누가 나가는 등으로 벤/픽 중에 취소됨 (기록 없음) -> 메인 화면으로
socket.on('duoDraftCancelled', (d) => {
  closeDuoDraft();
  document.getElementById('matchingOverlay').classList.remove('open');
  document.getElementById('modeOverlay').style.display = 'flex';
  alert((d && d.message) || '2:2 매칭이 취소됐어요.');
});
// 경쟁전 결과: 점수 증감과 티어 변화를 결과 화면에 표시
socket.on('rankedResult', (r) => {
  if (!r) return;
  if (currentProfile) { currentProfile.rankedScore = r.score; if (currentProfile.rankedRoad) currentProfile.rankedRoad.score = r.score; updateRankedCard(); updateRankedRoadUI(); }
  const sign = r.delta > 0 ? '+' : (r.delta < 0 ? '' : '±');
  let text = `  |  🏆 경쟁전 ${sign}${r.delta}점 (${r.icon} ${r.tierName} · ${Number(r.score).toLocaleString()}점)`;
  if (r.tierChange > 0) text += `  ⬆ ${r.tierName} 승급!`;
  else if (r.tierChange < 0) text += `  ⬇ ${r.tierName} 강등`;
  const descEl = document.getElementById('matchResultDesc');
  const open = document.getElementById('matchResultOverlay').classList.contains('open');
  if (descEl && open) descEl.textContent += text;
  else alert(text.replace(/^\s*\|\s*/, ''));
});

socket.on('findMatchError', (data) => {
  document.getElementById('matchingOverlay').classList.remove('open');
  alert((data && data.message) || '매칭을 시작할 수 없습니다.');
  if (selectedMode === '2v2' || selectedMode === 'ranked') goToModeSelect(); // 캐릭터를 미리 고르지 않는 모드는 메인 화면으로
  else goToCharacterSelect();
});

let selectedMode = '1v1';
let selectedAiDifficulty = 'hard'; // AI전은 난이도 구분 없이 항상 'hard'(강한 AI)

function goToModeSelect() {
  document.getElementById('joinOverlay').style.display = 'none';
  document.getElementById('characterOverlay').style.display = 'none';
  document.getElementById('modeOverlay').style.display = 'flex';
}

// 캐릭터 선택 화면 → 메인(모드 선택) 화면으로 돌아가기 (버튼 또는 Esc 키)
document.getElementById('backToModeBtn').addEventListener('click', goToModeSelect);
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (document.getElementById('characterOverlay').style.display !== 'flex') return;
  goToModeSelect();
});

document.querySelectorAll('.mode-card').forEach((card) => {
  card.addEventListener('click', () => {
    if (serverPauseInfo.on) { alert(serverPauseInfo.message || '서버 점검 중입니다. 잠시 후 다시 시도해주세요.'); return; }
    selectedMode = card.getAttribute('data-mode');
    if (selectedMode === 'ai' || selectedMode === 'ai2v2' || selectedMode === 'aiShowdown') selectedAiDifficulty = 'hard';
    if (selectedMode === 'boss') { // 보스전은 하루 1번만 도전 가능 (최종 확인은 서버가 함)
      const bi = currentProfile && currentProfile.boss;
      if (bi && bi.used) { alert('오늘의 보스전은 이미 도전했어요!\n내일 다시 도전할 수 있어요.'); return; }
    }
    if (selectedMode === 'ranked') { // 경쟁전: 캐릭터는 매칭된 뒤 선택 단계에서 고르므로 바로 대기열로
      const el = currentProfile && currentProfile.rankedEligibility; // 참가 조건 (최종 확인은 서버가 함)
      if (el && !el.ok) { alert(`경쟁전은 Lv.${el.level} 이상 캐릭터를 ${el.need}개 이상 보유해야 참가할 수 있어요.\n(현재 ${el.have}개)`); return; }
      document.getElementById('modeOverlay').style.display = 'none';
      requestMatch();
      return;
    }
    if (selectedMode === '2v2') { // 사람과 하는 2:2: 캐릭터는 매칭된 뒤 벤/픽 단계에서 고르므로 바로 대기열로
      const el = currentProfile && currentProfile.duoEligibility;
      if (el && !el.ok) { alert(`2:2는 캐릭터를 ${el.need}개 이상 보유해야 참가할 수 있어요. (현재 ${el.have}개)`); return; } // 서버도 한 번 더 확인함
      document.getElementById('modeOverlay').style.display = 'none';
      requestMatch();
      return;
    }
    goToCharacterSelect();
  });
});

function goToCharacterSelect() {
  document.getElementById('modeOverlay').style.display = 'none';
  document.getElementById('joinOverlay').style.display = 'none';
  renderCharacterList();
  document.getElementById('characterOverlay').style.display = 'flex';
}

// 서버가 내려준 실제 캐릭터 스펙(체력/공격/궁극기/가젯 설명)을 선택 화면 데이터에 덮어쓴다.
// 색상만 클라이언트에서 정하고, 수치와 설명은 항상 서버(게임 내 실제 값)를 따른다.
function applyServerCharacterInfo() {
  const info = currentProfile && currentProfile.characters;
  if (!info) return;
  for (const id in info) {
    const sc = info[id];
    let c = CHARACTERS.find((x) => x.id === id);
    if (!c) { c = { id, color: '#888' }; CHARACTERS.push(c); } // 서버에만 있는 새 캐릭터도 자동으로 표시
    c.name = sc.name;
    c.maxHp = sc.maxHp;
    c.moveSpeedLabel = sc.moveSpeedLabel || '보통';
    c.basic = sc.basic;
    c.ultimate = sc.ultimate;
    if (sc.gadget) c.gadget = sc.gadget; else delete c.gadget;
  }
}

function fmtPct(m) { return `+${Math.round((m - 1) * 1000) / 10}%`; } // 배율 1.035 -> '+3.5%'

const expandedCharIds = new Set(); // '자세한 설명'을 펼쳐 둔 캐릭터 id (목록이 다시 그려져도 유지)
function renderCharacterList() {
  applyServerCharacterInfo();
  const list = document.getElementById('characterList');
  list.innerHTML = CHARACTERS.map((c) => {
    const owned = isCharacterUnlocked(c.id);
    const price = (currentProfile && currentProfile.prices && currentProfile.prices[c.id]) || 0;
    const canAfford = !!currentProfile && currentProfile.coins >= price;
    const trophies = (currentProfile && currentProfile.trophies && currentProfile.trophies[c.id]) || 0;
    const rk = rankInfo(trophies);
    const streak = (currentProfile && currentProfile.streaks && currentProfile.streaks[c.id]) || 0;
    const trophyLine = owned
      ? `<div class="trophy-line">${rk.cur.icon} ${escapeHtml(rk.cur.name)} · 🏆 ${trophies.toLocaleString()}${rk.next ? ` / ${rk.next.min.toLocaleString()}` : ' (최고 등급)'}${streak > 0 ? `<br>🔥 ${streak}연승 중` : ''}</div>`
      : '';
    // 강화(레벨): 서버가 알려준 레벨/강화표를 그대로 보여준다 (비용과 수치 계산은 모두 서버가 함)
    const lv = (currentProfile && currentProfile.levels && currentProfile.levels[c.id]) || 1;
    const table = (currentProfile && currentProfile.levelTable) || [];
    const maxLv = (currentProfile && currentProfile.maxLevel) || 1;
    const cur = table[lv - 1];
    const next = lv < maxLv ? table[lv] : null;
    const bonusLine = owned && cur && lv > 1 ? `<div class="bonus-line">💪 강화 보너스: 체력 ${fmtPct(cur.hp)} · 공격력 ${fmtPct(cur.atk)}</div>` : '';
    const equippedGears = owned ? ((currentProfile && currentProfile.gears) || []).filter((g) => g.charId === c.id) : [];
    const gearLine = equippedGears.length
      ? `<div class="bonus-line">⚙️ 기어 (${equippedGears.length}/${(currentProfile && currentProfile.gearMax) || 3}): ${equippedGears.map((g) => { const gi = gearInfoOf(g.gearId); return gi ? escapeHtml(gi.name) : ''; }).filter(Boolean).join(', ')}</div>`
      : '';
    const upgradeBtn = !owned || !table.length ? ''
      : next
        ? `<button class="upgrade-btn" data-upgrade-id="${c.id}" ${currentProfile.coins >= next.cost ? '' : 'disabled'}>⬆ 강화 Lv.${lv} → ${lv + 1} · 🪙 ${next.cost.toLocaleString()}${currentProfile.coins >= next.cost ? '' : ' (코인 부족)'}</button>`
        : `<button class="upgrade-btn" disabled>★ 최고 레벨</button>`;
    // 스킨: 서버가 알려준 스킨 목록/보유/장착 상태를 그대로 보여준다 (가격/보유 판단은 서버가 함)
    const charSkins = owned ? ((currentProfile && currentProfile.skinCatalog) || []).filter((k) => k.characterId === c.id && (!k.gemPrice || ((currentProfile && currentProfile.skins) || []).includes(k.id))) : []; // 💎 보석 스킨은 스킨 상점에서 사고, 보유하면 여기서 장착
    const ownedSkins = (currentProfile && currentProfile.skins) || [];
    const equippedSkin = (currentProfile && currentProfile.equippedSkins && currentProfile.equippedSkins[c.id]) || null;
    const skinBox = charSkins.length ? `
      <div class="skin-box">
        <div class="skin-title">🎨 스킨 (외형만 바뀌고 성능은 그대로예요)</div>
        ${charSkins.map((k) => {
          if (!ownedSkins.includes(k.id)) {
            const ok = !!currentProfile && currentProfile.coins >= k.price;
            return `<button class="skin-btn" data-skin-buy="${escapeHtml(k.id)}" ${ok ? '' : 'disabled'}>🎨 ${escapeHtml(k.name)} 스킨 · 🪙 ${k.price.toLocaleString()}${ok ? '' : ' (코인 부족)'}</button>`;
          }
          return equippedSkin === k.id
            ? `<button class="skin-btn on" data-skin-equip="${escapeHtml(k.id)}" data-skin-char="${c.id}" data-skin-off="1">✅ ${escapeHtml(k.name)} 스킨 장착 중 (눌러서 해제)</button>`
            : `<button class="skin-btn" data-skin-equip="${escapeHtml(k.id)}" data-skin-char="${c.id}">🎨 ${escapeHtml(k.name)} 스킨 장착하기</button>`;
        }).join('')}
      </div>` : '';
    // 하이퍼 차지: 최고 레벨을 찍고 코인으로 획득하면 영구히 사용 가능. 획득한 캐릭터는 아바타 주변에 보랏빛 불꽃이 타오른다
    const hyperInfo = (currentProfile && currentProfile.characters && currentProfile.characters[c.id] && currentProfile.characters[c.id].hyper) || null;
    const hyperOwned = !!(hyperInfo && owned && ((currentProfile && currentProfile.hypers) || []).includes(c.id));
    const hyperPrice = (currentProfile && currentProfile.hyperPrice) || 1000;
    const hyperReqLv = (currentProfile && currentProfile.hyperRequiredLevel) || maxLv;
    const hyperBox = hyperInfo && owned ? `
      <div class="hyper-box">
        <div class="hyper-title">⚡ ${escapeHtml(hyperInfo.name)}</div>
        <div class="hyper-desc">${escapeHtml(hyperInfo.desc)}</div>
        ${hyperOwned
          ? `<div class="hyper-state">✅ 획득 완료 (게임 중 스페이스바 / Q키 / ⚡ 버튼으로 발동)</div>`
          : lv >= hyperReqLv
            ? `<button class="hyper-btn" data-hyper-buy="${c.id}" ${currentProfile.coins >= hyperPrice ? '' : 'disabled'}>⚡ 하이퍼 차지 획득 · 🪙 ${hyperPrice.toLocaleString()}${currentProfile.coins >= hyperPrice ? '' : ' (코인 부족)'}</button>`
            : `<div class="hyper-state">🔒 Lv.${hyperReqLv} 달성 후 🪙 ${hyperPrice.toLocaleString()}로 획득 (현재 Lv.${lv})</div>`}
      </div>` : '';
    // 버피: 가진 버피 수에 따라 카드가 점점 화려해짐 (1개: 초록 테두리 / 2개: 무지개 테두리 회전 / 3개: 별가루까지). 서버가 알려준 목록을 그대로 보여줌
    const buffyCat = ((currentProfile && currentProfile.buffyCatalog) || []).filter((b) => b.charId === c.id);
    const buffyOwnedIds = (currentProfile && currentProfile.buffies) || [];
    const buffyHave = owned ? buffyCat.filter((b) => buffyOwnedIds.includes(b.id)) : [];
    const buffyN = buffyHave.length;
    const BUFFY_ICONS = { basic: '⚔️ 기본공격', gadget: '🔧 가젯', hyper: '⚡ 하이퍼' };
    const buffyStrip = owned && buffyCat.length ? `<div class="buffy-strip">${buffyCat.map((b) => `<span class="buffy-chip${buffyOwnedIds.includes(b.id) ? ' on' : ''}" title="${escapeHtml(b.desc)}">${buffyOwnedIds.includes(b.id) ? '' : '🔒 '}${BUFFY_ICONS[b.kind] || escapeHtml(b.name)}</span>`).join('')}</div>` : '';
    const buffyLines = buffyHave.map((b) => `<div class="buffy-line">🧪 ${escapeHtml(b.name)}: ${escapeHtml(b.desc)}</div>`).join('');
    const buffySparkles = buffyN >= 3 ? '<div class="buffy-sparkles"><i></i><i></i><i></i><i></i><i></i><i></i></div>' : '';
    const lvBadge = owned && table.length ? `<span class="lv-badge${next ? '' : ' max'}">Lv.${lv}</span>` : '';
    const action = owned
      ? `<div class="char-actions"><button data-char-id="${c.id}">선택</button>${upgradeBtn}</div>`
      : `<button class="locked-btn" data-unlock-id="${c.id}" ${canAfford ? '' : 'disabled'}>🔒 🪙 ${price.toLocaleString()} ${canAfford ? '잠금해제' : '(코인 부족)'}</button>`;
    return `
    <div class="char-card${owned ? '' : ' locked'}${owned && table.length && !next ? ' maxlv' : ''}${buffyN ? ` has-buffy buffy-${buffyN}` : ''}">
      ${buffySparkles}
      ${fireWrap(`<div class="char-avatar" style="background:${equippedSkin && SKIN_LOOKS[equippedSkin] ? SKIN_LOOKS[equippedSkin].body : c.color};${equippedSkin && SKIN_LOOKS[equippedSkin] ? `box-shadow: inset 0 0 0 4px ${SKIN_LOOKS[equippedSkin].avatarRing || '#fff'};` : ''}">${escapeHtml(c.name.slice(0, 1))}</div>`, hyperOwned)}
      <h3>${escapeHtml(c.name)}${lvBadge}</h3>
      ${CHARACTER_ROLES[c.id] ? `<div class="role-badge role-${CHARACTER_ROLES[c.id]}">${ROLE_INFO[CHARACTER_ROLES[c.id]].icon} ${ROLE_INFO[CHARACTER_ROLES[c.id]].label}</div>` : ''}
      ${buffyStrip}
      ${trophyLine}
      <div class="stat-line">❤️ 체력: ${c.maxHp.toLocaleString()} · 👟 ${escapeHtml(c.moveSpeedLabel || '보통')}</div>
      <div class="stat-line">🎯 ${escapeHtml(c.basic.name)}${c.basic.damage ? `: ${c.basic.damage.toLocaleString()}` : ''}</div>
      <div class="stat-line">✨ ${escapeHtml(c.ultimate.name)}${c.ultimate.damage ? `: ${c.ultimate.damage.toLocaleString()}` : ''}</div>
      ${c.gadget ? `<div class="stat-line">🔧 ${escapeHtml(c.gadget.name)}</div>` : ''}
      <button type="button" class="detail-btn" data-detail-id="${c.id}">${expandedCharIds.has(c.id) ? '▲ 간단히 보기' : '▼ 자세한 설명'}</button>
      <div class="char-details"${expandedCharIds.has(c.id) ? '' : ' hidden'}>
        ${bonusLine}
        ${gearLine}
        ${buffyLines}
        <div class="stat-line">🎯 ${escapeHtml(c.basic.name)}${c.basic.damage ? `: ${c.basic.damage.toLocaleString()}` : ''}${c.basic.desc ? ` (${escapeHtml(c.basic.desc)})` : ''}</div>
        <div class="stat-line">✨ ${escapeHtml(c.ultimate.name)}${c.ultimate.damage ? `: ${c.ultimate.damage.toLocaleString()}` : ''}${c.ultimate.desc ? ` (${escapeHtml(c.ultimate.desc)})` : ''}</div>
        ${c.gadget ? `<div class="stat-line">🔧 ${escapeHtml(c.gadget.name)}${c.gadget.desc ? ` (${escapeHtml(c.gadget.desc)})` : ''}</div>` : ''}
        ${skinBox}
        ${hyperBox}
      </div>
      ${action}
    </div>`;
  }).join('');

  list.querySelectorAll('button[data-char-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedCharacterId = btn.getAttribute('data-char-id');
      doJoin();
    });
  });

  list.querySelectorAll('button[data-detail-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-detail-id');
      const box = btn.parentElement.querySelector('.char-details');
      if (!box) return;
      const opening = box.hasAttribute('hidden');
      if (opening) { box.removeAttribute('hidden'); expandedCharIds.add(id); } else { box.setAttribute('hidden', ''); expandedCharIds.delete(id); }
      btn.textContent = opening ? '▲ 간단히 보기' : '▼ 자세한 설명';
    });
  });

  list.querySelectorAll('button[data-upgrade-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-upgrade-id');
      const c = CHARACTERS.find((x) => x.id === id);
      const lv = (currentProfile.levels && currentProfile.levels[id]) || 1;
      const next = currentProfile.levelTable[lv];
      if (!next) return;
      if (!confirm(`${c.name}을(를) Lv.${lv} → Lv.${lv + 1}로 강화할까요?\n체력 ${fmtPct(next.hp)} · 공격력 ${fmtPct(next.atk)}\n비용: 🪙 ${next.cost.toLocaleString()}`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('upgradeCharacter', { characterId: id }, (err, res) => {
        if (err || !res) { alert('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderCharacterList(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        if (!res.ok) alert(res.message || '강화에 실패했습니다.');
        renderCharacterList();
      });
    });
  });

  list.querySelectorAll('button[data-skin-buy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-skin-buy');
      const k = ((currentProfile && currentProfile.skinCatalog) || []).find((x) => x.id === id);
      if (!k) return;
      if (!confirm(`${k.name} 스킨을 🪙 ${k.price.toLocaleString()} 코인으로 구매할까요?\n${k.desc}\n(구매 후 '장착하기'를 눌러야 적용돼요)`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('buySkin', { skinId: id }, (err, res) => {
        if (err || !res) { alert('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderCharacterList(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        alert(res.message || (res.ok ? '구매 완료!' : '스킨 구매에 실패했습니다.'));
        renderCharacterList();
      });
    });
  });

  list.querySelectorAll('button[data-hyper-buy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-hyper-buy');
      const c = CHARACTERS.find((x) => x.id === id);
      const info = currentProfile && currentProfile.characters && currentProfile.characters[id] && currentProfile.characters[id].hyper;
      const price = (currentProfile && currentProfile.hyperPrice) || 1000;
      if (!c || !info) return;
      if (!confirm(`${c.name}의 ${info.name}를 🪙 ${price.toLocaleString()} 코인으로 획득할까요?\n${info.desc}`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('buyHyper', { characterId: id }, (err, res) => {
        if (err || !res) { alert('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderCharacterList(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        alert(res.message || (res.ok ? '획득 완료!' : '하이퍼 차지 획득에 실패했습니다.'));
        renderCharacterList();
      });
    });
  });

  list.querySelectorAll('button[data-skin-equip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const skinId = btn.getAttribute('data-skin-equip');
      const characterId = btn.getAttribute('data-skin-char');
      const off = btn.getAttribute('data-skin-off') === '1'; // 이미 장착 중이면 해제(기본 스킨으로)
      btn.disabled = true;
      socket.timeout(8000).emit('equipSkin', { characterId, skinId: off ? null : skinId }, (err, res) => {
        if (err || !res) { alert('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderCharacterList(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        if (!res.ok) alert(res.message || '스킨 장착에 실패했습니다.');
        renderCharacterList();
      });
    });
  });

  list.querySelectorAll('button[data-unlock-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-unlock-id');
      const c = CHARACTERS.find((x) => x.id === id);
      const price = currentProfile.prices[id];
      if (!confirm(`${c.name}을(를) 🪙 ${price} 코인으로 잠금해제할까요?`)) return;
      btn.disabled = true;
      socket.timeout(8000).emit('unlockCharacter', { characterId: id }, (err, res) => {
        if (err || !res) { alert('서버 응답이 없습니다. 잠시 후 다시 시도해주세요.'); renderCharacterList(); return; }
        if (res.profile) { currentProfile = res.profile; updateProfileUI(); }
        if (!res.ok) alert(res.message || '잠금해제에 실패했습니다.');
        renderCharacterList();
      });
    });
  });
}

let myName = 'Player';
let myTeam = null;      // 'A' 또는 'B' - matchFound에서 갱신됨
let matchMode = '1v1';  // 'matchFound'에서 서버가 알려주는 실제 매치 모드로 갱신됨
let matchWinScore = 5;  // 팀이 승리하는 데 필요한 누적 킬 수. matchFound에서 갱신됨
let matchGameMode = 'knockout'; // 게임 종류: 'knockout'(녹아우) / 'gatekeeper'(문지기). 투표 결과(modeVoteResult)와 매 상태(state)로 갱신됨
let voteState = null;           // 매칭 직후 게임 모드 투표 진행 상태 { resolved, myVote, counts }
const GAME_MODE_NAMES = { knockout: '녹아우', gatekeeper: '문지기', gemgrab: '쨍그랩' };
let matchRounds = null;     // 녹아우 2:2·3:3 라운드제면 { max, toWin }. modeVoteResult 로 알려줌 (아니면 null)
// 쨍그랩 모드: 중앙 구멍에서 5초마다 나오는 보라색 보석. 서버가 바뀔 때만 'gems' 이벤트로 목록을 보내준다
let matchGemHoldMs = 10000; // 보석을 matchGemWin개 이상 가진 채 이 시간 동안 유지해야 승리
let matchGemWin = 15;   // 팀 보석이 이 수가 되면 승리 (modeVoteResult 로 서버가 알려줌)
let matchHole = null;   // 중앙 구멍 { x, y, r }
let gemList = [];       // 바닥에 있는 보석들 { id, x, y, fx, fy } (x,y=착지 위치, fx,fy=튀어나온 위치)
let gemNextAt = 0;      // 다음 보석이 나올 시각 (클라이언트 시계 기준)
const gemSeen = {};     // 보석 id -> 처음 본 시각 (튀어나오는 연출용)
let prevMyGems = 0;     // 내 보석 수가 늘었을 때 효과음을 내기 위한 기록
let matchIsAi = false;  // AI 대결 여부. matchFound에서 갱신됨
let drinkList = [];     // 쏘우다운: 바닥의 에너지 드링크 [{id,x,y,fx,fy}]
const drinkSeen = {};   // 드링크 id -> 처음 본 시각 (튀어나오는 연출용)
let matchIsTraining = false; // 훈련장 여부. matchFound에서 갱신됨 (훈련장은 직접 '나가기'를 눌러야 끝남)
let matchBossInfo = null; // 보스전 정보 { name, emoji, hp, jumpRadius, ... } (보스전이 아니면 null)
let matchLives = 0;        // 보스전 시작 목숨 수
let matchAiInfo = null; // AI 대결 난이도 정보 { id, name, coinReward, trophyReward }. matchFound에서 갱신됨

function doJoin() {
  myName = (currentProfile && currentProfile.username) || 'Player';
  document.getElementById('characterOverlay').style.display = 'none';
  requestMatch();
}

// 대기열에 등록 요청을 보내고 매칭 대기 화면을 띄운다
function requestMatch() {
  document.getElementById('matchResultOverlay').classList.remove('open');
  document.getElementById('matchingStatus').textContent =
    selectedMode === '2v2' ? '⚔️ 2:2 상대를 찾는 중입니다... (4명이 모이면 벤/픽으로 캐릭터를 골라요)' : selectedMode === 'ranked' ? '🏆 경쟁전 상대를 찾는 중입니다...' : selectedMode === 'ai' ? 'AI 상대를 준비하는 중입니다...' : selectedMode === 'ai2v2' ? 'AI 팀원과 상대를 준비하는 중입니다...' : selectedMode === 'training' ? '🎯 훈련장을 준비하는 중입니다...' : selectedMode === 'boss' ? '👹 보스를 불러오는 중입니다...' : selectedMode === '3v3' ? '3:3 상대를 찾는 중입니다...' : selectedMode === '2v2' ? '2:2 상대를 찾는 중입니다...' : '1:1 상대를 찾는 중입니다...';
  if (selectedMode === 'showdown') document.getElementById('matchingStatus').textContent = '🥤 쏘우다운 참가자를 찾는 중입니다... (5명이 모이면 시작)';
  if (selectedMode === 'aiShowdown') document.getElementById('matchingStatus').textContent = 'AI 4명을 준비하는 중입니다...';
  document.getElementById('matchingOverlay').classList.add('open');
  if (selectedMode === 'ranked') socket.emit('findRankedMatch'); // 점수는 서버 저장소 기준, 캐릭터는 매칭 후 선택
  else if (selectedMode === 'boss') socket.emit('findBossMatch', { characterId: selectedCharacterId }); // 보스전: 하루 1번만 도전 가능 (서버가 확인)
  else if (selectedMode === 'training') socket.emit('findTrainingMatch', { characterId: selectedCharacterId }); // 훈련장: 대기열 없이 바로 시작, 보상/기록 없음
  else if (selectedMode === 'aiShowdown') socket.emit('findAiMatch', { characterId: selectedCharacterId, difficulty: selectedAiDifficulty, mode: 'showdown' }); // AI 쏘우다운: 나 + AI 4명 개인전
  else if (selectedMode === 'ai2v2') socket.emit('findAiMatch', { characterId: selectedCharacterId, difficulty: selectedAiDifficulty, mode: '2v2' }); // AI 2:2: 내 편 AI 1명 + 상대 AI 2명, 대기열 없이 바로 시작
  else if (selectedMode === 'ai') socket.emit('findAiMatch', { characterId: selectedCharacterId, difficulty: selectedAiDifficulty }); // AI 대결: 대기열 없이 바로 시작. 이기면 난이도별 코인 + 고정 트로피
  else socket.emit('findMatch', { name: myName, characterId: selectedCharacterId, mode: selectedMode });
}

document.getElementById('cancelMatchBtn').addEventListener('click', () => {
  socket.emit('cancelFindMatch');
  document.getElementById('matchingOverlay').classList.remove('open');
  document.getElementById('modeOverlay').style.display = 'flex';
});

document.getElementById('rematchBtn').addEventListener('click', () => {
  requestMatch();
});

document.getElementById('backToMenuBtn').addEventListener('click', () => {
  document.getElementById('matchResultOverlay').classList.remove('open');
  document.getElementById('modeOverlay').style.display = 'flex';
});

document.getElementById('trainingRefillBtn').addEventListener('click', () => { socket.emit('trainingRefill'); canvas.focus(); });
document.getElementById('trainingLeaveBtn').addEventListener('click', () => { socket.emit('leaveTraining'); });

socket.on('queueUpdate', (data) => {
  const waiting = data && data.waiting ? data.waiting : 1;
  const needed = data && data.needed ? data.needed : 2;
  document.getElementById('matchingStatus').textContent =
    `${data && data.mode === 'ranked' ? '🏆 경쟁전 · ' : ''}대기 인원 ${waiting} / ${needed}명...`;
});

// ===== 대결(VS) 화면 =====
let countdownEndsAt = 0; // 이 시각(ms) 전까지는 대결 화면 - 이동/공격/스킬 입력을 막는다
let vsTimer = null;
function inCountdown() { return Date.now() < countdownEndsAt; }

function vsCardHtml(r, isMe, side) {
  const ch = CHARACTERS.find((c) => c.id === r.characterId);
  const color = r.boss ? '#6a1b9a' : (ch ? ch.color : '#777');
  const rk = rankInfo(r.trophies || 0);
  return `<div class="vs-card ${side}">
    <div class="vs-avatar" style="background:${color}">${escapeHtml((r.characterName || (ch && ch.name) || '?').slice(0, 1))}</div>
    <div class="vs-name">${escapeHtml(r.name)}${isMe ? ' (나)' : ''}</div>
    ${r.title ? `<div class="vs-title">『${escapeHtml(r.title)}』</div>` : ''}
    <div class="vs-char">${escapeHtml(r.characterName || (ch && ch.name) || '')}</div>
    ${r.boss ? `<div class="vs-trophy">👹 오늘의 보스</div>` : r.ai
      ? `<div class="vs-trophy">🤖 AI 상대 · Lv.${r.level || 1}</div>`
      : `<div class="vs-trophy">${rk.cur.icon || ''} ${escapeHtml(rk.cur.name || '')} · 🏆 ${(r.trophies || 0).toLocaleString()} · Lv.${r.level || 1}</div>
    <div class="vs-device ${r.device === 'mobile' ? 'mobile' : 'desktop'}">${DEVICE_LABEL[r.device] || DEVICE_LABEL.desktop}</div>`}
  </div>`;
}

function hideVersusScreen() {
  if (vsTimer) { clearInterval(vsTimer); vsTimer = null; }
  document.getElementById('versusOverlay').classList.remove('open');
}

function showVersusScreen(data) {
  const roster = data.roster || [];
  for (const k in matchDevices) delete matchDevices[k];
  roster.forEach((r) => { matchDevices[r.id] = r.device === 'mobile' ? 'mobile' : 'desktop'; });
  const mine = roster.filter((r) => r.team === data.team);
  const enemy = roster.filter((r) => r.team !== data.team);
  const compactVs = Math.max(mine.length, enemy.length) >= 3; // 3:3은 카드 3장이 세로로 쌓이므로 작게
  document.getElementById('vsMySide').classList.toggle('compact', compactVs);
  document.getElementById('vsEnemySide').classList.toggle('compact', compactVs);
  document.getElementById('vsMySide').innerHTML =
    '<div class="vs-side-label">' + (data.mode === 'showdown' ? '나' : '우리 팀') + '</div>' + mine.map((r) => vsCardHtml(r, r.id === data.id, 'me')).join('');
  document.getElementById('vsEnemySide').innerHTML =
    '<div class="vs-side-label">' + (data.mode === 'showdown' ? '상대 4명 (개인전)' : '상대 팀') + '</div>' + enemy.map((r) => vsCardHtml(r, false, 'enemy')).join('');

  countdownEndsAt = Date.now() + (data.startsInMs || 0);
  const cdEl = document.getElementById('vsCountdown');
  document.getElementById('versusOverlay').classList.add('open');
  if (vsTimer) clearInterval(vsTimer);
  const tick = () => {
    const left = countdownEndsAt - Date.now();
    if (left <= 0) {
      if (voteState && !voteState.resolved) { cdEl.textContent = '집계 중...'; return; } // 투표 결과가 도착할 때까지 기다림
      cdEl.textContent = 'START!';
      if (matchGameMode === 'showdown' && joined) showStartBanner('🥤 상자를 부수고 에너지 드링크를 모아 마지막까지 살아남으세요!');
      if (matchGameMode === 'gatekeeper' && joined) showStartBanner('문을 지키고, 상대를 쥑이뿌세요!!'); // 문지기 모드 시작 안내
      if (matchGameMode === 'gemgrab' && joined) showStartBanner(`보라색 보석 ${matchGemWin}개 이상을 ${Math.round(matchGemHoldMs / 1000)}초 동안 유지하세요!`); // 쨍그랩 모드 시작 안내
      if (matchGameMode === 'boss' && joined) showStartBanner(`👹 ${matchBossInfo ? matchBossInfo.name : '보스'}를 쓰러뜨리세요! 목숨은 ${matchLives}개!`); // 보스전 시작 안내
      if (matchGameMode === 'knockout' && matchRounds && joined) showStartBanner(`⚔ 라운드 1 시작! 죽으면 이번 라운드가 끝날 때까지 부활 못 해요 (${matchRounds.max}라운드 중 ${matchRounds.toWin}승)`); // 녹아우 라운드제 안내
      clearInterval(vsTimer); vsTimer = null;
      setTimeout(() => { if (!vsTimer) document.getElementById('versusOverlay').classList.remove('open'); }, 400);
      return;
    }
    cdEl.textContent = (voteState && !voteState.resolved ? '투표 ' : '') + Math.ceil(left / 1000);
  };
  tick();
  vsTimer = setInterval(tick, 100);
}

// 경기가 시작될 때 화면 가운데에 크게 뜨는 안내 문구 (약 3초 뒤 사라짐)
function showStartBanner(text) {
  const el = document.getElementById('startBanner');
  if (!el) return;
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth; // 애니메이션을 처음부터 다시 재생
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 3100);
}

// ===== 게임 모드 투표 (매칭 직후 대결 화면 안에서 진행) =====
function setupVoteUi(vote) {
  const el = document.getElementById('vsVote');
  if (!vote) {
    voteState = null;
    el.classList.remove('open');
    el.innerHTML = '';
    return;
  }
  voteState = { resolved: false, myVote: null, counts: { knockout: 0, gatekeeper: 0, gemgrab: 0 }, options: vote.options || [], mapOptions: vote.maps || [], myMapVote: null, mapCounts: {} };
  el.classList.add('open');
  renderVoteUi();
}

// 맵 투표 버튼에 쓰는 작은 미리보기: 벽(회색)과 덤불(초록)을 그대로 축소해서 그린다
function mapThumbSvg(m) {
  const th = MAP_THEMES[m.id] || MAP_THEMES.default;
  const rects = (list, fill) => (list || []).map((r) => `<rect x="${r.x}" y="${r.y}" width="${r.width}" height="${r.height}" fill="${fill}"/>`).join('');
  return `<svg viewBox="0 0 ${ARENA_WIDTH} ${ARENA_HEIGHT}" xmlns="http://www.w3.org/2000/svg"><rect width="${ARENA_WIDTH}" height="${ARENA_HEIGHT}" fill="${th.thumbFloor}"/>${rects((m.walls || []).filter((r) => r.isWater), th.thumbWater || '#3b97e3')}${rects(m.bushes, th.thumbBush)}${rects((m.walls || []).filter((r) => !r.isWater), th.thumbWall)}</svg>`;
}

function renderVoteUi(result) {
  const el = document.getElementById('vsVote');
  if (!voteState) return;
  const btns = voteState.options.map((o) => {
    const cls = ['vote-btn'];
    if (voteState.myVote === o.id) cls.push('mine');
    if (result && result.gameMode === o.id) cls.push('chosen');
    return `<button class="${cls.join(' ')}" data-mode="${o.id}" ${voteState.resolved ? 'disabled' : ''}>
      <span class="vote-name">${escapeHtml(o.name)}</span>
      <span class="vote-desc">${escapeHtml(o.desc)}</span>
      <span class="vote-count">${voteState.counts[o.id] || 0}표</span>
    </button>`;
  }).join('');
  const mapBtns = (voteState.mapOptions || []).map((m) => {
    const cls = ['map-btn'];
    if (voteState.myMapVote === m.id) cls.push('mine');
    if (result && result.mapId === m.id) cls.push('chosen');
    return `<button class="${cls.join(' ')}" data-map="${escapeHtml(m.id)}" ${voteState.resolved ? 'disabled' : ''}>
      ${mapThumbSvg(m)}
      <span class="map-name">${escapeHtml(m.name)}</span>
      <span class="vote-count">${(voteState.mapCounts || {})[m.id] || 0}표</span>
    </button>`;
  }).join('');
  const mapSection = mapBtns ? `<div class="vote-sub-title">${result ? '맵 결정' : '어떤 맵에서 할까요?'}</div><div class="map-options">${mapBtns}</div>` : '';
  let note = '표가 같으면 무작위로 정해져요';
  if (result) note = `🎮 ${escapeHtml(result.gameModeName)} 모드${result.tie ? '(동표라서 무작위)' : ''}${result.mapName ? ` · 🗺 ${escapeHtml(result.mapName)} 맵${result.mapTie ? '(동표라서 무작위)' : ''}` : ''}으로 결정!`;
  else if (voteState.myVote || voteState.myMapVote) note = '투표했어요! 다른 사람이 정할 때까지 바꿀 수 있어요 (모드와 맵 모두 투표하면 바로 시작해요)';
  el.innerHTML = `<div class="vote-title">${result ? '게임 모드 결정' : '어떤 모드로 할까요?'}</div><div class="vote-options">${btns}</div>${mapSection}<div class="vote-note">${note}</div>`;
  if (!voteState.resolved) {
    el.querySelectorAll('.vote-btn').forEach((b) => {
      b.addEventListener('click', () => {
        voteState.myVote = b.dataset.mode;
        socket.emit('voteMode', { mode: b.dataset.mode });
        renderVoteUi();
      });
    });
    el.querySelectorAll('.map-btn').forEach((b) => {
      b.addEventListener('click', () => {
        voteState.myMapVote = b.dataset.map;
        socket.emit('voteMap', { mapId: b.dataset.map });
        renderVoteUi();
      });
    });
  }
}

socket.on('modeVoteUpdate', (data) => {
  if (!voteState || voteState.resolved) return;
  voteState.counts = data.counts || voteState.counts;
  voteState.mapCounts = data.mapCounts || voteState.mapCounts;
  renderVoteUi();
});

// 쨍그랩: 바닥에 있는 보석 목록 (서버는 보석이 생기거나/주워지거나/떨어졌을 때만 보내줌)
socket.on('drinks', (data) => { // 쏘우다운: 바닥의 에너지 드링크 목록 (생기거나/주워질 때만 옴)
  drinkList = (data.list || []).map((g) => ({ id: g[0], x: g[1], y: g[2], fx: g[3], fy: g[4] }));
  const alive = {};
  for (const g of drinkList) { alive[g.id] = true; if (!drinkSeen[g.id]) drinkSeen[g.id] = Date.now(); }
  for (const id in drinkSeen) if (!alive[id]) delete drinkSeen[id];
});
socket.on('gems', (data) => {
  gemList = (data.list || []).map((g) => ({ id: g[0], x: g[1], y: g[2], fx: g[3], fy: g[4] }));
  gemNextAt = Date.now() + (data.nextInMs || 0);
  const alive = {};
  for (const g of gemList) { alive[g.id] = true; if (!gemSeen[g.id]) gemSeen[g.id] = Date.now(); }
  for (const id in gemSeen) if (!alive[id]) delete gemSeen[id];
});

// ===== 녹아우 라운드제 (2:2, 3:3) =====
// 라운드가 끝나면: 결과를 잠깐 보여주고(모두 입력 잠금) -> 모두 시작 위치/풀 체력으로 돌아가 카운트다운 -> 다음 라운드
socket.on('roundOver', (data) => {
  const rw = data.roundWins || { A: 0, B: 0 };
  const won = data.winnerTeam === myTeam;
  const mine = rw[myTeam] || 0, opp = rw[myTeam === 'A' ? 'B' : 'A'] || 0;
  countdownEndsAt = Date.now() + (data.startsInMs || 0); // 다음 라운드가 시작될 때까지 입력 잠금 (결과 화면 + 카운트다운)
  ultimateArmed = false; gadgetArmed = false;
  chargeLocal = false;
  const cb = document.getElementById('chargeBar'); if (cb) cb.style.display = 'none';
  showStartBanner(`${won ? '🏆 라운드 승리!' : '💀 라운드 패배...'} (${data.round}라운드 · 우리 ${mine} : ${opp} 상대)`);
  if (won) SFX.ultimateReady(); else SFX.death();
});
socket.on('roundStart', (data) => {
  countdownEndsAt = Date.now() + (data.startsInMs || 0);
  wasAlive = false; // 서버가 모두를 시작 위치로 옮기므로 내 위치도 다시 맞춤
  showStartBanner(`⚔ ${data.round}라운드 — 준비하세요!`);
});

socket.on('modeVoteResult', (data) => {
  matchGameMode = data.gameMode || 'knockout';
  if (data.winScore) matchWinScore = data.winScore;
  matchGemWin = data.gemWin || 15;
  matchGemHoldMs = data.gemHoldMs || 10000;
  matchHole = data.hole || null;
  matchRounds = data.rounds || null;
  // 투표로 정해진 맵으로 교체: 벽/덤불을 바꾸고, 서버가 옮겨준 새 스폰 위치로 내 위치도 다시 맞춘다
  if (data.walls) WALLS = data.walls;
  if (data.bushes) BUSHES = data.bushes;
  if (data.mapId) currentMapId = data.mapId;
  wasAlive = false;
  countdownEndsAt = Date.now() + (data.startsInMs || 0); // 결과를 보여준 뒤 카운트다운
  if (voteState) {
    voteState.resolved = true;
    voteState.counts = data.counts || voteState.counts;
    voteState.mapCounts = data.mapCounts || voteState.mapCounts;
    renderVoteUi(data);
  } else if (data.preset) { // 벤/픽 전에 이미 정해진 모드/맵 (투표 없음): 대결 화면에 한 줄 안내
    const el = document.getElementById('vsVote');
    if (el) { el.classList.add('open'); el.innerHTML = `<div class="vote-title">이번 판</div><div class="vote-note">🎮 ${escapeHtml(data.gameModeName || '')} 모드 · 🗺 ${escapeHtml(data.mapName || '')} 맵 (벤/픽 전에 무작위로 정해졌어요)</div>`; }
  }
});

// 경기 중 화면 위쪽: 현재 모드 이름 + (문지기 모드일 때) 양 팀 문의 체력
function updateGateHud(state) {
  const el = document.getElementById('gateHud');
  if (!el) return;
  if (!joined || !myTeam) { el.style.display = 'none'; return; }
  const mode = state.gameMode || matchGameMode;
  matchGameMode = mode;
  const modeLabel = matchIsTraining ? '🎯 훈련장 — 허수아비는 쓰러지지 않아요. 마음껏 연습하세요!'
    : mode === 'showdown' ? (() => {
        const ps = Object.values(state.players || {}).filter((q) => q.alive && !q.isCompanion);
        const me0 = (state.players || {})[myId];
        return `🥤 쏘우다운 — 남은 인원 ${ps.length}명 · 내 드링크 ${(me0 && me0.drinks) || 0}개`;
      })()
    : mode === 'gatekeeper' ? '🚪 문지기 — 상대 문을 먼저 부수면 승리!'
    : mode === 'gemgrab' ? `💎 쨍그랩 — 팀 보석 ${matchGemWin}개 이상을 ${Math.round(matchGemHoldMs / 1000)}초 유지하면 승리!`
    : mode === 'boss' ? `👹 보스전 — 보스를 쓰러뜨리세요! (목숨 ${matchLives}개)`
    : (mode === 'knockout' && state.round) ? `⚔ 녹아우 — ${state.round.n}라운드 / 먼저 ${state.round.toWin}승 (우리 ${state.round[myTeam] || 0} : ${state.round[myTeam === 'A' ? 'B' : 'A'] || 0} 상대)`
    : `⚔ 녹아우 — ${matchWinScore}킬 선취`;
  let html = `<div class="gate-mode">${modeLabel}</div>`;
  if (mode === 'gemgrab') {
    // 팀원이 가진 보석을 합친 수 (죽으면 떨구므로 0이 됨)
    const totals = { A: 0, B: 0 };
    for (const pid in (state.players || {})) { const pl = state.players[pid]; if (totals[pl.team] != null) totals[pl.team] += pl.gems || 0; }
    const enemyTeam = myTeam === 'A' ? 'B' : 'A';
    const gbar = (n, label, cls) => `<div class="gate-bar ${cls} gemb"><div class="gate-bar-label"><span>${label}</span><span>💎 ${n} / ${matchGemWin}</span></div><div class="gate-bar-track"><div class="gate-bar-fill" style="width:${Math.max(0, Math.min(100, (n / matchGemWin) * 100))}%"></div></div></div>`;
    html += `<div class="gate-bars">${gbar(totals[myTeam] || 0, '우리 팀', 'mine')}${gbar(totals[enemyTeam] || 0, '상대 팀', 'enemy')}</div>`;
    // 보석 15개 이상을 채우면 유지 타이머 표시 (서버가 팀별 남은 시간(ms)을 보내줌)
    const hold = state.gemHold || {};
    const myLeft = hold[myTeam], enLeft = hold[enemyTeam];
    if (myLeft != null) html += `<div class="gem-hold mine">⏱ 우리 팀이 보석을 지키는 중! ${(myLeft / 1000).toFixed(1)}초 뒤 승리</div>`;
    if (enLeft != null) html += `<div class="gem-hold enemy">⚠ 상대 팀이 보석을 지키는 중! ${(enLeft / 1000).toFixed(1)}초 뒤 패배 — 보석 든 적을 쓰러뜨리세요!</div>`;
  }
  if (mode === 'boss') { // 보스 체력바 + 남은 목숨
    const bossC = (state.chickens || []).find((c) => c.boss);
    const hp = bossC ? Math.max(0, Math.round(bossC.hp)) : 0;
    const max = bossC ? bossC.maxHp : ((matchBossInfo && matchBossInfo.hp) || 1);
    const lives = Math.max(0, state.bossLives != null ? state.bossLives : matchLives);
    const nm = (bossC && bossC.name) || (matchBossInfo && matchBossInfo.name) || '보스';
    html += `<div class="gate-bar boss-bar"><div class="gate-bar-label"><span>👹 ${escapeHtml(nm)}</span><span>${hp.toLocaleString()} / ${Number(max).toLocaleString()}</span></div><div class="gate-bar-track"><div class="boss-bar-fill" style="width:${Math.max(0, Math.min(100, (hp / (max || 1)) * 100))}%"></div></div></div><div class="boss-lives">${'❤️'.repeat(lives)}${'🖤'.repeat(Math.max(0, matchLives - lives))}</div>`;
  }
  if (mode === 'gatekeeper') {
    const gates = (state.turrets || []).filter((t) => t.isGate);
    const mine = gates.find((g) => g.team === myTeam);
    const enemy = gates.find((g) => g.team !== myTeam);
    const bar = (g, label, cls) => {
      const hp = g ? Math.max(0, Math.round(g.hp)) : 0;
      const max = g ? g.maxHp : 1;
      return `<div class="gate-bar ${cls}"><div class="gate-bar-label"><span>${label}</span><span>${hp.toLocaleString()}</span></div><div class="gate-bar-track"><div class="gate-bar-fill" style="width:${Math.max(0, Math.min(100, (hp / max) * 100))}%"></div></div></div>`;
    };
    html += `<div class="gate-bars">${bar(mine, '우리 문', 'mine')}${bar(enemy, '상대 문', 'enemy')}</div>`;
  }
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  el.style.display = 'flex';
}

// 상대(들)가 정해지면 매치가 시작된다: 대기 화면을 닫고 새 아레나 상태로 게임 화면을 초기화
socket.on('matchFound', (data) => {
  closeRankedDraft();
  closeDuoDraft();
  myId = data.id;
  myTeam = data.team;
  matchMode = data.mode || '1v1';
  matchWinScore = data.winScore || 5;
  matchIsAi = !!data.ai;
  matchIsTraining = !!data.training;
  { const tb = document.getElementById('trainingBar'); if (tb) tb.style.display = matchIsTraining ? 'flex' : 'none'; }
  matchAiInfo = data.aiDifficulty || null;
  matchBossInfo = data.boss || null;
  matchLives = data.lives || 0;
  matchGameMode = data.gameMode || 'knockout';
  matchRounds = null; // 라운드제 여부는 투표 결과(modeVoteResult)에서 다시 정해짐
  matchHole = null; gemList = []; gemNextAt = 0; prevMyGems = 0; // 쨍그랩 상태 초기화
  drinkList = []; for (const k in drinkSeen) delete drinkSeen[k]; camFollow = null; // 쏘우다운 상태 초기화
  for (const k in gemSeen) delete gemSeen[k];
  ARENA_WIDTH = data.arena.width;
  ARENA_HEIGHT = data.arena.height;
  PLAYER_RADIUS = data.playerRadius;
  WALLS = data.walls || [];
  BUSHES = data.bushes || [];
  currentMapId = data.mapId || null;
  setupVoteUi(data.vote); // 맵 미리보기 크기가 아레나 크기를 쓰므로 아레나 크기를 받은 뒤에 만듦
  resizeCanvas(); // 캔버스는 맵 크기가 아니라 화면 크기에 맞춤 (카메라가 그 안에서 맵을 비춤)
  // 서버로부터 실제 스폰 좌표를 받기 전까지 잠시 쓰이는 임시값 (아래 state 핸들러가 곧바로 덮어씀)
  myX = ARENA_WIDTH / 2;
  myY = ARENA_HEIGHT / 2;

  // 이전 매치의 흔적(채팅, 상태)을 정리하고 새 매치를 시작
  chatMessages = [];
  chatBubbles = {};
  renderChatLog();
  latestState = { players: {}, bullets: [], effects: [], waterPools: [], turrets: [], bombs: [], chickens: [] };
  wasAlive = false; // 새 매치이므로, 첫 상태 수신 시 서버 스폰 위치로 무조건 동기화되게 함
  prevMyHp = null; // 새 매치 시작 시 이전 매치의 체력/점수 기록으로 인한 오작동(사운드 오재생) 방지
  prevMyScore = null;
  prevUltimateReady = false;
  hpTrack = {};
  floatTexts = [];

  document.getElementById('matchingOverlay').classList.remove('open');
  document.getElementById('matchResultOverlay').classList.remove('open');
  document.getElementById('scoreboard').classList.add('open'); // 바로 전적을 보여줌
  if (matchBossInfo || matchIsTraining) document.getElementById('scoreboard').classList.remove('open'); // 보스전/훈련장은 혼자 하므로 1:1 전적판 없음

  // 매치 시작 안내를 시스템 메시지로 채팅창에 표시
  if (matchMode === 'showdown') {
    addChatMessage({ id: 'system', name: '시스템', color: '#f1c40f', text: `🥤 쏘우다운! 상대: ${(data.opponentNames || []).join(', ')} — 상자를 부수고 에너지 드링크를 모아 마지막까지 살아남으세요.` });
  } else if (matchMode === '2v2' || matchMode === '3v3') {
    const teammate = (data.teammateNames || []).join(', ') || '??';
    const opponents = (data.opponentNames || []).join(', ') || '??';
    addChatMessage({ id: 'system', name: '시스템', color: '#f1c40f', text: `팀원: ${teammate} / 상대: ${opponents}` + (matchIsAi ? ` (AI 대결 - 이기면 🪙 ${matchAiInfo ? matchAiInfo.coinReward : 0}코인 + 🏆 트로피 ${matchAiInfo ? matchAiInfo.trophyReward : 0}, 전적·연승에는 영향 없음)` : '') });
  } else {
    const opponent = (data.opponentNames && data.opponentNames[0]) || '??';
    addChatMessage({ id: 'system', name: '시스템', color: '#f1c40f', text: matchIsAi ? `상대: ${opponent} (AI전 - 이기면 🪙 ${matchAiInfo ? matchAiInfo.coinReward : 0}코인 + 🏆 트로피 ${matchAiInfo ? matchAiInfo.trophyReward : 0}, 전적·연승에는 영향 없음)` : `상대: ${opponent}` });
  }

  if (matchIsTraining) addChatMessage({ id: 'system', name: '시스템', color: '#f1c40f', text: '🎯 훈련장! 허수아비는 움직이지도 공격하지도 않고 쓰러지지도 않아요. 🔄 충전으로 궁극기/하이퍼/가젯을 바로 채우고, 끝나면 🚪 나가기를 누르세요. (보상·트로피·전적 없음)' });
  if (matchBossInfo) addChatMessage({ id: 'system', name: '시스템', color: '#f1c40f', text: `👹 보스전! ${matchBossInfo.name}을(를) 쓰러뜨리세요. 목숨 ${matchLives}개, 다 쓰면 패배예요.` });
  joined = true;
  showVersusScreen(data); // 상대 캐릭터/트로피를 보여주고 카운트다운 후 시작
  canvas.focus();

  const mobileHintEl = document.getElementById('mobileHint');
  if (mobileHintEl) {
    mobileHintEl.style.opacity = '1';
    setTimeout(() => { mobileHintEl.style.opacity = '0'; }, 5000);
  }

  SFX.matchStart();
});

// 매치가 끝나면(승리/패배/상대 이탈) 결과 화면을 보여준다
// 서버가 내 위치를 강제로 옮김 (근수니의 블랙홀에 빨려 들어감): 로컬 좌표를 새 위치로 맞춰야 다음 입력이 옛 위치에서 이어지지 않는다
socket.on('forcePosition', (d) => {
  if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.y)) return;
  myX = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, d.x));
  myY = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, d.y));
});
// AI 2:2 승리 보상: 내가 적을 처치한 횟수 1번마다 블링 지급 (블링은 profileUpdate 로 이미 반영됨)
socket.on('aiBling', (data) => {
  const bling = data && Number(data.bling);
  if (!bling) return;
  const descEl = document.getElementById('matchResultDesc');
  const open = document.getElementById('matchResultOverlay').classList.contains('open');
  const text = `⚔ ${Number(data.kills || 0)}킬 · ✨ +${bling.toLocaleString()} 블링`;
  if (descEl && open) descEl.textContent += `  |  ${text}`;
  else alert(`${text}을(를) 받았어요!`);
});
// 🎃 할로윈 이벤트: AI전 승리 보너스 코인이 정해지면 결과 화면에 표시 (코인은 profileUpdate 로 이미 반영됨)
socket.on('aiBonus', (data) => {
  const coins = data && Number(data.coins);
  if (!coins) return;
  const descEl = document.getElementById('matchResultDesc');
  const open = document.getElementById('matchResultOverlay').classList.contains('open');
  if (descEl && open) descEl.textContent += `  |  🎃 할로윈 보너스 🪙 +${coins.toLocaleString()} 코인!`;
  else alert(`🎃 할로윈 보너스 🪙 +${coins.toLocaleString()} 코인을 받았어요!`);
});
socket.on('matchOver', (data) => {
  hideDeathOverlay();
  { const rb = document.getElementById('rematchBtn'); if (rb) rb.style.display = data.boss ? 'none' : ''; } // 보스전은 하루 1번이라 '다시 매칭' 없음
  joined = false;
  countdownEndsAt = 0;
  hideVersusScreen();
  voteState = null;
  { const gh = document.getElementById('gateHud'); if (gh) gh.style.display = 'none'; }
  { const sb = document.getElementById('startBanner'); if (sb) sb.classList.remove('show'); }
  ultimateArmed = false;
  gadgetArmed = false;

  chargeLocal = false;
  document.getElementById('chargeBar').style.display = 'none';
  { const tb = document.getElementById('trainingBar'); if (tb) tb.style.display = 'none'; }
  if (data.reason === 'trainingEnd') { // 훈련장 종료: 결과 화면 없이 바로 모드 선택 화면으로
    matchIsTraining = false;
    document.getElementById('scoreboard').classList.remove('open');
    document.getElementById('modeOverlay').style.display = 'flex';
    return;
  }
  const titleEl = document.getElementById('matchResultTitle');
  const descEl = document.getElementById('matchResultDesc');
  const iWon = data.showdown ? (data.rank === 1) : data.winnerTeam === myTeam;
  const ts = data.teamScore || { A: 0, B: 0 };
  const myScore = myTeam === 'A' ? ts.A : ts.B;
  const oppScore = myTeam === 'A' ? ts.B : ts.A;

  titleEl.classList.remove('win', 'lose');
  if (data.reason === 'serverPaused') {
    titleEl.textContent = '매치 취소';
    descEl.textContent = '서버 점검으로 매치가 취소되었습니다. 결과는 기록되지 않습니다.';
    document.getElementById('matchResultOverlay').classList.add('open');
    return;
  }
  if (data.boss) {
    titleEl.textContent = iWon ? '🎉 보스 격파!' : '💀 패배...';
    titleEl.classList.add(iWon ? 'win' : 'lose');
    descEl.textContent = iWon ? `👹 ${data.bossName || '보스'}를 쓰러뜨렸어요!` : `목숨을 모두 잃었어요... 👹 ${data.bossName || '보스'}에게 내일 다시 도전해 보세요.`;
  } else if (data.showdown) {
    const rk = data.rank || 5;
    const medal = rk === 1 ? '🥇' : rk === 2 ? '🥈' : rk === 3 ? '🥉' : '💀';
    titleEl.textContent = rk === 1 ? '🏆 1등!' : `${medal} ${rk}등`;
    titleEl.classList.add(rk <= 3 ? 'win' : 'lose');
    descEl.textContent = `⚔ ${data.kills || 0}킬`;
    if (!data.ai && data.trophyDelta) descEl.textContent += `  |  🏆 ${data.trophyDelta > 0 ? '+' : ''}${data.trophyDelta} 트로피`;
  } else if (data.reason === 'opponentLeft') {
    titleEl.textContent = iWon ? '상대가 나갔습니다' : '매치 종료';
    titleEl.classList.add(iWon ? 'win' : 'lose');
    descEl.textContent = '상대방의 연결이 끊어져 매치가 종료되었습니다.';
  } else if (data.reason === 'gemsCollected') {
    titleEl.textContent = iWon ? '승리!' : '패배';
    titleEl.classList.add(iWon ? 'win' : 'lose');
    descEl.textContent = iWon ? `💎 보석 ${matchGemWin}개 이상을 ${Math.round(matchGemHoldMs / 1000)}초 동안 지켜냈어요!` : `💎 상대 팀이 보석 ${matchGemWin}개 이상을 ${Math.round(matchGemHoldMs / 1000)}초 동안 지켜냈어요...`;
  } else if (data.reason === 'roundsWon') {
    const rw = data.roundWins || { A: 0, B: 0 };
    titleEl.textContent = iWon ? '승리!' : '패배';
    titleEl.classList.add(iWon ? 'win' : 'lose');
    descEl.textContent = `라운드 ${rw[myTeam] || 0} : ${rw[myTeam === 'A' ? 'B' : 'A'] || 0} (${data.rounds || 0}라운드 · 먼저 ${(matchRounds && matchRounds.toWin) || 2}승)`;
  } else if (data.reason === 'gateDestroyed') {
    titleEl.textContent = iWon ? '승리!' : '패배';
    titleEl.classList.add(iWon ? 'win' : 'lose');
    descEl.textContent = iWon ? '🚪💥 상대 문을 파괴했어요!' : '🚪💥 우리 문이 파괴되었어요...';
  } else {
    titleEl.textContent = iWon ? '승리!' : '패배';
    titleEl.classList.add(iWon ? 'win' : 'lose');
    descEl.textContent = `${myScore} : ${oppScore} (${matchWinScore}킬 선취)`;
  }

  if (data.showdown && data.rank === 1 && data.coinReward) descEl.textContent += `  |  🪙 +${data.coinReward} 코인`;
  else if (iWon && data.coinReward) descEl.textContent += `  |  🪙 +${data.coinReward} 코인`;
  if (iWon && data.blingReward) descEl.textContent += `  |  ✨ +${Number(data.blingReward).toLocaleString()} 블링`;
  if (data.ai) {
    if (iWon && data.aiTrophyReward) descEl.textContent += `  |  🏆 +${data.aiTrophyReward} 트로피`;
    descEl.textContent += `  |  🤖 AI전은 전적·연승에 영향이 없어요`;
  }

  document.getElementById('matchResultOverlay').classList.add('open');

  if (iWon) SFX.win(); else SFX.lose();
});

// 마지막으로 확인된 '생존' 여부. 참가 직후(false)나 리스폰 직후(죽음->생존 전환)에
// 로컬 이동 좌표(myX, myY)를 서버가 정해준 실제 위치로 강제 동기화하기 위해 사용.
// 이 동기화가 없으면 로컬 좌표가 초기값(맵 정중앙)에 머물러 있다가, 그 위치가
// 벽과 겹칠 경우 "시작하자마자 벽에 낀 것처럼" 전혀 움직이지 못하는 문제가 생김.
let wasAlive = false;
// ===== 사망 화면: 죽으면 화면을 검게 덮고 'N초 후 부활'을 보여준다 =====
const RESPAWN_DELAY_MS = 3000; // server.js의 RESPAWN_DELAY와 동일하게 유지
let deadSince = null;
// ===== 팀전(2대2/3대3) 관전: 죽으면 살아있는 팀원을 골라서 지켜본다 =====
let spectateId = null;
function spectateCandidates() { // 지금 관전할 수 있는(살아 있고 위치가 보이는) 팀원들의 id
  const out = [];
  const ps = (latestState && latestState.players) || {};
  for (const pid in ps) {
    const p = ps[pid];
    if (pid === myId || p.team !== myTeam || !p.alive || p.isCompanion || typeof p.x !== 'number') continue;
    out.push(pid);
  }
  return out.sort();
}
function isSpectatingNow(me) {
  if (!joined || !me || me.alive !== false) return false;
  if (matchMode !== '2v2' && matchMode !== '3v3') return false;
  return spectateCandidates().length > 0;
}
function cycleSpectate(dir) {
  const c = spectateCandidates();
  if (!c.length) { spectateId = null; return; }
  const i = c.indexOf(spectateId);
  spectateId = c[i < 0 ? 0 : (i + dir + c.length) % c.length];
  updateDeathOverlay(latestState.players[myId]);
}
function drawSpectateMark() { // 관전 중인 팀원 발밑에 노란 점선 원
  if (!spectateId) return;
  const me = latestState.players[myId];
  if (!isSpectatingNow(me)) return;
  const p = latestState.players[spectateId];
  if (!p || typeof p.x !== 'number') return;
  const rp = renderPos[spectateId] || p;
  ctx.save();
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = `rgba(255, 226, 122, ${0.65 + 0.3 * Math.sin(Date.now() / 300)})`;
  ctx.beginPath();
  ctx.arc(rp.x, rp.y, PLAYER_RADIUS + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
function hideDeathOverlay() {
  deadSince = null;
  spectateId = null;
  const el = document.getElementById('deathOverlay');
  if (el) el.classList.remove('spectating');
  if (el && el.style.display !== 'none' && el.style.display !== '') el.style.display = 'none';
}
function updateDeathOverlay(me) {
  const el = document.getElementById('deathOverlay');
  if (!el) return;
  const resultOpen = document.getElementById('matchResultOverlay').classList.contains('open');
  if (!joined || !me || me.alive !== false || resultOpen) { hideDeathOverlay(); return; }
  if (deadSince === null) deadSince = Date.now();
  const left = Math.max(1, Math.ceil((RESPAWN_DELAY_MS - (Date.now() - deadSince)) / 1000)); // 부활 직전까지 1초로 유지
  const txt = document.getElementById('deathText');
  const roundMode = !!(latestState && latestState.round); // 녹아우 라운드제: 시간이 지나도 부활하지 않고 라운드가 끝나야 돌아옴
  // 2대2/3대3에서 살아있는 팀원이 있으면 검은 화면 대신 팀원을 관전
  const spectating = isSpectatingNow(me);
  el.classList.toggle('spectating', spectating);
  if (spectating) {
    const cands = spectateCandidates();
    if (!cands.includes(spectateId)) spectateId = cands[0];
    const t = latestState.players[spectateId];
    const info = document.getElementById('spectateInfo');
    if (t && info) {
      const hpNow = Math.max(0, Math.round((t.hp || 0) + (t.shieldHp || 0)));
      const ammoTxt = typeof t.ammo === 'number' ? ` · 🔫 ${Math.floor(t.ammo)}/${t.maxAmmo || 3}` : '';
      const ultTxt = typeof t.ultimateCharge === 'number' ? ` · ⚡ ${Math.min(100, Math.floor(t.ultimateCharge))}%` : '';
      const infoTxt = `👁 ${t.name} · ❤ ${hpNow.toLocaleString()}${ammoTxt}${ultTxt}`;
      if (info.textContent !== infoTxt) info.textContent = infoTxt;
    }
    const multi = cands.length > 1;
    const prevBtn = document.getElementById('spectatePrev');
    const nextBtn = document.getElementById('spectateNext');
    if (prevBtn) prevBtn.style.visibility = multi ? 'visible' : 'hidden';
    if (nextBtn) nextBtn.style.visibility = multi ? 'visible' : 'hidden';
    const hint = document.getElementById('spectateHint');
    if (hint) hint.style.display = multi && !isTouchDevice ? '' : 'none';
  } else {
    spectateId = null;
  }
  const label = spectating
    ? (roundMode ? '💀 라운드가 끝날 때까지 팀원을 관전 중' : `💀 ${left}초 후 부활 · 팀원 관전 중`)
    : roundMode ? '라운드가 끝날 때까지 기다려요' : left + '초 후 부활';
  if (txt && txt.textContent !== label) txt.textContent = label;
  const sub = document.getElementById('deathSub');
  if (sub) {
    const subText = matchGameMode === 'boss' ? `남은 목숨 ${'❤️'.repeat(Math.max(0, (latestState && latestState.bossLives) || 0))}` : roundMode ? '살아 있는 팀원이 싸우는 중이에요. 응원해 주세요!' : '곧 다시 돌아와요';
    if (sub.textContent !== subText) sub.textContent = subText;
  }
  if (el.style.display !== 'flex') el.style.display = 'flex';
}


// 효과음 트리거용 - 직전 상태에서의 내 체력/점수/궁극기 게이지를 기억해뒀다가 변화를 비교한다
let prevMyHp = null;
let prevMyScore = null;
let prevUltimateReady = false;
let prevUltStock = 0;

// ===== 체력 숫자 / 데미지·회복 플로팅 숫자 =====
// 서버는 매 틱마다 각 개체(플레이어/터렛/닭)의 hp만 보내주므로, 직전 상태와 비교해서 변화량을 계산한다.
let hpTrack = {};      // 개체별 직전 hp/보호막/생존 여부
let floatTexts = [];   // 화면에 떠오르는 숫자들
const FLOAT_LIFE_MS = 900;      // 숫자가 화면에 남는 시간
const HEAL_BATCH_MS = 600;      // 자연회복/웅덩이 회복은 틱마다 조금씩 오르므로 이 간격으로 모아서 표시

function spawnFloatText(x, y, amount, kind) {
  const sign = kind === 'heal' ? '+' : '-';
  floatTexts.push({
    x: x + (Math.random() - 0.5) * 22,
    y,
    text: sign + Math.round(amount).toLocaleString(),
    kind,
    size: 15 + Math.min(11, amount / 350), // 피해가 클수록 글자가 조금 더 커짐
    born: Date.now(),
  });
  if (floatTexts.length > 80) floatTexts.shift();
}

function trackHpChanges(state) {
  const now = Date.now();
  const next = {};

  const visit = (key, ent, topOffset) => {
    if (!ent || typeof ent.hp !== 'number') return;
    const alive = ent.alive !== false;
    const shield = ent.shieldHp || 0;
    const prev = hpTrack[key];
    const rec = { hp: ent.hp, alive, shield, healBuf: 0, healAt: now };
    next[key] = rec;
    if (!prev || !prev.alive) return; // 처음 보는 개체 / 리스폰 직후에는 숫자를 띄우지 않음

    // 덤불/은신으로 좌표가 안 오는 적에게는 숫자를 띄우지 않는다 (위치 노출 방지)
    const canShow = typeof ent.x === 'number' && typeof ent.y === 'number';
    const fy = canShow ? ent.y - topOffset : 0;

    rec.healBuf = prev.healBuf;
    rec.healAt = prev.healAt;

    const hpDelta = ent.hp - prev.hp;
    if (hpDelta < 0) {
      // 사망으로 hp가 0이 된 경우도 여기서 마지막 피해량으로 표시됨
      if (canShow) spawnFloatText(ent.x, fy, -hpDelta, 'damage');
    } else if (hpDelta > 0) {
      if (rec.healBuf <= 0) rec.healAt = now;
      rec.healBuf += hpDelta;
    }

    if (shield < prev.shield && canShow) {
      spawnFloatText(ent.x, fy, prev.shield - shield, 'shield'); // 보호막이 대신 맞은 피해
    }

    if (rec.healBuf >= 1 && now - rec.healAt >= HEAL_BATCH_MS) {
      if (canShow) spawnFloatText(ent.x, fy, rec.healBuf, 'heal');
      rec.healBuf = 0;
      rec.healAt = now;
    }
  };

  const players = state.players || {};
  for (const id in players) visit('p' + id, players[id], PLAYER_RADIUS + 30);
  for (const t of (state.turrets || [])) visit('t' + t.id, t, (t.radius || 22) + 28);
  for (const c of (state.chickens || [])) visit('c' + c.id, c, (c.radius || 16) + 28);

  hpTrack = next; // 사라진 개체(파괴된 터렛 등)는 자동으로 정리됨
}

function drawFloatTexts() {
  const now = Date.now();
  floatTexts = floatTexts.filter((f) => now - f.born < FLOAT_LIFE_MS);
  if (!floatTexts.length) return;

  const colors = { damage: '#ff4d4d', heal: '#3dff7a', shield: '#7fd4ff' };
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  for (const f of floatTexts) {
    ctx.save();
    uprightAt(f.y); // 글자는 눌리지 않게 세워서 그림
    const t = (now - f.born) / FLOAT_LIFE_MS;
    const rise = 42 * (1 - (1 - t) * (1 - t)); // 처음엔 빠르게 올라가고 점점 느려짐
    const pop = t < 0.12 ? 0.6 + 0.4 * (t / 0.12) : 1; // 나타날 때 살짝 커지는 효과
    ctx.globalAlpha = t < 0.6 ? 1 : 1 - (t - 0.6) / 0.4;
    ctx.font = `900 ${Math.round(f.size * pop)}px sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText(f.text, f.x, f.y - rise);
    ctx.fillStyle = colors[f.kind] || '#fff';
    ctx.fillText(f.text, f.x, f.y - rise);
    ctx.restore();
  }
  ctx.restore();
}

// 체력바 + 현재 체력 숫자 (플레이어/터렛/닭 공용)
// shield: 남은 보호막 수치. 있으면 숫자는 체력+보호막 합계로 표시하고, 바는 초록(체력) 뒤에 파란(보호막) 구간이 이어진다
function drawHpBar(cx, y, barW, barH, hp, maxHp, shield, shieldMax) {
  const sh = Math.max(0, shield || 0);
  const total = Math.max(0, hp) + sh;
  const full = (maxHp || 1) + (sh > 0 ? Math.max(shieldMax || 0, sh) : 0); // 바 전체 = 최대 체력 + 보호막 최대치
  const hpRatio = Math.max(0, Math.min(1, hp / (maxHp || 1)));
  const hpW = barW * Math.max(0, Math.min(1, Math.max(0, hp) / full));
  const shW = barW * Math.max(0, Math.min(1 - hpW / barW, sh / full));
  ctx.fillStyle = '#555';
  ctx.fillRect(cx - barW / 2, y, barW, barH);
  ctx.fillStyle = hpRatio > 0.5 ? '#2ecc71' : hpRatio > 0.2 ? '#f1c40f' : '#e74c3c';
  ctx.fillRect(cx - barW / 2, y, hpW, barH);
  if (shW > 0) { ctx.fillStyle = '#5ac8ff'; ctx.fillRect(cx - barW / 2 + hpW, y, shW, barH); }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cx - barW / 2, y, barW, barH);

  ctx.save();
  ctx.font = `bold ${Math.max(8, barH - 2)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const txt = Math.ceil(total).toLocaleString();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.strokeText(txt, cx, y + barH / 2 + 0.5);
  ctx.fillStyle = '#fff';
  ctx.fillText(txt, cx, y + barH / 2 + 0.5);
  ctx.restore();
}

// ===== 서버가 보내는 '변경분 상태'('st')를 예전 'state' 와 똑같은 모양으로 복원 =====
// 서버는 바뀐 값만 보내므로, 마지막으로 받은 값을 기억해 두었다가 합쳐서 완전한 state 객체를 만든다.
// 복원한 결과는 예전 방식으로 받은 것과 같은 모양이라, 아래 handleState 와 그림 그리는 코드는 그대로 쓴다.
const net = { q: -1, wait: false, sets: {}, top: {} };
const NET_SETS = { p: 'players', b: 'bullets', e: 'effects', w: 'waterPools', t: 'turrets', o: 'bombs', c: 'chickens' };
const NET_AGED = { effects: true, waterPools: true }; // 남은 수명(life)을 서버 시계로 직접 줄여 가는 종류
function netRequestResync() {
  if (net.wait) return;
  net.wait = true; // 전체 상태(f)가 올 때까지 변경분은 무시
  socket.emit('stateResync');
}
function netApply(m) {
  if (m.f) { // 전체 상태: 기억해 둔 값을 모두 버리고 새로 시작
    net.sets = {};
    net.top = {};
    net.wait = false;
  } else if (net.wait || m.q !== net.q + 1) { // 순서가 어긋남 -> 전체 상태 다시 요청
    netRequestResync();
    return null;
  }
  net.q = m.q;
  const n = m.n;
  if (m.t) Object.assign(net.top, m.t);
  if (m.tx) for (const k of m.tx) delete net.top[k];
  const state = { serverNow: n, players: {}, bullets: [], effects: [], waterPools: [], turrets: [], bombs: [], chickens: [] };
  Object.assign(state, net.top);
  for (const code in NET_SETS) {
    const kind = NET_SETS[code];
    let map = net.sets[kind];
    if (!map) map = net.sets[kind] = new Map();
    const d = m[code];
    if (d) {
      if (d.x) for (const key of d.x) map.delete(key);
      if (d.u) {
        for (const [key, delta] of d.u) {
          let w = map.get(key);
          if (!w) { w = { o: {}, a: undefined, l: 0 }; map.set(key, w); }
          Object.assign(w.o, delta);
          if (NET_AGED[kind] && typeof delta.life === 'number') { w.l = delta.life; w.a = n; }
        }
      }
      if (d.k) for (const key in d.k) { const w = map.get(key) || map.get(Number(key)); if (w) for (const f of d.k[key]) delete w.o[f]; }
    }
    const aged = NET_AGED[kind] === true;
    if (kind === 'players') {
      for (const [key, w] of map) state.players[key] = Object.assign({}, w.o);
    } else {
      const arr = state[kind];
      for (const w of map.values()) {
        const o = Object.assign({}, w.o);
        if (aged && w.a !== undefined) o.life = Math.max(0, w.l - (n - w.a) / 1000);
        arr.push(o);
      }
    }
  }
  return state;
}

function handleState(state) {
  if (typeof state.serverNow === 'number') serverTimeOffset = state.serverNow - Date.now();
  recordSnapshotPositions(state); // 다른 플레이어를 매끄럽게 그리기 위해 위치 기록
  window.__lastStateAt = Date.now();
  latestState = state;
  trackHpChanges(state);
  updateGateHud(state);
  updatePoisonBanner(state);
  const me = state.players[myId];
  updateDeathOverlay(me);
  if (me) {
    if (!me.alive) {
      // 사망 중에는 서버 위치를 계속 따라간다
      myX = me.x;
      myY = me.y;
    } else if (!wasAlive) {
      // 방금 참가했거나 리스폰된 순간 -> 서버가 정한 스폰 위치로 강제 동기화
      myX = me.x;
      myY = me.y;
      if (prevMyHp !== null) SFX.respawn(); // 최초 참가 시점(prevMyHp === null)에는 재생하지 않음
    }

    // 방금 죽었을 때(생존 -> 사망 전환)
    if (wasAlive && !me.alive) SFX.death();
    // 체력이 줄었을 때(공격당함). 사망으로 인한 감소는 위에서 이미 별도 처리하므로 살아있을 때만
    else if (me.alive && prevMyHp !== null && me.hp < prevMyHp) SFX.hit();

    // 처치 수(score)가 늘었을 때
    if (prevMyScore !== null && me.score > prevMyScore) SFX.kill();

    // 쨍그랩: 내 보석이 늘었으면(보석을 주웠으면) 효과음
    const myGemsNow = me.gems || 0;
    if (myGemsNow > prevMyGems) SFX.gem();
    prevMyGems = myGemsNow;

    // 궁극기 게이지가 이번에 막 100%가 되었을 때
    const ultStockNow = Math.floor(me.ultimateCharge / 100); // 궁극기를 모을 수 있는 캐릭터(짭새)는 궁극기 1개가 새로 찰 때마다 소리
    const ultimateReady = ultStockNow >= 1;
    if (ultimateReady && (!prevUltimateReady || ultStockNow > prevUltStock)) SFX.ultimateReady();
    prevUltimateReady = ultimateReady;
    prevUltStock = ultStockNow;

    prevMyHp = me.hp;
    prevMyScore = me.score;
    wasAlive = me.alive;
  }
  updateUltimateButton();
  updateGadgetButton();
  updateHyperButton();
  updateAmmoDisplay();
}
socket.on('state', handleState); // 예전 방식(전체 상태) - 구버전 서버와의 호환용
socket.on('st', (m) => { const st = netApply(m); if (st) handleState(st); }); // 변경분 방식

// ===== 스코어보드 (동그란 버튼을 눌러야 보이게 토글) =====
const scoreboardToggleBtn = document.getElementById('scoreboardToggleBtn');
const scoreboardEl = document.getElementById('scoreboard');
scoreboardToggleBtn.addEventListener('click', () => {
  scoreboardEl.classList.toggle('open');
});

// ===== 채팅 =====
const chatLogEl = document.getElementById('chatLog');
const chatInputEl = document.getElementById('chatInput');
const chatToggleBtn = document.getElementById('chatToggleBtn');

let chatMessages = [];
const CHAT_MAX_MESSAGES = 50;     // 로그에 남기는 최대 메시지 수
const CHAT_BUBBLE_DURATION = 4000; // 캐릭터 머리 위 말풍선 표시 시간(ms)
let chatBubbles = {}; // { [playerId]: { text, expiresAt } }

function isChatFocused() {
  return document.activeElement === chatInputEl;
}

function openChatInput() {
  if (!joined) return;
  chatInputEl.classList.add('active');
  chatInputEl.focus();
}

function closeChatInput() {
  chatInputEl.classList.remove('active');
  chatInputEl.value = '';
  chatInputEl.blur();
  canvas.focus();
}

chatToggleBtn.addEventListener('click', () => {
  if (isChatFocused()) closeChatInput();
  else openChatInput();
});

chatInputEl.addEventListener('keydown', (e) => {
  e.stopPropagation(); // 게임 이동/궁극기 키 핸들러로 전파되지 않도록 차단
  if (e.key === 'Enter') {
    const text = chatInputEl.value.trim();
    if (text) socket.emit('chatMessage', { text });
    closeChatInput();
  } else if (e.key === 'Escape') {
    closeChatInput();
  }
});

// Enter로 채팅창 열기 (다른 입력 중이 아닐 때만)
window.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && joined && !isChatFocused()) {
    e.preventDefault();
    openChatInput();
  }
});
// PC: 우클릭을 누른 채 좌클릭하면 오토에임 발동 (캔버스 위에서만, 브라우저 우클릭 메뉴는 막음)
let autoAimArmed = false;
function setAutoAimArmed(v) {
  autoAimArmed = !!v && joined && !isTouchDevice;
  const el = document.getElementById('autoAimStatus');
  if (el) el.style.display = autoAimArmed ? 'block' : 'none';
}
canvas.addEventListener('contextmenu', (e) => { if (joined) e.preventDefault(); });

// ===== 오토에임: 가장 가까운 표적(적 / 문 / 터렛 / 닭)을 자동으로 조준하고 공격 =====
let autoAimOverride = null; // { angle, dist, until }
let autoAimFlashUntil = 0; // 모바일 탭 오토에임 직후 표적 표시를 잠깐 보여주는 시각
function autoAimActive() { return !!(autoAimOverride && Date.now() < autoAimOverride.until); }
function findAutoAimTarget(me) {
  let best = null, bestD = Infinity;
  const consider = (x, y) => {
    if (typeof x !== 'number' || typeof y !== 'number') return;
    const d = Math.hypot(x - myX, y - myY);
    if (d < bestD) { bestD = d; best = { x, y, d }; }
  };
  const isEnemy = (o) => !(o.ownerId === myId || (myTeam && o.team === myTeam));
  const players = latestState.players || {};
  for (const pid in players) {
    if (pid === myId) continue;
    const p = players[pid];
    if (!p || p.alive === false) continue;
    if (myTeam && p.team === myTeam) continue;
    const rp = renderPos[pid];
    consider(rp ? rp.x : p.x, rp ? rp.y : p.y); // 숨은 적은 좌표가 없어 자동으로 제외됨
  }
  for (const t of (Array.isArray(latestState.turrets) ? latestState.turrets : [])) {
    if (t.hp <= 0 || !isEnemy(t)) continue;
    consider(t.x, t.y);
  }
  for (const c of (Array.isArray(latestState.chickens) ? latestState.chickens : [])) {
    if (c.hp <= 0 || !isEnemy(c)) continue;
    consider(c.x, c.y);
  }
  return best;
}
let autoAimBusy = false;
function autoAim() {
  if (!joined || inCountdown() || autoAimBusy) return;
  const me = latestState.players[myId];
  if (!me || !me.alive) return;
  const target = findAutoAimTarget(me);
  if (!target) return; // 표적이 없으면 아무것도 하지 않음
  const apply = () => {
    const t = findAutoAimTarget(me) || target;
    const angle = Math.atan2(t.y - myY, t.x - myX);
    autoAimOverride = { angle, dist: t.d, until: Date.now() + 150 };
    autoAimFlashUntil = Date.now() + 250;
    myAngle = angle;
    // 서버는 마지막으로 받은 angle을 쓰므로 공격 직전에 먼저 보낸다 (소켓 순서가 보장됨)
    socket.emit('playerUpdate', { x: myX, y: myY, angle, aimX: t.x, aimY: t.y });
  };
  apply();
  if (isChargeCharacter(me) && !ultimateArmed && !gadgetArmed) {
    if (beginCharge()) {
      autoAimBusy = true;
      setTimeout(() => { // 충전 후 최신 위치로 다시 조준해서 발사
        autoAimBusy = false;
        const m2 = latestState.players[myId];
        if (m2 && m2.alive) apply();
        endCharge();
      }, 600);
    }
    return;
  }
  fireAttack();
}
function drawAutoAimMark() { // 장전 중: 가장 가까운 표적에 조준 표시
  const me = latestState.players[myId];
  if (!me || !me.alive) return;
  const t = findAutoAimTarget(me);
  if (!t) return;
  const pulse = 1 + 0.12 * Math.sin(Date.now() / 120);
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.strokeStyle = 'rgba(255, 84, 112, 0.95)';
  ctx.lineWidth = 3;
  const r = 34 * pulse;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-r - 10, 0); ctx.lineTo(-r + 8, 0);
  ctx.moveTo(r + 10, 0); ctx.lineTo(r - 8, 0);
  ctx.moveTo(0, -r - 10); ctx.lineTo(0, -r + 8);
  ctx.moveTo(0, r + 10); ctx.lineTo(0, r - 8);
  ctx.stroke();
  ctx.restore();
}
function updateAutoAimButton() {
  if (autoAimArmed && !joined) setAutoAimArmed(false);
  const btn = document.getElementById('autoAimButton');
  if (btn) btn.style.display = 'none'; // 모바일 오토에임은 조준 스틱 가운데를 짧게 탭하는 방식으로 변경 (별도 버튼 사용 안 함)
}
(function setupAutoAimButton() {
  const btn = document.getElementById('autoAimButton');
  if (!btn) return;
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); autoAim(); });
  btn.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
})();

function addChatMessage(msg) {
  chatMessages.push(msg);
  if (chatMessages.length > CHAT_MAX_MESSAGES) chatMessages.shift();
  renderChatLog();
  chatBubbles[msg.id] = { text: msg.text, expiresAt: Date.now() + CHAT_BUBBLE_DURATION };
}

function renderChatLog() {
  chatLogEl.innerHTML = chatMessages.map((m) => (
    `<div class="chat-line"><span class="chat-name" style="color:${m.color || '#fff'}">${escapeHtml(m.name)}:</span>${escapeHtml(m.text)}</div>`
  )).join('');
  chatLogEl.scrollTop = chatLogEl.scrollHeight;
}

function drawChatBubble(p) {
  const bubble = chatBubbles[p.id];
  if (!bubble) return;
  if (Date.now() > bubble.expiresAt) { delete chatBubbles[p.id]; return; }

  ctx.save();
  uprightAt(p.y);
  ctx.font = '12px sans-serif';
  const paddingX = 9, bh = 22;
  const textWidth = ctx.measureText(bubble.text).width;
  const bw = textWidth + paddingX * 2;
  const bx = p.x - bw / 2;
  const by = p.y - PLAYER_RADIUS - 44 - bh;

  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 8);
  else ctx.rect(bx, by, bw, bh);
  ctx.fill();

  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bubble.text, p.x, by + bh / 2);
  ctx.restore();
}

socket.on('chatMessage', (msg) => {
  addChatMessage(msg);
});

// ===== 키보드 입력 =====
// 관전 중 팀원 전환: 화면 버튼(◀ ▶) / Tab / 좌우 방향키
(function setupSpectateControls() {
  const prevBtn = document.getElementById('spectatePrev');
  const nextBtn = document.getElementById('spectateNext');
  if (prevBtn) prevBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); cycleSpectate(-1); });
  if (nextBtn) nextBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); cycleSpectate(1); });
  window.addEventListener('keydown', (e) => {
    if (isChatFocused()) return;
    if (!isSpectatingNow(latestState.players[myId])) return;
    if (e.key === 'Tab' || e.key === 'ArrowRight') { e.preventDefault(); cycleSpectate(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); cycleSpectate(-1); }
  });
})();
window.addEventListener('keydown', (e) => {
  if (e.key === 'Shift' && !isChatFocused()) shiftHeld = true; // PC 사거리 표시
  if (isChatFocused()) return; // 채팅 입력 중에는 이동키 무시
  switch (e.key) {
    case 'w': case 'W': case 'ArrowUp': keys.up = true; break;
    case 's': case 'S': case 'ArrowDown': keys.down = true; break;
    case 'a': case 'A': case 'ArrowLeft': keys.left = true; break;
    case 'd': case 'D': case 'ArrowRight': keys.right = true; break;
  }
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'Shift') shiftHeld = false;
  switch (e.key) {
    case 'w': case 'W': case 'ArrowUp': keys.up = false; break;
    case 's': case 'S': case 'ArrowDown': keys.down = false; break;
    case 'a': case 'A': case 'ArrowLeft': keys.left = false; break;
    case 'd': case 'D': case 'ArrowRight': keys.right = false; break;
  }
});

// ===== 마우스 입력 =====
// 캔버스가 CSS로 축소/확대되어 표시될 수 있으므로 내부 해상도 기준으로 좌표 보정
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  mouseX = (e.clientX - rect.left) * scaleX;
  mouseY = (e.clientY - rect.top) * scaleY;
});
canvas.addEventListener('mousedown', (e) => {
  if (isTouchDevice) return; // 모바일은 오른쪽 조이스틱으로만 발사 (캔버스 탭에 의한 오발사 방지)
  if (e.button === 0 && joined) {
    if (autoAimArmed) autoAim(); // 오토에임이 장전돼 있으면 가장 가까운 표적을 자동 조준해서 공격
    else if (!beginCharge()) { // 충전 공격 캐릭터는 누르는 동안 충전, 그 외에는 즉시 발사
      const plainAttack = !ultimateArmed && !gadgetArmed; // 궁극기/가젯 발동 클릭이면 연사하지 않음
      fireAttack();
      if (plainAttack) startHoldFire(false); // 배추: 누르고 있는 동안 0.1초마다 계속 공격
    }
  } else if (e.button === 2 && joined) {
    e.preventDefault();
    setAutoAimArmed(true); // 우클릭을 누르고 있는 동안만 오토에임 상태 (이때 좌클릭하면 발동)
  }
});

// ===== 궁극기 =====
// 조준이 필요 없는 궁극기(예: 벼락지기)는 누르는 즉시 발동.
// 조준이 필요한 궁극기(예: 피에로 발사)는 '장전' 상태로 전환되고,
// 이후 기본 공격 입력(마우스 클릭 / 오른쪽 조이스틱)으로 조준해서 발사한다.
function activateUltimateControl() {
  if (!joined || inCountdown()) return;
  const me = latestState.players[myId];
  if (!me || !me.alive) return;
  if (me.ultimateCharge < 100) return;

  if (me.ultimate && (me.ultimate.type === 'lightning' || me.ultimate.type === 'summonPartner')) {
    socket.emit('ultimate');
    ultimateArmed = false;
    SFX.ultimate();
  } else {
    ultimateArmed = !ultimateArmed; // 다시 누르면 장전 취소
    if (ultimateArmed) gadgetArmed = false; // 궁극기와 가젯은 동시에 장전할 수 없음
  }
  updateUltimateButton();
}

document.getElementById('ultimateButton').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  activateUltimateControl();
});

window.addEventListener('keydown', (e) => {
  if (isChatFocused()) return; // 채팅 입력 중에는 궁극기 단축키 무시
  if (e.key === 'e' || e.key === 'E') activateUltimateControl();
});

// ===== 하이퍼 차지 =====
// 게이지(궁극기처럼 기본공격 적중으로 충전)가 가득 차면 탭(모바일) 또는 스페이스바/Q키(PC)로 즉시 발동. 조준 불필요.
// 발동 중에는 서버가 이동속도/공격력/받는 피해를 바꿔주므로, 클라이언트는 입력과 표시만 담당한다.
function activateHyperControl() {
  if (!joined || inCountdown()) return;
  const me = latestState.players[myId];
  if (!me || !me.alive || !me.hasHyper) return;
  if ((me.hyperCharge || 0) < 100 || (me.hyperLeft || 0) > 0) return;
  socket.emit('hyper');
  SFX.ultimate();
}

document.getElementById('hyperButton').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  activateHyperControl();
});

window.addEventListener('keydown', (e) => {
  if (isChatFocused()) return; // 채팅 입력 중에는 하이퍼 단축키 무시 (스페이스바로 띄어쓰기를 해야 하므로)
  if (e.key === 'q' || e.key === 'Q') activateHyperControl();
  if (e.code === 'Space' || e.key === ' ') {
    if (!joined) return; // 게임 중이 아닐 때(로그인/메뉴 화면)는 기본 동작(버튼 누르기, 입력 등)을 건드리지 않음
    e.preventDefault(); // 스페이스바로 페이지가 스크롤되거나 포커스된 버튼이 눌리지 않게 함
    if (!e.repeat) activateHyperControl();
  }
});

function updateHyperButton() {
  const btn = document.getElementById('hyperButton');
  const me = latestState.players[myId];
  const has = !!(joined && me && me.hasHyper);
  btn.style.display = has ? 'flex' : 'none';
  if (!has) return;
  const left = me.hyperLeft || 0;
  const dur = me.hyperDurationTotal || (me.hyper && me.hyper.duration) || 5; // 기어(하이퍼 연장)로 늘어난 지속시간 포함
  const active = left > 0;
  const charge = Math.max(0, Math.min(100, me.hyperCharge || 0));
  // 발동 중에는 남은 시간만큼 게이지가 줄어들고, 그 외에는 충전량만큼 차오른다
  const shown = active ? Math.round((left / dur) * 100) : Math.round(charge);
  btn.style.background = `conic-gradient(${active ? '#e0b3ff' : '#a855f7'} ${shown}%, rgba(255,255,255,0.15) ${shown}%)`;
  btn.classList.toggle('ready', !active && charge >= 100);
  btn.classList.toggle('active', active);
  btn.querySelector('.hyper-inner').textContent = active ? String(Math.ceil(left)) : '⚡';
}

// ===== 가젯 =====
// 조준이 필요한 가젯(예: 연발 사격)은 '장전' 상태로 전환되고, 이후 기본 공격 입력으로 발사한다.
// 조준이 필요 없는 가젯(instant, 예: 탄창 충전)은 누르는 즉시 발동한다.
// 가젯이 탄창을 소모하는 경우(성스럽다의 저격 사격) 탄창이 충분한지
function gadgetAmmoOk(me) {
  return !(me && me.gadget && me.gadget.ammoCost > 0) || (me.ammo || 0) >= me.gadget.ammoCost;
}
function activateGadgetControl() {
  if (!joined || inCountdown()) return;
  const me = latestState.players[myId];
  if (!me || !me.alive || !me.gadget) return;
  if (me.gadgetCooldownLeft > 0) return;
  if (!gadgetAmmoOk(me)) return; // 가젯이 탄창을 소모하는데 탄창이 모자라면 사용 불가 (성스럽다)

  if (me.gadget.instant) {
    socket.emit('gadget');
    gadgetArmed = false;
    SFX.gadget();
  } else {
    gadgetArmed = !gadgetArmed; // 다시 누르면 장전 취소
    if (gadgetArmed) ultimateArmed = false; // 궁극기와 가젯은 동시에 장전할 수 없음
  }
  updateGadgetButton();
  updateUltimateButton();
}

document.getElementById('gadgetButton').addEventListener('pointerdown', (e) => {
  e.preventDefault();
  activateGadgetControl();
});

window.addEventListener('keydown', (e) => {
  if (isChatFocused()) return; // 채팅 입력 중에는 가젯 단축키 무시
  if (e.key === 'f' || e.key === 'F') activateGadgetControl();
});

function updateGadgetButton() {
  updateAutoAimButton();
  const btn = document.getElementById('gadgetButton');
  const me = latestState.players[myId];
  const hasGadget = !!(joined && me && me.gadget);
  btn.style.display = hasGadget ? 'flex' : 'none';
  if (!hasGadget) { gadgetArmed = false; return; }

  const left = me.gadgetCooldownLeft || 0;
  const ammoOk = gadgetAmmoOk(me);
  if (left > 0 || !me.alive || !ammoOk) gadgetArmed = false; // 쿨다운 중이거나 사망, 또는 탄창이 모자라면 장전 불가
  const progress = Math.round((1 - left / (me.gadgetCooldownTotal || GADGET_COOLDOWN_SEC)) * 100); // 기어(빠른 가젯)로 쿨다운이 달라질 수 있어 서버가 보낸 전체 길이를 우선 사용
  btn.style.background = `conic-gradient(#003580 ${progress}%, rgba(255,255,255,0.15) ${progress}%)`;
  btn.classList.toggle('ready', left <= 0 && ammoOk);
  btn.classList.toggle('armed', gadgetArmed);
  btn.querySelector('.gad-cd').textContent = left > 0 ? String(Math.ceil(left)) : '';
}

function updateUltimateButton() {
  const btn = document.getElementById('ultimateButton');
  const me = latestState.players[myId];
  const charge = me ? me.ultimateCharge : 0;
  if (charge < 100 || (me && !me.alive)) ultimateArmed = false; // 게이지가 다 차지 않은 상태면 장전 불가 / 짭새는 모아둔 궁극기를 다 쓰거나 죽으면 장전 자동 해제
  // 궁극기를 여러 개 모을 수 있는 캐릭터(짭새): 링은 '다음 궁극기 1개'까지의 진행도, 모인 개수는 숫자 배지로 표시
  const maxStock = me && me.ultMaxCharge ? Math.round(me.ultMaxCharge / 100) : 1;
  const stocks = Math.min(maxStock, Math.floor(charge / 100));
  const ringPct = maxStock > 1 ? (stocks >= maxStock ? 100 : charge - stocks * 100) : charge;
  btn.style.background = `conic-gradient(#f1c40f ${ringPct}%, rgba(255,255,255,0.15) ${ringPct}%)`;
  let stockBadge = btn.querySelector('.ult-stock');
  if (maxStock > 1) {
    if (!stockBadge) { stockBadge = document.createElement('span'); stockBadge.className = 'ult-stock'; btn.appendChild(stockBadge); }
    const txt = String(stocks);
    if (stockBadge.textContent !== txt) stockBadge.textContent = txt;
  } else if (stockBadge) stockBadge.remove();
  btn.classList.toggle('ready', charge >= 100);
  btn.classList.toggle('armed', ultimateArmed);
  // 랜덤 궁극기(차차): 충전되기 전에는 주사위, 다 충전되면 뽑힌 궁극기의 아이콘 + 버튼 밑에 이름 표시
  const label = document.getElementById('ultimateLabel');
  const inner = btn.querySelector('.ult-inner');
  if (me && me.ultimateRandom && me.ultimate) {
    const full = charge >= 100;
    const icons = { i: '🚀', seo: '💥', hwang: '🎆', mun: '☄️' };
    const icon = full ? (icons[me.ultimate.key] || '🎲') : '🎲';
    if (inner.textContent !== icon) inner.textContent = icon;
    label.style.display = full ? 'block' : 'none';
    if (full) {
      const html = `<b>${escapeHtml(me.ultimate.name)}</b>${escapeHtml(me.ultimate.label || '')}`;
      if (label.dataset.html !== html) { label.innerHTML = html; label.dataset.html = html; } // 매 프레임 DOM을 다시 쓰지 않도록 바뀔 때만 갱신
    }
  } else if (me && me.ultimate && me.ultimate.holdLoad && ultimateArmed) {
    // 짭새: 장전 중 표시 (다시 누르면 해제)
    const html = '<b>장전 중</b>다시 눌러 해제';
    label.style.display = 'block';
    if (label.dataset.html !== html) { label.innerHTML = html; label.dataset.html = html; }
    if (inner.textContent !== '🤡') inner.textContent = '🤡';
  } else {
    if (label.style.display !== 'none') label.style.display = 'none';
    if (inner.textContent !== '🤡') inner.textContent = '🤡';
  }
}

function updateAmmoDisplay() {
  const me = latestState.players[myId];
  // 충전 공격 캐릭터(똥파리)는 탄창 대신 충전 게이지를 보여준다
  const isCharge = isChargeCharacter(me);
  document.getElementById('ammoDisplay').style.display = isCharge ? 'none' : 'flex';
  const bar = document.getElementById('chargeBar');
  bar.style.display = joined && isCharge ? 'block' : 'none';
  if (isCharge) {
    const ratio = Math.max(0, Math.min(1, me.chargeRatio || 0));
    const dmg = Math.round((me.basic.minDamage + (me.basic.maxDamage - me.basic.minDamage) * ratio) / 5) * 5; // 서버와 같은 계산(5 단위 반올림)
    bar.querySelector('.charge-fill').style.width = `${Math.round(ratio * 100)}%`;
    bar.querySelector('.charge-text').textContent = `💩 ${dmg.toLocaleString()}`;
    return;
  }
  const ammo = me ? me.ammo : 3;
  const maxAmmo = me ? me.maxAmmo : 3;
  // 탄창별 게이지 (모든 캐릭터 공통, 보들보들 민물고기 방식): 가득 찬 탄창 = 꽉 찬 막대, 지금 채워지는 탄창 = 진행도만큼, 나머지 = 빈 막대.
  // 물/덤불 위에서 재장전이 느려지는 캐릭터(보들보들 민물고기)만 그 위에서 청록색으로 표시
  const gaugeMode = true;
  const ammoBox = document.getElementById('ammoDisplay');
  ammoBox.classList.toggle('gauge', gaugeMode);
  ammoBox.classList.toggle('slow', !!(me && me.basic && me.basic.showAmmoGauge) && standsOnJumpTerrain(me));
  ammoBox.classList.toggle('many', maxAmmo > 5); // 탄창이 많은 캐릭터(배추 10개)는 막대를 얇게 해서 화면 폭에 맞춤
  const regenProg = gaugeMode ? Math.max(0, Math.min(1, me.ammoRegenProgress || 0)) : 0;
  for (let i = 0; i < 10; i++) { // 기어 '큰 탄창'을 달면 4번째 점도 표시, 배추는 탄창이 10개
    const dot = document.getElementById('ammoDot' + i);
    if (!dot) continue;
    dot.style.display = i < maxAmmo ? '' : 'none';
    dot.classList.toggle('empty', i >= ammo);
    if (gaugeMode) dot.style.setProperty('--fill', i < ammo ? '100%' : i === Math.floor(ammo) ? Math.round(regenProg * 100) + '%' : '0%');
    else dot.style.removeProperty('--fill');
  }
}

// ===== 벽 충돌 (서버와 동일한 방식으로 클라이언트에서도 미리 계산해 부드럽게 이동) =====
function circleIntersectsRect(cx, cy, radius, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return (dx * dx + dy * dy) < (radius * radius);
}

function collidesWithWalls(x, y, radius, ignoreWater) { // ignoreWater: 물을 건널 수 있는 캐릭터(보들보들 민물고기)는 물 지형이 막지 않음
  return WALLS.some((w) => !(ignoreWater && w.isWater) && circleIntersectsRect(x, y, radius, w));
}

// 마우스로 조준 중이면 마우스가 가리키는 월드 좌표를 같이 보낸다 (서버가 '그 순간 내 위치'에서 이 점을 향한 각도를 직접 계산할 수 있게).
// 조이스틱 조준(터치)일 때는 방향만 있으므로 보내지 않는다.
function aimPointPayload() {
  if (touchAimActive) return {};
  return { aimX: mouseX / cameraScale + camera.x, aimY: mouseWorldY() };
}

// ===== 게임 루프 (클라이언트) =====
let lastTime = performance.now();
let wasServerControlled = false; // 직전 프레임에 서버가 내 위치를 직접 제어(돌진/기절/넉백/점프)하고 있었는지

function update(dt) {
  if (!joined) return;
  if (inCountdown()) { // 대결 화면 중에는 이동 불가 - 서버가 정해준 시작 위치에 고정
    const m0 = latestState.players[myId];
    if (m0) { myX = m0.x; myY = m0.y; }
    return;
  }
  const me = latestState.players[myId];
  if (me && !me.alive) return; // 사망 중에는 이동 불가
  if (me && (me.dashing || me.ejecting || (me.stunnedUntil && sNow() < me.stunnedUntil) || (me.knockbackTimeLeft && me.knockbackTimeLeft > 0) || (me.pullLockUntil && sNow() < me.pullLockUntil))) { // 블랙홀에 붙잡힌 동안(pullLockUntil)도 서버 제어
    // 돌진 중이거나 기절/넉백 상태면 서버가 위치를 직접 제어하므로, 로컬 입력을 무시하고 서버 위치를 그대로 따라간다
    myX = me.x;
    myY = me.y;
    wasServerControlled = true;
    if (me.dashing) {
      // 돌진 중에도 조준 방향/마우스 위치는 서버에 계속 알림: 시스템처럼 '돌진한 뒤 현재 마우스 방향으로 공격'하는 캐릭터가 돌진이 끝난 위치 기준으로 정확히 겨냥하도록
      myAngle = autoAimActive() ? autoAimOverride.angle : touchAimActive ? touchAimAngle : Math.atan2(mouseWorldY() - myY, (mouseX / cameraScale + camera.x) - myX);
      socket.emit('playerUpdate', { x: myX, y: myY, angle: myAngle, ...(autoAimActive() ? {} : aimPointPayload()) });
    }
    return;
  }
  if (wasServerControlled && me) {
    // 서버의 제어가 막 끝난 프레임: 로컬 좌표는 한 틱(50ms) 전의 낡은 값이라 그대로 조작을 이어가면
    // 돌진한 거리만큼 뒤로 튕겨 보이고 그 위치가 서버에 전송되어 실제로도 밀려난다 -> 최신 서버 위치로 먼저 맞춘다
    myX = me.x;
    myY = me.y;
    wasServerControlled = false;
  }

  let dx = 0, dy = 0;
  if (keys.up) dy -= 1;
  if (keys.down) dy += 1;
  if (keys.left) dx -= 1;
  if (keys.right) dx += 1;

  // 왼쪽 가상 조이스틱 입력 반영 (키보드와 동시 사용 시 합쳐짐)
  if (touchMoveActive) {
    dx += touchMoveX;
    dy += touchMoveY;
  }

  const len = Math.sqrt(dx * dx + dy * dy);
  // 공격 선딜 중(업할의 망치 지진)에는 이동할 수 없고 조준 방향도 고정됨
  const windingUp = !!(me && me.windupUntil && sNow() < me.windupUntil && !me.windupMovable); // 중간처럼 이동 가능한 대기(windupMovable) 중에는 움직일 수 있음
  if (len > 0.01 && !windingUp) {
    // 조이스틱은 아날로그 값(0~1)이므로 그대로, 키보드(1 또는 √2)는 1로 눌러서 사용
    const magnitude = Math.min(1, len);
    // 보배 폭탄 범위 등에 들어가 있으면 서버가 내려주는 speedMultiplier만큼 이동속도가 느려짐
    const speedMultiplier = (me && typeof me.speedMultiplier === 'number') ? me.speedMultiplier : 1;
    const nextX = myX + (dx / len) * magnitude * MOVE_SPEED * speedMultiplier * dt;
    const nextY = myY + (dy / len) * magnitude * MOVE_SPEED * speedMultiplier * dt;

    // 벽에 닿아도 옆으로는 미끄러지듯 이동하도록 축별로 검사
    const passWalls = !!(me && me.wallPass); // 하이퍼 은신 중에는 벽 통과
    const passWater = !!(me && me.canCrossWater); // 물을 건널 수 있는 캐릭터 (서버도 같은 규칙으로 검사함)
    if (passWalls || !collidesWithWalls(nextX, myY, PLAYER_RADIUS, passWater)) myX = nextX;
    if (passWalls || !collidesWithWalls(myX, nextY, PLAYER_RADIUS, passWater)) myY = nextY;
  }

  myX = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, myX));
  myY = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, myY));

  // 오른쪽 조이스틱으로 조준 중이면 그 방향을, 아니면 마우스 방향을 바라봄
  // mouseX/mouseY는 화면(캔버스) 기준 좌표이므로, 축소 배율을 나누고 카메라 오프셋을 더해 월드 좌표로 변환한 뒤 각도를 계산
  myAngle = autoAimActive() ? autoAimOverride.angle : touchAimActive ? touchAimAngle : Math.atan2(mouseWorldY() - myY, (mouseX / cameraScale + camera.x) - myX);
  // 공격 선딜 중(업할의 망치 지진)에는 조준 방향이 고정됨: 서버가 정한 방향을 그대로 따라가서 경고 범위/망치가 움직이지 않게 함
  if (windingUp && me && typeof me.angle === 'number') myAngle = me.angle;

  socket.emit('playerUpdate', { x: myX, y: myY, angle: myAngle, ...(autoAimActive() ? {} : aimPointPayload()) });
}

// 11레벨(최고 레벨) 캐릭터의 아바타 주변에 보랏빛 불꽃을 두르는 래퍼.
// 불꽃은 캔버스 입자 효과: 원 가장자리에서 불씨가 생겨 흔들리며 위로 솟고, 점점 작아지고 어두워지며 사라진다 (실제 불처럼 위로만 타오름)
const FIRE_W = 192, FIRE_R = 40; // 캔버스 해상도, 그 안에서 아바타 원의 반지름
const fireState = new WeakMap();
let fireRaf = 0;
let fireSprites = null;
function makeFireSprites() {
  // 단계별(흰빛 → 연보라 → 보라 → 진보라) 부드러운 불덩이 스프라이트
  const stops = [['244,214,255', '214,140,255'], ['206,128,255', '160,60,255'], ['170,70,255', '110,30,230'], ['110,40,220', '60,10,160']];
  return stops.map(([c0, c1]) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const g = cv.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, `rgba(${c0},1)`);
    gr.addColorStop(0.35, `rgba(${c1},0.75)`);
    gr.addColorStop(1, `rgba(${c1},0)`);
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    return cv;
  });
}
function fireSpawn(st) {
  const th = Math.random() * Math.PI * 2;
  const side = Math.abs(Math.cos(th)); // 옆쪽에서 더 많이 피어오르고, 아래쪽 불씨는 원 뒤로 숨음
  st.parts.push({
    x: FIRE_W / 2 + Math.cos(th) * FIRE_R * 0.98,
    y: FIRE_W / 2 + Math.sin(th) * FIRE_R * 0.98 * 0.9,
    vx: Math.cos(th) * 0.22 + (Math.random() - 0.5) * 0.25,
    vy: -(0.9 + Math.random() * 1.1 + side * 0.3),
    age: 0,
    life: 38 + Math.random() * 30,
    size: 11 + Math.random() * 8,
    ph: Math.random() * Math.PI * 2,
  });
}
function fireStep(st, now) {
  const n = 3 + (Math.random() < 0.5 ? 1 : 0);
  for (let i = 0; i < n; i += 1) fireSpawn(st);
  for (const p of st.parts) {
    p.age += 1;
    p.vx += Math.sin(now / 260 + p.ph + p.age * 0.12) * 0.045 - (p.x - FIRE_W / 2) * 0.0009; // 흔들리며 살짝 안쪽으로 모임 (불꽃 끝이 모아지는 느낌)
    p.x += p.vx;
    p.y += p.vy;
    p.vy *= 0.992;
  }
  st.parts = st.parts.filter((p) => p.age < p.life);
}
function fireDraw(st) {
  const g = st.ctx;
  g.clearRect(0, 0, FIRE_W, FIRE_W);
  g.globalCompositeOperation = 'lighter';
  // 원 주변의 은은한 보랏빛 후광 (숨쉬듯 약하게 맥동)
  const pulse = 0.8 + 0.2 * Math.sin(performance.now() / 380);
  g.globalAlpha = 0.5 * pulse;
  g.drawImage(fireSprites[2], FIRE_W / 2 - FIRE_R * 1.7, FIRE_W / 2 - FIRE_R * 1.7, FIRE_R * 3.4, FIRE_R * 3.4);
  for (const p of st.parts) {
    const t = p.age / p.life; // 0(갓 생김) → 1(사라짐)
    const stage = t < 0.18 ? 0 : t < 0.42 ? 1 : t < 0.72 ? 2 : 3;
    const sz = p.size * (1 - t * 0.7) * 2;
    g.globalAlpha = Math.max(0, (t < 0.12 ? t / 0.12 : 1 - (t - 0.12) / 0.88)) * 0.9;
    g.drawImage(fireSprites[stage], p.x - sz / 2, p.y - sz / 2, sz, sz);
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
function fireLoop() {
  fireRaf = 0;
  const cvs = document.querySelectorAll('canvas.avatar-fire-cv');
  if (!cvs.length) return; // 화면에서 사라지면 멈춤 (다음에 카드가 그려질 때 다시 시작)
  const now = performance.now();
  if (!document.hidden) {
    for (const cv of cvs) {
      let st = fireState.get(cv);
      if (!st) { st = { ctx: cv.getContext('2d'), parts: [] }; fireState.set(cv, st); }
      fireStep(st, now);
      fireDraw(st);
    }
  }
  fireRaf = requestAnimationFrame(fireLoop);
}
function startFireLoop() {
  if (!fireSprites) fireSprites = makeFireSprites();
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    // 움직임 줄이기: 한 번만 그려서 정지된 불꽃을 보여줌
    requestAnimationFrame(() => {
      for (const cv of document.querySelectorAll('canvas.avatar-fire-cv')) {
        const st = { ctx: cv.getContext('2d'), parts: [] };
        for (let i = 0; i < 40; i += 1) fireStep(st, i * 40);
        fireDraw(st);
      }
    });
    return;
  }
  if (!fireRaf) fireRaf = requestAnimationFrame(fireLoop);
}
function fireWrap(avatarHtml, isMax) {
  if (!isMax) return avatarHtml;
  setTimeout(startFireLoop, 0); // 카드가 화면에 들어간 다음에 시작
  return `<div class="avatar-wrap"><canvas class="avatar-fire-cv" width="${FIRE_W}" height="${FIRE_W}"></canvas>${avatarHtml}</div>`;
}

// 하이퍼 차지 발동 중인 플레이어 주위의 보랏빛 불꽃 오라 (월드 좌표계에서 그림). 위로 일렁이는 불꽃 + 맥동하는 후광 + 떠오르는 불씨
function drawHyperAura(p) {
  const t = Date.now() / 1000;
  const R = PLAYER_RADIUS;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // 후광
  const pulse = 0.75 + 0.25 * Math.sin(t * 9);
  const glow = ctx.createRadialGradient(p.x, p.y, R * 0.5, p.x, p.y, R * 2.3);
  glow.addColorStop(0, `rgba(190, 120, 255, ${0.5 * pulse})`);
  glow.addColorStop(0.6, `rgba(130, 50, 230, ${0.28 * pulse})`);
  glow.addColorStop(1, 'rgba(90, 20, 200, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, R * 2.3, 0, Math.PI * 2);
  ctx.fill();
  // 원 둘레에서 위로 솟는 불꽃 혀 (각각 다른 위상으로 흔들리며 길이가 변함)
  for (let i = 0; i < 12; i += 1) {
    const th = (i / 12) * Math.PI * 2;
    if (Math.sin(th) > 0.75) continue; // 아래쪽에서는 불꽃이 몸 밖으로 삐져나와 보이므로 생략 (불은 위/옆으로만 타오름)
    const bx = p.x + Math.cos(th) * R * 0.95;
    const by = p.y + Math.sin(th) * R * 0.95;
    const flick = 0.6 + 0.4 * Math.sin(t * 11 + i * 1.9);
    const h = R * (0.9 + 0.9 * flick) * (0.65 + 0.35 * Math.max(0, -Math.sin(th))); // 위쪽일수록 길게
    const sway = Math.sin(t * 7 + i * 2.3) * R * 0.22;
    const w = R * 0.34;
    const g = ctx.createLinearGradient(bx, by, bx + sway, by - h);
    g.addColorStop(0, 'rgba(235, 200, 255, 0.85)');
    g.addColorStop(0.5, 'rgba(166, 60, 255, 0.6)');
    g.addColorStop(1, 'rgba(90, 20, 220, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx - w, by);
    ctx.quadraticCurveTo(bx - w * 0.6 + sway * 0.4, by - h * 0.55, bx + sway, by - h);
    ctx.quadraticCurveTo(bx + w * 0.6 + sway * 0.4, by - h * 0.55, bx + w, by);
    ctx.closePath();
    ctx.fill();
  }
  // 떠오르는 불씨
  ctx.fillStyle = 'rgba(230, 190, 255, 0.9)';
  for (let i = 0; i < 6; i += 1) {
    const k = (t * 0.9 + i / 6) % 1;
    const a = i * 2.4 + t * 0.6;
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * R * 1.1, p.y + R * 0.4 - k * R * 2.6, 2.2 * (1 - k) + 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ===== 💎 보석 스킨: 미남 [전설의 갑옷] =====
// g: 그릴 2D 컨텍스트 (게임 화면과 상점 미리보기가 같이 씀), R: 몸통 반지름, t: 초 단위 시간 (깃털/반짝임 애니메이션)
// dark: true 면 흑기사 모습 (하이퍼 차지 발동 중에만 사용): 강철/황금 갑옷을 검은 갑옷으로 바꿔 그림. 붉은 깃털과 푸른 눈빛, 붉은 보석은 그대로.
function drawLegendArmor(g, R, t, dark) {
  const GOLD1 = dark ? '#9aa1b8' : '#fff1a8', GOLD2 = dark ? '#555b70' : '#f0b429', GOLD3 = dark ? '#1a1c24' : '#8a5a00';
  const OUTLINE = dark ? '#06070a' : '#5b3a00';
  // --- 어깨 갑옷 (몸 바깥으로 튀어나온 황금 견갑) ---
  for (const side of [-1, 1]) {
    g.save();
    g.translate(side * R * 0.84, R * 0.34);
    g.rotate(side * 0.35);
    const sg = g.createLinearGradient(0, -R * 0.35, 0, R * 0.35);
    sg.addColorStop(0, GOLD1); sg.addColorStop(0.5, GOLD2); sg.addColorStop(1, GOLD3);
    g.fillStyle = sg;
    g.beginPath(); g.ellipse(0, 0, R * 0.3, R * 0.25, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = OUTLINE; g.lineWidth = Math.max(1, R * 0.06); g.stroke();
    // 견갑 능선 + 뿔
    g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = Math.max(1, R * 0.05);
    g.beginPath(); g.moveTo(-R * 0.2, -R * 0.02); g.quadraticCurveTo(0, -R * 0.16, R * 0.2, -R * 0.02); g.stroke();
    g.fillStyle = dark ? '#2c303b' : '#e8edf5'; // 어깨 뿔
    g.beginPath(); g.moveTo(side * R * 0.02, -R * 0.22); g.lineTo(side * R * 0.14, -R * 0.4); g.lineTo(side * R * 0.2, -R * 0.16); g.closePath(); g.fill();
    g.strokeStyle = OUTLINE; g.lineWidth = Math.max(1, R * 0.04); g.stroke();
    g.restore();
  }
  // --- 투구 위 붉은 깃털 (살랑살랑) ---
  const sway = Math.sin(t * 3) * R * 0.1;
  g.save();
  const pg = g.createLinearGradient(0, -R * 1.3, 0, -R * 0.8);
  pg.addColorStop(0, '#ff6b6b'); pg.addColorStop(0.6, '#d62839'); pg.addColorStop(1, '#7a0f1c');
  g.fillStyle = pg;
  g.beginPath();
  g.moveTo(-R * 0.14, -R * 0.88);
  g.bezierCurveTo(-R * 0.34 + sway, -R * 1.05, -R * 0.12 + sway, -R * 1.2, R * 0.24 + sway * 1.4, -R * 1.3);
  g.bezierCurveTo(R * 0.24 + sway, -R * 1.1, R * 0.3 + sway * 0.6, -R * 1.0, R * 0.14, -R * 0.88);
  g.closePath(); g.fill();
  g.strokeStyle = '#5a0713'; g.lineWidth = Math.max(1, R * 0.04); g.stroke();
  g.strokeStyle = 'rgba(255,200,200,0.55)'; g.lineWidth = Math.max(1, R * 0.03);
  g.beginPath(); g.moveTo(0, -R * 0.92); g.quadraticCurveTo(R * 0.04 + sway * 0.6, -R * 1.1, R * 0.2 + sway * 1.2, -R * 1.27); g.stroke();
  g.restore();
  // --- 몸통 안쪽만: 투구 + 가슴 갑옷 ---
  g.save();
  g.beginPath(); g.arc(0, 0, R - 0.5, 0, Math.PI * 2); g.clip();
  // 가슴 갑옷 (강철판 + 황금 테두리)
  const cg = g.createLinearGradient(-R, 0, R, 0);
  if (dark) { cg.addColorStop(0, '#0f1116'); cg.addColorStop(0.35, '#3a3f4e'); cg.addColorStop(0.65, '#1b1e27'); cg.addColorStop(1, '#07080b'); }
  else { cg.addColorStop(0, '#6b7686'); cg.addColorStop(0.35, '#f4f7fb'); cg.addColorStop(0.65, '#aab4c3'); cg.addColorStop(1, '#4d5766'); }
  g.fillStyle = cg;
  g.beginPath();
  g.moveTo(-R * 0.95, R * 0.2); g.lineTo(R * 0.95, R * 0.2); g.lineTo(R * 0.7, R); g.lineTo(-R * 0.7, R); g.closePath(); g.fill();
  g.strokeStyle = GOLD2; g.lineWidth = Math.max(1.5, R * 0.1); g.stroke();
  // 가슴 가운데 능선 + 판 이음선
  g.strokeStyle = 'rgba(40,50,65,0.55)'; g.lineWidth = Math.max(1, R * 0.05);
  g.beginPath(); g.moveTo(0, R * 0.22); g.lineTo(0, R); g.stroke();
  g.beginPath(); g.moveTo(-R * 0.82, R * 0.55); g.quadraticCurveTo(0, R * 0.7, R * 0.82, R * 0.55); g.stroke();
  // 황금 문장 + 붉은 보석
  g.fillStyle = GOLD2; g.strokeStyle = OUTLINE; g.lineWidth = Math.max(1, R * 0.04);
  g.beginPath(); g.moveTo(0, R * 0.3); g.lineTo(R * 0.3, R * 0.58); g.lineTo(0, R * 0.86); g.lineTo(-R * 0.3, R * 0.58); g.closePath(); g.fill(); g.stroke();
  const gem = g.createRadialGradient(-R * 0.04, R * 0.52, 0, 0, R * 0.58, R * 0.2);
  gem.addColorStop(0, '#ffd1d1'); gem.addColorStop(0.5, '#ff2e4d'); gem.addColorStop(1, '#7a0018');
  g.fillStyle = gem;
  g.beginPath(); g.moveTo(0, R * 0.42); g.lineTo(R * 0.14, R * 0.58); g.lineTo(0, R * 0.74); g.lineTo(-R * 0.14, R * 0.58); g.closePath(); g.fill();
  // 투구 (위쪽 반): 강철 그라데이션
  const hg = g.createLinearGradient(-R, -R, R, R * 0.2);
  if (dark) { hg.addColorStop(0, '#12141a'); hg.addColorStop(0.3, '#454b5c'); hg.addColorStop(0.6, '#1f222b'); hg.addColorStop(1, '#08090c'); }
  else { hg.addColorStop(0, '#8c97a8'); hg.addColorStop(0.3, '#f7f9fc'); hg.addColorStop(0.6, '#b7c0cd'); hg.addColorStop(1, '#566073'); }
  g.fillStyle = hg;
  g.beginPath();
  g.moveTo(-R, R * 0.22); g.lineTo(-R, -R); g.lineTo(R, -R); g.lineTo(R, R * 0.22);
  g.quadraticCurveTo(R * 0.55, R * 0.3, R * 0.5, R * 0.1); g.lineTo(-R * 0.5, R * 0.1); g.quadraticCurveTo(-R * 0.55, R * 0.3, -R, R * 0.22);
  g.closePath(); g.fill();
  // 이마 황금 띠 + 가운데 볏
  g.fillStyle = GOLD2;
  g.fillRect(-R, -R * 0.5, R * 2, R * 0.18);
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(-R, -R * 0.5, R * 2, R * 0.05);
  g.fillStyle = GOLD2; g.fillRect(-R * 0.08, -R, R * 0.16, R * 0.9);
  // 바이저(눈 구멍) + 푸른 불꽃 눈빛
  g.fillStyle = '#10141c';
  g.beginPath(); g.moveTo(-R * 0.62, -R * 0.26); g.lineTo(R * 0.62, -R * 0.26); g.lineTo(R * 0.5, R * 0.08); g.lineTo(-R * 0.5, R * 0.08); g.closePath(); g.fill();
  g.strokeStyle = GOLD2; g.lineWidth = Math.max(1, R * 0.05); g.stroke();
  const glow = 0.75 + 0.25 * Math.sin(t * 5);
  g.fillStyle = `rgba(110, 235, 255, ${glow})`;
  for (const side of [-1, 1]) {
    g.beginPath();
    g.moveTo(side * R * 0.1, -R * 0.14); g.lineTo(side * R * 0.5, -R * 0.2); g.lineTo(side * R * 0.42, -R * 0.02); g.lineTo(side * R * 0.1, -R * 0.03);
    g.closePath(); g.fill();
  }
  // 투구 볼 보호대 리벳
  g.fillStyle = GOLD1;
  for (const side of [-1, 1]) { g.beginPath(); g.arc(side * R * 0.78, -R * 0.4, Math.max(1, R * 0.06), 0, Math.PI * 2); g.fill(); }
  g.restore();
  // --- 바깥 황금 테두리 ---
  g.strokeStyle = GOLD2; g.lineWidth = Math.max(1.5, R * 0.1);
  g.beginPath(); g.arc(0, 0, R - R * 0.04, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = Math.max(1, R * 0.03);
  g.beginPath(); g.arc(0, 0, R - R * 0.1, Math.PI * 1.05, Math.PI * 1.6); g.stroke();
}

// ===== 💎 보석 스킨: 지기 [번개 마법사] =====
// 평소: 푸른 로브 + 뾰족 모자 + 번개 지팡이 / 하이퍼 차지 발동 중(awake): 하얗게 빛나는 각성 모습 (모자가 높아지고 번개 왕관, 눈에서 번개, 하늘에서 내리꽂는 번개 기둥)
function stormRnd(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
// 지그재그 번개 경로: (x1,y1)->(x2,y2)를 seg 구간으로 나눠 수직 방향으로 흔듦 (seed 가 바뀌면 모양이 바뀜)
function stormBoltPath(g, x1, y1, x2, y2, seg, amp, seed) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  g.beginPath();
  g.moveTo(x1, y1);
  for (let i = 1; i < seg; i++) {
    const k = i / seg;
    const off = (stormRnd(seed * 31 + i * 7.7) - 0.5) * 2 * amp;
    g.lineTo(x1 + dx * k + nx * off, y1 + dy * k + ny * off);
  }
  g.lineTo(x2, y2);
}
function stormBolt(g, x1, y1, x2, y2, seg, amp, seed, color, glow, width) { // 굵고 흐린 광채 선 위에 밝은 심지를 한 번 더 그림
  const a0 = g.globalAlpha;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  stormBoltPath(g, x1, y1, x2, y2, seg, amp, seed);
  g.globalAlpha = a0 * 0.6; g.strokeStyle = glow; g.lineWidth = width * 3.2; g.stroke();
  g.globalAlpha = a0; g.strokeStyle = color; g.lineWidth = width; g.stroke();
}
// g: 그릴 2D 컨텍스트 (게임 화면과 상점 미리보기가 같이 씀), R: 몸통 반지름, t: 초 단위 시간, awake: 하이퍼 차지 각성 여부
function drawStormWizard(g, R, t, awake) {
  const GLOW = awake ? '#ffffff' : '#7fe7ff';
  const GLOW2 = awake ? 'rgba(190, 150, 255, 0.9)' : 'rgba(80, 200, 255, 0.9)';
  const BOLT = awake ? '#f1e6ff' : '#ffe94d';
  const seed = Math.floor(t * 16);
  const lw = Math.max(1, R * 0.05);
  // --- 번개 지팡이 (몸 오른쪽 바깥, 몸 뒤에 걸침) + 끝의 전기 구슬 ---
  const stX = R * 1.2, stTop = -R * 1.0, stBot = R * 0.95;
  g.save();
  g.lineCap = 'round';
  g.strokeStyle = awake ? '#e4d6ff' : '#6b4a2b';
  g.lineWidth = Math.max(2, R * 0.16);
  g.beginPath(); g.moveTo(stX - R * 0.1, stBot); g.lineTo(stX + R * 0.08, stTop); g.stroke();
  g.strokeStyle = awake ? '#a98bff' : '#3c2815';
  g.lineWidth = Math.max(1, R * 0.05);
  g.beginPath(); g.moveTo(stX - R * 0.1, stBot); g.lineTo(stX + R * 0.08, stTop); g.stroke();
  const orbR = R * (awake ? 0.42 : 0.3) * (1 + 0.1 * Math.sin(t * 9));
  const ox = stX + R * 0.1, oy = stTop - orbR * 0.4;
  const halo = g.createRadialGradient(ox, oy, 0, ox, oy, orbR * 2.4);
  halo.addColorStop(0, awake ? 'rgba(255,255,255,0.9)' : 'rgba(200,250,255,0.85)');
  halo.addColorStop(0.4, awake ? 'rgba(190,150,255,0.45)' : 'rgba(80,200,255,0.4)');
  halo.addColorStop(1, 'rgba(80,200,255,0)');
  g.fillStyle = halo;
  g.beginPath(); g.arc(ox, oy, orbR * 2.4, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(ox, oy, orbR * 0.7, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < (awake ? 5 : 3); i++) { // 구슬에서 튀는 전기
    const a = stormRnd(seed * 3 + i) * Math.PI * 2;
    stormBolt(g, ox + Math.cos(a) * orbR * 0.6, oy + Math.sin(a) * orbR * 0.6, ox + Math.cos(a + 0.3) * orbR * 2.0, oy + Math.sin(a + 0.3) * orbR * 2.0, 3, R * 0.09, seed * 13 + i, '#ffffff', GLOW2, lw);
  }
  g.restore();
  // --- 몸통 안쪽(원 안만): 로브 + 번개 무늬 + 얼굴 + 수염 + 눈 ---
  g.save();
  g.beginPath(); g.arc(0, 0, R - 0.5, 0, Math.PI * 2); g.clip();
  const rg = g.createLinearGradient(-R, -R, R, R);
  if (awake) { rg.addColorStop(0, '#d9c8ff'); rg.addColorStop(0.45, '#8a62f0'); rg.addColorStop(1, '#3a1fa8'); }
  else { rg.addColorStop(0, '#4d63e0'); rg.addColorStop(0.5, '#2b3bb0'); rg.addColorStop(1, '#121a55'); }
  g.fillStyle = rg;
  g.fillRect(-R, -R, R * 2, R * 2);
  g.strokeStyle = BOLT; g.lineWidth = Math.max(1.2, R * 0.1); g.lineJoin = 'round'; g.lineCap = 'round';
  for (const side of [-1, 1]) { // 로브의 번개 무늬 (양쪽 지그재그)
    g.beginPath();
    g.moveTo(side * R * 0.75, R * 0.3); g.lineTo(side * R * 0.35, R * 0.52); g.lineTo(side * R * 0.5, R * 0.68); g.lineTo(side * R * 0.08, R * 0.95);
    g.stroke();
  }
  g.fillStyle = awake ? '#fff1e2' : '#f6d3ae'; // 얼굴
  g.beginPath(); g.ellipse(0, -R * 0.2, R * 0.5, R * 0.46, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = awake ? '#ffffff' : '#e9eefc'; // 수염
  g.strokeStyle = awake ? 'rgba(150, 120, 230, 0.7)' : 'rgba(60, 70, 140, 0.55)'; g.lineWidth = lw;
  g.beginPath();
  g.moveTo(-R * 0.46, -R * 0.08);
  g.quadraticCurveTo(-R * 0.5, R * 0.38, -R * 0.04, R * 0.8);
  g.quadraticCurveTo(0, R * 0.86, R * 0.04, R * 0.8);
  g.quadraticCurveTo(R * 0.5, R * 0.38, R * 0.46, -R * 0.08);
  g.quadraticCurveTo(R * 0.22, R * 0.12, 0, R * 0.06);
  g.quadraticCurveTo(-R * 0.22, R * 0.12, -R * 0.46, -R * 0.08);
  g.closePath(); g.fill(); g.stroke();
  const ey = -R * 0.26;
  for (const side of [-1, 1]) { // 눈썹 + 번개빛 눈
    g.strokeStyle = awake ? '#8f6bff' : '#2a2f5a'; g.lineWidth = Math.max(1.2, R * 0.07);
    g.beginPath(); g.moveTo(side * R * 0.08, ey - R * 0.13); g.lineTo(side * R * 0.36, ey - R * 0.22); g.stroke();
    if (awake) { g.fillStyle = 'rgba(70, 30, 140, 0.6)'; g.beginPath(); g.ellipse(side * R * 0.21, ey, R * 0.18, R * 0.105, 0, 0, Math.PI * 2); g.fill(); } // 눈두덩 그늘 (하얀 눈빛이 묻히지 않게)
    g.shadowColor = GLOW; g.shadowBlur = R * (awake ? 0.6 : 0.35);
    g.fillStyle = GLOW;
    g.beginPath(); g.ellipse(side * R * 0.21, ey, R * (awake ? 0.16 : 0.11), R * (awake ? 0.1 : 0.06), 0, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    if (awake) { // 각성: 눈에서 번개가 뻗어나옴
      g.strokeStyle = '#ffffff'; g.lineWidth = lw;
      g.beginPath(); g.moveTo(side * R * 0.34, ey); g.lineTo(side * R * 0.5, ey - R * 0.07 * (stormRnd(seed + side) + 0.5)); g.lineTo(side * R * 0.62, ey + R * 0.03); g.stroke();
    }
  }
  g.restore();
  // --- 뾰족 모자 (몸 바깥으로 솟음). 각성하면 더 높아지고 번개 왕관이 생김 ---
  const hatTop = awake ? -R * 2.1 : -R * 1.75;
  const bend = R * 0.1 + Math.sin(t * 2.2) * R * 0.1;
  const hg = g.createLinearGradient(0, -R * 0.6, 0, hatTop);
  if (awake) { hg.addColorStop(0, '#5a35d0'); hg.addColorStop(1, '#e6dbff'); }
  else { hg.addColorStop(0, '#141b5e'); hg.addColorStop(1, '#2f42c8'); }
  g.fillStyle = hg;
  g.strokeStyle = awake ? '#ffffff' : '#0b1040'; g.lineWidth = Math.max(1, R * 0.06);
  g.beginPath();
  g.moveTo(-R * 0.58, -R * 0.62);
  g.quadraticCurveTo(-R * 0.3, -R * 1.2, bend, hatTop);
  g.quadraticCurveTo(R * 0.3 + bend * 0.3, -R * 1.15, R * 0.58, -R * 0.62);
  g.closePath(); g.fill(); g.stroke();
  g.fillStyle = awake ? '#7c58e8' : '#1d2a8a'; // 챙
  g.beginPath(); g.ellipse(0, -R * 0.62, R * 0.88, R * 0.2, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.fillStyle = BOLT; // 모자의 번개 문장
  g.beginPath();
  g.moveTo(R * 0.06, -R * 1.28); g.lineTo(-R * 0.16, -R * 0.98); g.lineTo(-R * 0.02, -R * 0.98); g.lineTo(-R * 0.13, -R * 0.74); g.lineTo(R * 0.17, -R * 1.06); g.lineTo(R * 0.03, -R * 1.06);
  g.closePath(); g.fill();
  const tipPulse = 0.6 + 0.4 * Math.sin(t * 8); // 모자 끝의 불꽃
  const tg = g.createRadialGradient(bend, hatTop, 0, bend, hatTop, R * (awake ? 0.5 : 0.32));
  tg.addColorStop(0, `rgba(255,255,255,${tipPulse})`);
  tg.addColorStop(1, awake ? 'rgba(170,120,255,0)' : 'rgba(80,200,255,0)');
  g.fillStyle = tg;
  g.beginPath(); g.arc(bend, hatTop, R * (awake ? 0.5 : 0.32), 0, Math.PI * 2); g.fill();
  if (awake) { // 각성: 모자 둘레에 번개 왕관
    for (let i = 0; i < 5; i++) {
      const a = Math.PI * (1.12 + i * 0.19);
      stormBolt(g, Math.cos(a) * R * 0.62, -R * 0.78 + Math.sin(a) * R * 0.14, Math.cos(a) * R * 1.55, -R * 0.78 + Math.sin(a) * R * 1.25, 3, R * 0.14, seed * 9 + i, '#ffffff', GLOW2, Math.max(1.2, R * 0.06));
    }
  }
  // --- 바깥 테두리 (각성하면 하얗게 빛남) ---
  g.save();
  if (awake) { g.shadowColor = 'rgba(200, 170, 255, 1)'; g.shadowBlur = R * 0.7; }
  g.strokeStyle = awake ? '#ffffff' : '#5ab8ff';
  g.lineWidth = Math.max(1.5, R * 0.08);
  g.beginPath(); g.arc(0, 0, R - R * 0.04, 0, Math.PI * 2); g.stroke();
  g.restore();
}
// 몸 뒤에 깔리는 전기 오라 (원점 중심). 각성하면 훨씬 크고 하얗게 빛나며 번개 호/기둥/발밑 고리가 생김
function drawStormAuraG(g, R, t, awake) {
  const seed = Math.floor(t * 14);
  const pulse = 1 + 0.08 * Math.sin(t * (awake ? 6 : 3));
  const rad = R * (awake ? 3.4 : 2.1) * pulse;
  const ag = g.createRadialGradient(0, 0, R * 0.4, 0, 0, rad);
  if (awake) { ag.addColorStop(0, 'rgba(235,220,255,0.5)'); ag.addColorStop(0.45, 'rgba(160,110,255,0.34)'); ag.addColorStop(1, 'rgba(140,90,255,0)'); }
  else { ag.addColorStop(0, 'rgba(160,235,255,0.5)'); ag.addColorStop(0.5, 'rgba(70,160,255,0.2)'); ag.addColorStop(1, 'rgba(60,140,255,0)'); }
  g.fillStyle = ag;
  g.beginPath(); g.arc(0, 0, rad, 0, Math.PI * 2); g.fill();
  const n = awake ? 6 : 3;
  for (let i = 0; i < n; i++) { // 몸 주위를 도는 전기 호
    const a = t * (awake ? 1.7 : 0.9) + (i * Math.PI * 2) / n;
    const r1 = R * 1.05, r2 = R * (awake ? 2.3 : 1.6);
    stormBolt(g, Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a + 0.28) * r2, Math.sin(a + 0.28) * r2, 4, R * 0.2, seed * 5 + i, awake ? '#ffffff' : '#c4f4ff', awake ? 'rgba(170,120,255,0.9)' : 'rgba(70,170,255,0.9)', Math.max(1, R * 0.07));
  }
  for (let i = 0; i < (awake ? 10 : 5); i++) { // 떠오르는 불씨
    const k = (t * 0.8 + i / (awake ? 10 : 5)) % 1;
    const a = i * 2.3 + t * 0.5;
    g.globalAlpha = (1 - k) * 0.9;
    g.fillStyle = awake ? '#f3eaff' : '#bff3ff';
    g.beginPath(); g.arc(Math.cos(a) * R * 1.1, R * 0.8 - k * R * 2.6, R * 0.07 * (1 - k * 0.5) + 0.7, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  if (awake) {
    stormBolt(g, Math.sin(t * 3) * R * 0.3, -R * 5.4, 0, -R * 1.3, 7, R * 0.38, seed * 3, '#ffffff', 'rgba(180,140,255,0.9)', Math.max(1.5, R * 0.1)); // 하늘에서 내리꽂는 번개 기둥
    g.lineWidth = Math.max(1.5, R * 0.08);
    for (let i = 0; i < 2; i++) { // 발밑 번개 고리
      g.strokeStyle = `rgba(210, 185, 255, ${(0.7 - i * 0.3) * (0.7 + 0.3 * Math.sin(t * 8 + i))})`;
      g.beginPath(); g.ellipse(0, R * 0.8, R * (1.7 + i * 0.7 + 0.1 * Math.sin(t * 5)), R * (0.55 + i * 0.2), 0, 0, Math.PI * 2); g.stroke();
    }
  }
}
function drawStormAura(p) {
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  drawStormAuraG(ctx, PLAYER_RADIUS, Date.now() / 1000, p.hyperLeft > 0);
  ctx.restore();
}
// 보석 상점 미리보기: 평소 모습과 각성 모습을 번갈아 보여줌
function drawStormPreview(canvasEl) {
  const g = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  const t = Date.now() / 1000;
  const awake = Math.floor(t / 2.6) % 2 === 1;
  const R = W * 0.2;
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H * 0.62);
  drawStormAuraG(g, R, t, awake);
  g.fillStyle = '#2b3bb0'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  drawStormWizard(g, R, t, awake);
  g.restore();
  g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillStyle = awake ? '#e6d8ff' : '#9fe9ff';
  g.fillText(awake ? '⚡ 하이퍼 차지 각성! ⚡' : '평소 모습', W / 2, H - 12);
}
// 기본공격: 지직거리는 전기 덩어리 (awake: 하이퍼 차지 중 더 밝은 보랏빛 + 더 많은 번개)
function drawStormOrb(b, awake) {
  const r = b.radius;
  const t = Date.now() / 1000;
  const seed = Math.floor(t * 20) + (b.id || 0) * 13;
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(ang);
  const tl = r * (awake ? 4.2 : 3);
  const tg = ctx.createLinearGradient(-tl, 0, 0, 0);
  tg.addColorStop(0, awake ? 'rgba(180,130,255,0)' : 'rgba(90,200,255,0)');
  tg.addColorStop(1, awake ? 'rgba(210,175,255,0.55)' : 'rgba(120,215,255,0.5)');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(0, -r * 0.7); ctx.lineTo(-tl, 0); ctx.lineTo(0, r * 0.7); ctx.closePath(); ctx.fill();
  ctx.rotate(-ang);
  const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.1);
  gl.addColorStop(0, '#ffffff');
  gl.addColorStop(0.35, awake ? '#f0e4ff' : '#d6f7ff');
  gl.addColorStop(0.7, awake ? 'rgba(170,120,255,0.75)' : 'rgba(70,190,255,0.7)');
  gl.addColorStop(1, awake ? 'rgba(140,90,255,0)' : 'rgba(40,140,255,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); ctx.fill();
  const n = awake ? 7 : 5;
  for (let i = 0; i < n; i++) {
    const a = stormRnd(seed * 3 + i) * Math.PI * 2;
    const r2 = r * (0.85 + 0.3 * stormRnd(seed + i * 5));
    stormBolt(ctx, Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25, Math.cos(a + 0.4) * r2, Math.sin(a + 0.4) * r2, 3, r * 0.22, seed * 7 + i, '#ffffff', awake ? 'rgba(170,120,255,0.9)' : 'rgba(70,190,255,0.9)', Math.max(1.2, r * 0.14));
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// 궁극기: 정해진 자리에 하늘에서 내리꽂히는 번개 (판정은 기존 번개와 같은 원 범위). awake: 더 굵고 하얗고 가지가 많음
function drawStormStrike(e) {
  const awake = e.visual === 'stormStrikeHyper';
  const maxLife = e.maxLife || 0.55;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const seed = Math.floor(Date.now() / 45) + Math.floor(e.x * 0.37 + e.y * 0.11);
  const R = e.radius;
  const glow = awake ? 'rgb(150, 90, 255)' : 'rgb(40, 170, 255)';
  ctx.save();
  ctx.globalAlpha = (1 - t) * 0.5; // 번개가 닿은 땅의 번쩍임
  ctx.beginPath(); ctx.arc(e.x, e.y, R * (0.55 + 0.45 * Math.min(1, t * 3)), 0, Math.PI * 2);
  ctx.fillStyle = awake ? 'rgba(190, 150, 255, 0.4)' : 'rgba(110, 210, 255, 0.32)';
  ctx.fill();
  if (t < 0.55) { // 하늘에서 내리꽂는 번개 기둥 + 곁가지
    const f = 1 - t / 0.55;
    ctx.globalAlpha = Math.min(1, f * 1.6) * (0.75 + 0.25 * Math.sin(Date.now() / 30));
    const top = e.y - R * 7;
    stormBolt(ctx, e.x + (stormRnd(seed) - 0.5) * R * 0.5, top, e.x, e.y, 9, R * 0.38, seed, '#ffffff', glow, R * (awake ? 0.17 : 0.1));
    if (awake) stormBolt(ctx, e.x + (stormRnd(seed + 9) - 0.5) * R * 0.8, top + R * 0.5, e.x + (stormRnd(seed + 4) - 0.5) * R * 0.3, e.y, 8, R * 0.3, seed + 77, '#f1e6ff', glow, R * 0.09);
    for (let i = 0; i < (awake ? 4 : 2); i++) {
      const yy = e.y - R * (1.4 + i * 1.3);
      const dir = i % 2 ? 1 : -1;
      stormBolt(ctx, e.x, yy, e.x + dir * R * (0.7 + 0.25 * stormRnd(seed + i)), yy - R * 0.9, 3, R * 0.2, seed * 5 + i, '#ffffff', glow, R * 0.07);
    }
  }
  const ringT = Math.min(1, t / 0.7); // 바닥으로 퍼지는 충격 고리 (판정 반경 안쪽까지만)
  ctx.globalAlpha = (1 - ringT) * 0.95;
  ctx.lineWidth = R * 0.14 * (1 - ringT) + 2;
  ctx.strokeStyle = awake ? 'rgba(230, 210, 255, 1)' : 'rgba(170, 240, 255, 1)';
  ctx.beginPath(); ctx.arc(e.x, e.y, R * (0.3 + 0.7 * ringT), 0, Math.PI * 2); ctx.stroke();
  if (awake) {
    ctx.globalAlpha = (1 - ringT) * 0.7;
    ctx.lineWidth = R * 0.08 * (1 - ringT) + 1.5;
    ctx.beginPath(); ctx.arc(e.x, e.y, R * (0.15 + 0.5 * ringT), 0, Math.PI * 2); ctx.stroke();
  }
  if (t < 0.25) { // 내리꽂는 순간 하얗게 번쩍
    const fl = 1 - t / 0.25;
    const fg = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, R * (awake ? 1.0 : 0.8));
    fg.addColorStop(0, `rgba(255,255,255,${0.95 * fl})`);
    fg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = 1;
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(e.x, e.y, R * (awake ? 1.0 : 0.8), 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = (1 - t) * 0.9;
  for (let i = 0; i < (awake ? 8 : 5); i++) { // 바닥을 기는 방전
    const a = (i / (awake ? 8 : 5)) * Math.PI * 2 + stormRnd(seed + i) * 0.5;
    stormBolt(ctx, e.x + Math.cos(a) * R * 0.15, e.y + Math.sin(a) * R * 0.15, e.x + Math.cos(a) * R * 0.85, e.y + Math.sin(a) * R * 0.85, 3, R * 0.12, seed * 3 + i, '#ffffff', glow, Math.max(1.2, R * 0.04));
  }
  ctx.restore();
}

// 몸 뒤에 깔리는 황금 오라 + 떠오르는 반짝이 (게임 화면용)
function drawLegendAura(p) {
  if (!p.alive) return;
  const t = Date.now() / 1000;
  const R = PLAYER_RADIUS;
  ctx.save();
  ctx.translate(p.x, p.y);
  const pulse = 1 + 0.08 * Math.sin(t * 3);
  const ag = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 2.4 * pulse);
  ag.addColorStop(0, 'rgba(255, 224, 120, 0.55)');
  ag.addColorStop(0.5, 'rgba(255, 190, 60, 0.22)');
  ag.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = ag;
  ctx.beginPath(); ctx.arc(0, 0, R * 2.4 * pulse, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) { // 아래에서 위로 떠오르며 사라지는 금빛 불씨
    const k = (t * 0.7 + i / 6) % 1;
    const a = i * 2.1 + t * 0.4;
    ctx.globalAlpha = (1 - k) * 0.9;
    ctx.fillStyle = i % 2 ? '#fff4b0' : '#ffd23f';
    const sx = Math.cos(a) * R * 1.05;
    const sy = R * 0.7 - k * R * 2.3;
    const s = R * 0.1 * (1 - k * 0.6) + 0.8;
    ctx.beginPath(); ctx.moveTo(sx, sy - s * 1.6); ctx.lineTo(sx + s, sy); ctx.lineTo(sx, sy + s * 1.6); ctx.lineTo(sx - s, sy); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// 상점 미리보기: 작은 캔버스에 몸통 + 갑옷을 그림
function drawLegendPreview(canvasEl) {
  const g = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  const t = Date.now() / 1000;
  const R = W * 0.26;
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H * 0.58);
  const pulse = 1 + 0.08 * Math.sin(t * 3);
  const ag = g.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 2.3 * pulse);
  ag.addColorStop(0, 'rgba(255, 224, 120, 0.6)'); ag.addColorStop(0.5, 'rgba(255, 190, 60, 0.25)'); ag.addColorStop(1, 'rgba(255, 190, 60, 0)');
  g.fillStyle = ag; g.beginPath(); g.arc(0, 0, R * 2.3 * pulse, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a6272'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  drawLegendArmor(g, R, t);
  g.restore();
}
// 궁극기: 황금색 덩어리 - 녹아내린 황금이 뭉친 듯 꿈틀거리며 빛나는 큰 덩어리 (모양은 판정 원 안에 들어오게 그림)
function drawLegendOrb(b) {
  const r = b.radius;
  const t = Date.now() / 1000 + (b.id || 0) * 0.37;
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  ctx.save();
  ctx.translate(b.x, b.y);
  // 뒤로 길게 남는 황금빛 꼬리
  ctx.save();
  ctx.rotate(ang);
  const tg = ctx.createLinearGradient(-r * 3.6, 0, -r * 0.5, 0);
  tg.addColorStop(0, 'rgba(255, 190, 60, 0)'); tg.addColorStop(1, 'rgba(255, 215, 90, 0.55)');
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.8); ctx.lineTo(-r * 3.6, 0); ctx.lineTo(-r * 0.4, r * 0.8); ctx.closePath(); ctx.fill();
  ctx.restore();
  // 바깥 후광
  const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.5);
  halo.addColorStop(0, 'rgba(255, 230, 130, 0.65)'); halo.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2); ctx.fill();
  // 꿈틀거리는 덩어리 (울퉁불퉁한 가장자리)
  ctx.rotate(t * 2.2);
  ctx.beginPath();
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rr = r * (0.88 + 0.12 * Math.sin(a * 3 + t * 6) + 0.06 * Math.sin(a * 5 - t * 9));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const body = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  body.addColorStop(0, '#fffbe0'); body.addColorStop(0.35, '#ffd23f'); body.addColorStop(0.8, '#e09a10'); body.addColorStop(1, '#8a5a00');
  ctx.fillStyle = body; ctx.fill();
  ctx.strokeStyle = '#fff2a8'; ctx.lineWidth = Math.max(1.5, r * 0.08); ctx.stroke();
  // 안쪽 반짝이는 금속 하이라이트
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = Math.max(1, r * 0.06);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.55, Math.PI * 1.1, Math.PI * 1.55); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(-r * 0.3, -r * 0.35, r * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// 기본공격: 황금빛 에너지탄
function drawLegendBolt(b) {
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  const r = b.radius;
  const L = r * 3.2, hw = r * 0.8;
  const t = Date.now() / 1000;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(ang);
  const trailLen = L * 2.2;
  const tg = ctx.createLinearGradient(-L / 2 - trailLen, 0, -L / 2, 0);
  tg.addColorStop(0, 'rgba(255, 190, 60, 0)'); tg.addColorStop(1, 'rgba(255, 215, 90, 0.65)');
  ctx.strokeStyle = tg; ctx.lineWidth = hw * 1.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-L / 2 - trailLen, 0); ctx.lineTo(-L / 2, 0); ctx.stroke();
  const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.7);
  gl.addColorStop(0, 'rgba(255, 240, 160, 0.8)'); gl.addColorStop(1, 'rgba(255, 190, 60, 0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, L * 0.7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.moveTo(L / 2, 0); ctx.quadraticCurveTo(L * 0.1, -hw * 1.1, -L / 2, 0); ctx.quadraticCurveTo(L * 0.1, hw * 1.1, L / 2, 0); ctx.fill();
  ctx.fillStyle = '#fffbe0';
  ctx.beginPath(); ctx.moveTo(L * 0.4, 0); ctx.quadraticCurveTo(L * 0.1, -hw * 0.5, -L * 0.3, 0); ctx.quadraticCurveTo(L * 0.1, hw * 0.5, L * 0.4, 0); ctx.fill();
  ctx.restore();
}

// ===== 캐릭터 스킨 외형 =====
// 서버가 플레이어 정보에 skin(장착한 스킨 id)을 담아 보내므로, 상대방의 스킨도 모두에게 똑같이 보인다.
// body: 몸통 색 (없으면 기본 색), draw: 바라보는 방향이 +x 가 되도록 회전된 좌표계에서 추가로 그리는 함수
const SKIN_LOOKS = {
  jjapsae_police: {
    // 경찰: 남색 제복 + 경찰 모자(금빛 배지) + 선글라스 + 가슴 배지/넥타이. 몸 주위에서는 빨강·파랑 경광등이 번갈아 번쩍이고, 궁극기 돌진 중에는 drawFx 가 경광등 잔상을 그림
    body: '#1f2f6b',
    avatarRing: '#ff3b4a',
    upright: true,
    drawFx(p) { drawPoliceFx(p); },
    draw(R, p) { drawPoliceOfficerG(ctx, R, Date.now() / 1000); },
  },
  minmulgogi_devil: {
    // 악마: 검붉은 몸 + 뿔 + 번뜩이는 노란 눈과 송곳니. 몸 뒤로는 박쥐 날개와 뾰족한 꼬리, 몸 주위로 어둠의 오라가 일렁임 (드로우FX가 몸통보다 먼저 그려서 뒤에 깔림)
    body: '#4a0d1f',
    avatarRing: '#ff2a55',
    upright: true,
    drawFx(p) { drawDevilAura(p); },
    draw(R, p) { drawDevilFaceG(ctx, R, Date.now() / 1000); },
  },
  minam_legend: {
    body: '#5a6272',
    avatarRing: '#f0b429',
    upright: true,
    drawFx(p) { drawLegendAura(p); },
    draw(R, p) {
      const dark = !!(p && p.hyperLeft > 0); // 하이퍼 차지 발동 중에만 흑기사 (끝나면 다시 황금 갑옷)
      if (dark) { ctx.fillStyle = '#14161d'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); } // 갑옷 사이로 보이는 몸통도 검게
      drawLegendArmor(ctx, R, Date.now() / 1000, dark);
    },
  },
  system_jiujitsu: {
    // 주짓수 챔피언: 금 테두리 하얀 도복 + 금줄 검은 띠 + 붉은 머리띠 + 불꽃 눈빛. 몸 주위에서는 3겹 불꽃 오라와 금빛 고리, 솟아오르는 불씨가 일렁임
    body: '#f4f1ea',
    avatarRing: '#ff7a1a',
    upright: true,
    drawFx(p) { drawJiujitsuAura(p); },
    draw(R, p) { drawJiujitsuFighter(ctx, R, Date.now() / 1000); },
  },
  jigi_storm: {
    body: '#2b3bb0',
    avatarRing: '#7fe7ff',
    upright: true,
    drawFx(p) { drawStormAura(p); },
    draw(R, p) { drawStormWizard(ctx, R, Date.now() / 1000, !!(p && p.hyperLeft > 0)); }, // 하이퍼 차지 발동 중에는 각성 모습
  },
  minam_ninja: {
    body: '#2b2f3a',
    avatarRing: '#d63031', // 캐릭터 선택 카드 아바타 테두리 색
    // 조준 방향과 상관없이 항상 똑바로 서 있는 모습(정면)으로 그린다. 몸통은 원 모양 그대로 유지.
    upright: true,
    draw(R, p) {
      const t = Date.now() / 140;
      // 붉은 머리띠 끈: 옆으로 휘날리는 두 가닥
      ctx.save();
      ctx.strokeStyle = '#d63031';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      for (const k of [0, 1]) {
        const wave = Math.sin(t + k * 1.3) * R * 0.2;
        const y0 = -R * 0.45 + k * R * 0.12;
        ctx.beginPath();
        ctx.moveTo(-R * 0.8, y0);
        ctx.quadraticCurveTo(-R * 1.25, y0 + wave, -R * 1.7, y0 + R * 0.35 + wave * 1.5);
        ctx.stroke();
      }
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 머리띠/복면/눈을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      // 머리띠
      ctx.fillStyle = '#d63031';
      ctx.fillRect(-R, -R * 0.66, R * 2, R * 0.38);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.fillRect(-R, -R * 0.66, R * 2, R * 0.07);
      // 머리띠 가운데 금속판
      ctx.fillStyle = '#cfd6e0';
      ctx.fillRect(-R * 0.26, -R * 0.62, R * 0.52, R * 0.3);
      ctx.strokeStyle = '#555d6b';
      ctx.lineWidth = 1;
      ctx.strokeRect(-R * 0.26, -R * 0.62, R * 0.52, R * 0.3);
      // 복면 사이로 드러난 눈 부분
      ctx.fillStyle = '#f3c9a0';
      ctx.fillRect(-R, -R * 0.24, R * 2, R * 0.38);
      // 눈 (살짝 치켜올라간 눈)
      ctx.fillStyle = '#151820';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * R * 0.34, -R * 0.05);
        ctx.rotate(side * -0.25);
        ctx.beginPath();
        ctx.ellipse(0, 0, R * 0.16, R * 0.07, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
  },
  jigi_chicken: {
    // 치킨집 사장님: 노란 모자(🍗 마크) + 콧수염 + 웃는 얼굴 + 하얀 앞치마. 원 모양 몸통은 그대로, 항상 정면으로 똑바로 서 있음
    body: '#c0392b',
    avatarRing: '#ffd23f',
    upright: true,
    draw(R, p) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      // 하얀 앞치마 (몸 아래쪽)
      ctx.fillStyle = '#fff6df';
      ctx.beginPath();
      ctx.moveTo(-R * 0.62, R * 0.38);
      ctx.lineTo(R * 0.62, R * 0.38);
      ctx.lineTo(R * 0.8, R);
      ctx.lineTo(-R * 0.8, R);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 60, 20, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // 얼굴
      ctx.fillStyle = '#f6cfa3';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.1, R * 0.56, R * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // 노란 모자 (윗부분) + 챙
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(-R * 0.62, -R * 0.32);
      ctx.quadraticCurveTo(-R * 0.6, -R * 1.05, 0, -R * 1.05);
      ctx.quadraticCurveTo(R * 0.6, -R * 1.05, R * 0.62, -R * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e1b12c';
      ctx.fillRect(-R * 0.82, -R * 0.4, R * 1.64, R * 0.13); // 모자 챙
      // 모자 마크 🍗
      ctx.font = `${Math.round(R * 0.5)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍗', 0, -R * 0.68);
      // 눈
      ctx.fillStyle = '#2a1a10';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.2, -R * 0.12, R * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      // 볼터치
      ctx.fillStyle = 'rgba(255, 120, 120, 0.4)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.36, R * 0.0, R * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      // 콧수염
      ctx.fillStyle = '#4a2c17';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * R * 0.14, R * 0.08, R * 0.16, R * 0.07, side * -0.25, 0, Math.PI * 2);
        ctx.fill();
      }
      // 웃는 입
      ctx.strokeStyle = '#7a2a1a';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, R * 0.12, R * 0.17, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();
    },
  },
  syu_superman: {
    // 슈퍼맨: 파란 슈트 + 붉은 망토 + 가슴의 S 방패 + 검은 머리(앞머리 컬) + 붉은 팬츠/노란 벨트. 항상 정면으로 똑바로 서 있음
    body: '#1f5fbf',
    avatarRing: '#d62828',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 160;
      // 붉은 망토: 몸 양옆/아래로 펄럭이는 천 (몸통보다 먼저 그려서 뒤에 있는 것처럼 보임)
      ctx.save();
      ctx.fillStyle = '#c0392b';
      ctx.strokeStyle = 'rgba(80, 10, 10, 0.55)';
      ctx.lineWidth = 1.2;
      for (const side of [-1, 1]) {
        const flap = Math.sin(t + (side > 0 ? 1.1 : 0)) * R * 0.14;
        ctx.beginPath();
        ctx.moveTo(side * R * 0.7, -R * 0.55);
        ctx.quadraticCurveTo(side * (R * 1.45 + flap), -R * 0.1, side * (R * 1.3 + flap), R * 0.85);
        ctx.quadraticCurveTo(side * R * 1.0, R * 0.55, side * R * 0.55, R * 0.7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 슈트/얼굴/방패를 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      // 슈트 (파랑) + 아래쪽 붉은 팬츠 + 노란 벨트
      ctx.fillStyle = '#1f5fbf';
      ctx.fillRect(-R, -R, R * 2, R * 2);
      ctx.fillStyle = '#d62828';
      ctx.fillRect(-R, R * 0.58, R * 2, R * 0.5);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(-R, R * 0.5, R * 2, R * 0.12);
      // 얼굴
      ctx.fillStyle = '#f6cfa3';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.42, R * 0.4, R * 0.38, 0, 0, Math.PI * 2);
      ctx.fill();
      // 검은 머리 (윗부분) + 이마 위로 내려온 컬
      ctx.fillStyle = '#14161c';
      ctx.beginPath();
      ctx.moveTo(-R * 0.43, -R * 0.45);
      ctx.quadraticCurveTo(-R * 0.45, -R * 0.98, 0, -R * 0.98);
      ctx.quadraticCurveTo(R * 0.45, -R * 0.98, R * 0.43, -R * 0.45);
      ctx.quadraticCurveTo(R * 0.3, -R * 0.66, R * 0.04, -R * 0.62);
      ctx.quadraticCurveTo(-R * 0.1, -R * 0.54, -R * 0.02, -R * 0.46);
      ctx.quadraticCurveTo(-R * 0.2, -R * 0.64, -R * 0.43, -R * 0.45);
      ctx.closePath();
      ctx.fill();
      // 눈 + 씩 웃는 입
      ctx.fillStyle = '#1b1b24';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.17, -R * 0.38, R * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#8a3b2a';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -R * 0.3, R * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // 가슴의 S 방패 (노란 방패 + 붉은 테두리 + 붉은 S)
      ctx.beginPath();
      ctx.moveTo(-R * 0.34, -R * 0.02);
      ctx.lineTo(R * 0.34, -R * 0.02);
      ctx.lineTo(R * 0.34, R * 0.22);
      ctx.lineTo(0, R * 0.5);
      ctx.lineTo(-R * 0.34, R * 0.22);
      ctx.closePath();
      ctx.fillStyle = '#ffd23f';
      ctx.fill();
      ctx.strokeStyle = '#d62828';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = '#d62828';
      ctx.font = `bold ${Math.round(R * 0.5)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', 0, R * 0.2);
      ctx.restore();
    },
  },
  wonhyo_fire: {
    // 불꽃 스님: 붉은 승복 + 금빛 가사(어깨에 두른 천) + 민머리(계인 점 3개) + 염주 + 이마의 작은 불꽃. 항상 정면으로 똑바로 서 있음
    body: '#b3261e',
    avatarRing: '#ffb703',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 120;
      // 머리 위로 살짝 일렁이는 불꽃 기운 (몸통보다 먼저 그려서 뒤에 있는 것처럼 보임)
      ctx.save();
      for (const k of [-1, 0, 1]) {
        const h = R * (0.42 + 0.12 * Math.sin(t + k * 1.7));
        ctx.fillStyle = k === 0 ? 'rgba(255, 190, 40, 0.9)' : 'rgba(255, 110, 30, 0.85)';
        ctx.beginPath();
        ctx.moveTo(k * R * 0.3 - R * 0.14, -R * 0.82);
        ctx.quadraticCurveTo(k * R * 0.3 - R * 0.02, -R * 0.82 - h * 0.7, k * R * 0.3, -R * 0.82 - h);
        ctx.quadraticCurveTo(k * R * 0.3 + R * 0.04, -R * 0.82 - h * 0.6, k * R * 0.3 + R * 0.14, -R * 0.82);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 승복/머리/염주를 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      // 붉은 승복 (아래쪽은 더 짙게)
      const robe = ctx.createLinearGradient(0, -R, 0, R);
      robe.addColorStop(0, '#d63a2a');
      robe.addColorStop(1, '#8e1b14');
      ctx.fillStyle = robe;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 금빛 가사: 왼쪽 어깨에서 오른쪽 허리로 비스듬히 두른 천
      ctx.fillStyle = '#ffb703';
      ctx.beginPath();
      ctx.moveTo(-R * 0.75, -R * 0.1);
      ctx.lineTo(-R * 0.4, -R * 0.25);
      ctx.lineTo(R * 0.95, R * 0.55);
      ctx.lineTo(R * 0.95, R * 0.95);
      ctx.lineTo(R * 0.45, R * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(120, 50, 0, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // 승복 앞섶 (가운데 V 모양 선)
      ctx.strokeStyle = 'rgba(70, 8, 5, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.1);
      ctx.lineTo(0, R);
      ctx.stroke();
      // 민머리 + 얼굴
      ctx.fillStyle = '#f2c79b';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.45, R * 0.42, R * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      // 이마의 계인(향불 자국) 점 3개
      ctx.fillStyle = '#b3261e';
      for (const dx of [-0.13, 0, 0.13]) {
        ctx.beginPath();
        ctx.arc(dx * R, -R * 0.74, R * 0.035, 0, Math.PI * 2);
        ctx.fill();
      }
      // 눈(평온하게 감은 눈) + 작은 미소
      ctx.strokeStyle = '#3b1d12';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.17, -R * 0.46, R * 0.07, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -R * 0.36, R * 0.1, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      // 염주: 목에 건 둥근 구슬 줄
      ctx.fillStyle = '#5a2e12';
      for (let i = 0; i < 9; i += 1) {
        const a = Math.PI * (0.12 + (i / 8) * 0.76);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * R * 0.5, -R * 0.12 + Math.sin(a) * R * 0.34, R * 0.07, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  byeongitong_hero: {
    // 용사(검사): 파란 튜닉 + 은빛 흉갑/어깨 갑옷 + 갈색 벨트 + 붉은 머리띠와 뾰족한 갈색 머리 + 어깨 위로 솟은 등 뒤의 검 + 붉은 목도리.
    // 항상 정면으로 똑바로 서 있음. 돌진할 때는 drawFx 가 푸른 잔상/빛줄기/검 찌르기를 그림
    body: '#2f5fa8',
    avatarRing: '#c9d6e8',
    upright: true,
    draw(R, p) {
      // 등 뒤의 검: 오른쪽 어깨 위로 칼자루가 삐죽 솟음 (몸통 안쪽 부분은 아래에서 덮여서 뒤에 있는 것처럼 보임)
      ctx.save();
      ctx.translate(R * 0.5, -R * 0.45);
      ctx.rotate(0.55);
      ctx.fillStyle = '#cfd8e3'; // 칼날 (몸 뒤로 이어짐)
      ctx.fillRect(-R * 0.08, -R * 0.1, R * 0.16, R * 1.3);
      ctx.fillStyle = '#5b3a1e'; // 손잡이
      ctx.fillRect(-R * 0.07, -R * 0.62, R * 0.14, R * 0.52);
      ctx.strokeStyle = 'rgba(255, 220, 140, 0.55)'; // 손잡이 감은 줄
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(-R * 0.07, -R * (0.58 - i * 0.12));
        ctx.lineTo(R * 0.07, -R * (0.52 - i * 0.12));
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd23f'; // 코등이(날밑)와 검 머리
      ctx.fillRect(-R * 0.26, -R * 0.14, R * 0.52, R * 0.1);
      ctx.beginPath();
      ctx.arc(0, -R * 0.66, R * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 튜닉/갑옷/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      const tunic = ctx.createLinearGradient(0, -R, 0, R);
      tunic.addColorStop(0, '#3a72c4');
      tunic.addColorStop(1, '#23497f');
      ctx.fillStyle = tunic;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 은빛 흉갑 + 금빛 십자 문장
      const plate = ctx.createLinearGradient(-R * 0.5, 0, R * 0.5, 0);
      plate.addColorStop(0, '#9fb0c4');
      plate.addColorStop(0.45, '#eef3f8');
      plate.addColorStop(1, '#8fa1b6');
      ctx.fillStyle = plate;
      ctx.beginPath();
      ctx.moveTo(-R * 0.52, R * 0.0);
      ctx.lineTo(R * 0.52, R * 0.0);
      ctx.lineTo(R * 0.42, R * 0.6);
      ctx.quadraticCurveTo(0, R * 0.78, -R * 0.42, R * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(40, 55, 80, 0.7)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#e0a800';
      ctx.fillRect(-R * 0.05, R * 0.14, R * 0.1, R * 0.36);
      ctx.fillRect(-R * 0.17, R * 0.24, R * 0.34, R * 0.09);
      // 어깨 갑옷 (양쪽 어깨의 은빛 견갑)
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#c3cfdc';
        ctx.beginPath();
        ctx.arc(side * R * 0.78, R * 0.08, R * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(40, 55, 80, 0.7)';
        ctx.stroke();
      }
      // 갈색 가죽 벨트 + 금빛 버클
      ctx.fillStyle = '#5b3a1e';
      ctx.fillRect(-R, R * 0.6, R * 2, R * 0.16);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(-R * 0.1, R * 0.58, R * 0.2, R * 0.2);
      // 붉은 목도리
      ctx.strokeStyle = '#d62828';
      ctx.lineWidth = R * 0.17;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -R * 0.1, R * 0.42, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      // 얼굴
      ctx.fillStyle = '#f6cfa3';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.45, R * 0.38, R * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      // 뾰족한 갈색 머리
      ctx.fillStyle = '#7a4a22';
      ctx.beginPath();
      ctx.moveTo(-R * 0.42, -R * 0.45);
      ctx.lineTo(-R * 0.5, -R * 0.78);
      ctx.lineTo(-R * 0.3, -R * 0.7);
      ctx.lineTo(-R * 0.26, -R * 1.0);
      ctx.lineTo(-R * 0.08, -R * 0.78);
      ctx.lineTo(R * 0.06, -R * 1.04);
      ctx.lineTo(R * 0.2, -R * 0.78);
      ctx.lineTo(R * 0.4, -R * 0.96);
      ctx.lineTo(R * 0.38, -R * 0.7);
      ctx.lineTo(R * 0.5, -R * 0.74);
      ctx.lineTo(R * 0.42, -R * 0.45);
      ctx.quadraticCurveTo(R * 0.3, -R * 0.62, 0, -R * 0.62);
      ctx.quadraticCurveTo(-R * 0.3, -R * 0.62, -R * 0.42, -R * 0.45);
      ctx.closePath();
      ctx.fill();
      // 붉은 머리띠 + 은빛 이마 장식
      ctx.fillStyle = '#d62828';
      ctx.fillRect(-R * 0.42, -R * 0.64, R * 0.84, R * 0.11);
      ctx.fillStyle = '#e8eef5';
      ctx.fillRect(-R * 0.09, -R * 0.665, R * 0.18, R * 0.16);
      // 눈(또렷한 눈매 + 눈썹) + 씩 웃는 입
      ctx.fillStyle = '#1b1b24';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.16, -R * 0.42, R * 0.05, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#4a2a12';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * R * 0.07, -R * 0.5);
        ctx.lineTo(side * R * 0.27, -R * 0.54 + (side > 0 ? 0 : 0));
        ctx.stroke();
      }
      ctx.strokeStyle = '#8a3b2a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -R * 0.33, R * 0.1, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      ctx.restore();
    },
    // 돌진 연출: 변기 돌진(궁극기)은 푸른 잔상 + 긴 빛줄기 + 앞세운 검 + 초승달 검기, 질주(가젯)는 가벼운 잔상과 빛줄기만
    drawFx(p) {
      if (!p.alive || !p.dashing) return;
      const harmless = !!p.dashHarmless;
      const t = Date.now() / 45;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      // 푸른 잔상 (몸 뒤로 점점 옅어지는 분신)
      const ghosts = harmless ? 2 : 4;
      for (let i = 1; i <= ghosts; i += 1) {
        ctx.globalAlpha = 0.3 * (1 - i / (ghosts + 1));
        ctx.fillStyle = '#6fb1ff';
        ctx.beginPath();
        ctx.arc(-i * 34, 0, PLAYER_RADIUS, 0, Math.PI * 2);
        ctx.fill();
      }
      // 뒤로 길게 뻗는 빛줄기
      const len = harmless ? 110 : 210;
      const trail = ctx.createLinearGradient(0, 0, -len, 0);
      trail.addColorStop(0, 'rgba(200, 235, 255, 0.85)');
      trail.addColorStop(1, 'rgba(120, 190, 255, 0)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = trail;
      ctx.beginPath();
      ctx.moveTo(0, -PLAYER_RADIUS * 0.9);
      ctx.lineTo(-len, 0);
      ctx.lineTo(0, PLAYER_RADIUS * 0.9);
      ctx.closePath();
      ctx.fill();
      // 속도선
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const k of [-0.85, 0, 0.85]) {
        const sl = len * (0.55 + 0.25 * Math.sin(t + k * 3));
        ctx.beginPath();
        ctx.moveTo(-PLAYER_RADIUS * 0.6, k * PLAYER_RADIUS);
        ctx.lineTo(-PLAYER_RADIUS * 0.6 - sl, k * PLAYER_RADIUS);
        ctx.stroke();
      }
      if (!harmless) {
        // 앞세운 검 (돌진 방향으로 찌르는 자세) + 푸른 빛
        ctx.shadowColor = 'rgba(120, 200, 255, 0.95)';
        ctx.shadowBlur = 16;
        drawHeroSwordShape(PLAYER_RADIUS * 0.4, PLAYER_RADIUS + 70);
        ctx.shadowBlur = 0;
        // 앞쪽으로 퍼지는 초승달 검기 (깜빡이며 두 겹)
        for (let i = 0; i < 2; i += 1) {
          const off = PLAYER_RADIUS + 30 + i * 26 + Math.sin(t + i) * 4;
          ctx.globalAlpha = 0.85 - i * 0.3;
          ctx.strokeStyle = i === 0 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(150, 215, 255, 0.9)';
          ctx.lineWidth = 5 - i * 1.5;
          ctx.beginPath();
          ctx.arc(off - 40, 0, 44 + i * 14, -0.9, 0.9);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },
  ekhe_poison: {
    // 독 마법사: 짙은 보라색 로브 + 끝이 꺾인 뾰족한 마법사 모자(독초록 띠와 해골 버클) + 두건 속 창백한 초록빛 얼굴 + 형형하게 빛나는 독초록 눈 +
    // 비죽 웃는 송곳니 + 로브 아래로 뚝뚝 떨어지는 독 + 몸 주위를 떠다니는 독 방울. 항상 정면으로 똑바로 서 있음
    body: '#3b1f5c',
    avatarRing: '#7CFC00',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 600;
      // 몸통 안쪽만 그리도록 잘라서 로브/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      const robe = ctx.createLinearGradient(0, -R, 0, R);
      robe.addColorStop(0, '#4a2a74');
      robe.addColorStop(1, '#241238');
      ctx.fillStyle = robe;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 로브 앞 여밈선 + 독초록 자수
      ctx.strokeStyle = '#8bff3a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, R * 0.2);
      ctx.lineTo(0, R);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-R * 0.5, R * 0.55);
      ctx.lineTo(-R * 0.15, R * 0.4);
      ctx.moveTo(R * 0.5, R * 0.55);
      ctx.lineTo(R * 0.15, R * 0.4);
      ctx.stroke();
      // 두건(어두운 그림자) + 얼굴
      ctx.fillStyle = '#150a22';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.38, R * 0.62, R * 0.58, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b9d9a0';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.34, R * 0.4, R * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      // 빛나는 독초록 눈 (치켜올라간 사악한 눈매)
      ctx.shadowColor = 'rgba(120, 255, 60, 0.95)';
      ctx.shadowBlur = 6;
      ctx.fillStyle = '#7CFC00';
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * R * 0.17, -R * 0.38);
        ctx.rotate(side * -0.45);
        ctx.beginPath();
        ctx.ellipse(0, 0, R * 0.12, R * 0.065, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#10200a';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * R * 0.17, -R * 0.38, R * 0.025, R * 0.055, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // 비죽 웃는 입 + 송곳니
      ctx.strokeStyle = '#2a0f1f';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, -R * 0.26, R * 0.17, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * R * 0.11 - R * 0.035, -R * 0.2);
        ctx.lineTo(side * R * 0.11 + R * 0.035, -R * 0.2);
        ctx.lineTo(side * R * 0.11, -R * 0.12);
        ctx.closePath();
        ctx.fill();
      }
      // 로브에서 뚝뚝 떨어지는 독 방울
      ctx.fillStyle = 'rgba(120, 255, 60, 0.9)';
      for (let i = 0; i < 3; i += 1) {
        const k = (t * 0.8 + i / 3) % 1;
        ctx.beginPath();
        ctx.arc(-R * 0.55 + i * R * 0.55, R * 0.55 + k * R * 0.4, R * 0.07 * (1 - k * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      // 끝이 꺾인 뾰족한 마법사 모자 (몸통 바깥으로 솟음) + 넓은 챙 + 독초록 띠 + 해골 버클
      ctx.fillStyle = '#2b1448';
      ctx.strokeStyle = '#120820';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-R * 0.5, -R * 0.62);
      ctx.quadraticCurveTo(-R * 0.3, -R * 1.2, R * 0.05, -R * 1.5);
      ctx.quadraticCurveTo(R * 0.55, -R * 1.62, R * 0.7, -R * 1.38); // 꺾인 끝
      ctx.quadraticCurveTo(R * 0.3, -R * 1.34, R * 0.3, -R * 0.95);
      ctx.quadraticCurveTo(R * 0.4, -R * 0.78, R * 0.5, -R * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.62, R * 0.82, R * 0.17, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#34195a';
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7CFC00';
      ctx.fillRect(-R * 0.45, -R * 0.78, R * 0.9, R * 0.1);
      ctx.fillStyle = '#e8f5d0';
      ctx.beginPath();
      ctx.arc(0, -R * 0.73, R * 0.075, 0, Math.PI * 2);
      ctx.fill();
      // 몸 주위를 떠다니는 독 방울
      ctx.fillStyle = 'rgba(130, 255, 70, 0.85)';
      for (let i = 0; i < 3; i += 1) {
        const a = t * 1.2 + i * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * R * 1.28, Math.sin(a * 0.8) * R * 0.5 + R * 0.35, R * 0.1, 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  bobae_jinsoon: {
    // 진순: 순한맛 라면 컨셉. 노란 라면 봉지색 몸 + 구불구불한 면발 머리 + 반숙 계란 + 송송 썬 파 + 순한 눈웃음 + 볼터치 + 가슴의 '순' 글자 + 김이 모락모락.
    // 항상 정면으로 똑바로 서 있음
    body: '#f2c230',
    avatarRing: '#e8552d',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 500;
      // 몸통 안쪽만 그리도록 잘라서 봉지 무늬/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      const pack = ctx.createLinearGradient(0, -R, 0, R);
      pack.addColorStop(0, '#ffd84a');
      pack.addColorStop(1, '#f0a81c');
      ctx.fillStyle = pack;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 아래쪽 붉은 띠 + 가슴의 '순' 글자
      ctx.fillStyle = '#e8552d';
      ctx.fillRect(-R, R * 0.45, R * 2, R * 0.6);
      ctx.fillStyle = '#fff6df';
      ctx.font = `bold ${Math.round(R * 0.5)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('순', 0, R * 0.7);
      // 얼굴
      ctx.fillStyle = '#fff1d6';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.12, R * 0.5, R * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();
      // 순한 눈웃음 (^ ^)
      ctx.strokeStyle = '#4a2a12';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.2, -R * 0.14, R * 0.09, 1.1 * Math.PI, 1.9 * Math.PI);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, -R * 0.02, R * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // 볼터치
      ctx.fillStyle = 'rgba(255, 130, 120, 0.45)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.36, -R * 0.02, R * 0.08, 0, Math.PI * 2);
        ctx.fill();
      }
      // 구불구불한 면발 머리 (위쪽으로 말려 올라간 면 가닥)
      ctx.strokeStyle = '#f8dc7a';
      ctx.lineWidth = R * 0.14;
      for (let i = 0; i < 5; i += 1) {
        const x0 = -R * 0.46 + i * R * 0.23;
        ctx.beginPath();
        ctx.moveTo(x0, -R * 0.42);
        ctx.bezierCurveTo(x0 - R * 0.2, -R * 0.62, x0 + R * 0.2, -R * 0.78, x0, -R * 0.98);
        ctx.stroke();
      }
      ctx.strokeStyle = '#d9b84a';
      ctx.lineWidth = 1;
      for (let i = 0; i < 5; i += 1) {
        const x0 = -R * 0.46 + i * R * 0.23;
        ctx.beginPath();
        ctx.moveTo(x0, -R * 0.42);
        ctx.bezierCurveTo(x0 - R * 0.2, -R * 0.62, x0 + R * 0.2, -R * 0.78, x0, -R * 0.98);
        ctx.stroke();
      }
      // 반숙 계란 (머리 위 한쪽) + 송송 썬 파
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-R * 0.32, -R * 0.62, R * 0.2, R * 0.15, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffb21c';
      ctx.beginPath();
      ctx.arc(-R * 0.32, -R * 0.62, R * 0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4caf50';
      for (const [dx, dy] of [[0.12, -0.7], [0.28, -0.58], [0.4, -0.72], [0.02, -0.55]]) {
        ctx.fillRect(R * dx, R * dy, R * 0.09, R * 0.05);
      }
      ctx.restore();
      // 머리 위로 모락모락 피어오르는 김
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        const x0 = -R * 0.3 + i * R * 0.3;
        const w = Math.sin(t + i * 1.7) * R * 0.1;
        ctx.beginPath();
        ctx.moveTo(x0, -R * 1.05);
        ctx.quadraticCurveTo(x0 + w, -R * 1.3, x0 - w, -R * 1.55);
        ctx.stroke();
      }
    },
  },
  jinjeong_pajeon: {
    // 해물파전: 안경 쓴 곱슬머리 남학생 (곱슬곱슬한 검은 머리 + 동그란 안경 + 남색 교복 재킷 + 흰 셔츠/빨간 넥타이 + 이름표). 조준 방향과 상관없이 똑바로 선 모습
    body: '#2d3a5e',
    avatarRing: '#e9a03b',
    upright: true,
    draw(R, p) { drawStudentLook(ctx, R, Date.now() / 1000); },
  },
  system_comedown: {
    // 너 오늘 내려와: 안경 쓴 여자 선생님 (긴 갈색 머리 + 흰 블라우스 + 붉은 리본 + 네이비 재킷 + 이름표). 조준 방향과 상관없이 똑바로 선 모습
    body: '#2f3d63',
    avatarRing: '#d6334f',
    upright: true,
    draw(R, p) { drawTeacherLook(ctx, R, Date.now() / 1000); },
  },
  system_mad: {
    // 미친 과학자: 사방으로 뻗친 헝클어진 백발(정전기로 지직거림) + 크기가 다른 초록 고글 + 하얀 실험 가운 + 가슴 주머니의 시험관 + 광기 어린 웃음.
    // 머리 주변에서는 drawFx 가 푸른 전기 불꽃을 계속 튀김
    body: '#e9eef2',
    avatarRing: '#39d98a',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 1000;
      // 사방으로 뻗친 백발 (몸 밖으로 삐죽삐죽 튀어나옴)
      ctx.save();
      ctx.fillStyle = '#f3f4f7';
      ctx.strokeStyle = '#9aa0ad';
      ctx.lineWidth = 1.1;
      const tufts = [-1.25, -1.0, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1.0, 1.25];
      tufts.forEach((a, i) => {
        const ang = -Math.PI / 2 + a;
        const len = R * (0.55 + 0.3 * Math.abs(Math.sin(i * 3.1)) + 0.05 * Math.sin(t * 6 + i));
        const bx = Math.cos(ang) * R * 0.68;
        const by = -R * 0.2 + Math.sin(ang) * R * 0.68;
        const w = R * 0.14;
        ctx.beginPath();
        ctx.moveTo(bx - Math.cos(ang + Math.PI / 2) * w, by - Math.sin(ang + Math.PI / 2) * w);
        ctx.lineTo(bx + Math.cos(ang) * len + Math.sin(i) * 3, by + Math.sin(ang) * len);
        ctx.lineTo(bx + Math.cos(ang + Math.PI / 2) * w, by + Math.sin(ang + Math.PI / 2) * w);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 가운/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#eef2f6';
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 흰 머리(이마 위)
      ctx.fillStyle = '#f7f8fb';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.72, R * 0.78, R * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      // 얼굴
      ctx.fillStyle = '#ffe0c4';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.34, R * 0.46, R * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5f3a';
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // 고글 (크기가 다른 두 렌즈 + 가죽 끈 + 초록 빛)
      ctx.fillStyle = '#5a3d2b';
      ctx.fillRect(-R * 0.62, -R * 0.5, R * 1.24, R * 0.1);
      const pulse = 0.7 + 0.3 * Math.sin(t * 7);
      for (const [lx, lr] of [[-0.2, 0.2], [0.22, 0.15]]) {
        ctx.beginPath();
        ctx.arc(lx * R, -R * 0.44, lr * R + 1.5, 0, Math.PI * 2);
        ctx.fillStyle = '#a9742f';
        ctx.fill();
        const lg = ctx.createRadialGradient(lx * R - 1, -R * 0.46, 0, lx * R, -R * 0.44, lr * R);
        lg.addColorStop(0, `rgba(230, 255, 200, ${pulse})`);
        lg.addColorStop(1, 'rgba(40, 200, 90, 0.95)');
        ctx.beginPath();
        ctx.arc(lx * R, -R * 0.44, lr * R, 0, Math.PI * 2);
        ctx.fillStyle = lg;
        ctx.fill();
        ctx.fillStyle = '#10241a'; // 눈동자 (작고 흔들림)
        ctx.beginPath();
        ctx.arc(lx * R + Math.sin(t * 9) * 0.8, -R * 0.44, lr * R * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
      // 광기 어린 웃음 (이빨이 보이는 큰 입)
      ctx.fillStyle = '#4a1414';
      ctx.beginPath();
      ctx.moveTo(-R * 0.24, -R * 0.18);
      ctx.quadraticCurveTo(0, R * 0.08, R * 0.24, -R * 0.2);
      ctx.quadraticCurveTo(0, -R * 0.12, -R * 0.24, -R * 0.18);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let i = -2; i <= 2; i++) {
        ctx.fillRect(i * R * 0.09 - R * 0.035, -R * 0.17 + Math.abs(i) * R * 0.012, R * 0.07, R * 0.06);
      }
      // 가운 옷깃 + 가슴 주머니의 시험관
      ctx.strokeStyle = '#b8c0cc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-R * 0.55, R * 0.02);
      ctx.lineTo(-R * 0.08, R * 0.55);
      ctx.lineTo(-R * 0.08, R);
      ctx.moveTo(R * 0.55, R * 0.02);
      ctx.lineTo(R * 0.08, R * 0.55);
      ctx.lineTo(R * 0.08, R);
      ctx.stroke();
      ctx.fillStyle = '#dfe5ec';
      ctx.fillRect(R * 0.22, R * 0.42, R * 0.4, R * 0.36);
      ctx.strokeRect(R * 0.22, R * 0.42, R * 0.4, R * 0.36);
      ctx.fillStyle = `rgba(80, 255, 140, ${0.75 + 0.25 * Math.sin(t * 5)})`;
      ctx.fillRect(R * 0.32, R * 0.3, R * 0.1, R * 0.34);
      ctx.fillRect(R * 0.46, R * 0.34, R * 0.08, R * 0.3);
      ctx.fillStyle = '#ff5a5a';
      ctx.beginPath();
      ctx.arc(-R * 0.4, R * 0.62, R * 0.07, 0, Math.PI * 2); // 가운 위 얼룩
      ctx.fill();
      ctx.restore();
    },
    // 머리와 몸 주변에서 튀는 푸른 정전기 불꽃 + 연한 전기 오라
    drawFx(p) {
      if (!p.alive) return;
      const R = PLAYER_RADIUS;
      const step = Math.floor(Date.now() / 90);
      ctx.save();
      const aura = ctx.createRadialGradient(p.x, p.y, R * 0.6, p.x, p.y, R * 1.9);
      aura.addColorStop(0, 'rgba(90, 220, 255, 0.2)');
      aura.addColorStop(1, 'rgba(90, 220, 255, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(170, 245, 255, 0.95)';
      ctx.shadowColor = 'rgba(80, 220, 255, 1)';
      ctx.shadowBlur = 8;
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let k = 0; k < 3; k++) {
        const a = prand(step + (p.id ? p.id.length : 0), k) * Math.PI * 2;
        const x0 = p.x + Math.cos(a) * R * 1.0;
        const y0 = p.y + Math.sin(a) * R * 1.0;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        let ax = x0, ay = y0;
        for (let j = 1; j <= 3; j++) {
          ax += Math.cos(a) * R * 0.28 + (prand(step * 3 + j, k + 9) - 0.5) * R * 0.45;
          ay += Math.sin(a) * R * 0.28 + (prand(step * 5 + j, k + 4) - 0.5) * R * 0.45;
          ctx.lineTo(ax, ay);
        }
        ctx.stroke();
      }
      ctx.restore();
    },
  },
  nai_chef: {
    // 주방장: 하얀 조리복(이중 단추) + 빨간 목 스카프 + 높고 풍성한 요리모자. 반사 방어막은 은색 요리 뚜껑(클로슈) 모양, 궁극기 도약 중에는 불꽃 꼬리를 끌며 날아감
    body: '#f4f1ea',
    avatarRing: '#e8b923',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 1000;
      // 요리모자: 몸 위로 솟은 풍성한 모자 (뭉게뭉게 3덩이 + 주름진 띠)
      ctx.save();
      ctx.fillStyle = '#fbfaf6';
      ctx.strokeStyle = '#b9b3a6';
      ctx.lineWidth = 1.4;
      for (const [cx, cy, cr] of [[-0.42, -1.05, 0.46], [0.42, -1.05, 0.46], [0, -1.32, 0.52], [0, -1.02, 0.5]]) {
        ctx.beginPath();
        ctx.arc(cx * R, cy * R, cr * R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 조리복/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#f7f4ec';
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 모자 챙(이마 위 주름 띠)
      ctx.fillStyle = '#ece7da';
      ctx.fillRect(-R * 0.62, -R * 0.82, R * 1.24, R * 0.2);
      ctx.strokeStyle = '#c9c2b2';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * R * 0.24, -R * 0.82);
        ctx.lineTo(i * R * 0.24, -R * 0.62);
        ctx.stroke();
      }
      // 얼굴
      ctx.fillStyle = '#ffd9b3';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.38, R * 0.44, R * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5f3a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#2b1c14'; // 눈
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.17, -R * 0.42, R * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 120, 130, 0.5)'; // 볼터치
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * R * 0.28, -R * 0.3, R * 0.09, R * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#7a3b2a'; // 웃는 입
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -R * 0.28, R * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // 빨간 목 스카프
      ctx.fillStyle = '#d8283a';
      ctx.beginPath();
      ctx.moveTo(-R * 0.4, -R * 0.02);
      ctx.lineTo(R * 0.4, -R * 0.02);
      ctx.lineTo(0, R * 0.3);
      ctx.closePath();
      ctx.fill();
      // 조리복 이중 단추 + 옷깃 선
      ctx.strokeStyle = '#cfc8b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, R * 0.3);
      ctx.lineTo(0, R);
      ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * R * 0.5, R * 0.1);
        ctx.lineTo(side * R * 0.1, R);
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = '#e8b923';
          ctx.beginPath();
          ctx.arc(side * R * (0.2 + 0.0 * i), R * (0.45 + i * 0.22), R * 0.06, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 어깨 쪽 소매 윤곽
      ctx.strokeStyle = 'rgba(160, 150, 130, 0.6)';
      ctx.lineWidth = 1.3;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.95, R * 0.1, R * 0.45, side > 0 ? Math.PI * 0.6 : Math.PI * 0.4, side > 0 ? Math.PI * 1.4 : Math.PI * 1.6, side < 0);
        ctx.stroke();
      }
      ctx.restore();
      // 모자 위로 솟는 따뜻한 김 (살짝)
      ctx.save();
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.6 + i / 3) % 1;
        ctx.globalAlpha = (1 - k) * 0.35;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc((i - 1) * R * 0.5 + Math.sin(t * 2 + i) * 3, -R * 1.7 - k * R * 0.9, R * 0.16 + k * R * 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    // 반사 방어막: 은색 요리 뚜껑(클로슈). 윗면은 반짝이는 금속 돔 + 가운데 금빛 손잡이 + 테두리 리벳 + 빙글 도는 반짝임. 가장자리로 김이 피어오름
    drawReflect(p, R, blink, t, left, ratio) {
      // 김
      for (let i = 0; i < 8; i++) {
        const k = (t * 0.9 + i / 8) % 1;
        const a = (i / 8) * Math.PI * 2 + t * 0.4;
        ctx.globalAlpha = blink * (1 - k) * 0.5;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * R * (0.95 + k * 0.45), p.y + Math.sin(a) * R * (0.95 + k * 0.45), R * 0.12 + k * R * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = blink;
      // 돔 본체 (반투명 은색 금속)
      const dome = ctx.createRadialGradient(p.x - R * 0.35, p.y - R * 0.4, R * 0.1, p.x, p.y, R);
      dome.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      dome.addColorStop(0.45, 'rgba(190, 200, 212, 0.6)');
      dome.addColorStop(1, 'rgba(100, 112, 128, 0.7)');
      ctx.fillStyle = dome;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
      ctx.fill();
      // 반짝이는 빛줄기(천천히 도는 부채꼴)
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, R - 2, 0, Math.PI * 2);
      ctx.clip();
      const sa = t * 1.3;
      const sg = ctx.createLinearGradient(p.x + Math.cos(sa) * -R, p.y + Math.sin(sa) * -R, p.x + Math.cos(sa) * R, p.y + Math.sin(sa) * R);
      sg.addColorStop(0.38, 'rgba(255, 255, 255, 0)');
      sg.addColorStop(0.5, 'rgba(255, 255, 255, 0.85)');
      sg.addColorStop(0.62, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(p.x - R, p.y - R, R * 2, R * 2);
      ctx.restore();
      // 테두리: 어두운 바깥 선 + 밝은 안쪽 선 + 리벳 8개
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4b5560';
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#eef2f6';
      ctx.beginPath();
      ctx.arc(p.x, p.y, R - 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#f6f8fb';
      ctx.strokeStyle = '#4b5560';
      ctx.lineWidth = 1;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * (R - 6), p.y + Math.sin(a) * (R - 6), 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // 가운데 금빛 손잡이 (캐릭터 얼굴을 가리지 않도록 작게)
      const knob = ctx.createRadialGradient(p.x - 2, p.y - 2, 1, p.x, p.y, R * 0.24);
      knob.addColorStop(0, '#fff3b0');
      knob.addColorStop(1, '#c8921a');
      ctx.fillStyle = knob;
      ctx.beginPath();
      ctx.arc(p.x, p.y - R * 0.55, R * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7a5410';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // 남은 시간 호 (금색)
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#ffd34d';
      ctx.beginPath();
      ctx.arc(p.x, p.y, R + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    },
    // 도약(궁극기) 중: 출발 지점에서 길게 이어지는 불꽃 꼬리 + 튀는 불똥
    drawFx(p) {
      if (!p.alive || !p.leaping || p.samjang || typeof p.leapStartX !== 'number') return;
      const dx = p.x - p.leapStartX;
      const dy = p.y - p.leapStartY;
      const len = Math.hypot(dx, dy);
      if (len < 6) return;
      ctx.save();
      const g = ctx.createLinearGradient(p.leapStartX, p.leapStartY, p.x, p.y);
      g.addColorStop(0, 'rgba(255, 90, 20, 0)');
      g.addColorStop(1, 'rgba(255, 170, 40, 0.8)');
      ctx.strokeStyle = g;
      ctx.lineCap = 'round';
      ctx.lineWidth = PLAYER_RADIUS * 1.4;
      ctx.beginPath();
      ctx.moveTo(p.leapStartX, p.leapStartY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(255, 250, 200, 0.85)';
      ctx.beginPath();
      ctx.moveTo(p.leapStartX, p.leapStartY);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      const nx = -dy / len, ny = dx / len;
      ctx.fillStyle = 'rgba(255, 220, 90, 0.95)';
      for (let i = 0; i < 9; i++) {
        const k = ((Date.now() / 260) + i / 9) % 1;
        const side = i % 2 === 0 ? 1 : -1;
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.arc(p.x - dx * k * 0.5 + nx * side * (6 + k * 16), p.y - dy * k * 0.5 + ny * side * (6 + k * 16), 3 * (1 - k) + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  uphal_magma: {
    // 마그마: 용암이 흐르는 화산 거인. 현무암 갑옷 + 갈라진 틈마다 이글거리는 용암 + 가슴의 맥동하는 용암 핵 + 뿔 + 어깨 위로 솟은 용암 망치.
    // 지진을 준비(선딜)하는 동안에는 drawFx 가 망치를 들어올리며 점점 달아오르게 그림
    body: '#2a1a16',
    avatarRing: '#ff7a1a',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 1000;
      const pulse = 0.65 + 0.35 * Math.sin(t * 4);
      const winding = !!(p && p.windupUntil && sNow() < p.windupUntil);
      // 뿔 (머리 양옆에서 위로 휘어 솟음, 끝은 달아오른 주황색)
      for (const side of [-1, 1]) {
        const hg = ctx.createLinearGradient(side * R * 0.3, -R * 0.8, side * R * 0.7, -R * 1.4);
        hg.addColorStop(0, '#1b1210');
        hg.addColorStop(0.7, '#3a2420');
        hg.addColorStop(1, '#ff7a1a');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(side * R * 0.22, -R * 0.78);
        ctx.quadraticCurveTo(side * R * 0.85, -R * 0.85, side * R * 0.7, -R * 1.42);
        ctx.quadraticCurveTo(side * R * 0.5, -R * 0.98, side * R * 0.05, -R * 0.96);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#0d0706';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      // 등 뒤(어깨 위)의 용암 망치 - 지진을 준비 중일 때는 drawFx 가 따로 들어올려 그리므로 생략
      if (!winding) {
        ctx.save();
        ctx.translate(-R * 0.5, -R * 0.25);
        ctx.rotate(-0.55);
        ctx.fillStyle = '#4a2f1e';
        ctx.fillRect(-R * 0.07, -R * 0.95, R * 0.14, R * 1.35);
        const hh = ctx.createLinearGradient(0, -R * 1.5, 0, -R * 0.95);
        hh.addColorStop(0, '#ffb347');
        hh.addColorStop(0.5, '#e8541a');
        hh.addColorStop(1, '#6a1d0a');
        ctx.shadowColor = 'rgba(255, 110, 20, 0.9)';
        ctx.shadowBlur = 8 * pulse + 3;
        ctx.fillStyle = hh;
        ctx.fillRect(-R * 0.42, -R * 1.5, R * 0.84, R * 0.55);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#2a0e06';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(-R * 0.42, -R * 1.5, R * 0.84, R * 0.55);
        ctx.strokeStyle = 'rgba(255, 230, 150, 0.8)';
        ctx.beginPath();
        ctx.moveTo(-R * 0.3, -R * 1.22);
        ctx.lineTo(-R * 0.05, -R * 1.3);
        ctx.lineTo(R * 0.12, -R * 1.18);
        ctx.lineTo(R * 0.32, -R * 1.28);
        ctx.stroke();
        ctx.restore();
      }
      // 몸통 안쪽만 그리도록 잘라서 갑옷/용암/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      const rock = ctx.createLinearGradient(0, -R, 0, R);
      rock.addColorStop(0, '#3d2924');
      rock.addColorStop(1, '#150e0c');
      ctx.fillStyle = rock;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 현무암 판 (어두운 다각형 조각들)
      ctx.fillStyle = '#241814';
      ctx.strokeStyle = '#0d0706';
      ctx.lineWidth = 1.1;
      const plates = [
        [[-0.9, 0.1], [-0.35, 0.0], [-0.3, 0.55], [-0.75, 0.7]],
        [[0.9, 0.1], [0.35, 0.0], [0.3, 0.55], [0.75, 0.7]],
        [[-0.3, 0.55], [0.3, 0.55], [0.2, 0.98], [-0.2, 0.98]],
      ];
      for (const pl of plates) {
        ctx.beginPath();
        pl.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x * R, y * R); else ctx.lineTo(x * R, y * R); });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // 갑옷 틈새로 이글거리는 용암 균열
      ctx.shadowColor = 'rgba(255, 110, 20, 0.95)';
      ctx.shadowBlur = 5 * pulse + 2;
      ctx.strokeStyle = `rgba(255, ${Math.round(150 + 60 * pulse)}, 40, 0.95)`;
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      const cracks = [
        [[-0.32, 0.0], [-0.2, 0.28], [-0.32, 0.55]],
        [[0.32, 0.0], [0.2, 0.28], [0.32, 0.55]],
        [[-0.75, 0.3], [-0.55, 0.45], [-0.62, 0.7]],
        [[0.75, 0.3], [0.55, 0.45], [0.62, 0.7]],
        [[0, 0.62], [-0.08, 0.8], [0.04, 0.96]],
      ];
      for (const cr of cracks) {
        ctx.beginPath();
        cr.forEach(([x, y], i) => { if (i === 0) ctx.moveTo(x * R, y * R); else ctx.lineTo(x * R, y * R); });
        ctx.stroke();
      }
      // 가슴의 용암 핵 (맥동)
      const core = ctx.createRadialGradient(0, R * 0.32, 0, 0, R * 0.32, R * 0.34);
      core.addColorStop(0, `rgba(255, 245, 190, ${0.9 * pulse + 0.1})`);
      core.addColorStop(0.5, 'rgba(255, 140, 30, 0.95)');
      core.addColorStop(1, 'rgba(200, 50, 10, 0)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, R * 0.32, R * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      // 어깨 갑옷 (용암빛 테두리)
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#2d1e19';
        ctx.beginPath();
        ctx.arc(side * R * 0.82, -R * 0.02, R * 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 120, 30, 0.9)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // 얼굴: 거친 바위 얼굴 + 이글거리는 눈 + 갈라진 입
      ctx.fillStyle = '#2a1c18';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.42, R * 0.46, R * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0d0706';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = '#17100e'; // 이마 바위 능선
      ctx.beginPath();
      ctx.moveTo(-R * 0.42, -R * 0.62);
      ctx.lineTo(-R * 0.15, -R * 0.78);
      ctx.lineTo(0, -R * 0.66);
      ctx.lineTo(R * 0.15, -R * 0.78);
      ctx.lineTo(R * 0.42, -R * 0.62);
      ctx.lineTo(R * 0.3, -R * 0.54);
      ctx.lineTo(-R * 0.3, -R * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'rgba(255, 150, 30, 1)';
      ctx.shadowBlur = 7;
      ctx.fillStyle = `rgba(255, ${Math.round(170 + 50 * pulse)}, 50, 1)`;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * R * 0.07, -R * 0.4);
        ctx.lineTo(side * R * 0.34, -R * 0.5);
        ctx.lineTo(side * R * 0.28, -R * 0.34);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255, 130, 30, 0.95)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-R * 0.22, -R * 0.2);
      ctx.lineTo(-R * 0.08, -R * 0.15);
      ctx.lineTo(R * 0.06, -R * 0.2);
      ctx.lineTo(R * 0.22, -R * 0.14);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    },
    // 몸통 뒤에 깔리는 연출: 달아오른 열기 + 피어오르는 불씨, 지진 준비 중에는 들어올린 용암 망치
    drawFx(p) {
      if (!p.alive) return;
      const t = Date.now() / 1000;
      const R = PLAYER_RADIUS;
      ctx.save();
      const heat = ctx.createRadialGradient(p.x, p.y, R * 0.6, p.x, p.y, R * 2.1);
      heat.addColorStop(0, 'rgba(255, 110, 20, 0.28)');
      heat.addColorStop(1, 'rgba(255, 60, 0, 0)');
      ctx.fillStyle = heat;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * 2.1, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 7; i++) {
        const k = (t * 0.7 + i / 7) % 1;
        const a = i * 2.3 + t * 0.5;
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 220, 120, 1)' : 'rgba(255, 110, 30, 1)';
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * R * 1.05, p.y + R * 0.5 - k * R * 2.5, 2.3 * (1 - k) + 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 지진 준비(선딜) 중: 용암 망치를 뒤로 들어올림. 시간이 갈수록 달아오르고 부들부들 떨림
      if (p.windupUntil && sNow() < p.windupUntil) {
        const total = p.windupTotal || 1000;
        const prog = Math.max(0, Math.min(1, 1 - (p.windupUntil - sNow()) / total));
        const shake = Math.sin(Date.now() / 22) * prog * 2.2;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle - 0.2 - prog * 1.5);
        const hl = R * 2.0;
        ctx.fillStyle = '#4a2f1e';
        ctx.fillRect(R * 0.5, -R * 0.1 + shake * 0.3, hl, R * 0.2);
        const hg = ctx.createLinearGradient(R * 0.5 + hl, 0, R * 0.5 + hl + R * 0.9, 0);
        hg.addColorStop(0, '#e8541a');
        hg.addColorStop(1, `rgb(255, ${Math.round(150 + 90 * prog)}, ${Math.round(40 + 120 * prog)})`);
        ctx.shadowColor = `rgba(255, 120, 20, ${0.6 + 0.4 * prog})`;
        ctx.shadowBlur = 8 + 22 * prog;
        ctx.fillStyle = hg;
        ctx.fillRect(R * 0.5 + hl, -R * 0.55 + shake, R * 0.9, R * 1.1);
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#2a0e06';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(R * 0.5 + hl, -R * 0.55 + shake, R * 0.9, R * 1.1);
      }
      ctx.restore();
    },
  },
  mocha_shadow: {
    // 섀도우: 후드를 깊게 눌러쓴 그림자 암살자. 어두운 망토 + 붉게 빛나는 눈 + 휘날리는 진홍 목도리 + 등 뒤에 교차한 쌍단검 + 어깨의 가시 갑옷.
    // 몸 주위로 보랏빛 어둠의 기운이 일렁이고, 도약(궁극기) 중에는 drawFx 가 그림자 꼬리를 길게 끌며 날아감
    body: '#1b1626',
    avatarRing: '#e0163c',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 1000;
      // 등 뒤에 교차한 쌍단검 (어깨 위로 칼자루가 삐죽 솟음)
      ctx.save();
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * R * 0.48, -R * 0.5);
        ctx.rotate(side * 0.5);
        ctx.fillStyle = '#d9dde8';
        ctx.fillRect(-R * 0.06, -R * 0.1, R * 0.12, R * 1.0);
        ctx.fillStyle = '#e0163c';
        ctx.fillRect(-R * 0.1, -R * 0.2, R * 0.2, R * 0.1);
        ctx.fillStyle = '#2a2233';
        ctx.fillRect(-R * 0.055, -R * 0.62, R * 0.11, R * 0.42);
        ctx.restore();
      }
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 망토/후드/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      const cloak = ctx.createLinearGradient(0, -R, 0, R);
      cloak.addColorStop(0, '#2d2340');
      cloak.addColorStop(1, '#0f0b18');
      ctx.fillStyle = cloak;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 망토 가운데 주름 + 가슴의 진홍 장식선
      ctx.strokeStyle = 'rgba(224, 22, 60, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-R * 0.3, R * 0.05);
      ctx.lineTo(0, R * 0.7);
      ctx.lineTo(R * 0.3, R * 0.05);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120, 100, 170, 0.45)';
      ctx.lineWidth = 1.2;
      for (const k of [-0.55, 0.55]) {
        ctx.beginPath();
        ctx.moveTo(k * R, R * 0.2);
        ctx.quadraticCurveTo(k * R * 0.8, R * 0.55, k * R * 0.55, R * 0.95);
        ctx.stroke();
      }
      // 어깨 가시 갑옷 (양쪽 어깨에 뾰족한 철판)
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#3b3550';
        ctx.beginPath();
        ctx.moveTo(side * R * 0.45, -R * 0.1);
        ctx.lineTo(side * R * 1.05, -R * 0.38);
        ctx.lineTo(side * R * 0.98, R * 0.22);
        ctx.lineTo(side * R * 0.5, R * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#a99bd0';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = '#e0163c';
        ctx.beginPath();
        ctx.moveTo(side * R * 0.8, -R * 0.22);
        ctx.lineTo(side * R * 1.12, -R * 0.52);
        ctx.lineTo(side * R * 0.95, -R * 0.1);
        ctx.closePath();
        ctx.fill();
      }
      // 진홍 목도리 (바람에 살랑이며 아래로 늘어짐)
      const sway = Math.sin(t * 4) * R * 0.08;
      ctx.fillStyle = '#c4122f';
      ctx.beginPath();
      ctx.moveTo(-R * 0.48, -R * 0.12);
      ctx.quadraticCurveTo(0, R * 0.12, R * 0.48, -R * 0.12);
      ctx.lineTo(R * 0.42, R * 0.04);
      ctx.quadraticCurveTo(0, R * 0.26, -R * 0.42, R * 0.04);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(R * 0.24, R * 0.06);
      ctx.lineTo(R * 0.4 + sway, R * 0.62);
      ctx.lineTo(R * 0.22 + sway, R * 0.56);
      ctx.lineTo(R * 0.1, R * 0.14);
      ctx.closePath();
      ctx.fill();
      // 후드 (머리를 감싸는 뾰족한 두건)
      ctx.fillStyle = '#18121f';
      ctx.beginPath();
      ctx.moveTo(-R * 0.58, -R * 0.1);
      ctx.quadraticCurveTo(-R * 0.62, -R * 0.78, 0, -R * 1.08);
      ctx.quadraticCurveTo(R * 0.62, -R * 0.78, R * 0.58, -R * 0.1);
      ctx.quadraticCurveTo(0, R * 0.08, -R * 0.58, -R * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#4a3d66';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      // 어둠에 잠긴 얼굴
      ctx.fillStyle = '#07050b';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.42, R * 0.4, R * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      // 붉게 빛나는 눈 (날카로운 눈매 + 번쩍임)
      const glow = 0.75 + 0.25 * Math.sin(t * 6);
      ctx.shadowColor = 'rgba(255, 40, 70, 1)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = `rgba(255, 60, 90, ${glow})`;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * R * 0.08, -R * 0.38);
        ctx.lineTo(side * R * 0.34, -R * 0.5);
        ctx.lineTo(side * R * 0.28, -R * 0.36);
        ctx.closePath();
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.restore();
    },
    // 몸통 뒤에 깔리는 연출: 보랏빛 어둠의 기운 + (도약 중) 그림자 꼬리
    drawFx(p) {
      if (!p.alive) return;
      const t = Date.now() / 1000;
      const R = PLAYER_RADIUS;
      ctx.save();
      // 몸 주위로 일렁이는 어둠의 기운
      const aura = ctx.createRadialGradient(p.x, p.y, R * 0.6, p.x, p.y, R * 2.0);
      aura.addColorStop(0, 'rgba(110, 60, 190, 0.32)');
      aura.addColorStop(1, 'rgba(60, 20, 120, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(p.x, p.y, R * 2.0, 0, Math.PI * 2);
      ctx.fill();
      // 위로 피어오르는 그림자 연기 조각
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.8 + i / 6) % 1;
        const a = i * 2.1 + t * 0.7;
        ctx.globalAlpha = (1 - k) * 0.55;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(30, 10, 55, 1)' : 'rgba(150, 30, 70, 1)';
        ctx.beginPath();
        ctx.ellipse(p.x + Math.cos(a) * R * 0.9, p.y + R * 0.5 - k * R * 2.2, R * 0.2 * (1 - k) + 2, R * 0.38 * (1 - k) + 2, Math.sin(a) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // 도약 강습 중: 출발 지점에서 지금 위치까지 길게 끌리는 그림자 꼬리
      if (p.leaping && !p.samjang && typeof p.leapStartX === 'number') {
        const dx = p.x - p.leapStartX;
        const dy = p.y - p.leapStartY;
        const len = Math.hypot(dx, dy);
        if (len > 6) {
          const g = ctx.createLinearGradient(p.leapStartX, p.leapStartY, p.x, p.y);
          g.addColorStop(0, 'rgba(60, 20, 110, 0)');
          g.addColorStop(1, 'rgba(210, 40, 90, 0.7)');
          ctx.strokeStyle = g;
          ctx.lineCap = 'round';
          ctx.lineWidth = R * 1.3;
          ctx.beginPath();
          ctx.moveTo(p.leapStartX, p.leapStartY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.beginPath();
          ctx.moveTo(p.leapStartX, p.leapStartY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  },
  gwari_car: {
    // 자동차: 위에서 내려다본 빨간 스포츠카. 조준 방향을 향해 차 앞부분이 돌아감. 타이어 4개 + 흰 레이싱 줄무늬 + 전조등/후미등 + 뒤쪽 스포일러.
    // 돌진 중에는 뒤로 푸른 불꽃(니트로)이 뿜어져 나오고, drawFx 가 속도선/전조등 빛을 그림
    body: '#2c303b',
    avatarRing: '#ff3b30',
    draw(R, p) {
      const dashing = !!(p && p.dashing);
      // 니트로 불꽃 (차 뒤쪽)
      if (dashing) {
        const fl = 0.7 + 0.3 * Math.sin(Date.now() / 25);
        for (const side of [-1, 1]) {
          const g = ctx.createLinearGradient(-R * 0.95, 0, -R * (1.9 + fl), 0);
          g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
          g.addColorStop(0.35, 'rgba(120, 200, 255, 0.85)');
          g.addColorStop(1, 'rgba(60, 120, 255, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-R * 0.92, side * R * 0.26 - R * 0.11);
          ctx.lineTo(-R * (1.9 + fl), side * R * 0.26);
          ctx.lineTo(-R * 0.92, side * R * 0.26 + R * 0.11);
          ctx.closePath();
          ctx.fill();
        }
      }
      // 타이어 4개 (차체 밖으로 살짝 튀어나옴)
      ctx.fillStyle = '#0f1014';
      for (const wx of [-0.55, 0.55]) {
        for (const wy of [-1, 1]) {
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(wx * R - R * 0.22, wy * R * 0.76 - R * 0.13, R * 0.44, R * 0.26, R * 0.07);
          else ctx.rect(wx * R - R * 0.22, wy * R * 0.76 - R * 0.13, R * 0.44, R * 0.26); // 옛 브라우저용
          ctx.fill();
        }
      }
      // 차체 (빨간 그라데이션 + 둥근 앞/뒤)
      const body = ctx.createLinearGradient(0, -R * 0.62, 0, R * 0.62);
      body.addColorStop(0, '#ff5a4d');
      body.addColorStop(0.5, '#e11d12');
      body.addColorStop(1, '#a30f08');
      ctx.fillStyle = body;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-R * 0.95, -R * 0.6, R * 1.9, R * 1.2, R * 0.38);
      else ctx.rect(-R * 0.95, -R * 0.6, R * 1.9, R * 1.2); // 옛 브라우저용
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(60, 5, 3, 0.85)';
      ctx.stroke();
      // 흰 레이싱 줄무늬 두 줄
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.fillRect(-R * 0.85, -R * 0.17, R * 1.7, R * 0.1);
      ctx.fillRect(-R * 0.85, R * 0.07, R * 1.7, R * 0.1);
      // 유리창: 앞유리 / 지붕 / 뒷유리
      ctx.fillStyle = '#1d3b5c';
      ctx.beginPath();
      ctx.moveTo(R * 0.12, -R * 0.4);
      ctx.lineTo(R * 0.5, -R * 0.32);
      ctx.lineTo(R * 0.5, R * 0.32);
      ctx.lineTo(R * 0.12, R * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c4140c';
      ctx.fillRect(-R * 0.3, -R * 0.38, R * 0.42, R * 0.76);
      ctx.fillStyle = '#16304d';
      ctx.beginPath();
      ctx.moveTo(-R * 0.3, -R * 0.38);
      ctx.lineTo(-R * 0.52, -R * 0.3);
      ctx.lineTo(-R * 0.52, R * 0.3);
      ctx.lineTo(-R * 0.3, R * 0.38);
      ctx.closePath();
      ctx.fill();
      // 유리 반짝임
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(R * 0.2, -R * 0.3);
      ctx.lineTo(R * 0.34, -R * 0.26);
      ctx.stroke();
      // 전조등 (앞) / 후미등 (뒤)
      ctx.fillStyle = '#fff6b0';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(R * 0.88, side * R * 0.38, R * 0.1, R * 0.14, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = dashing ? '#ff2a2a' : '#8c0d0a';
      for (const side of [-1, 1]) {
        ctx.fillRect(-R * 0.95, side * R * 0.42 - R * 0.09, R * 0.08, R * 0.18);
      }
      // 뒤쪽 스포일러
      ctx.fillStyle = '#16181f';
      ctx.fillRect(-R * 1.02, -R * 0.62, R * 0.14, R * 1.24);
    },
    // 돌진 연출(몸통 뒤에 깔림): 노란 전조등 빛 + 뒤로 길게 뻗는 속도선 + 바닥에서 튀는 불꽃
    drawFx(p) {
      if (!p.alive || !p.dashing) return;
      const t = Date.now() / 40;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      // 전조등 빛줄기
      const beam = ctx.createLinearGradient(PLAYER_RADIUS, 0, PLAYER_RADIUS + 130, 0);
      beam.addColorStop(0, 'rgba(255, 245, 170, 0.55)');
      beam.addColorStop(1, 'rgba(255, 245, 170, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(PLAYER_RADIUS, -6);
      ctx.lineTo(PLAYER_RADIUS + 130, -46);
      ctx.lineTo(PLAYER_RADIUS + 130, 46);
      ctx.lineTo(PLAYER_RADIUS, 6);
      ctx.closePath();
      ctx.fill();
      // 속도선
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (const k of [-1, -0.5, 0.5, 1]) {
        const sl = 70 + 50 * (0.5 + 0.5 * Math.sin(t + k * 4));
        ctx.beginPath();
        ctx.moveTo(-PLAYER_RADIUS * 1.2, k * PLAYER_RADIUS * 0.95);
        ctx.lineTo(-PLAYER_RADIUS * 1.2 - sl, k * PLAYER_RADIUS * 0.95);
        ctx.stroke();
      }
      // 뒷바퀴에서 튀는 불꽃
      ctx.fillStyle = 'rgba(255, 190, 60, 0.95)';
      for (let i = 0; i < 8; i++) {
        const k = (t * 0.07 + i / 8) % 1;
        const side = i % 2 === 0 ? -1 : 1;
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.arc(-PLAYER_RADIUS * 0.6 - k * 55, side * (PLAYER_RADIUS * 0.8 + k * 14), 2.6 * (1 - k) + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  yeoddongi_gigachanne: {
    // 기가차네: 얼음을 다루는 용사. 서리 낀 푸른 몸 + 은빛 얼음 흉갑(눈꽃 문장) + 어깨 얼음 견갑 + 하늘색 투구(뾰족한 얼음 결정 장식)
    // + 하얀 앞머리 + 빛나는 하늘색 눈 + 등 뒤로 솟은 얼음 검 + 몸 주위를 도는 눈꽃. 항상 정면으로 똑바로 서 있음
    body: '#4aa8e0',
    avatarRing: '#d6f1ff',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 600;
      // 등 뒤의 얼음 검: 오른쪽 어깨 위로 칼자루가 삐죽 솟음
      ctx.save();
      ctx.translate(R * 0.5, -R * 0.45);
      ctx.rotate(0.55);
      ctx.fillStyle = '#bfeaff';
      ctx.fillRect(-R * 0.09, -R * 0.1, R * 0.18, R * 1.3);
      ctx.fillStyle = '#2f6fa8';
      ctx.fillRect(-R * 0.07, -R * 0.62, R * 0.14, R * 0.52);
      ctx.fillStyle = '#e8f8ff';
      ctx.fillRect(-R * 0.27, -R * 0.14, R * 0.54, R * 0.1);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.84);
      ctx.lineTo(R * 0.1, -R * 0.66);
      ctx.lineTo(0, -R * 0.56);
      ctx.lineTo(-R * 0.1, -R * 0.66);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      // 몸통 안쪽만 그리도록 잘라서 튜닉/갑옷/얼굴을 그림
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      const tunic = ctx.createLinearGradient(0, -R, 0, R);
      tunic.addColorStop(0, '#6cc4f2');
      tunic.addColorStop(1, '#2a74b8');
      ctx.fillStyle = tunic;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 얼음 흉갑 + 눈꽃 문장
      const plate = ctx.createLinearGradient(-R * 0.5, 0, R * 0.5, 0);
      plate.addColorStop(0, '#a9d9f5');
      plate.addColorStop(0.45, '#f4fcff');
      plate.addColorStop(1, '#8cc8ee');
      ctx.fillStyle = plate;
      ctx.beginPath();
      ctx.moveTo(-R * 0.52, R * 0.0);
      ctx.lineTo(R * 0.52, R * 0.0);
      ctx.lineTo(R * 0.42, R * 0.6);
      ctx.quadraticCurveTo(0, R * 0.78, -R * 0.42, R * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(30, 80, 130, 0.7)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.strokeStyle = '#3a8fd0';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) {
        const a = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.2, R * 0.32 + Math.sin(a) * R * 0.2);
        ctx.lineTo(-Math.cos(a) * R * 0.2, R * 0.32 - Math.sin(a) * R * 0.2);
        ctx.stroke();
      }
      // 어깨 얼음 견갑 (뾰족한 결정)
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#d6f1ff';
        ctx.beginPath();
        ctx.moveTo(side * R * 0.55, -R * 0.05);
        ctx.lineTo(side * R * 0.95, -R * 0.2);
        ctx.lineTo(side * R * 1.05, R * 0.2);
        ctx.lineTo(side * R * 0.7, R * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(30, 80, 130, 0.7)';
        ctx.stroke();
      }
      // 푸른 가죽 벨트 + 얼음 버클
      ctx.fillStyle = '#1f4e80';
      ctx.fillRect(-R, R * 0.6, R * 2, R * 0.16);
      ctx.fillStyle = '#e8f8ff';
      ctx.fillRect(-R * 0.1, R * 0.58, R * 0.2, R * 0.2);
      // 하얀 털 목도리
      ctx.strokeStyle = '#f2fbff';
      ctx.lineWidth = R * 0.17;
      ctx.beginPath();
      ctx.arc(0, -R * 0.1, R * 0.42, 0.12 * Math.PI, 0.88 * Math.PI);
      ctx.stroke();
      // 얼굴
      ctx.fillStyle = '#fbe3cf';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.45, R * 0.38, R * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      // 하얀 앞머리
      ctx.fillStyle = '#eef8ff';
      ctx.beginPath();
      ctx.moveTo(-R * 0.42, -R * 0.45);
      ctx.quadraticCurveTo(-R * 0.45, -R * 0.9, 0, -R * 0.9);
      ctx.quadraticCurveTo(R * 0.45, -R * 0.9, R * 0.42, -R * 0.45);
      ctx.lineTo(R * 0.3, -R * 0.6);
      ctx.lineTo(R * 0.15, -R * 0.5);
      ctx.lineTo(0, -R * 0.62);
      ctx.lineTo(-R * 0.15, -R * 0.5);
      ctx.lineTo(-R * 0.3, -R * 0.6);
      ctx.closePath();
      ctx.fill();
      // 하늘색 투구 띠 + 이마 얼음 보석
      ctx.fillStyle = '#4aa8e0';
      ctx.fillRect(-R * 0.43, -R * 0.74, R * 0.86, R * 0.1);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.86);
      ctx.lineTo(R * 0.08, -R * 0.69);
      ctx.lineTo(0, -R * 0.6);
      ctx.lineTo(-R * 0.08, -R * 0.69);
      ctx.closePath();
      ctx.fill();
      // 눈 (빛나는 하늘색) + 야무진 입
      ctx.fillStyle = '#18a8ff';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(side * R * 0.16, -R * 0.42, R * 0.06, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#2a4a6a';
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(side * R * 0.07, -R * 0.51);
        ctx.lineTo(side * R * 0.27, -R * 0.55);
        ctx.stroke();
      }
      ctx.strokeStyle = '#a65a4a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -R * 0.33, R * 0.09, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
      ctx.restore();
      // 투구 위로 솟은 얼음 결정 3개 (몸통 바깥으로 삐죽)
      ctx.fillStyle = '#e8f8ff';
      ctx.strokeStyle = 'rgba(30, 90, 150, 0.8)';
      ctx.lineWidth = 1;
      for (const [dx, h] of [[-0.3, 0.38], [0, 0.55], [0.3, 0.38]]) {
        ctx.beginPath();
        ctx.moveTo(R * (dx - 0.1), -R * 0.9);
        ctx.lineTo(R * dx, -R * (0.9 + h));
        ctx.lineTo(R * (dx + 0.1), -R * 0.9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // 몸 주위를 도는 눈꽃
      ctx.fillStyle = 'rgba(235, 248, 255, 0.9)';
      for (let i = 0; i < 3; i += 1) {
        const a = t + i * 2.1;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * R * 1.25, Math.sin(a) * R * 1.1, Math.max(1.5, R * 0.07), 0, Math.PI * 2);
        ctx.fill();
      }
    },
  },
  jinwoopark_lumi: {
    // 루미: 긴 보라색 머리의 여자 가수. 흰 드레스에 금색 포인트(금빛 테두리/목선/허리 리본/치맛단/별). 전체 모습은 몸통 원 안에서만 그려서 동그란 형태를 그대로 유지. 항상 정면으로 똑바로 서 있음
    body: '#ffffff',
    avatarRing: '#f5c542',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 700;
      const sway = Math.sin(t) * R * 0.03;
      // 모든 그림은 몸통 원 안쪽에서만 (원 밖으로 삐져나오지 않게 잘라냄)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R - 0.5, 0, Math.PI * 2);
      ctx.clip();
      // 흰 드레스 (은은한 그라데이션)
      const dress = ctx.createLinearGradient(0, -R * 0.2, 0, R);
      dress.addColorStop(0, '#ffffff');
      dress.addColorStop(1, '#e9e4f6');
      ctx.fillStyle = dress;
      ctx.fillRect(-R, -R, R * 2, R * 2);
      // 금색 브이넥 목선
      ctx.strokeStyle = '#f2b824';
      ctx.lineWidth = R * 0.12;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-R * 0.5, R * 0.02);
      ctx.lineTo(0, R * 0.42);
      ctx.lineTo(R * 0.5, R * 0.02);
      ctx.stroke();
      // 허리 금빛 띠 + 가운데 리본
      ctx.fillStyle = '#f2b824';
      ctx.fillRect(-R, R * 0.5, R * 2, R * 0.13);
      ctx.fillStyle = '#ffd95a';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, R * 0.56);
        ctx.lineTo(side * R * 0.32, R * 0.4);
        ctx.lineTo(side * R * 0.32, R * 0.72);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#8e44d8';
      ctx.beginPath();
      ctx.arc(0, R * 0.56, R * 0.09, 0, Math.PI * 2);
      ctx.fill();
      // 치맛단 금색 줄 + 금색 별 무늬
      ctx.fillStyle = '#f2b824';
      ctx.fillRect(-R, R * 0.88, R * 2, R * 0.1);
      ctx.fillStyle = '#f7c948';
      for (const [sx, sy] of [[-0.5, 0.76], [0.5, 0.76], [-0.18, 0.82], [0.2, 0.84]]) {
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const a = (i * Math.PI) / 4 - Math.PI / 2;
          const rr = i % 2 === 0 ? R * 0.09 : R * 0.035;
          ctx.lineTo(R * sx + Math.cos(a) * rr, R * sy + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
      }
      // 어깨를 타고 가슴 앞까지 흘러내리는 긴 보라색 머리 (양옆, 살랑살랑)
      for (const side of [-1, 1]) {
        const hg = ctx.createLinearGradient(0, -R * 0.8, 0, R * 1.1);
        hg.addColorStop(0, '#b982f0');
        hg.addColorStop(1, '#6a2db8');
        ctx.fillStyle = hg;
        ctx.strokeStyle = '#3f1a73';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(side * R * 0.4, -R * 0.78);
        ctx.bezierCurveTo(side * R * 1.15, -R * 0.7, side * (R * 1.05 + sway), R * 0.3, side * (R * 0.95 - sway), R * 1.15);
        ctx.lineTo(side * R * 0.5, R * 1.1);
        ctx.quadraticCurveTo(side * (R * 0.66 + sway), R * 0.35, side * R * 0.4, -R * 0.15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // 머리카락 결
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(side * R * 0.62, -R * 0.4);
        ctx.quadraticCurveTo(side * R * 0.8, R * 0.2, side * R * 0.75, R * 0.8);
        ctx.stroke();
      }
      // 머리 윗부분 (보라색)
      const top = ctx.createLinearGradient(0, -R, 0, -R * 0.2);
      top.addColorStop(0, '#b982f0');
      top.addColorStop(1, '#7d3fd0');
      ctx.fillStyle = top;
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.55, R * 0.56, R * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // 얼굴
      ctx.fillStyle = '#fde3d0';
      ctx.beginPath();
      ctx.ellipse(0, -R * 0.38, R * 0.38, R * 0.41, 0, 0, Math.PI * 2);
      ctx.fill();
      // 앞머리 (가운데 가르마, 양옆으로 갈라져 얼굴을 감쌈)
      ctx.fillStyle = '#9a5de0';
      ctx.beginPath();
      ctx.moveTo(-R * 0.44, -R * 0.2);
      ctx.quadraticCurveTo(-R * 0.5, -R * 0.95, 0, -R * 0.95);
      ctx.quadraticCurveTo(R * 0.5, -R * 0.95, R * 0.44, -R * 0.2);
      ctx.quadraticCurveTo(R * 0.36, -R * 0.52, R * 0.12, -R * 0.62);
      ctx.lineTo(0, -R * 0.7);
      ctx.lineTo(-R * 0.12, -R * 0.62);
      ctx.quadraticCurveTo(-R * 0.36, -R * 0.52, -R * 0.44, -R * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5b2a9e';
      ctx.lineWidth = 1;
      ctx.stroke();
      // 눈 (연보라 눈동자 + 하이라이트) + 속눈썹
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#6b35d6';
        ctx.beginPath();
        ctx.ellipse(side * R * 0.17, -R * 0.36, R * 0.07, R * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(side * R * 0.15, -R * 0.39, R * 0.025, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b1d6e';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(side * R * 0.08, -R * 0.45);
        ctx.lineTo(side * R * 0.27, -R * 0.46);
        ctx.stroke();
      }
      // 볼터치 + 미소
      ctx.fillStyle = 'rgba(255, 140, 160, 0.45)';
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(side * R * 0.27, -R * 0.24, R * 0.07, R * 0.04, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#c2506a';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -R * 0.2, R * 0.09, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // 금빛 머리핀 (머리 오른쪽 위, 원 안쪽에 들어오는 크기)
      ctx.fillStyle = '#ffd23f';
      ctx.strokeStyle = '#b8860b';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const rr = i % 2 === 0 ? R * 0.15 : R * 0.06;
        ctx.lineTo(R * 0.34 + Math.cos(a) * rr, -R * 0.68 + Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 반짝이는 금빛 반짝이 (드레스 위에서 깜빡임)
      for (let i = 0; i < 3; i += 1) {
        const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1);
        const sx = [-0.62, 0.66, 0.0][i] * R;
        const sy = [0.28, 0.3, 0.72][i] * R;
        ctx.fillStyle = `rgba(255, 224, 110, ${0.45 + 0.5 * tw})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.2, R * (0.045 + 0.03 * tw)), 0, Math.PI * 2);
        ctx.fill();
      }
      // 가장자리를 두르는 금색 테두리 (동그란 모양을 또렷하게)
      ctx.strokeStyle = '#f2b824';
      ctx.lineWidth = R * 0.11;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.95, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    },
  },
  seongseureopda_poop: {
    // 똥: 몸 전체가 3단으로 똬리를 튼 똥 모양. 가운데 단에 동그란 눈과 미소, 꼭대기에 말린 꼬리, 머리 위로 김이 모락모락, 파리 두 마리가 빙글빙글. 항상 정면으로 똑바로 서 있음
    body: '#5a3716',
    avatarRing: '#c68642',
    upright: true,
    draw(R, p) {
      const t = Date.now() / 300;
      const tier = (cx, cy, rx, ry, light, dark) => {
        const g = ctx.createLinearGradient(0, cy - ry, 0, cy + ry);
        g.addColorStop(0, light);
        g.addColorStop(1, dark);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b2210';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      };
      // 똥 본체: 아래 큰 단 -> 가운데 단 -> 위 작은 단 -> 꼭대기 말린 꼬리
      tier(0, R * 0.52, R * 0.92, R * 0.4, '#a56a34', '#7b4a21');
      tier(0, R * 0.1, R * 0.72, R * 0.36, '#b07640', '#85521f');
      tier(0, -R * 0.3, R * 0.48, R * 0.3, '#bb8247', '#8d5a2b');
      ctx.fillStyle = '#9a6430';
      ctx.strokeStyle = '#3b2210';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-R * 0.2, -R * 0.5);
      ctx.quadraticCurveTo(-R * 0.1, -R * 0.78, R * 0.14, -R * 0.96);
      ctx.quadraticCurveTo(R * 0.06, -R * 0.74, R * 0.2, -R * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 윤기(하이라이트)
      ctx.strokeStyle = 'rgba(255, 230, 190, 0.5)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-R * 0.1, R * 0.5, R * 0.62, 1.05 * Math.PI, 1.3 * Math.PI); ctx.stroke();
      ctx.beginPath(); ctx.arc(-R * 0.05, R * 0.08, R * 0.5, 1.05 * Math.PI, 1.3 * Math.PI); ctx.stroke();
      // 얼굴: 가운데 단에 동그란 눈 + 미소 + 볼터치
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(side * R * 0.25, R * 0.04, R * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3b2210'; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = '#1b1b24';
        ctx.beginPath(); ctx.arc(side * R * 0.27, R * 0.06, R * 0.07, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 120, 120, 0.45)';
        ctx.beginPath(); ctx.arc(side * R * 0.45, R * 0.24, R * 0.07, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#3b2210';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, R * 0.16, R * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // 머리 위로 모락모락 올라가는 김 (냄새!)
      ctx.strokeStyle = 'rgba(160, 200, 120, 0.8)';
      ctx.lineWidth = 1.6;
      for (const k of [-1, 0, 1]) {
        const bx = k * R * 0.38;
        const wob = Math.sin(t + k * 1.7) * R * 0.1;
        ctx.beginPath();
        ctx.moveTo(bx, -R * 0.98);
        ctx.quadraticCurveTo(bx + wob, -R * 1.2, bx - wob * 0.5, -R * 1.42);
        ctx.stroke();
      }
      // 파리 두 마리: 몸 주위를 빙글빙글
      ctx.fillStyle = '#1b1b24';
      for (let i = 0; i < 2; i += 1) {
        const a = t * 1.6 + i * Math.PI;
        const fx = Math.cos(a) * R * 1.12;
        const fy = -R * 0.2 + Math.sin(a * 1.3) * R * 0.7;
        ctx.beginPath(); ctx.arc(fx, fy, R * 0.07, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(220, 235, 255, 0.8)';
        ctx.beginPath(); ctx.ellipse(fx - R * 0.05, fy - R * 0.06, R * 0.06, R * 0.03, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1b1b24';
      }
    },
  },
};

// 용사의 검 모양: +x 방향을 향한 검 한 자루 (x0: 손잡이 시작, x1: 칼끝). 근접 스윙/돌진 연출에서 함께 사용
function drawHeroSwordShape(x0, x1) {
  const guard = x0 + 16;
  // 손잡이 + 검 머리
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4a2f18';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(guard, 0); ctx.stroke();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath(); ctx.arc(x0 - 1, 0, 5, 0, Math.PI * 2); ctx.fill();
  // 금빛 코등이
  ctx.fillStyle = '#ffd23f';
  ctx.strokeStyle = '#8a6200';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(guard - 3, -13); ctx.lineTo(guard + 5, -9); ctx.lineTo(guard + 5, 9); ctx.lineTo(guard - 3, 13);
  ctx.quadraticCurveTo(guard - 6, 0, guard - 3, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // 은빛 칼날 (끝이 뾰족한 긴 날 + 가운데 홈)
  const blade = ctx.createLinearGradient(0, -7, 0, 7);
  blade.addColorStop(0, '#ffffff');
  blade.addColorStop(0.5, '#cfd9e6');
  blade.addColorStop(1, '#8fa0b4');
  ctx.fillStyle = blade;
  ctx.strokeStyle = 'rgba(40, 60, 90, 0.8)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(guard + 5, -6);
  ctx.lineTo(x1 - 16, -6);
  ctx.lineTo(x1, 0);
  ctx.lineTo(x1 - 16, 6);
  ctx.lineTo(guard + 5, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(90, 120, 160, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(guard + 8, 0); ctx.lineTo(x1 - 14, 0); ctx.stroke();
}

// ===== 꽈리의 가젯: 쌈장 변신 / 먹구름 변신 =====
// 몸 대신 쌈장 덩어리(기본) 또는 먹구름(스킨 장착 시)을 그린다. (0,0) = 몸 중심. 이동 방향 뒤쪽으로 작은 덩어리/빗방울이 흩어진다.
function drawSamjangForm(p) {
  const R = PLAYER_RADIUS;
  const t = performance.now() / 1000;
  const dirX = p.samjangDirX || 0, dirY = p.samjangDirY || 0;
  if (p.samjangForm === 'cloud') {
    ctx.save();
    ctx.translate(0, -8); // 구름은 땅에서 살짝 떠 있음
    // 아래로 떨어지는 빗방울
    ctx.strokeStyle = 'rgba(150, 190, 235, 0.8)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const rx = (i - 2) * R * 0.55;
      const ry = ((t * 90 + i * 17) % 28);
      ctx.beginPath();
      ctx.moveTo(rx, R * 0.7 + ry);
      ctx.lineTo(rx - 2, R * 0.7 + ry + 8);
      ctx.stroke();
    }
    // 먹구름 본체: 겹친 원들 (어두운 회색) + 위쪽 밝은 하이라이트
    const puffs = [[-0.9, 0.1, 0.8], [-0.35, -0.35, 0.95], [0.35, -0.3, 0.9], [0.95, 0.1, 0.75], [0, 0.25, 1.0]];
    ctx.fillStyle = '#3a3f4a';
    puffs.forEach(([px, py, pr], i) => {
      const wob = Math.sin(t * 5 + i) * 1.5;
      ctx.beginPath();
      ctx.arc(px * R, py * R + wob, pr * R * 0.8, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    puffs.forEach(([px, py, pr]) => {
      ctx.beginPath();
      ctx.arc(px * R - 3, py * R - 5, pr * R * 0.45, 0, Math.PI * 2);
      ctx.fill();
    });
    // 가끔 번쩍이는 번개
    if (Math.sin(t * 9) > 0.8) {
      ctx.strokeStyle = '#ffe66d';
      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-2, R * 0.5);
      ctx.lineTo(4, R * 0.95);
      ctx.lineTo(-1, R * 0.95);
      ctx.lineTo(5, R * 1.5);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  // 쌈장: 이동 방향 뒤로 흩어지는 작은 덩어리
  ctx.save();
  for (let i = 1; i <= 3; i++) {
    ctx.globalAlpha = 0.5 - i * 0.12;
    ctx.fillStyle = '#6b4a2b';
    ctx.beginPath();
    ctx.arc(-dirX * i * R * 0.9, -dirY * i * R * 0.9 * 0.6, R * (0.7 - i * 0.12), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // 출렁이는 쌈장 덩어리 (바깥 반지름이 시간에 따라 일렁임)
  ctx.beginPath();
  const n = 18;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = R * (1.05 + 0.12 * Math.sin(a * 3 + t * 9) + 0.06 * Math.sin(a * 5 - t * 7));
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr * 0.85;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.2);
  g.addColorStop(0, '#a9783f');
  g.addColorStop(0.6, '#6b4a2b');
  g.addColorStop(1, '#3d2813');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#2b1b0c';
  ctx.stroke();
  // 쌈장 속 고추/마늘 조각 (초록 점) + 윤기 하이라이트
  ctx.fillStyle = '#5fae45';
  [[-0.4, -0.1, 0.16], [0.3, 0.2, 0.13], [0.05, -0.45, 0.12], [-0.1, 0.35, 0.11]].forEach(([fx, fy, fr]) => {
    ctx.beginPath();
    ctx.arc(fx * R, fy * R, fr * R, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.ellipse(-R * 0.4, -R * 0.5, R * 0.28, R * 0.14, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 짭새의 도는 원: 서버와 같은 식(각도 = speed x (서버시각 - t0))으로 그려서 판정 위치와 정확히 맞는다
function drawOrbitOrbs(p) {
  const o = p.orbit;
  if (!o || typeof p.x !== 'number') return;
  const base = (o.speed * (sNow() - o.t0)) / 1000;
  ctx.save();
  if (p.invisible) ctx.globalAlpha = 0.45;
  const orbFull = o.active !== false;
  if (orbFull) { ctx.beginPath(); ctx.arc(p.x, p.y, o.radius, 0, Math.PI * 2); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120, 170, 255, 0.18)'; ctx.stroke(); } // 아직 기본공격을 충분히 맞히지 못했으면(active=false) 맞힌 횟수만큼 작고 흐린 원만 미리 보여줌
  for (let i = 0; i < o.count; i++) {
    if (!orbFull && i >= (o.hits || 0)) continue;
    const a = base + (Math.PI * 2 * i) / o.count;
    const x = p.x + Math.cos(a) * o.radius;
    const y = p.y + Math.sin(a) * o.radius;
    const orbR = orbFull ? o.orbRadius : o.orbRadius * 0.5;
    ctx.globalAlpha = (p.invisible ? 0.45 : 1) * (orbFull ? 1 : 0.55);
    const siren = p.skin === 'jjapsae_police' ? ((Math.floor(Date.now() / 220) + i) % 2 === 0 ? 'red' : 'blue') : null; // 경찰 스킨: 원이 빨강/파랑으로 번갈아 번쩍이는 사이렌
    const g = ctx.createRadialGradient(x, y, 1, x, y, orbR * 1.8);
    g.addColorStop(0, siren === 'red' ? 'rgba(255, 120, 130, 0.65)' : 'rgba(160, 200, 255, 0.55)');
    g.addColorStop(1, siren === 'red' ? 'rgba(255, 60, 80, 0)' : 'rgba(160, 200, 255, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, orbR * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y, orbR, 0, Math.PI * 2);
    ctx.fillStyle = siren === 'red' ? '#ef2b3f' : '#3b82f6';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = siren === 'red' ? '#ffe0e4' : '#dbeafe';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x - orbR * 0.3, y - orbR * 0.3, orbR * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(p, isMe) {
  // 공격 선딜 경고 (업할의 망치 지진): 곧 지진이 나갈 부채꼴 범위를 표시하고, 시간이 지날수록 안쪽이 차오른다
  if (p.alive && (isMe || p.team === myTeam) && p.windupUntil && sNow() < p.windupUntil && p.basic && p.basic.range) { // 적에게는 경고 범위를 보여주지 않음 (본인/아군에게만 표시)
    const total = p.windupTotal || 1000;
    const prog = Math.max(0, Math.min(1, 1 - (p.windupUntil - sNow()) / total));
    const half = (((p.basic.angleDegrees || 40) * Math.PI) / 180) / 2;
    const aim = p.windupMovable && typeof p.windupAngle === 'number' ? p.windupAngle : (isMe ? myAngle : p.angle); // 이동 가능한 대기(중간)는 공격 버튼을 누른 순간의 방향으로 고정된 범위를 보여줌
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(aim);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    const warnRange = p.basic.range * (p.buffyBasicRangeMult > 1 ? p.buffyBasicRangeMult : 1) * (p.hyperLeft > 0 && p.hyper && p.hyper.basicRangeMultiplier ? p.hyper.basicRangeMultiplier : 1); // 버피/하이퍼 사거리 증가 반영 (서버 판정과 같게)
    ctx.arc(0, 0, warnRange, -half, half);
    ctx.closePath();
    ctx.fillStyle = 'rgba(231, 76, 60, 0.12)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(231, 76, 60, 0.75)';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, warnRange * prog, -half, half);
    ctx.closePath();
    ctx.fillStyle = 'rgba(231, 76, 60, 0.30)';
    ctx.fill();
    ctx.restore();
  }
  // 점프 중(모카의 도약 강습): 바닥에 그림자를 남기고 몸통만 포물선을 그리며 떠오른다
  let lift = 0;
  if (p.leaping && p.leapTotal > 0) {
    const prog = Math.max(0, Math.min(1, 1 - p.leapTimeLeft / p.leapTotal));
    lift = Math.sin(prog * Math.PI) * 55;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_RADIUS * 0.6, PLAYER_RADIUS * (1 - lift / 160), PLAYER_RADIUS * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // 하늘로 띄워진 상태(시스템의 거대 소용돌이): 땅에 그림자가 남고 몸통이 높이 떠 있다가 떨어진다
  if (p.alive && p.airborneTimeLeft > 0 && p.airborneTotal > 0) {
    const ap = Math.max(0, Math.min(1, 1 - p.airborneTimeLeft / p.airborneTotal));
    lift = Math.sin(ap * Math.PI) * 90;
    ctx.save();
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + PLAYER_RADIUS * 0.6, PLAYER_RADIUS * (1 - lift / 220), PLAYER_RADIUS * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // 스킨 전용 돌진 연출 (용사의 푸른 잔상/빛줄기/검 찌르기). 몸통보다 먼저 그려서 몸 뒤쪽에 깔림
  if (p.skin && SKIN_LOOKS[p.skin] && SKIN_LOOKS[p.skin].drawFx) SKIN_LOOKS[p.skin].drawFx(p);
  if (p.alive && p.pushDash) drawStoneRushFx(p);  // 미지의 돌: 바위 돌진 연출
  if (p.alive && p.carriedBy) drawCarriedFx(p);   // 돌에 밀려가는 중
  // 하이퍼 차지 발동 중: 몸 주위에서 보랏빛 불꽃이 타오름 (몸통보다 먼저 그려서 뒤에 깔림)
  if (p.alive && p.hyperLeft > 0) drawHyperAura(p);
  if (p.alive && p.orbit) drawOrbitOrbs(p); // 짭새: 몸 주위를 도는 원
  // 2.5D: 바닥에 둥근 그림자를 깔고, 이 아래부터는 캐릭터를 눌리지 않게 세워서 그림
  if (p.alive) {
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS * 0.95 * (1 - lift / 260), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.save();
  uprightAt(p.y);
  // 몸통
  ctx.save();
  ctx.translate(p.x, p.y - lift - PLAYER_RADIUS * 0.45); // 발은 바닥, 몸은 살짝 위

  if (!p.alive) {
    ctx.globalAlpha = 0.25; // 사망 상태는 반투명 처리
  } else if (p.invisible) {
    ctx.globalAlpha = 0.45; // 은신 중임을 자신/아군에게 시각적으로 알려줌 (적에게는 애초에 좌표가 전달되지 않음)
  }

  // 꽈리의 쌈장 변신 중: 몸통 대신 쌈장(스킨 장착 시 먹구름) 모습을 그리고 이름만 표시
  if (p.alive && p.samjang) {
    drawSamjangForm(p);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.fillText(p.name, p.x, p.y - PLAYER_RADIUS - 24);
    ctx.restore();
    return;
  }

  // 팀 구분 링 (A팀=파랑, B팀=빨강) - 본체 바깥쪽에 얇게 표시해 누가 아군/적군인지 한눈에 보이게 함
  if (p.team) {
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_RADIUS + 5, 0, Math.PI * 2);
    ctx.strokeStyle = (matchMode === 'showdown' ? p.id === myId : p.team === 'A') ? '#5dade2' : '#ec7063';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  const skinLook = p.skin && SKIN_LOOKS[p.skin] ? SKIN_LOOKS[p.skin] : null; // 장착한 스킨의 외형 (없으면 기본 모습)
  const bodyCol = (skinLook && skinLook.body) || (p.characterId === 'danghwang' ? (p.form === 'hwang' ? '#f2c230' : '#ff9fc6') : null) || p.color || '#3498db';
  const R3 = PLAYER_RADIUS;
  // 입체감: 아래쪽 받침(원기둥 느낌) -> 구 모양 몸통(왼쪽 위 빛) 순서로 그림
  ctx.beginPath();
  ctx.ellipse(0, R3 * 0.5, R3 * 0.9, R3 * 0.4, 0, 0, Math.PI * 2);
  ctx.rect(-R3 * 0.9, 0, R3 * 1.8, R3 * 0.5);
  ctx.fillStyle = bodyCol;
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, R3, 0, Math.PI * 2);
  ctx.fillStyle = bodyCol;
  ctx.fill();
  const shade = ctx.createRadialGradient(-R3 * 0.4, -R3 * 0.45, R3 * 0.1, 0, 0, R3 * 1.05);
  shade.addColorStop(0, 'rgba(255,255,255,0.5)');
  shade.addColorStop(0.35, 'rgba(255,255,255,0.08)');
  shade.addColorStop(0.75, 'rgba(0,0,0,0.12)');
  shade.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.beginPath();
  ctx.arc(0, 0, R3, 0, Math.PI * 2);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineWidth = isMe ? 3 : 1.5;
  ctx.strokeStyle = isMe ? '#fff' : '#222';
  ctx.stroke();


  if (p.characterId === 'dol' && !skinLook) drawStoneBody(R3, isMe); // 미지의 돌: 바위 몸통
  if (p.characterId === 'danghwang') drawDanghwangBody(R3, p); // 당황: 당(분홍, 당황한 얼굴) / 황(노랑, 고글)

  // 스킨 외형: upright 스킨은 조준 방향과 상관없이 똑바로 선 모습 (닌자: 머리띠/복면/눈)
  if (skinLook && skinLook.draw && skinLook.upright) skinLook.draw(PLAYER_RADIUS, p);

  // 바라보는 방향 표시
  ctx.rotate(projAngle(p.angle));
  if (skinLook && skinLook.draw && !skinLook.upright) skinLook.draw(PLAYER_RADIUS, p);
  ctx.beginPath();
  ctx.moveTo(skinLook && skinLook.upright ? PLAYER_RADIUS * 0.9 : 0, 0); // 얼굴을 가리지 않도록 upright 스킨은 몸 가장자리에서부터 조준선을 그림
  ctx.lineTo(PLAYER_RADIUS + 10, 0);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.restore();
  ctx.globalAlpha = 1;

  if (!p.alive) { ctx.restore(); return; } // 사망 중에는 이름/HP 표시 생략

  // 닉네임
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.fillText(p.name, p.x, p.y - PLAYER_RADIUS - 24);

  // 쨍그랩: 머리 위에 현재 가지고 있는 보석 수
  if (matchGameMode === 'gemgrab') drawGemCount(p);

  // 충전 표시 (똥파리): 몸 주변에 충전 링이 차오르고, 손에 든 똥이 충전할수록 커진다
  if (p.chargeRatio > 0) {
    const cr = Math.min(1, p.chargeRatio);
    const aim = isMe ? myAngle : p.angle;
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_RADIUS + 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cr);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = cr >= 1 ? '#ff4d4d' : `hsl(${Math.round(50 - 50 * cr)}, 95%, 55%)`;
    ctx.stroke();
    const sz = 24;
    ctx.font = `${Math.round(sz)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💩', p.x + Math.cos(aim) * (PLAYER_RADIUS + 6 + sz * 0.4), p.y + Math.sin(aim) * (PLAYER_RADIUS + 6 + sz * 0.4));
    ctx.restore();
  }

  // 보호막 표시 (슈의 가젯): 몸 주변에 푸른 막이 둘러지고, 남은 수치가 줄수록 옅어진다
  if (p.shieldHp > 0) {
    const ratio = Math.max(0.15, Math.min(1, p.shieldHp / (p.shieldMax || p.shieldHp)));
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y - lift - PLAYER_RADIUS * 0.45, PLAYER_RADIUS + 9, 0, Math.PI * 2); // 몸통(발보다 0.45R 위)의 중심에 맞춤
    ctx.fillStyle = `rgba(90, 190, 255, ${0.08 + 0.22 * ratio})`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(120, 210, 255, ${0.35 + 0.6 * ratio})`;
    ctx.stroke();
    ctx.restore();
  }

  // 슈의 가젯 버피: 보호막이 있는 동안 주변 적의 이동속도를 늦추는 범위를 본인/아군에게 보여줌
  if (p.alive && (p.shieldHp > 0 || (p.buffyAuraDuringGuard && p.gadgetGuardUntil && sNow() < p.gadgetGuardUntil)) && p.buffyAuraRadius > 0 && (isMe || p.team === myTeam)) { // 슈: 보호막이 있는 동안 / 중간: 질주 보호막이 유지되는 동안
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 200);
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y - lift - PLAYER_RADIUS * 0.45, p.buffyAuraRadius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(90, 190, 255, ${0.05 + 0.04 * pulse})`;
    ctx.fill();
    ctx.setLineDash([8, 8]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = `rgba(150, 215, 255, ${0.45 + 0.25 * pulse})`;
    ctx.stroke();
    ctx.restore();
  }

  // 임시 보호막 표시 (버피 - 가젯): 초록/금빛으로 맥동하는 막. 사라지기 직전 0.4초는 깜빡임
  if (p.alive && ((p.buffyShieldUntil && sNow() < p.buffyShieldUntil) || (p.buffyDashGuardUntil && sNow() < p.buffyDashGuardUntil))) { // 꽈리의 돌진 직후 피해 감소(buffyDashGuardUntil)도 같은 막으로 표시
    const left = Math.max(p.buffyShieldUntil || 0, p.buffyDashGuardUntil || 0) - sNow();
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 120);
    const fade = left < 400 ? (0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 50))) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.arc(p.x, p.y - lift - PLAYER_RADIUS * 0.45, PLAYER_RADIUS + 11 + pulse * 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(120, 240, 160, ${0.10 + 0.08 * pulse})`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(255, 226, 122, ${0.55 + 0.35 * pulse})`;
    ctx.shadowColor = 'rgba(120, 240, 160, 0.9)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
  }

  // 가젯 보호막 표시 (중간의 질주 보호막): 푸른 막이 맥동하고, 사라지기 직전 0.4초는 깜빡임
  if (p.alive && p.gadgetGuardUntil && sNow() < p.gadgetGuardUntil) {
    const left = p.gadgetGuardUntil - sNow();
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 140);
    const fade = left < 400 ? (0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 50))) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.arc(p.x, p.y - lift - PLAYER_RADIUS * 0.45, PLAYER_RADIUS + 9 + pulse * 2, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(110, 190, 255, ${0.12 + 0.08 * pulse})`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(150, 215, 255, ${0.6 + 0.3 * pulse})`;
    ctx.shadowColor = 'rgba(90, 170, 255, 0.9)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();
  }

  // 암습 준비(보들보들 민물고기): 은신 후 첫 기본공격에 추가피해가 실려 있는 동안 몸 주변에 붉은 점선 고리가 맴돎
  if (p.alive && p.stealthStrikeReady) {
    const sTime = Date.now() / 1000;
    ctx.save();
    ctx.translate(p.x, p.y - lift - PLAYER_RADIUS * 0.45);
    ctx.rotate(sTime * 2.2);
    ctx.strokeStyle = `rgba(255, 50, 80, ${0.7 + 0.25 * Math.sin(sTime * 8)})`;
    ctx.shadowColor = 'rgba(255, 30, 70, 0.9)';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER_RADIUS + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 가젯 '분노의 파닥'(보들보들 민물고기): 이동속도/재장전이 빨라지는 동안 몸 주변에 붉은 기운이 맥동하고 위로 피어오름. 사라지기 직전 0.5초는 깜빡임
  if (p.alive && p.rageUntil && sNow() < p.rageUntil) {
    const left = p.rageUntil - sNow();
    const tSec = Date.now() / 1000;
    const rcx = p.x;
    const rcy = p.y - lift - PLAYER_RADIUS * 0.45;
    const rageFade = left < 500 ? (0.45 + 0.55 * Math.abs(Math.sin(Date.now() / 60))) : 1;
    const rageR = PLAYER_RADIUS + 24 + 4 * Math.sin(tSec * 9);
    ctx.save();
    ctx.globalAlpha = rageFade;
    const rageGrad = ctx.createRadialGradient(rcx, rcy, PLAYER_RADIUS * 0.6, rcx, rcy, rageR);
    rageGrad.addColorStop(0, 'rgba(255, 60, 40, 0.15)');
    rageGrad.addColorStop(0.55, 'rgba(255, 50, 40, 0.55)');
    rageGrad.addColorStop(1, 'rgba(255, 20, 20, 0)');
    ctx.fillStyle = rageGrad;
    ctx.beginPath();
    ctx.arc(rcx, rcy, rageR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 70, 50, 0.85)'; // 맥동하는 붉은 테두리 고리
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = rageFade * (0.55 + 0.25 * Math.sin(tSec * 9));
    ctx.beginPath();
    ctx.arc(rcx, rcy, PLAYER_RADIUS + 9 + 2 * Math.sin(tSec * 9), 0, Math.PI * 2);
    ctx.stroke();
    for (let k = 0; k < 12; k++) { // 위로 피어오르는 붉은 기운 알갱이
      const ph = (tSec * 1.5 + k / 12) % 1;
      const ang = k * 2.399 + tSec * 0.8;
      const rr = PLAYER_RADIUS * 0.95 + 8 * Math.sin(ang * 1.7);
      ctx.globalAlpha = rageFade * (1 - ph) * 0.95;
      ctx.fillStyle = k % 3 === 0 ? 'rgb(255, 150, 70)' : 'rgb(255, 65, 45)';
      ctx.beginPath();
      ctx.arc(rcx + Math.cos(ang) * rr, rcy + Math.sin(ang) * rr * 0.6 - ph * 42, 4.4 * (1 - ph) + 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  const bodyCy = p.y - lift - PLAYER_RADIUS * 0.45; // 몸통 중심 (보호막/방어막을 캐릭터 정중앙에 맞춤)
  // 무적 상태 표시 (invincible 가젯): 몸 주변에 반짝이는 보호막
  if (p.invincibleUntil && sNow() < p.invincibleUntil) {
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 90);
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, bodyCy, PLAYER_RADIUS + 8, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255, 235, 120, ${0.18 + 0.12 * pulse})`;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(255, 215, 0, ${0.7 + 0.3 * pulse})`;
    ctx.stroke();
    ctx.restore();
  }

  // 반사 방어막 표시 (나이의 가젯): 크고 밝은 거울 같은 방어막. 육각형 무늬 + 빙글빙글 도는 빛 + 남은 시간 표시 호. 끝나기 0.6초 전부터 깜빡임
  if (p.reflectUntil && sNow() < p.reflectUntil) {
    const nowMs = Date.now();
    const left = p.reflectUntil - nowMs;
    const blink = left < 600 ? (Math.floor(nowMs / 70) % 2 === 0 ? 0.4 : 1) : 1;
    const t = nowMs / 1000;
    const R = PLAYER_RADIUS + 20;
    const skinShield = p.skin && SKIN_LOOKS[p.skin] && SKIN_LOOKS[p.skin].drawReflect;
    if (skinShield) {
      // 스킨 전용 방어막 모양 (나이 주방장의 요리 뚜껑 등)
      const totalMs = ((p.gadget && p.gadget.duration) || 2) * 1000;
      ctx.save();
      ctx.globalAlpha = blink;
      skinShield(Object.assign({}, p, { y: bodyCy }), R, blink, t, left, Math.max(0, Math.min(1, left / totalMs)));
      ctx.restore();
    } else {
    ctx.save();
    ctx.globalAlpha = blink;
    // 바깥 후광
    const halo = ctx.createRadialGradient(p.x, bodyCy, R * 0.8, p.x, bodyCy, R * 1.6);
    halo.addColorStop(0, 'rgba(120, 220, 255, 0.45)');
    halo.addColorStop(1, 'rgba(120, 220, 255, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, bodyCy, R * 1.6, 0, Math.PI * 2);
    ctx.fill();
    // 막 본체 (가장자리일수록 진함)
    const body = ctx.createRadialGradient(p.x, bodyCy, R * 0.3, p.x, bodyCy, R);
    body.addColorStop(0, 'rgba(170, 235, 255, 0.10)');
    body.addColorStop(0.75, 'rgba(150, 225, 255, 0.30)');
    body.addColorStop(1, 'rgba(235, 252, 255, 0.60)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(p.x, bodyCy, R, 0, Math.PI * 2);
    ctx.fill();
    // 육각형 무늬 (천천히 회전)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1.5;
    for (let ring = 0; ring < 2; ring++) {
      const rr = R * (ring === 0 ? 1 : 0.62);
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = t * (ring === 0 ? 0.8 : -1.1) + (i * Math.PI) / 3;
        const x = p.x + Math.cos(a) * rr;
        const y = bodyCy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // 테두리
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(240, 253, 255, 1)';
    ctx.shadowColor = 'rgba(90, 210, 255, 1)';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(p.x, bodyCy, R, 0, Math.PI * 2);
    ctx.stroke();
    // 남은 시간 호 (바깥쪽, 시간이 줄수록 짧아짐)
    const total = ((p.gadget && p.gadget.duration) || 2) * 1000;
    const ratio = Math.max(0, Math.min(1, left / total));
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(255, 255, 255, 1)';
    ctx.beginPath();
    ctx.arc(p.x, bodyCy, R + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
    // 빙글빙글 도는 빛줄기
    ctx.shadowBlur = 0;
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    for (let i = 0; i < 3; i++) {
      const a0 = t * 4 + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(p.x, bodyCy, R - 4, a0, a0 + 0.6);
      ctx.stroke();
    }
    ctx.restore();
    }
  }

  // 기절 상태 표시 (변기 돌진 등에 맞았을 때) / 충전 중 표시 (보배의 가젯)
  if (p.chargingUntil && sNow() < p.chargingUntil) {
    ctx.font = `${PLAYER_RADIUS}px sans-serif`;
    ctx.fillText('🔋', p.x, p.y - PLAYER_RADIUS - 34);
  } else if (!p.leaping && !(p.airborneTimeLeft > 0) && !p.grab && p.stunnedUntil && sNow() < p.stunnedUntil) { // 잡기(중간의 궁극기)를 쓰는 중인 중간은 기절이 아니므로 별 표시 안 함
    ctx.font = `${PLAYER_RADIUS}px sans-serif`;
    ctx.fillText('💫', p.x, p.y - PLAYER_RADIUS - 34);
  }

  // 가젯 효과 표시: 이동속도 증가(원효대사) / 공격력 증가(보배)
  {
    const nowMs = Date.now();
    ctx.font = `${Math.round(PLAYER_RADIUS * 0.8)}px sans-serif`;
    if (p.speedBoostUntil && nowMs < p.speedBoostUntil) {
      ctx.fillText('💨', p.x - PLAYER_RADIUS - 6, p.y);
    }
    if (p.damageBoostUntil && nowMs >= p.damageBoostFrom && nowMs < p.damageBoostUntil) {
      ctx.fillText('🔥', p.x, p.y - PLAYER_RADIUS - 34);
    }
    if (p.wallPass) ctx.fillText('👻', p.x + PLAYER_RADIUS * 0.6, p.y - PLAYER_RADIUS - 6); // 벽 통과 중(중간의 유령 질주)
  }

  // HP 바 (숫자 포함)
  drawHpBar(p.x, p.y - PLAYER_RADIUS - 20, 54, 12, p.hp, p.maxHp || 100, p.shieldHp, p.shieldMax); // 숫자는 체력+보호막 합계

  // AI 연습 대결의 상대는 지금 어떤 마음인지(도망/추격/숨기/몰림)를 머리 위 이모지로 보여줌
  if (p.isBot && p.aiMode && p.aiMode !== 'fight') {
    const AI_MODE_EMOJI = { flee: '😰', chase: '😈', hide: '🤫', desperate: '😡' };
    ctx.save();
    ctx.font = `${Math.round(PLAYER_RADIUS * 1.1)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(AI_MODE_EMOJI[p.aiMode] || '', p.x, p.y - PLAYER_RADIUS - 50);
    ctx.restore();
  }

  // 배추의 가젯 효과가 남아 있으면 머리 위에 남은 회복 공격 횟수를 초록색으로 표시
  if (p.healCharges > 0) {
    ctx.save();
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 70, 20, 0.9)';
    ctx.fillStyle = '#9dffae';
    ctx.strokeText(`💚 ${p.healCharges}`, p.x, p.y + PLAYER_RADIUS + 14);
    ctx.fillText(`💚 ${p.healCharges}`, p.x, p.y + PLAYER_RADIUS + 14);
    ctx.restore();
  }

  // AI 연습 대결의 상대는 남은 탄창(총알)을 체력바 아래에 점으로 보여줌 (일반 상대의 탄창은 숨김)
  if (p.isBot) {
    const maxA = p.maxAmmo || 3;
    const gap = 11;
    const startX = p.x - ((maxA - 1) * gap) / 2;
    for (let i = 0; i < maxA; i++) {
      ctx.beginPath();
      ctx.arc(startX + i * gap, p.y - PLAYER_RADIUS - 3, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = i < (p.ammo || 0) ? '#ffd23f' : 'rgba(40, 40, 50, 0.75)';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.stroke();
    }
  }
  ctx.restore(); // uprightAt 해제
}

function drawVortexShape(x, y, r, spin, color, arms) {
  // 소용돌이 모양: 회전하는 나선 팔 여러 개 + 가운데 핵
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin);
  ctx.lineCap = 'round';
  for (let a = 0; a < arms; a++) {
    ctx.save();
    ctx.rotate((Math.PI * 2 * a) / arms);
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.1) {
      const ang = t * Math.PI * 1.5;
      const rr = r * (0.15 + 0.85 * t);
      const px = Math.cos(ang) * rr;
      const py = Math.sin(ang) * rr;
      if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, r * 0.18);
    ctx.stroke();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
  ctx.restore();
}

// ===== 똥파리 가젯 '폭탄 똥' 연출 =====
// 같은 시드(총알/이펙트 id)면 항상 같은 값이 나오는 의사 난수 (상태 저장 없이 입자 위치를 정하기 위함)
function prand(seed, i) {
  const x = Math.sin(seed * 127.1 + i * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

// 날아가는 폭탄 똥: 불꽃 꼬리 + 연기 + 불씨 + 빙글빙글 도는 3단 똥(얼굴, 반짝이는 도화선). 터질 때가 가까워질수록 더 빠르게 깜빡임
function drawPoopBombBullet(b) {
  const now = performance.now() / 1000;
  const r = b.radius;
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  const cs = Math.cos(ang), sn = Math.sin(ang);
  const lifeMax = b.maxLife || 1.1;
  const urgency = 1 - Math.max(0, Math.min(1, b.life / lifeMax)); // 0(발사 직후) -> 1(터지기 직전)
  const pulse = 0.5 + 0.5 * Math.sin(now * (10 + urgency * 32) + b.id);

  ctx.save();

  // 바닥 그림자
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + r * 1.25, r * 0.95, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  // 연기 (뒤쪽으로 퍼지며 사라짐)
  for (let i = 0; i < 5; i++) {
    const t = (now * 1.8 + prand(b.id, i)) % 1;
    const back = t * r * 6;
    const side = (prand(b.id, i + 10) - 0.5) * r * 1.2 * t;
    ctx.fillStyle = `rgba(70, 45, 25, ${0.28 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(b.x - cs * back - sn * side, b.y - sn * back + cs * side, r * (0.35 + 0.55 * t), 0, Math.PI * 2);
    ctx.fill();
  }

  // 불꽃 꼬리 (바깥 주황 + 안쪽 노랑)
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(ang);
  const tl = r * 6.5;
  const tg = ctx.createLinearGradient(-tl, 0, 0, 0);
  tg.addColorStop(0, 'rgba(120, 60, 20, 0)');
  tg.addColorStop(0.6, 'rgba(255, 120, 30, 0.35)');
  tg.addColorStop(1, 'rgba(255, 170, 50, 0.7)');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-tl, 0);
  ctx.quadraticCurveTo(-tl * 0.4, -r * 1.05, 0, -r * 0.95);
  ctx.lineTo(0, r * 0.95);
  ctx.quadraticCurveTo(-tl * 0.4, r * 1.05, -tl, 0);
  ctx.fill();
  const tl2 = tl * 0.55;
  const tg2 = ctx.createLinearGradient(-tl2, 0, 0, 0);
  tg2.addColorStop(0, 'rgba(255, 230, 120, 0)');
  tg2.addColorStop(1, 'rgba(255, 245, 190, 0.75)');
  ctx.fillStyle = tg2;
  ctx.beginPath();
  ctx.moveTo(-tl2, 0);
  ctx.lineTo(0, -r * 0.5);
  ctx.lineTo(0, r * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // 흩날리는 불씨
  for (let i = 0; i < 8; i++) {
    const t = (now * 2.4 + prand(b.id, i + 30)) % 1;
    const back = t * r * 7.5;
    const side = (prand(b.id, i + 50) - 0.5) * r * 2.2 * (0.3 + t);
    ctx.fillStyle = `rgba(255, ${Math.round(210 - 110 * t)}, 60, ${1 - t})`;
    ctx.beginPath();
    ctx.arc(b.x - cs * back - sn * side, b.y - sn * back + cs * side, Math.max(0.6, r * 0.2 * (1 - t)), 0, Math.PI * 2);
    ctx.fill();
  }

  // 주변을 물들이는 붉은 오라 (터지기 직전일수록 강해짐)
  const aura = ctx.createRadialGradient(b.x, b.y, r * 0.5, b.x, b.y, r * 2.4);
  aura.addColorStop(0, `rgba(255, 120, 40, ${0.28 + 0.3 * pulse + 0.2 * urgency})`);
  aura.addColorStop(1, 'rgba(255, 80, 20, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(b.x, b.y, r * 2.4, 0, Math.PI * 2);
  ctx.fill();

  // 본체: 빙글빙글 돌면서 날아가는 3단 똥
  ctx.translate(b.x, b.y);
  ctx.rotate(now * 7 + b.id);
  const tiers = [
    { y: r * 0.45, rx: r * 1.05, ry: r * 0.62 },
    { y: -r * 0.08, rx: r * 0.8, ry: r * 0.5 },
    { y: -r * 0.58, rx: r * 0.52, ry: r * 0.38 },
  ];
  ctx.lineWidth = Math.max(1.2, r * 0.1);
  ctx.strokeStyle = '#2f1a0a';
  for (const tr of tiers) {
    const g = ctx.createLinearGradient(0, tr.y - tr.ry, 0, tr.y + tr.ry);
    g.addColorStop(0, '#b27a42');
    g.addColorStop(0.55, '#7a4a22');
    g.addColorStop(1, '#4a2a12');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, tr.y, tr.rx, tr.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 235, 200, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-tr.rx * 0.35, tr.y - tr.ry * 0.38, tr.rx * 0.28, tr.ry * 0.2, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 꼭대기 꼬불한 끝
  ctx.fillStyle = '#7a4a22';
  ctx.beginPath();
  ctx.moveTo(-r * 0.2, -r * 0.8);
  ctx.quadraticCurveTo(r * 0.05, -r * 1.35, r * 0.25, -r * 1.2);
  ctx.quadraticCurveTo(r * 0.12, -r * 1.0, r * 0.2, -r * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 얼굴: 화난 눈 + 이를 드러낸 입
  for (const sx of [-1, 1]) {
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(sx * r * 0.32, r * 0.3, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(sx * r * 0.35, r * 0.33, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2f1a0a';
    ctx.lineWidth = Math.max(1.2, r * 0.12);
    ctx.beginPath();
    ctx.moveTo(sx * r * 0.58, r * 0.02);
    ctx.lineTo(sx * r * 0.12, r * 0.2);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a0f06';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.72, r * 0.3, r * 0.15, 0, 0, Math.PI * 2);
  ctx.fill();

  // 도화선 + 타들어가는 불꽃
  ctx.strokeStyle = '#d9c9a0';
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(r * 0.2, -r * 1.15);
  ctx.quadraticCurveTo(r * 0.55, -r * 1.55, r * 0.35, -r * 1.85);
  ctx.stroke();
  const sparkR = r * (0.38 + 0.3 * pulse);
  const sg = ctx.createRadialGradient(r * 0.35, -r * 1.85, 0, r * 0.35, -r * 1.85, sparkR * 1.6);
  sg.addColorStop(0, 'rgba(255, 255, 230, 1)');
  sg.addColorStop(0.35, 'rgba(255, 220, 90, 0.95)');
  sg.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(r * 0.35, -r * 1.85, sparkR * 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 160, 0.9)';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 4; i++) {
    const a = now * 12 + i * (Math.PI / 2) + prand(b.id, i) * 3;
    ctx.beginPath();
    ctx.moveTo(r * 0.35 + Math.cos(a) * sparkR * 0.8, -r * 1.85 + Math.sin(a) * sparkR * 0.8);
    ctx.lineTo(r * 0.35 + Math.cos(a) * sparkR * 1.7, -r * 1.85 + Math.sin(a) * sparkR * 1.7);
    ctx.stroke();
  }

  ctx.restore();
}

// 폭탄 똥 폭발: 섬광 -> 불덩이 -> 충격파(실제 피해 범위까지 퍼짐) -> 사방으로 튀는 똥 덩어리/조각 -> 연기와 바닥 얼룩
function drawPoopBombExplosion(e) {
  const maxLife = e.maxLife || 0.75;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife)); // 0 -> 1
  const ease = 1 - Math.pow(1 - t, 3);
  const R = e.radius;
  const seed = e.id || 1;

  ctx.save();

  // 바닥에 남는 얼룩
  const stainA = 0.34 * Math.min(1, t * 8) * (1 - t * t);
  if (stainA > 0.01) {
    ctx.fillStyle = `rgba(70, 40, 18, ${stainA})`;
    for (let i = 0; i < 10; i++) {
      const a = prand(seed, i + 200) * Math.PI * 2;
      const d = R * 0.5 * prand(seed, i + 220);
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R * (0.1 + 0.14 * prand(seed, i + 240)), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 충격파가 닿는 범위 (피해 범위를 직관적으로 보여줌)
  ctx.fillStyle = `rgba(160, 100, 40, ${0.16 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.fill();

  // 불덩이
  const fa = Math.pow(1 - t, 1.4);
  const fr = Math.max(1, R * (0.25 + 0.6 * ease));
  const fg = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, fr);
  fg.addColorStop(0, `rgba(255, 252, 215, ${fa})`);
  fg.addColorStop(0.35, `rgba(255, 195, 70, ${fa * 0.9})`);
  fg.addColorStop(0.7, `rgba(190, 100, 30, ${fa * 0.7})`);
  fg.addColorStop(1, 'rgba(90, 50, 20, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(e.x, e.y, fr, 0, Math.PI * 2);
  ctx.fill();

  // 초반 섬광
  if (t < 0.22) {
    const fl = 1 - t / 0.22;
    ctx.fillStyle = `rgba(255, 255, 235, ${0.85 * fl})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, R * (0.35 + 0.5 * t * 4), 0, Math.PI * 2);
    ctx.fill();
  }

  // 충격파 고리
  ctx.lineWidth = 2 + 10 * (1 - t);
  ctx.strokeStyle = `rgba(235, 150, 55, ${1 - t})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `rgba(255, 235, 170, ${0.8 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease * 0.92, 0, Math.PI * 2);
  ctx.stroke();

  // 사방으로 튀는 똥 덩어리
  const colors = ['#7a4a22', '#5b3417', '#9a6430', '#43260f'];
  for (let i = 0; i < 18; i++) {
    const a = prand(seed, i) * Math.PI * 2;
    const sp = 0.5 + 0.6 * prand(seed, i + 40);
    const d = R * sp * ease * 1.05;
    const rise = Math.sin(t * Math.PI) * R * 0.14 * prand(seed, i + 60);
    const sz = Math.max(0.5, R * 0.07 * (0.6 + prand(seed, i + 80)) * (1 - t * 0.6));
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - rise, sz, 0, Math.PI * 2);
    ctx.fill();
  }

  // 빙글빙글 날아가는 💩 조각
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 6; i++) {
    const a = prand(seed, i + 120) * Math.PI * 2;
    const d = R * (0.55 + 0.5 * prand(seed, i + 140)) * ease;
    const rise = Math.sin(t * Math.PI) * R * 0.18;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * t * 1.2);
    ctx.translate(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - rise);
    ctx.rotate(t * (4 + 6 * prand(seed, i + 160)) * (i % 2 ? 1 : -1));
    ctx.font = `${Math.max(8, R * 0.2 * (1 - t * 0.4))}px sans-serif`;
    ctx.fillText('💩', 0, 0);
    ctx.restore();
  }

  // 후반 연기
  const sm = Math.max(0, (t - 0.25) / 0.75);
  if (sm > 0) {
    for (let i = 0; i < 7; i++) {
      const a = prand(seed, i + 300) * Math.PI * 2;
      const d = R * 0.55 * prand(seed, i + 320);
      ctx.fillStyle = `rgba(75, 50, 30, ${0.26 * (1 - sm)})`;
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - sm * R * 0.15, R * (0.16 + 0.22 * sm), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 중앙 💥 (터지는 순간에만 크게)
  if (t < 0.5) {
    ctx.globalAlpha = 1 - t * 2;
    ctx.font = `${R * (0.45 + 0.3 * t)}px sans-serif`;
    ctx.fillText('💥', e.x, e.y);
  }

  ctx.restore();
}

// 발사 순간: 손(입) 앞에서 퍽 하고 터지는 갈색 연기
function drawPoopLaunch(e) {
  const maxLife = e.maxLife || 0.3;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - t, 2);
  ctx.save();
  for (let i = 0; i < 7; i++) {
    const a = e.angle + (prand(e.id || 1, i) - 0.5) * 1.5;
    const d = 8 + 42 * ease * (0.5 + prand(e.id || 1, i + 10));
    ctx.fillStyle = `rgba(140, 90, 40, ${0.5 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 4 + 8 * t, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 3 * (1 - t) + 0.5;
  ctx.strokeStyle = `rgba(255, 190, 90, ${0.8 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, 10 + 26 * ease, e.angle - 1.1, e.angle + 1.1);
  ctx.stroke();
  ctx.restore();
}

// ===== 나이: 실내화(포물선 투척) / 실내화 폭발 / 슛 착지 연출 =====
function drawSparkle(x, y, s, color) {
  // 4갈래 반짝이 별
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i;
    const rr = i % 2 === 0 ? s : s * 0.3;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

// 날아가는 실내화: 착지 지점 표시(점점 차오르는 폭발 범위) + 지면 그림자 + 포물선 잔상 + 빙글빙글 도는 실내화
function drawSlipperBullet(b) {
  const now = performance.now() / 1000;
  const t = Math.max(0, Math.min(1, 1 - b.life / (b.maxLife || 1)));
  const arcH = b.arcHeight || 100;
  const arc = (tt) => arcH * 4 * tt * (1 - tt);
  const h = arc(t);
  const r = b.radius;
  const R = b.explodeRadius || 100;
  const sx = b.startX, sy = b.startY, tx = b.targetX, ty = b.targetY;
  const hasTarget = typeof tx === 'number' && typeof ty === 'number'; // 적에게는 서버가 착지 지점을 보내지 않음 -> 착지 경고 원 없음
  // 지나온 위치는 (시작점 ~ 현재 위치) 사이의 직선 위에 있으므로 착지 지점을 몰라도 잔상을 그릴 수 있다
  const gx = (tt) => sx + (b.x - sx) * (t > 0.001 ? tt / t : 0);
  const gy = (tt) => sy + (b.y - sy) * (t > 0.001 ? tt / t : 0);

  ctx.save();

  if (hasTarget) {
    // 착지 지점 경고: 폭발 범위가 점점 차오름 (배추의 순간이동은 초록색 착지 표시)
    const cab = b.visual === 'cabbage';
    ctx.beginPath();
    ctx.arc(tx, ty, R, 0, Math.PI * 2);
    ctx.fillStyle = cab ? `rgba(90, 210, 90, ${0.05 + 0.1 * t})` : `rgba(255, 90, 130, ${0.05 + 0.1 * t})`;
    ctx.fill();
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = cab ? `rgba(120, 230, 110, ${0.35 + 0.45 * t})` : `rgba(255, 110, 145, ${0.35 + 0.45 * t})`;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(tx, ty, R * t, 0, Math.PI * 2);
    ctx.fillStyle = cab ? `rgba(130, 235, 120, ${0.1 + 0.12 * t})` : `rgba(255, 120, 150, ${0.1 + 0.12 * t})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(255, 245, 250, ${0.4 + 0.5 * t})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx - 9, ty); ctx.lineTo(tx + 9, ty);
    ctx.moveTo(tx, ty - 9); ctx.lineTo(tx, ty + 9);
    ctx.stroke();

  }

  // 지면 그림자 (높이 올라갈수록 작고 옅어짐)
  const shrink = 1 - Math.min(1, h / (arcH * 1.5));
  ctx.fillStyle = `rgba(0, 0, 0, ${0.12 + 0.2 * shrink})`;
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + r * 0.6, r * 1.9 * (0.5 + 0.5 * shrink), r * 0.7 * (0.5 + 0.5 * shrink), 0, 0, Math.PI * 2);
  ctx.fill();

  // 포물선 잔상 (지나온 궤적이 바람결처럼 옅게 이어짐)
  ctx.lineCap = 'round';
  for (let k = 1; k <= 6; k++) {
    const t0 = Math.max(0, t - 0.035 * k);
    const t1 = Math.max(0, t - 0.035 * (k - 1));
    ctx.strokeStyle = `rgba(255, 190, 215, ${0.5 * (1 - k / 7)})`;
    ctx.lineWidth = Math.max(1, r * 0.9 * (1 - k / 8));
    ctx.beginPath();
    ctx.moveTo(gx(t0), gy(t0) - arc(t0));
    ctx.lineTo(gx(t1), gy(t1) - arc(t1));
    ctx.stroke();
  }

  // 본체: 빙글빙글 도는 실내화 (아래로 떨어질수록 약간 커 보임)
  const L = r * 3.3;
  const W = r * 1.7;
  ctx.translate(b.x, b.y - h);
  ctx.scale(1 + 0.12 * (h / arcH), 1 + 0.12 * (h / arcH));
  ctx.rotate(now * 11 + b.id);
  ctx.lineJoin = 'round';
  if (b.visual === 'egg' || b.visual === 'poisonVial') { // 엑헤: 포물선으로 던지는 계란 / 독 마법사 스킨의 독병 (직선 발사체와 같은 그림을 재사용)
    if (b.visual === 'poisonVial') ctx.rotate(-(now * 11 + b.id)); // 독병은 자체 회전 연출이 있어서 위에서 건 회전은 취소
    drawBulletShape({ ...b, lob: false, x: 0, y: 0, vx: 0, vy: 0 });
    ctx.restore();
    return;
  }
  if (b.visual === 'tray') { drawTrayBody(r, now, t); ctx.restore(); return; } // 나이 주방장: 실내화 대신 은쟁반
  if (b.visual === 'gravitySphere') { drawGravitySphere(r, now); ctx.restore(); return; } // 근수니: 중력 덩어리
  if (b.visual === 'cabbage') { drawCabbageBody(r, now); ctx.restore(); return; } // 배추: 순간이동 배추
  if (b.visual === 'fireball') { drawFireball(r, now); ctx.restore(); return; } // 차차 '문': 불덩이
  // 밑창
  ctx.fillStyle = '#f6f2e9';
  ctx.strokeStyle = '#3b2f3a';
  ctx.lineWidth = Math.max(1.3, r * 0.14);
  ctx.beginPath();
  ctx.ellipse(0, 0, L / 2, W / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // 앞코(분홍 덮개)
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, L / 2 - 1, W / 2 - 1, 0, 0, Math.PI * 2);
  ctx.clip();
  const cg = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
  cg.addColorStop(0, '#ff8fb3');
  cg.addColorStop(1, '#e8457c');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(L * 0.02, -W);
  ctx.quadraticCurveTo(L * 0.2, 0, L * 0.02, W);
  ctx.lineTo(L, W);
  ctx.lineTo(L, -W);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#a8244f';
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath();
  ctx.moveTo(L * 0.02, -W * 0.5);
  ctx.quadraticCurveTo(L * 0.2, 0, L * 0.02, W * 0.5);
  ctx.stroke();
  // 하이라이트 + 뒤꿈치 고무 테두리
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(L * 0.26, -W * 0.18, L * 0.1, W * 0.1, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120, 100, 115, 0.55)';
  ctx.lineWidth = Math.max(1, r * 0.1);
  ctx.beginPath();
  ctx.ellipse(-L * 0.12, 0, L * 0.3, W * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  // 곧 터질 것 같은 깜빡이는 불빛
  const blink = 0.5 + 0.5 * Math.sin(now * (14 + 26 * t));
  ctx.fillStyle = `rgba(255, 70, 50, ${0.45 + 0.5 * blink})`;
  ctx.beginPath();
  ctx.arc(-L * 0.36, 0, r * (0.18 + 0.12 * blink), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 실내화 폭발: 섬광 -> 만화 같은 별 모양 폭발 -> 충격파(실제 피해 범위까지) -> 반짝이/실내화 조각 -> 먼지, 가운데에 '펑!'
function drawSlipperExplosion(e) {
  const maxLife = e.maxLife || 0.7;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - t, 3);
  const R = e.radius;
  const seed = e.id || 1;

  ctx.save();

  // 바닥 그을음
  const sootA = 0.28 * Math.min(1, t * 8) * (1 - t * t);
  if (sootA > 0.01) {
    ctx.fillStyle = `rgba(45, 35, 45, ${sootA})`;
    for (let i = 0; i < 8; i++) {
      const a = prand(seed, i + 200) * Math.PI * 2;
      const d = R * 0.45 * prand(seed, i + 220);
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, R * (0.12 + 0.14 * prand(seed, i + 240)), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 충격파가 닿는 범위
  ctx.fillStyle = `rgba(255, 120, 160, ${0.16 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.fill();

  // 별 모양 폭발 (만화식)
  const sr = Math.max(2, R * (0.3 + 0.62 * ease));
  const spikes = 12;
  const sa = Math.pow(1 - t, 1.2);
  const rot = prand(seed, 7) * Math.PI + t * 0.5;
  const sg = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, sr);
  sg.addColorStop(0, `rgba(255, 255, 240, ${sa})`);
  sg.addColorStop(0.45, `rgba(255, 226, 90, ${sa * 0.95})`);
  sg.addColorStop(1, `rgba(255, 90, 140, ${sa * 0.85})`);
  ctx.fillStyle = sg;
  ctx.strokeStyle = `rgba(255, 255, 255, ${sa})`;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = rot + (Math.PI / spikes) * i;
    const rr = i % 2 === 0 ? sr : sr * (0.58 + 0.1 * prand(seed, i + 400));
    const px = e.x + Math.cos(a) * rr;
    const py = e.y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 초반 섬광
  if (t < 0.2) {
    const fl = 1 - t / 0.2;
    ctx.fillStyle = `rgba(255, 255, 245, ${0.9 * fl})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, R * (0.3 + 0.5 * t * 4), 0, Math.PI * 2);
    ctx.fill();
  }

  // 충격파 고리
  ctx.lineWidth = 2 + 9 * (1 - t);
  ctx.strokeStyle = `rgba(255, 105, 150, ${1 - t})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `rgba(255, 245, 190, ${0.85 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease * 0.92, 0, Math.PI * 2);
  ctx.stroke();

  // 사방으로 튀는 반짝이
  const sparkColors = ['#fff6a8', '#ff9fc0', '#ffffff', '#ffd23f'];
  for (let i = 0; i < 12; i++) {
    const a = prand(seed, i) * Math.PI * 2;
    const d = R * (0.5 + 0.6 * prand(seed, i + 40)) * ease * 1.05;
    const rise = Math.sin(t * Math.PI) * R * 0.14 * prand(seed, i + 60);
    drawSparkle(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - rise, Math.max(1.5, R * 0.09 * (1 - t * 0.6)), sparkColors[i % sparkColors.length]);
  }

  // 빙글빙글 날아가는 실내화 조각
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 5; i++) {
    const a = prand(seed, i + 120) * Math.PI * 2;
    const d = R * (0.55 + 0.5 * prand(seed, i + 140)) * ease;
    const rise = Math.sin(t * Math.PI) * R * 0.2;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - t * t * 1.2);
    ctx.translate(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - rise);
    ctx.rotate(t * (5 + 6 * prand(seed, i + 160)) * (i % 2 ? 1 : -1));
    ctx.font = `${Math.max(8, R * 0.2 * (1 - t * 0.4))}px sans-serif`;
    ctx.fillText('🩴', 0, 0);
    ctx.restore();
  }

  // 후반 먼지
  const sm = Math.max(0, (t - 0.25) / 0.75);
  if (sm > 0) {
    for (let i = 0; i < 7; i++) {
      const a = prand(seed, i + 300) * Math.PI * 2;
      const d = R * 0.55 * prand(seed, i + 320);
      ctx.fillStyle = `rgba(210, 200, 215, ${0.3 * (1 - sm)})`;
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - sm * R * 0.15, R * (0.15 + 0.22 * sm), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 중앙 '펑!' 글자
  if (t < 0.6) {
    const pop = 1 + 0.45 * (1 - t / 0.6);
    ctx.save();
    ctx.globalAlpha = 1 - Math.pow(t / 0.6, 2);
    ctx.translate(e.x, e.y);
    ctx.rotate(-0.12);
    ctx.font = `bold ${Math.round(R * 0.42 * pop)}px Jua, sans-serif`;
    ctx.lineWidth = Math.max(3, R * 0.08);
    ctx.strokeStyle = '#fff';
    ctx.strokeText('펑!', 0, 0);
    ctx.fillStyle = '#e8457c';
    ctx.fillText('펑!', 0, 0);
    ctx.restore();
  }

  ctx.restore();
}

// 나이의 궁극기 '슛' 착지: 노란 충격파 + 별이 빙글빙글 도는 기절 표시 + '슛!' 글자
// 근수니의 중력 덩어리: 검은 핵을 보랏빛 고리와 빨려드는 입자가 감싼 거대한 구체 (원점 기준으로 그림 - 호출하는 쪽이 이미 위치/회전을 맞춰 둠)
// 배추의 순간이동 배추: 겹겹이 싸인 둥근 배추 (바깥 초록 잎 + 흰 줄기 + 속의 연노랑 속잎). 원점 기준으로 그림 - 호출하는 쪽이 이미 위치/회전을 맞춰 둠
function drawCabbageBody(r, now) {
  ctx.rotate(-now * 11); // 호출하는 쪽의 빙글빙글 회전을 상쇄하고 배추 자체 회전으로 천천히 돌림
  ctx.rotate(now * 4);
  const R = r * 1.5;
  // 번쩍이는 초록 후광 (곧 순간이동한다는 표시)
  const glow = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.9);
  glow.addColorStop(0, 'rgba(120, 255, 130, 0.45)');
  glow.addColorStop(1, 'rgba(120, 255, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, R * 1.9, 0, Math.PI * 2); ctx.fill();
  // 바깥 잎 6장
  ctx.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = i % 2 ? '#4fae3e' : '#62c24b';
    ctx.strokeStyle = '#255c1d';
    ctx.lineWidth = Math.max(1, r * 0.1);
    ctx.beginPath();
    ctx.ellipse(R * 0.55, 0, R * 0.62, R * 0.42, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(235, 255, 215, 0.8)'; // 잎맥
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath(); ctx.moveTo(R * 0.1, 0); ctx.lineTo(R * 1.0, 0); ctx.stroke();
    ctx.restore();
  }
  // 속잎 (연노랑 + 흰 줄기)
  const cg = ctx.createRadialGradient(-R * 0.1, -R * 0.1, 1, 0, 0, R * 0.62);
  cg.addColorStop(0, '#f6ffd2');
  cg.addColorStop(1, '#bfe87a');
  ctx.fillStyle = cg;
  ctx.strokeStyle = '#4c8a2a';
  ctx.lineWidth = Math.max(1, r * 0.1);
  ctx.beginPath(); ctx.arc(0, 0, R * 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 170, 60, 0.8)';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.32, 0.4, Math.PI * 1.5);
  ctx.stroke();
}

// 배추의 기본공격 '배추 회오리': 자신을 중심으로 배춧잎이 빙글 돌며 원을 그리고 퍼지는 연출. heal 이면(가젯 효과가 적용된 공격) 더 밝은 초록 + 흰 빛
function drawCabbageRingEffect(e) {
  const maxLife = e.maxLife || 0.5;
  const p = Math.max(0, Math.min(1, 1 - e.life / maxLife)); // 0 -> 1
  const ease = 1 - (1 - p) * (1 - p);
  const R = e.radius * (0.35 + 0.65 * ease);
  const alpha = 1 - p * p;
  const heal = !!e.heal;
  ctx.save();
  ctx.translate(e.x, e.y);
  // 원 안쪽 채우기 + 테두리
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
  g.addColorStop(0, heal ? 'rgba(200, 255, 200, 0.05)' : 'rgba(150, 230, 110, 0.04)');
  g.addColorStop(1, heal ? 'rgba(120, 255, 150, 0.45)' : 'rgba(110, 200, 80, 0.38)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 4 * (1 - p) + 1.5;
  ctx.strokeStyle = heal ? 'rgba(235, 255, 235, 0.95)' : 'rgba(220, 255, 190, 0.9)';
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
  // 빙글 도는 배춧잎 8장 (원 둘레를 따라 돎)
  const spin = ease * Math.PI * 2.2;
  for (let i = 0; i < 8; i++) {
    const a = spin + (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = heal ? (i % 2 ? '#8af09a' : '#b6ffc0') : (i % 2 ? '#5db84a' : '#7fd35f');
    ctx.strokeStyle = '#255c1d';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.radius * 0.1, e.radius * 0.2, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  // 회복 공격이면 + 표시 몇 개가 위로 떠오름
  if (heal) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.font = `bold ${Math.round(e.radius * 0.2)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.7;
      ctx.fillText('+', Math.cos(a) * R * 0.5, Math.sin(a) * R * 0.5 - p * 18);
    }
  }
  ctx.restore();
}

// 배추의 가젯 사용 연출: 몸에서 초록 빛 고리가 퍼짐
// ===== 중간의 궁극기 '잡아 찢기' 연출 =====
// 보라색 에너지 손(갈퀴)을 그린다. grip: 0 = 활짝 편 손, 1 = 꽉 쥔 손
function drawGrabHand(x, y, ang, s, grip, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.translate(x, y);
  ctx.rotate(ang);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 26 * s);
  glow.addColorStop(0, 'rgba(200,150,255,0.55)');
  glow.addColorStop(1, 'rgba(155,93,229,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 26 * s, 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const spread = (1 - grip) * 0.8;
  for (let k = -2; k <= 1; k++) { // 손가락 4개: 편 손은 부채처럼 벌어지고, 쥔 손은 안쪽으로 구부러짐
    const base = (k + 0.5) * (0.28 + spread * 0.5);
    const len1 = 11 * s, len2 = 9 * s;
    const bend = grip * 1.15;
    const x1 = 7 * s + Math.cos(base) * len1, y1 = Math.sin(base) * len1 + (k + 0.5) * 1.5 * s;
    const a2 = base + (k < -0.5 ? 1 : -1) * 0 + (base >= 0 ? -bend : bend) * 0.6;
    const x2 = x1 + Math.cos(a2) * len2, y2 = y1 + Math.sin(a2) * len2;
    ctx.strokeStyle = '#2a0f4d'; ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(6 * s, (k + 0.5) * 3.2 * s); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.strokeStyle = '#a66bff'; ctx.lineWidth = 4.5 * s;
    ctx.beginPath(); ctx.moveTo(6 * s, (k + 0.5) * 3.2 * s); ctx.lineTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = '#f3e5ff'; // 갈고리 같은 손톱
    ctx.beginPath(); ctx.arc(x2, y2, 2.4 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#2a0f4d'; ctx.lineWidth = 7 * s; // 엄지
  ctx.beginPath(); ctx.moveTo(2 * s, 8 * s); ctx.lineTo(10 * s, (12 - grip * 3) * s); ctx.stroke();
  ctx.strokeStyle = '#a66bff'; ctx.lineWidth = 4.5 * s;
  ctx.beginPath(); ctx.moveTo(2 * s, 8 * s); ctx.lineTo(10 * s, (12 - grip * 3) * s); ctx.stroke();
  ctx.fillStyle = '#7b3fc4'; // 손바닥
  ctx.strokeStyle = '#f3e5ff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, 10 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// 어깨(x0,y0)에서 손(x1,y1)까지 이어지는 에너지 팔: 굵은 보라 선 + 밝은 심 + 마디마다 관절
function drawGrabArm(x0, y0, x1, y1, width, wobble, alpha) {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const seg = Math.max(2, Math.round(len / 18));
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg;
    const w = Math.sin(u * Math.PI) * wobble * Math.sin(u * 13 + performance.now() / 60);
    pts.push([x0 + dx * u + nx * w, y0 + dy * u + ny * w]);
  }
  ctx.save();
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
  ctx.strokeStyle = 'rgba(155,93,229,0.35)'; ctx.lineWidth = width * 2.2; path(); ctx.stroke();
  ctx.strokeStyle = '#2a0f4d'; ctx.lineWidth = width * 1.25; path(); ctx.stroke();
  ctx.strokeStyle = '#8e4ff0'; ctx.lineWidth = width; path(); ctx.stroke();
  ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = Math.max(1.5, width * 0.28); path(); ctx.stroke();
  ctx.fillStyle = '#c9a0ff';
  for (let i = 1; i < pts.length - 1; i += 2) { ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], width * 0.55, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawGrabArms(p, pc, tv) {
  const g = p.grab;
  const a = g.angle;
  const ca = Math.cos(a), sa = Math.sin(a);
  const now = performance.now();
  ctx.save();
  ctx.translate(0, -(PLAYER_RADIUS * 0.45) / TILT); // 몸통 높이에서
  if (g.phase === 'reach') {
    const dist = Math.hypot(g.tipX - pc.x, g.tipY - pc.y);
    const tx = pc.x + ca * dist, ty = pc.y + sa * dist; // 중간 위치 기준으로 항상 곧게 뻗음
    drawGrabArm(pc.x, pc.y, tx, ty, 6, 3, 0.95);
    drawGrabHand(tx, ty, a, 1.15, 0, 1);
    ctx.restore();
    return;
  }
  if (!tv) { ctx.restore(); return; }
  if (g.phase === 'pull') {
    // 끌려오는 적: 뒤로 늘어나는 잔상 + 중간에게서 팔이 뻗어 적을 움켜쥠
    ctx.lineCap = 'round';
    for (let i = 1; i <= 4; i++) {
      ctx.strokeStyle = `rgba(190,140,255,${0.28 - i * 0.05})`;
      ctx.lineWidth = 16 - i * 2;
      ctx.beginPath(); ctx.moveTo(tv.x + ca * i * 22, tv.y + sa * i * 22); ctx.lineTo(tv.x + ca * (i * 22 + 18), tv.y + sa * (i * 22 + 18)); ctx.stroke();
    }
    drawGrabArm(pc.x, pc.y, tv.x, tv.y, 6, 2, 0.95);
    drawGrabHand(tv.x, tv.y, a + Math.PI, 1.25, 1, 1);
    ctx.restore();
    return;
  }
  // ===== 찢기 =====
  const u = Math.max(0, Math.min(1, g.tearT / (g.tearDuration || 0.9)));
  const nx = -sa, ny = ca; // 찢는 방향(좌우)
  const windup = Math.min(1, u / 0.55);
  const rip = u > 0.55 ? Math.pow((u - 0.55) / 0.45, 2) : 0;
  const shake = (1 - rip) * windup * 2.6;
  const jx = Math.sin(now / 17) * shake, jy = Math.cos(now / 13) * shake;
  const cx = tv.x + jx, cy = tv.y + jy;
  const off = 20 + 8 * windup + 62 * rip; // 손과 적 사이의 간격: 처음엔 붙잡고, 마지막에 확 벌어짐
  const lx = cx + nx * off, ly = cy + ny * off;
  const rx = cx - nx * off, ry = cy - ny * off;
  // 기운이 모이는 빛 (찢기 직전까지 점점 강해짐)
  const glowR = 30 + 34 * windup;
  const gl = ctx.createRadialGradient(cx, cy, 3, cx, cy, glowR);
  gl.addColorStop(0, `rgba(255,255,255,${0.15 + 0.45 * windup * (1 - rip)})`);
  gl.addColorStop(0.5, `rgba(190,130,255,${0.35 * windup})`);
  gl.addColorStop(1, 'rgba(155,93,229,0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(cx, cy, glowR, 0, Math.PI * 2); ctx.fill();
  // 안쪽으로 빨려 드는 불꽃
  if (u < 0.55) {
    ctx.fillStyle = 'rgba(240,225,255,0.9)';
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + now / 400;
      const rr = (1 - ((now / 500 + i * 0.37) % 1)) * 58;
      ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 2.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 찢어지는 균열: 찢기 중반부터 조준 방향 축을 따라 갈라지며 벌어짐
  if (u > 0.3) {
    const k = Math.min(1, (u - 0.3) / 0.7);
    const half = 12 + 52 * k;
    const wid = 2 + 9 * rip;
    const jag = (t) => Math.sin(t * 17.3 + 1.7) * 5 + Math.sin(t * 7.1) * 3;
    const crack = () => {
      ctx.beginPath();
      for (let i = 0; i <= 12; i++) {
        const t = (i / 12) * 2 - 1;
        const px = cx + ca * half * t + nx * jag(t) * (0.5 + rip), py = cy + sa * half * t + ny * jag(t) * (0.5 + rip);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
    };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(120,40,200,0.85)'; ctx.lineWidth = wid + 7; crack(); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.5, wid); crack(); ctx.stroke();
  }
  // 어깨에서 두 손까지 이어진 팔 + 두 손 (쥔 손으로 양옆에서 붙잡음)
  drawGrabArm(pc.x + nx * 7, pc.y + ny * 7, lx, ly, 5.5, 1.5 + rip * 3, 0.95);
  drawGrabArm(pc.x - nx * 7, pc.y - ny * 7, rx, ry, 5.5, 1.5 + rip * 3, 0.95);
  drawGrabHand(lx, ly, Math.atan2(-ny, -nx), 1.2, 1 - rip * 0.4, 1);
  drawGrabHand(rx, ry, Math.atan2(ny, nx), 1.2, 1 - rip * 0.4, 1);
  ctx.restore();
}

// 찢는 순간의 폭발: 눈부신 섬광 + 퍼지는 충격파 + 조준 축을 가르는 베기 + 양옆으로 갈라져 날아가는 조각들 + 불꽃
function drawTearBurstEffect(e) {
  const t = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.9)));
  const ca = Math.cos(e.angle), sa = Math.sin(e.angle);
  const nx = -sa, ny = ca;
  const ease = 1 - Math.pow(1 - t, 3);
  ctx.save();
  ctx.translate(e.x, e.y - (PLAYER_RADIUS * 0.45) / TILT);
  // 섬광
  if (t < 0.25) {
    const fa = 1 - t / 0.25;
    const fg = ctx.createRadialGradient(0, 0, 2, 0, 0, 110);
    fg.addColorStop(0, `rgba(255,255,255,${0.95 * fa})`);
    fg.addColorStop(0.35, `rgba(215,170,255,${0.7 * fa})`);
    fg.addColorStop(1, 'rgba(155,93,229,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, 110, 0, Math.PI * 2); ctx.fill();
  }
  // 충격파 두 겹
  ctx.lineWidth = 7 * (1 - t) + 1;
  ctx.strokeStyle = `rgba(230,200,255,${0.9 * (1 - t)})`;
  ctx.beginPath(); ctx.arc(0, 0, 20 + 150 * ease, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 3 * (1 - t) + 1;
  ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - t)})`;
  ctx.beginPath(); ctx.arc(0, 0, 10 + 105 * ease, 0, Math.PI * 2); ctx.stroke();
  // 조준 축을 가르는 한 줄기 베기 (길게 번쩍였다가 사라짐)
  const slashA = Math.max(0, 1 - t / 0.55);
  if (slashA > 0) {
    const L = 120 * Math.min(1, t / 0.12 + 0.2);
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(140,60,230,${0.75 * slashA})`; ctx.lineWidth = 16 * slashA + 2;
    ctx.beginPath(); ctx.moveTo(-ca * L, -sa * L); ctx.lineTo(ca * L, sa * L); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${slashA})`; ctx.lineWidth = 5 * slashA + 1;
    ctx.beginPath(); ctx.moveTo(-ca * L, -sa * L); ctx.lineTo(ca * L, sa * L); ctx.stroke();
  }
  // 갈라져 양옆으로 날아가는 반원 조각
  ctx.globalAlpha = Math.max(0, 1 - t * 1.15);
  for (const side of [-1, 1]) {
    const d = 12 + 120 * ease;
    ctx.save();
    ctx.translate(nx * d * side, ny * d * side);
    ctx.rotate(e.angle + (side > 0 ? 0 : Math.PI) + Math.PI / 2 * 0 + side * ease * 0.9);
    ctx.fillStyle = 'rgba(160,100,235,0.55)';
    ctx.strokeStyle = 'rgba(245,235,255,0.95)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 24 * (1 - t * 0.5), -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // 사방으로 튀는 불꽃
  ctx.lineCap = 'round';
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2 + (i % 2 ? 0.13 : 0);
    const r0 = 14 + 120 * ease * (0.55 + (i % 5) * 0.12);
    const r1 = r0 + 14 * (1 - t);
    ctx.strokeStyle = i % 3 === 0 ? `rgba(255,236,160,${1 - t})` : `rgba(215,170,255,${1 - t})`;
    ctx.lineWidth = 3 * (1 - t) + 0.5;
    ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0); ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1); ctx.stroke();
  }
  ctx.restore();
}

// 벽에 박힐 때의 충격: 부서지는 먼지 고리 + 박힌 방향으로 튀는 파편
function drawWallSlamEffect(e) {
  const t = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
  const ease = 1 - Math.pow(1 - t, 2);
  ctx.save();
  ctx.translate(e.x, e.y - (PLAYER_RADIUS * 0.45) / TILT);
  ctx.lineCap = 'round';
  ctx.lineWidth = 6 * (1 - t) + 1;
  ctx.strokeStyle = `rgba(235,225,255,${0.9 * (1 - t)})`;
  ctx.beginPath(); ctx.arc(0, 0, 8 + 48 * ease, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const r0 = 10 + 44 * ease, r1 = r0 + 12 * (1 - t);
    ctx.strokeStyle = i % 2 ? `rgba(255,240,170,${1 - t})` : `rgba(190,140,255,${1 - t})`;
    ctx.lineWidth = 3.2 * (1 - t) + 0.6;
    ctx.beginPath(); ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0); ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1); ctx.stroke();
  }
  if (t < 0.3) { // 박히는 순간 번쩍
    const fg = ctx.createRadialGradient(0, 0, 1, 0, 0, 44);
    fg.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - t / 0.3)})`);
    fg.addColorStop(1, 'rgba(200,160,255,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// 중간의 양팔 모으기: 250도로 벌린 양팔이 조준 방향 정면으로 모이며 쓸어옴. 모이는 정면(약 30도)은 금빛으로 강조됨
function drawJunganArmsEffect(e) {
  const t = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.35)));
  const half = ((e.arcDegrees || 250) * Math.PI) / 180 / 2;
  const sweep = 1 - Math.pow(1 - Math.min(1, t / 0.65), 3); // 처음엔 빠르게 모이다가 천천히 멈춤
  const r = e.radius;
  const a1 = e.angle - half * (1 - sweep);
  const a2 = e.angle + half * (1 - sweep);
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - Math.max(0, t - 0.55) / 0.45);
  ctx.lineCap = 'round';
  // 쓸고 간 범위(연한 보라)
  ctx.beginPath();
  ctx.moveTo(e.x, e.y);
  ctx.arc(e.x, e.y, r, e.angle - half, e.angle + half);
  ctx.closePath();
  ctx.fillStyle = 'rgba(155, 93, 229, 0.18)';
  ctx.fill();
  // 양팔
  ctx.strokeStyle = 'rgba(190, 140, 255, 0.95)';
  ctx.lineWidth = 9;
  for (const a of [a1, a2]) {
    ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); ctx.stroke();
  }
  // 양팔이 모이는 정면: 다 모였을 때 금빛으로 번쩍임
  if (e.centerArcDegrees > 0 && sweep > 0.8) {
    const ch = (e.centerArcDegrees * Math.PI) / 180 / 2;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.arc(e.x, e.y, r, e.angle - ch, e.angle + ch);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 214, 102, 0.55)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 233, 160, 0.95)';
    ctx.stroke();
  }
  ctx.restore();
}

// 진정의 광역 휘두르기: 바라보는 방향으로 퍼지는 황금빛 부채꼴 (맞은 적은 피해, 범위 안 아군은 회복)
function drawJinjeongFanEffect(e) {
  const t = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.4)));
  const half = ((e.arcDegrees || 75) * Math.PI) / 180 / 2;
  const r = e.radius * (0.55 + 0.45 * Math.min(1, t * 2.2));
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t);
  ctx.beginPath();
  ctx.moveTo(e.x, e.y);
  ctx.arc(e.x, e.y, r, e.angle - half, e.angle + half);
  ctx.closePath();
  const grad = ctx.createRadialGradient(e.x, e.y, r * 0.15, e.x, e.y, r);
  grad.addColorStop(0, 'rgba(255, 233, 160, 0.15)');
  grad.addColorStop(1, 'rgba(245, 184, 61, 0.55)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(255, 214, 102, 0.95)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(e.x, e.y, r * 0.96, e.angle - half, e.angle + half);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(120, 230, 150, 0.9)';
  ctx.stroke();
  ctx.restore();
}

// 모카의 밧줄: 모카(돌진해 가는 중이면 지금 위치)에서 맞은 곳까지 이어진 밧줄. 잠깐 보였다가 사라진다 (못 맞혔으면 끝이 점점 되돌아옴)
function drawRopeEffect(e) {
  const t = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.3)));
  const owner = latestState.players && latestState.players[e.ownerId];
  const sx = owner ? owner.x : e.fromX;
  const sy = owner ? owner.y : e.fromY;
  const k = e.hit ? 1 : Math.max(0, 1 - Math.max(0, t - 0.4) / 0.6); // 못 맞힌 밧줄은 뒤쪽 절반 시간 동안 감겨 들어옴
  const ex = e.fromX + (e.toX - e.fromX) * (e.hit ? 1 : Math.min(1, t * 4) * k);
  const ey = e.fromY + (e.toY - e.fromY) * (e.hit ? 1 : Math.min(1, t * 4) * k);
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t * t);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#8d6e4a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = '#d7b98a';
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.setLineDash([]);
  if (e.hit) { ctx.fillStyle = '#c0c4cc'; ctx.beginPath(); ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.fill(); } // 갈고리
  ctx.restore();
}

function drawHealAuraEffect(e) {
  const p = Math.max(0, Math.min(1, 1 - e.life / (e.maxLife || 0.6)));
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = 1 - p;
  ctx.lineWidth = 4 * (1 - p) + 1;
  ctx.strokeStyle = 'rgba(130, 255, 150, 0.95)';
  ctx.beginPath(); ctx.arc(0, 0, PLAYER_RADIUS + 50 * p, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(160, 255, 170, 0.18)';
  ctx.fill();
  ctx.restore();
}

// 아군 회복 표시: 위로 떠오르는 초록 "+숫자"
function drawHealPlusEffect(e) {
  const p = Math.max(0, Math.min(1, 1 - e.life / (e.maxLife || 0.8)));
  ctx.save();
  ctx.globalAlpha = 1 - p * p;
  ctx.font = 'bold 18px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(10, 70, 20, 0.9)';
  ctx.fillStyle = '#9dffae';
  const y = e.y - PLAYER_RADIUS - 14 - 26 * p;
  const txt = `+${(e.amount || 0).toLocaleString()}`;
  ctx.strokeText(txt, e.x, y);
  ctx.fillText(txt, e.x, y);
  ctx.restore();
}

function drawGravitySphere(r, now) {
  ctx.rotate(-now * 11); // 호출하는 쪽의 빙글빙글 회전을 상쇄하고 구체 자체 회전으로 다시 돌림
  ctx.rotate(now * 3);
  const glow = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.7);
  glow.addColorStop(0, 'rgba(150, 80, 255, 0.55)');
  glow.addColorStop(1, 'rgba(150, 80, 255, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.7, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
  core.addColorStop(0, '#4b2a86');
  core.addColorStop(0.5, '#150a2b');
  core.addColorStop(1, '#02000a');
  ctx.fillStyle = core;
  ctx.strokeStyle = 'rgba(200, 150, 255, 0.95)';
  ctx.lineWidth = Math.max(2, r * 0.12);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(190, 130, 255, 0.8)';
  ctx.lineWidth = Math.max(1.5, r * 0.09);
  for (let k = 0; k < 3; k++) {
    const a0 = (k * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, a0, a0 + 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235, 215, 255, 0.95)';
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI * 2) / 6 + now * 2;
    const d = r * (1.15 + 0.2 * Math.sin(now * 5 + k));
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(1.5, r * 0.08), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTrayBody(r, now, t) {
  // 빙글빙글 도는 은쟁반 (윗면이 보이는 둥근 쟁반 + 양쪽 손잡이 + 곧 터질 것 같은 깜빡이는 불빛)
  const T = r * 1.9;
  const lw = Math.max(1.2, r * 0.12);
  ctx.strokeStyle = '#3a414b';
  ctx.lineWidth = lw;
  ctx.fillStyle = '#9aa3b0';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * T * 1.05, 0, T * 0.26, T * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(-T * 0.3, -T * 0.3, T * 0.1, 0, 0, T);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.5, '#cfd6df');
  g.addColorStop(1, '#8b95a3');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, T, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(70, 80, 95, 0.6)';
  ctx.lineWidth = Math.max(1, r * 0.1);
  ctx.beginPath();
  ctx.arc(0, 0, T * 0.74, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(1, r * 0.16);
  ctx.beginPath();
  ctx.arc(0, 0, T * 0.58, -2.6, -1.4);
  ctx.stroke();
  const blink = 0.5 + 0.5 * Math.sin(now * (14 + 26 * t));
  ctx.fillStyle = `rgba(255, 70, 50, ${0.45 + 0.5 * blink})`;
  ctx.beginPath();
  ctx.arc(0, 0, r * (0.22 + 0.14 * blink), 0, Math.PI * 2);
  ctx.fill();
}

function drawTrayExplosion(e) {
  // 나이 주방장의 쟁반 폭발: 따뜻한 주황 섬광 + 사방으로 튀는 은접시 파편 + 김 + 충격파 (폭발 범위 = e.radius)
  const maxLife = e.maxLife || 0.7;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - t, 3);
  const R = e.radius;
  const seed = e.id || 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  // 폭발 범위
  ctx.fillStyle = `rgba(255, 170, 60, ${0.2 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(0, 0, R * ease, 0, Math.PI * 2);
  ctx.fill();
  // 중심 섬광 (노랑 → 주황)
  const fa = Math.pow(1 - t, 1.3);
  const fr = Math.max(2, R * (0.25 + 0.55 * ease));
  const fg = ctx.createRadialGradient(0, 0, 0, 0, 0, fr);
  fg.addColorStop(0, `rgba(255, 255, 235, ${fa})`);
  fg.addColorStop(0.5, `rgba(255, 205, 80, ${fa * 0.95})`);
  fg.addColorStop(1, `rgba(255, 110, 30, ${fa * 0.7})`);
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.arc(0, 0, fr, 0, Math.PI * 2);
  ctx.fill();
  // 충격파 두 겹
  for (let i = 0; i < 2; i++) {
    const q = Math.max(0, Math.min(1, (t - i * 0.1) / 0.6));
    ctx.strokeStyle = `rgba(255, 245, 220, ${(1 - q) * 0.9})`;
    ctx.lineWidth = 5 * (1 - q) + 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, R * (0.2 + 0.85 * q), 0, Math.PI * 2);
    ctx.stroke();
  }
  // 튀어나가는 은접시 파편
  for (let i = 0; i < 9; i++) {
    const a = prand(seed, i) * Math.PI * 2;
    const dist = R * (0.5 + 0.7 * prand(seed, i + 30)) * ease;
    const up = Math.sin(Math.min(1, t * 1.4) * Math.PI) * (16 + prand(seed, i + 60) * 18);
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist - up);
    ctx.rotate(t * 9 + i);
    const dr = 5 + prand(seed, i + 90) * 3;
    ctx.fillStyle = '#dfe5ec';
    ctx.strokeStyle = '#3a414b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, dr, dr * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // 피어오르는 김
  for (let i = 0; i < 6; i++) {
    const a = prand(seed, i + 120) * Math.PI * 2;
    const d = R * 0.5 * prand(seed, i + 150);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.5 * (1 - t)})`;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d - t * 28, 7 + t * 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChefLand(e) {
  // 나이 주방장의 궁극기(슛) 착지: 거대한 프라이팬이 내려찍히고, 불꽃 고리와 불기둥이 사방으로 번지며 접시/음식 파편이 튐 (피해·기절 범위 = e.radius)
  const maxLife = e.maxLife || 0.95;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - Math.min(1, t / 0.5), 3);
  const fade = t < 0.6 ? 1 : Math.max(0, (1 - t) / 0.4);
  const R = e.radius;
  const seed = e.id || 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  // 그을린 바닥
  const scorch = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  scorch.addColorStop(0, `rgba(30, 14, 8, ${0.6 * fade})`);
  scorch.addColorStop(0.8, `rgba(120, 40, 10, ${0.35 * fade})`);
  scorch.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = scorch;
  ctx.beginPath();
  ctx.arc(0, 0, R * (0.3 + 0.7 * ease), 0, Math.PI * 2);
  ctx.fill();
  // 불꽃 고리
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.lineWidth = 12 * (1 - t) + 3;
  const rg = ctx.createLinearGradient(-R, 0, R, 0);
  rg.addColorStop(0, '#ff7a1a');
  rg.addColorStop(0.5, '#ffd34d');
  rg.addColorStop(1, '#ff7a1a');
  ctx.strokeStyle = rg;
  ctx.shadowColor = 'rgba(255, 110, 20, 1)';
  ctx.shadowBlur = 14;
  ctx.beginPath();
  ctx.arc(0, 0, R * (0.25 + 0.75 * ease), 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  // 고리를 따라 솟는 불기둥 14개
  const rise = Math.max(0, Math.min(1, (t - 0.08) / 0.3)) * (1 - Math.max(0, (t - 0.55) / 0.45));
  if (rise > 0.02) {
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + prand(seed, i) * 0.2;
      const rad = R * (0.25 + 0.75 * ease) * 0.96;
      const bx = Math.cos(a) * rad;
      const by = Math.sin(a) * rad;
      const h = (28 + 20 * prand(seed, i + 40)) * rise;
      const w = 9 * (0.6 + 0.4 * rise);
      const sway = Math.sin(Date.now() / 70 + i * 1.9) * 3;
      const fg = ctx.createLinearGradient(0, by, 0, by - h);
      fg.addColorStop(0, 'rgba(255, 250, 200, 0.95)');
      fg.addColorStop(0.45, 'rgba(255, 150, 30, 0.9)');
      fg.addColorStop(1, 'rgba(210, 40, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(bx - w, by);
      ctx.quadraticCurveTo(bx - w * 0.8 + sway, by - h * 0.55, bx + sway, by - h);
      ctx.quadraticCurveTo(bx + w * 0.8 + sway, by - h * 0.55, bx + w, by);
      ctx.closePath();
      ctx.fill();
    }
  }
  // 내려찍히는 프라이팬 (처음 짧은 순간: 크게 → 제자리로 쾅 → 서서히 사라짐)
  if (t < 0.55) {
    const drop = t < 0.18 ? 1 + (1 - t / 0.18) * 1.5 : 1;
    const pa = t < 0.18 ? 0.95 : Math.max(0, 1 - (t - 0.18) / 0.37);
    const pr = R * 0.36 * drop;
    ctx.save();
    ctx.globalAlpha = pa;
    ctx.rotate(-0.6);
    ctx.fillStyle = '#2b2f36'; // 손잡이
    ctx.strokeStyle = '#0f1115';
    ctx.lineWidth = 2;
    ctx.fillRect(pr * 0.85, -pr * 0.13, pr * 1.2, pr * 0.26);
    ctx.strokeRect(pr * 0.85, -pr * 0.13, pr * 1.2, pr * 0.26);
    const pg = ctx.createRadialGradient(-pr * 0.3, -pr * 0.3, pr * 0.1, 0, 0, pr);
    pg.addColorStop(0, '#6d7584');
    pg.addColorStop(1, '#1c1f25');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.arc(0, 0, pr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.78, 0.2, 1.4);
    ctx.stroke();
    ctx.restore();
  }
  // 충격 별 (착지 순간)
  if (t < 0.3) {
    const q = t / 0.3;
    const sr = R * (0.25 + 0.5 * q);
    ctx.fillStyle = `rgba(255, 235, 120, ${1 - q})`;
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const rad = i % 2 === 0 ? sr : sr * 0.55;
      const x = Math.cos(ang) * rad;
      const y = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  // 튀어오르는 접시 / 음식 조각
  for (let i = 0; i < 12; i++) {
    const a = prand(seed, i + 70) * Math.PI * 2;
    const dist = R * (0.4 + 0.75 * prand(seed, i + 100)) * ease;
    const up = Math.sin(Math.min(1, t * 1.3) * Math.PI) * (22 + prand(seed, i + 130) * 26);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(Math.cos(a) * dist, Math.sin(a) * dist - up);
    ctx.rotate(t * 8 + i);
    if (i % 3 === 0) {
      ctx.fillStyle = '#e24a3a'; // 토마토 조각
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (i % 3 === 1) {
      ctx.fillStyle = '#6fbf4a'; // 채소 조각
      ctx.fillRect(-4, -2, 8, 4);
    } else {
      ctx.fillStyle = '#dfe5ec'; // 접시
      ctx.strokeStyle = '#3a414b';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 6, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  // 바깥으로 번지는 충격파
  for (let i = 0; i < 2; i++) {
    const q = Math.max(0, Math.min(1, (t - i * 0.12) / 0.6));
    ctx.strokeStyle = i === 0 ? `rgba(255, 245, 210, ${1 - q})` : `rgba(255, 150, 60, ${1 - q})`;
    ctx.lineWidth = 6 * (1 - q) + 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, R * (0.2 + 0.9 * q), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGoldenBlast(e) {
  // 루미 스킨 궁극기(소다Bang) 착지: 금색 폭발 (바닥 금빛 번짐 + 충격 고리 + 방사형 광선 + 사방으로 튀는 반짝이 별) 그리고 그 위에 'GOLDEN' 글자 (피해 범위 = e.radius)
  const maxLife = e.maxLife || 0.9;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - Math.min(1, t / 0.45), 3);
  const fade = t < 0.55 ? 1 : Math.max(0, (1 - t) / 0.45);
  const R = e.radius;
  const seed = e.id || 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  // 바닥 금빛 번짐
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  glow.addColorStop(0, `rgba(255, 246, 200, ${0.95 * fade})`);
  glow.addColorStop(0.45, `rgba(255, 205, 70, ${0.6 * fade})`);
  glow.addColorStop(1, 'rgba(255, 160, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, R * (0.35 + 0.65 * ease), 0, Math.PI * 2);
  ctx.fill();
  // 방사형 광선
  ctx.globalAlpha = fade * 0.85;
  const rays = 14;
  for (let i = 0; i < rays; i += 1) {
    const a = (i / rays) * Math.PI * 2 + seed * 0.37 + t * 0.4;
    const len = R * (0.55 + 0.45 * ease) * (i % 2 === 0 ? 1 : 0.7);
    const w = 0.09;
    const rg = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    rg.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
    rg.addColorStop(1, 'rgba(255, 200, 40, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len);
    ctx.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // 충격 고리 2겹
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.shadowColor = 'rgba(255, 190, 40, 1)';
  ctx.shadowBlur = 14;
  for (const [scale, wid, col] of [[1, 10, '#ffd23f'], [0.68, 5, '#fff3b0']]) {
    ctx.lineWidth = wid * (1 - t) + 2;
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(0, 0, R * scale * (0.25 + 0.75 * ease), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // 사방으로 튀는 금빛 별 반짝이
  ctx.fillStyle = '#fff1a8';
  for (let i = 0; i < 18; i += 1) {
    const a = (i * 2.399963 + seed) % (Math.PI * 2);
    const d = R * (0.2 + 0.85 * ease) * (0.55 + ((i * 37) % 10) / 22);
    const sx = Math.cos(a) * d;
    const sy = Math.sin(a) * d - t * 14;
    const sr = (3.2 - 1.8 * t) * (1 + (i % 3) * 0.35);
    ctx.globalAlpha = fade;
    ctx.beginPath();
    ctx.moveTo(sx, sy - sr * 1.6);
    ctx.lineTo(sx + sr * 0.5, sy - sr * 0.5);
    ctx.lineTo(sx + sr * 1.6, sy);
    ctx.lineTo(sx + sr * 0.5, sy + sr * 0.5);
    ctx.lineTo(sx, sy + sr * 1.6);
    ctx.lineTo(sx - sr * 0.5, sy + sr * 0.5);
    ctx.lineTo(sx - sr * 1.6, sy);
    ctx.lineTo(sx - sr * 0.5, sy - sr * 0.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // 금색 폭발 위에 'GOLDEN' 글자: 바닥 좌표(세로로 눌린 상태)가 아니라 똑바로 세워서 그림
  ctx.save();
  uprightAt(e.y);
  const pop = Math.min(1, t / 0.22);
  const scale = 0.55 + 0.45 * (1 + 2.2 * Math.pow(pop - 1, 3) + 1.2 * Math.pow(pop - 1, 2));
  ctx.translate(e.x, e.y - 30 - 12 * ease);
  ctx.scale(scale, scale);
  ctx.globalAlpha = fade;
  ctx.font = '900 30px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.shadowColor = 'rgba(255, 190, 40, 0.95)';
  ctx.shadowBlur = 16;
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#5a3a00';
  ctx.strokeText('GOLDEN', 0, 0);
  ctx.shadowBlur = 0;
  const tg = ctx.createLinearGradient(0, -16, 0, 16);
  tg.addColorStop(0, '#fff8cf');
  tg.addColorStop(0.5, '#ffd23f');
  tg.addColorStop(1, '#d99a00');
  ctx.fillStyle = tg;
  ctx.fillText('GOLDEN', 0, 0);
  ctx.restore();
}

function drawShootLand(e) {
  const maxLife = e.maxLife || 0.6;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - t, 3);
  const R = e.radius;
  const seed = e.id || 1;

  ctx.save();
  ctx.fillStyle = `rgba(255, 215, 70, ${0.26 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 3 + 9 * (1 - t);
  ctx.strokeStyle = `rgba(255, 140, 40, ${1 - t})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(255, 250, 200, ${0.9 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease * 0.9, 0, Math.PI * 2);
  ctx.stroke();

  // 방사형 속도선
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * 2 * i) / 14 + prand(seed, i) * 0.2;
    const r0 = R * (0.25 + 0.45 * ease);
    const r1 = r0 + R * 0.28 * (1 - t);
    ctx.strokeStyle = `rgba(255, 245, 170, ${0.85 * (1 - t)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(e.x + Math.cos(a) * r0, e.y + Math.sin(a) * r0);
    ctx.lineTo(e.x + Math.cos(a) * r1, e.y + Math.sin(a) * r1);
    ctx.stroke();
  }

  // 맞은 적을 기절시켰다는 느낌의 회전하는 별
  const now = performance.now() / 1000;
  for (let i = 0; i < 6; i++) {
    const a = now * 5 + (Math.PI * 2 * i) / 6;
    const d = R * (0.35 + 0.35 * ease);
    drawSparkle(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d * 0.55, Math.max(3, R * 0.1 * (1 - t * 0.5)), `rgba(255, 230, 80, ${1 - t * t})`);
  }

  // '슛!' 글자
  if (t < 0.65) {
    const pop = 1 + 0.4 * (1 - t / 0.65);
    ctx.save();
    ctx.globalAlpha = 1 - Math.pow(t / 0.65, 2);
    ctx.translate(e.x, e.y);
    ctx.rotate(-0.1);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.round(R * 0.5 * pop)}px Jua, sans-serif`;
    ctx.lineWidth = Math.max(3, R * 0.09);
    ctx.strokeStyle = '#fff';
    ctx.strokeText('슛!', 0, 0);
    ctx.fillStyle = '#ff7a1a';
    ctx.fillText('슛!', 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

// 하이퍼 차지 발동 중 미남의 부메랑 궁극기: 보랏빛 불꽃 후광과 꼬리 (나갈 때는 연보라, 돌아올 때는 더 밝은 분홍빛으로 구분)
function drawBoomerangGlow(b) {
  const t = Date.now() / 1000;
  const back = b.phase === 'back';
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  const r = b.radius;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(b.x, b.y);
  const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.6);
  glow.addColorStop(0, back ? 'rgba(255, 170, 240, 0.65)' : 'rgba(190, 120, 255, 0.65)');
  glow.addColorStop(1, 'rgba(110, 40, 230, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 2.6, 0, Math.PI * 2);
  ctx.fill();
  // 뒤로 길게 끌리는 불꽃 꼬리
  ctx.rotate(ang);
  const len = r * 5;
  const tg = ctx.createLinearGradient(-len, 0, 0, 0);
  tg.addColorStop(0, 'rgba(120, 40, 230, 0)');
  tg.addColorStop(1, back ? 'rgba(255, 180, 245, 0.75)' : 'rgba(200, 130, 255, 0.75)');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-len, 0);
  ctx.quadraticCurveTo(-len * 0.5, -r * (1.1 + 0.3 * Math.sin(t * 20)), 0, -r * 0.9);
  ctx.lineTo(0, r * 0.9);
  ctx.quadraticCurveTo(-len * 0.5, r * (1.1 + 0.3 * Math.cos(t * 20)), -len, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}


// ===== 시스템 '주짓수 챔피언' (전설 스킨) =====
// 몸: 금 테두리 하얀 도복 + 금줄 검은 띠(휘날리는 띠 끝) + 붉은 머리띠 + 불꽃 눈빛. g = 그릴 캔버스 컨텍스트(게임/미리보기 공용), 원점 = 몸 중심
function drawJiujitsuFighter(g, R, t) {
  const lw = Math.max(1, R * 0.05);
  const fy = -R * 0.34; // 얼굴 중심
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // --- 몸 뒤에서 휘날리는 것들: 검은 띠 끝 두 가닥 + 머리띠 끝 두 가닥 ---
  const ribbon = (x0, y0, dirX, dirY, len, wid, color, tip, phase) => {
    const w1 = Math.sin(t * 6 + phase) * R * 0.18, w2 = Math.sin(t * 6 + phase + 1.4) * R * 0.28;
    const nx = -dirY, ny = dirX; // 수직 방향
    const mx = x0 + dirX * len * 0.5 + nx * w1, my = y0 + dirY * len * 0.5 + ny * w1;
    const ex = x0 + dirX * len + nx * w2, ey = y0 + dirY * len + ny * w2;
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x0 + nx * wid, y0 + ny * wid);
    g.quadraticCurveTo(mx + nx * wid * 0.8, my + ny * wid * 0.8, ex + nx * wid * 0.6, ey + ny * wid * 0.6);
    g.lineTo(ex - nx * wid * 0.6, ey - ny * wid * 0.6);
    g.quadraticCurveTo(mx - nx * wid * 0.8, my - ny * wid * 0.8, x0 - nx * wid, y0 - ny * wid);
    g.closePath(); g.fill();
    if (tip) { // 끝단 색(빨강/금)
      g.fillStyle = tip;
      g.beginPath();
      const k = 0.78, tx = x0 + (ex - x0) * k, ty = y0 + (ey - y0) * k;
      g.moveTo(tx + nx * wid * 0.7, ty + ny * wid * 0.7); g.lineTo(ex + nx * wid * 0.6, ey + ny * wid * 0.6);
      g.lineTo(ex - nx * wid * 0.6, ey - ny * wid * 0.6); g.lineTo(tx - nx * wid * 0.7, ty - ny * wid * 0.7);
      g.closePath(); g.fill();
    }
  };
  ribbon(-R * 0.06, R * 0.56, -0.55, 0.85, R * 1.15, R * 0.075, '#14141a', '#ffc928', 0);       // 띠 끝 (왼쪽 아래로)
  ribbon(R * 0.06, R * 0.56, 0.5, 0.87, R * 1.0, R * 0.075, '#14141a', '#ffc928', 1.7);         // 띠 끝 (오른쪽 아래로)
  ribbon(R * 0.3, fy - R * 0.2, 1, 0.12, R * 1.25, R * 0.06, '#d62828', null, 0.6);            // 머리띠 끝 (뒤로 휘날림)
  ribbon(R * 0.3, fy - R * 0.17, 1, 0.34, R * 1.0, R * 0.05, '#b81f1f', null, 2.3);

  // --- 도복 (몸통 원 안쪽만) ---
  g.save();
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.clip();
  const gi = g.createLinearGradient(0, -R, 0, R);
  gi.addColorStop(0, '#ffffff');
  gi.addColorStop(0.6, '#ecebe4');
  gi.addColorStop(1, '#c9c5b8');
  g.fillStyle = gi;
  g.fillRect(-R, -R, R * 2, R * 2);
  // 양옆을 살짝 어둡게 해서 입체감
  const vg = g.createRadialGradient(0, 0, R * 0.55, 0, 0, R);
  vg.addColorStop(0, 'rgba(60, 60, 80, 0)');
  vg.addColorStop(1, 'rgba(60, 60, 80, 0.28)');
  g.fillStyle = vg; g.fillRect(-R, -R, R * 2, R * 2);
  // 어깨 금색 견장 줄
  g.strokeStyle = '#e8b53a';
  g.lineWidth = R * 0.07;
  for (const sx of [-1, 1]) {
    g.beginPath(); g.moveTo(sx * R * 0.55, -R * 0.72); g.quadraticCurveTo(sx * R * 0.9, -R * 0.35, sx * R * 0.95, R * 0.1); g.stroke();
  }
  // 소매 주름
  g.strokeStyle = 'rgba(110, 110, 125, 0.5)';
  g.lineWidth = lw;
  for (const sx of [-1, 1]) {
    g.beginPath(); g.moveTo(sx * R * 0.8, -R * 0.1); g.quadraticCurveTo(sx * R * 0.62, R * 0.35, sx * R * 0.72, R * 0.85); g.stroke();
  }
  // V 깃 (금색 테두리 + 오른쪽 깃이 위로 겹침)
  g.strokeStyle = '#e8b53a';
  g.lineWidth = R * 0.19;
  g.beginPath(); g.moveTo(-R * 0.36, -R * 0.02); g.lineTo(R * 0.12, R * 0.44); g.stroke();
  g.beginPath(); g.moveTo(R * 0.36, -R * 0.02); g.lineTo(-R * 0.12, R * 0.44); g.stroke();
  g.strokeStyle = '#a9a597';
  g.lineWidth = R * 0.14;
  g.beginPath(); g.moveTo(-R * 0.36, -R * 0.02); g.lineTo(R * 0.12, R * 0.44); g.stroke();
  g.beginPath(); g.moveTo(R * 0.36, -R * 0.02); g.lineTo(-R * 0.12, R * 0.44); g.stroke();
  g.strokeStyle = '#ffffff';
  g.lineWidth = R * 0.075;
  g.beginPath(); g.moveTo(-R * 0.36, -R * 0.02); g.lineTo(R * 0.12, R * 0.44); g.stroke();
  g.beginPath(); g.moveTo(R * 0.36, -R * 0.02); g.lineTo(-R * 0.12, R * 0.44); g.stroke();
  // 가슴 불꽃 문장 (왼쪽 가슴)
  g.save();
  g.translate(-R * 0.5, R * 0.2);
  g.fillStyle = '#d62828';
  g.beginPath(); g.arc(0, 0, R * 0.17, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffc928'; g.lineWidth = lw * 0.8; g.stroke();
  g.fillStyle = '#ffd23f';
  g.beginPath(); g.moveTo(0, -R * 0.12); g.quadraticCurveTo(R * 0.11, -R * 0.01, R * 0.05, R * 0.08); g.quadraticCurveTo(0, R * 0.13, -R * 0.05, R * 0.08); g.quadraticCurveTo(-R * 0.1, -R * 0.01, 0, -R * 0.12); g.closePath(); g.fill();
  g.restore();
  // 검은 띠: 금색 챔피언 줄 3개 + 매듭
  g.fillStyle = '#14141a';
  g.fillRect(-R, R * 0.44, R * 2, R * 0.2);
  g.fillStyle = '#ffc928';
  for (let i = 0; i < 3; i++) g.fillRect(R * (0.3 + i * 0.1), R * 0.44, R * 0.045, R * 0.2);
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.fillRect(-R, R * 0.44, R * 2, R * 0.04);
  g.fillStyle = '#0b0b10';
  g.beginPath(); g.arc(0, R * 0.54, R * 0.13, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#ffc928'; g.lineWidth = lw * 0.7; g.stroke();
  g.restore();

  // --- 얼굴 ---
  g.fillStyle = '#d99a6c'; // 만두귀
  for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * R * 0.4, fy + R * 0.02, R * 0.09, R * 0.12, 0, 0, Math.PI * 2); g.fill(); }
  const fg = g.createLinearGradient(0, fy - R * 0.4, 0, fy + R * 0.4);
  fg.addColorStop(0, '#f6c9a0'); fg.addColorStop(1, '#e3a678');
  g.fillStyle = fg;
  g.strokeStyle = '#7a4a2c';
  g.lineWidth = lw * 0.8;
  g.beginPath(); g.ellipse(0, fy, R * 0.38, R * 0.42, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  // 짧은 검은 머리 (뾰족하게 솟은 머리)
  g.fillStyle = '#15151b';
  g.beginPath();
  g.arc(0, fy, R * 0.42, Math.PI * 1.04, Math.PI * 1.96);
  g.lineTo(R * 0.3, fy - R * 0.14); g.lineTo(R * 0.15, fy - R * 0.06); g.lineTo(0, fy - R * 0.17); g.lineTo(-R * 0.15, fy - R * 0.06); g.lineTo(-R * 0.3, fy - R * 0.14);
  g.closePath(); g.fill();
  g.beginPath(); // 솟은 앞머리 뿔
  for (const [x, h] of [[-0.24, 0.2], [-0.08, 0.28], [0.1, 0.26], [0.26, 0.18]]) { g.moveTo((x - 0.07) * R, fy - R * 0.38); g.lineTo(x * R, fy - R * (0.38 + h)); g.lineTo((x + 0.07) * R, fy - R * 0.38); }
  g.fill();
  // 붉은 머리띠 (이마 위) + 금색 가운데 마크
  g.fillStyle = '#d62828';
  g.beginPath(); g.ellipse(0, fy - R * 0.2, R * 0.41, R * 0.085, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.22)';
  g.fillRect(-R * 0.4, fy - R * 0.16, R * 0.8, R * 0.025);
  g.fillStyle = '#ffc928';
  g.beginPath(); g.arc(0, fy - R * 0.2, R * 0.055, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#d62828';
  g.beginPath(); g.arc(0, fy - R * 0.2, R * 0.025, 0, Math.PI * 2); g.fill();
  // 날카로운 눈썹 + 눈 (불꽃 눈빛)
  g.strokeStyle = '#15151b';
  g.lineWidth = R * 0.075;
  g.beginPath(); g.moveTo(-R * 0.29, fy - R * 0.08); g.lineTo(-R * 0.06, fy - R * 0.01); g.stroke();
  g.beginPath(); g.moveTo(R * 0.29, fy - R * 0.08); g.lineTo(R * 0.06, fy - R * 0.01); g.stroke();
  const pulse = 0.65 + 0.35 * Math.sin(t * 5);
  for (const sx of [-1, 1]) {
    const ex = sx * R * 0.16, ey = fy + R * 0.05;
    g.fillStyle = `rgba(255, 140, 30, ${0.18 + 0.22 * pulse})`;
    g.beginPath(); g.arc(ex, ey, R * 0.15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.ellipse(ex, ey, R * 0.09, R * 0.05, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = pulse > 0.8 ? '#ff6a00' : '#d62828';
    g.beginPath(); g.arc(ex, ey, R * 0.043, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#1b1b22';
    g.beginPath(); g.arc(ex, ey, R * 0.022, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(ex - R * 0.015, ey - R * 0.015, R * 0.012, 0, Math.PI * 2); g.fill();
  }
  // 코 + 자신감 넘치는 한쪽 미소 + 눈썹 흉터
  g.strokeStyle = '#a8683f';
  g.lineWidth = lw * 0.8;
  g.beginPath(); g.moveTo(0, fy + R * 0.09); g.lineTo(-R * 0.03, fy + R * 0.19); g.lineTo(R * 0.03, fy + R * 0.19); g.stroke();
  g.strokeStyle = '#6b2e2e';
  g.lineWidth = lw;
  g.beginPath(); g.moveTo(-R * 0.12, fy + R * 0.28); g.quadraticCurveTo(R * 0.03, fy + R * 0.37, R * 0.17, fy + R * 0.24); g.stroke();
  g.strokeStyle = 'rgba(160, 60, 60, 0.85)';
  g.lineWidth = lw * 0.8;
  g.beginPath(); g.moveTo(R * 0.2, fy + R * 0.02); g.lineTo(R * 0.3, fy + R * 0.14); g.stroke();
  g.restore();

  // --- 챔피언 금 테두리 + 빙글 도는 반짝임 ---
  g.save();
  g.lineWidth = R * 0.085;
  const rim = g.createLinearGradient(-R, -R, R, R);
  rim.addColorStop(0, '#fff2b0'); rim.addColorStop(0.5, '#e8a91f'); rim.addColorStop(1, '#fff2b0');
  g.strokeStyle = rim;
  g.beginPath(); g.arc(0, 0, R * 0.99, 0, Math.PI * 2); g.stroke();
  const ga = t * 2.2;
  g.strokeStyle = 'rgba(255,255,255,0.95)';
  g.lineWidth = R * 0.1;
  g.beginPath(); g.arc(0, 0, R * 0.99, ga, ga + 0.45); g.stroke();
  g.restore();
}

// 몸 주위에서 이글거리는 불꽃 오라 (g 원점 = 몸 중심): 바깥 붉은 불꽃 + 안쪽 노란 불꽃 + 도는 금빛 고리 + 솟아오르는 불씨
function drawJiujitsuAuraG(g, R, t) {
  g.save();
  const pu = 0.85 + 0.15 * Math.sin(t * 4);
  const glow = g.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 2.0 * pu);
  glow.addColorStop(0, 'rgba(255, 170, 50, 0.5)');
  glow.addColorStop(0.55, 'rgba(255, 90, 10, 0.22)');
  glow.addColorStop(1, 'rgba(255, 60, 0, 0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(0, 0, R * 2.0 * pu, 0, Math.PI * 2); g.fill();
  const tongues = (n, spin, base, len, halfW, colorFn, ph) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * spin;
      const fl = 0.65 + 0.45 * Math.sin(t * 9 + i * 2.3 + ph);
      const bx = Math.cos(a) * R * base, by = Math.sin(a) * R * base;
      const L = R * (base + len * fl);
      const sway = Math.sin(t * 7 + i * 1.7 + ph) * 0.18; // 불꽃 끝이 일렁임
      const tx = Math.cos(a + sway) * L, ty = Math.sin(a + sway) * L;
      const nx = -Math.sin(a) * R * halfW, ny = Math.cos(a) * R * halfW;
      g.fillStyle = colorFn(fl);
      g.beginPath(); g.moveTo(bx + nx, by + ny); g.quadraticCurveTo(bx * 1.18 + nx * 0.3, by * 1.18 + ny * 0.3, tx, ty); g.quadraticCurveTo(bx * 1.18 - nx * 0.3, by * 1.18 - ny * 0.3, bx - nx, by - ny); g.closePath(); g.fill();
    }
  };
  tongues(12, 0.55, 0.92, 0.75, 0.2, (fl) => `rgba(255, ${50 + Math.floor(70 * fl)}, 10, 0.62)`, 0);          // 바깥 붉은 불꽃
  tongues(9, -0.8, 0.92, 0.5, 0.15, (fl) => `rgba(255, ${140 + Math.floor(80 * fl)}, 30, 0.75)`, 1.1);        // 중간 주황 불꽃
  tongues(7, 0.9, 0.92, 0.3, 0.1, (fl) => `rgba(255, 240, ${120 + Math.floor(100 * fl)}, 0.85)`, 2.2);        // 안쪽 노란 불꽃
  // 도는 금빛 점선 고리
  g.strokeStyle = 'rgba(255, 215, 90, 0.7)';
  g.lineWidth = Math.max(1, R * 0.05);
  g.setLineDash([R * 0.3, R * 0.22]);
  g.lineDashOffset = -t * R * 1.3;
  g.beginPath(); g.arc(0, 0, R * 1.32, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  // 솟아오르는 불씨
  for (let i = 0; i < 12; i++) {
    const ph = (t * 0.55 + i * 0.0833) % 1;
    const hx = Math.sin(i * 12.9898) * 43758.5453; const rx = hx - Math.floor(hx); // 고정 난수
    const x = (rx - 0.5) * R * 2.0 + Math.sin(t * 3 + i) * R * 0.12;
    const y = R * 0.9 - ph * R * 2.6;
    g.fillStyle = `rgba(255, ${190 - Math.floor(100 * ph)}, 60, ${(1 - ph) * 0.9})`;
    g.beginPath(); g.arc(x, y, R * 0.075 * (1 - ph * 0.7), 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function drawJiujitsuAura(p) {
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  drawJiujitsuAuraG(ctx, PLAYER_RADIUS, Date.now() / 1000);
  ctx.restore();
}
// 보석 상점 미리보기
function drawJiujitsuPreview(canvasEl) {
  const g = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  const t = Date.now() / 1000;
  const R = W * 0.2;
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H * 0.6);
  drawJiujitsuAuraG(g, R, t);
  g.fillStyle = '#f4f1ea'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  drawJiujitsuFighter(g, R, t);
  g.restore();
  g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffb36b';
  g.fillText('🥋 주짓수 챔피언 🔥', W / 2, H - 12);
}

// 💎 스킨 상점 미리보기: 시스템 '너 오늘 내려와' 투사체 4종 (2의 거듭제곱 / 회복적 성찰문 / 명보 / 내려와)
// 시스템 '너 오늘 내려와' 1·2타 종이 (g: 2d context, 원점 = 종이 중심, W = 종이 가로 길이). 세로는 항상 W×√2 = A4 용지 비율
// kind 'pow' = 하얀 A4 용지에 큼직한 "2의 거듭제곱" / kind 'reflect' = 줄 쳐지고 도장이 찍힌 반성문 "회복적 성찰문"
function drawComedownPaper(g, kind, W) {
  const H = W * Math.SQRT2;
  const x0 = -W / 2, y0 = -H / 2;
  const second = kind === 'reflect';
  g.save();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.shadowColor = second ? 'rgba(160, 100, 255, 0.85)' : 'rgba(80, 170, 255, 0.85)';
  g.shadowBlur = 10;
  g.fillStyle = second ? '#fffbe8' : '#ffffff';
  g.beginPath(); // 오른쪽 위 모서리가 접힌 종이
  g.moveTo(x0, y0); g.lineTo(x0 + W * 0.78, y0); g.lineTo(x0 + W, y0 + W * 0.22); g.lineTo(x0 + W, y0 + H); g.lineTo(x0, y0 + H);
  g.closePath();
  g.fill();
  g.shadowBlur = 0;
  g.lineWidth = 2;
  g.strokeStyle = second ? '#6a35d1' : '#2a6fe0';
  g.stroke();
  g.fillStyle = second ? '#e2d3ff' : '#cfe6ff'; // 접힌 모서리
  g.beginPath(); g.moveTo(x0 + W * 0.78, y0); g.lineTo(x0 + W * 0.78, y0 + W * 0.22); g.lineTo(x0 + W, y0 + W * 0.22); g.closePath();
  g.fill(); g.stroke();
  if (!second) {
    // A4 용지: "2의 거듭제곱" 세 줄 (글씨는 절대 빼먹지 않음)
    const fs = Math.max(8, Math.round(W * 0.36));
    g.font = `bold ${fs}px sans-serif`;
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.fillStyle = '#12327a';
    ['2의', '거듭', '제곱'].forEach((t, i) => {
      const y = H * 0.04 + (i - 1) * fs * 1.1;
      g.strokeText(t, 0, y);
      g.fillText(t, 0, y);
    });
  } else {
    // 반성문: 제목 "회복적 성찰문" + 빨간 여백선 + 줄 쳐진 칸(손글씨 자국) + 붉은 도장
    const fs = Math.max(7, Math.round(W * 0.25));
    g.font = `bold ${fs}px sans-serif`;
    g.lineWidth = 2.5; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.fillStyle = '#3b1a86';
    ['회복적', '성찰문'].forEach((t, i) => {
      const y = y0 + H * 0.16 + i * fs * 1.1;
      g.strokeText(t, 0, y);
      g.fillText(t, 0, y);
    });
    g.strokeStyle = 'rgba(235, 110, 110, 0.8)'; // 빨간 여백선
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x0 + W * 0.16, y0 + H * 0.34); g.lineTo(x0 + W * 0.16, y0 + H); g.stroke();
    for (let i = 0; i < 6; i++) {
      const ly = y0 + H * (0.4 + i * 0.085);
      g.strokeStyle = 'rgba(120, 110, 180, 0.55)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x0 + W * 0.08, ly); g.lineTo(x0 + W * 0.92, ly); g.stroke();
      g.strokeStyle = 'rgba(60, 50, 110, 0.7)'; // 손글씨 흔적
      g.setLineDash([Math.max(1.5, W * 0.05), Math.max(1, W * 0.025)]);
      g.beginPath(); g.moveTo(x0 + W * 0.22, ly - 2); g.lineTo(x0 + W * (i === 5 ? 0.5 : 0.86), ly - 2); g.stroke();
      g.setLineDash([]);
    }
    const sx = x0 + W * 0.74, sy = y0 + H * 0.9, sr = W * 0.12; // 붉은 도장
    g.strokeStyle = 'rgba(214, 51, 79, 0.9)'; g.lineWidth = 1.5;
    g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.stroke();
    g.font = `bold ${Math.max(6, Math.round(sr * 1.3))}px sans-serif`;
    g.fillStyle = 'rgba(214, 51, 79, 0.9)';
    g.fillText('인', sx, sy + 0.5);
  }
  g.restore();
}

// 시스템 '너 오늘 내려와' 스킨 캐릭터: 여자 선생님 (단정한 긴 갈색 머리 + 안경 + 흰 블라우스 + 붉은 리본 + 네이비 재킷 + 가슴 이름표). 몸통 원 안쪽만 그린다
// 해물파전: 안경 쓴 곱슬머리 남학생 (바라보는 방향과 상관없이 정면 모습)
function drawStudentLook(g, R, t) {
  const HAIR = '#2b1a10', HAIR_HL = '#6b4630', HAIR_LINE = '#140b06';
  const curl = (x, y, r) => { // 곱슬머리 한 덩이: 동글동글한 덩어리 + 말린 느낌의 하이라이트
    g.fillStyle = HAIR; g.beginPath(); g.arc(x * R, y * R, r * R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = HAIR_LINE; g.lineWidth = 0.8; g.stroke();
    g.strokeStyle = HAIR_HL; g.lineWidth = Math.max(0.9, R * 0.05); g.lineCap = 'round';
    g.beginPath(); g.arc(x * R, y * R, r * R * 0.55, 3.5, 5.4); g.stroke();
  };
  // 1) 몸: 남색 교복 재킷 + 흰 셔츠 깃 + 빨간 넥타이 + 이름표 (몸통 원 안쪽만)
  g.save();
  g.beginPath(); g.arc(0, 0, R - 0.5, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#2d3a5e';
  g.fillRect(-R, -R, R * 2, R * 2);
  g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(-R * 0.36, R * 0.1); g.lineTo(R * 0.36, R * 0.1); g.lineTo(0, R * 0.95); g.closePath(); g.fill();
  g.strokeStyle = '#1b2440'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(-R * 0.36, R * 0.1); g.lineTo(0, R * 0.95); g.moveTo(R * 0.36, R * 0.1); g.lineTo(0, R * 0.95); g.stroke();
  g.fillStyle = '#ffd9bd'; // 목
  g.fillRect(-R * 0.13, -R * 0.04, R * 0.26, R * 0.22);
  g.fillStyle = '#c0392b'; // 넥타이
  g.beginPath(); g.moveTo(-R * 0.08, R * 0.22); g.lineTo(R * 0.08, R * 0.22); g.lineTo(R * 0.13, R * 0.74); g.lineTo(0, R * 0.9); g.lineTo(-R * 0.13, R * 0.74); g.closePath(); g.fill();
  g.fillStyle = '#962d22'; g.fillRect(-R * 0.1, R * 0.17, R * 0.2, R * 0.11); // 매듭
  g.fillStyle = '#ffffff'; g.fillRect(R * 0.3, R * 0.52, R * 0.32, R * 0.17); // 가슴 이름표
  g.strokeStyle = '#8893ad'; g.lineWidth = 1; g.strokeRect(R * 0.3, R * 0.52, R * 0.32, R * 0.17);
  g.fillStyle = '#e9a03b'; g.fillRect(R * 0.34, R * 0.58, R * 0.2, R * 0.035);
  g.restore();

  // 2) 곱슬머리 뒤쪽 덩어리 (몸 밖으로 살짝 삐져나와서 곱슬곱슬한 실루엣이 됨)
  for (const c of [[-0.72, -0.36, 0.2], [-0.58, -0.66, 0.22], [-0.3, -0.84, 0.23], [0, -0.92, 0.24], [0.3, -0.84, 0.23], [0.58, -0.66, 0.22], [0.72, -0.36, 0.2]]) curl(c[0], c[1], c[2]);

  // 3) 얼굴 + 귀 + 볼
  g.fillStyle = '#ffe0c6';
  for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * R * 0.4, -R * 0.26, R * 0.07, R * 0.1, 0, 0, Math.PI * 2); g.fill(); }
  g.beginPath(); g.ellipse(0, -R * 0.3, R * 0.4, R * 0.38, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b98a6a'; g.lineWidth = 1; g.stroke();
  g.fillStyle = 'rgba(255, 140, 130, 0.32)';
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * R * 0.27, -R * 0.12, R * 0.07, 0, Math.PI * 2); g.fill(); }

  // 4) 이마를 덮는 곱슬 앞머리
  for (const c of [[-0.5, -0.5, 0.15], [-0.34, -0.62, 0.17], [-0.11, -0.68, 0.17], [0.12, -0.68, 0.17], [0.35, -0.62, 0.17], [0.5, -0.5, 0.15]]) curl(c[0], c[1], c[2]);

  // 5) 눈 + 동그란 안경 + 눈썹 + 미소 (가끔 눈을 깜빡임)
  const blink = Math.floor(t * 10) % 40 === 0;
  for (const sx of [-1, 1]) {
    const lx = sx * R * 0.2, ly = -R * 0.27, lr = R * 0.15;
    g.fillStyle = 'rgba(200, 230, 255, 0.35)';
    g.beginPath(); g.arc(lx, ly, lr, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a1a12';
    if (blink) g.fillRect(lx - lr * 0.5, ly, lr, 1.2); else { g.beginPath(); g.arc(lx, ly, lr * 0.32, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#1d1d24'; g.lineWidth = Math.max(1.3, R * 0.075); // 안경테
    g.beginPath(); g.arc(lx, ly, lr, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(255, 255, 255, 0.85)'; g.lineWidth = 1; g.lineCap = 'round'; // 렌즈 반짝임
    g.beginPath(); g.arc(lx, ly, lr * 0.62, 3.7, 4.5); g.stroke();
    g.strokeStyle = HAIR; g.lineWidth = 1.5; // 눈썹
    g.beginPath(); g.moveTo(lx - lr * 0.9, ly - lr * 1.4); g.lineTo(lx + lr * 0.9, ly - lr * 1.55); g.stroke();
  }
  g.strokeStyle = '#1d1d24'; g.lineWidth = 1.2; // 코걸이 + 안경 다리
  g.beginPath(); g.moveTo(-R * 0.05, -R * 0.28); g.lineTo(R * 0.05, -R * 0.28);
  g.moveTo(-R * 0.35, -R * 0.28); g.lineTo(-R * 0.42, -R * 0.27); g.moveTo(R * 0.35, -R * 0.28); g.lineTo(R * 0.42, -R * 0.27); g.stroke();
  g.strokeStyle = '#a8553a'; g.lineWidth = 1.6; g.lineCap = 'round'; // 수줍은 미소
  g.beginPath(); g.moveTo(-R * 0.1, -R * 0.07); g.quadraticCurveTo(0, R * 0.0, R * 0.1, -R * 0.07); g.stroke();
}

function drawTeacherLook(g, R, t) {
  g.save();
  g.beginPath(); g.arc(0, 0, R - 0.5, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#2f3d63'; // 네이비 재킷
  g.fillRect(-R, -R, R * 2, R * 2);
  g.fillStyle = '#4b2e1c'; // 어깨까지 내려오는 긴 머리 (얼굴 뒤)
  g.beginPath(); g.ellipse(0, -R * 0.3, R * 0.66, R * 0.7, 0, 0, Math.PI * 2); g.fill();
  g.fillRect(-R * 0.66, -R * 0.3, R * 1.32, R * 0.55);
  g.fillStyle = '#ffffff'; // 흰 블라우스 (V자 깃)
  g.beginPath(); g.moveTo(-R * 0.34, R * 0.12); g.lineTo(R * 0.34, R * 0.12); g.lineTo(0, R); g.closePath(); g.fill();
  g.strokeStyle = '#1b2440'; g.lineWidth = 1.3;
  g.beginPath(); g.moveTo(-R * 0.34, R * 0.12); g.lineTo(0, R); g.moveTo(R * 0.34, R * 0.12); g.lineTo(0, R); g.stroke();
  g.fillStyle = '#ffe3cf'; // 목
  g.fillRect(-R * 0.13, -R * 0.02, R * 0.26, R * 0.2);
  g.fillStyle = '#d6334f'; // 붉은 리본
  g.beginPath(); g.moveTo(0, R * 0.2); g.lineTo(-R * 0.24, R * 0.1); g.lineTo(-R * 0.24, R * 0.32); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(0, R * 0.2); g.lineTo(R * 0.24, R * 0.1); g.lineTo(R * 0.24, R * 0.32); g.closePath(); g.fill();
  g.fillStyle = '#a3203a';
  g.beginPath(); g.arc(0, R * 0.2, R * 0.07, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#ffffff'; // 가슴 이름표
  g.fillRect(R * 0.22, R * 0.5, R * 0.34, R * 0.18);
  g.strokeStyle = '#8893ad'; g.lineWidth = 1;
  g.strokeRect(R * 0.22, R * 0.5, R * 0.34, R * 0.18);
  g.fillStyle = '#d6334f';
  g.fillRect(R * 0.26, R * 0.56, R * 0.22, R * 0.035);
  g.fillStyle = '#ffe3cf'; // 얼굴
  g.beginPath(); g.ellipse(0, -R * 0.3, R * 0.4, R * 0.38, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#b98a6a'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#4b2e1c'; // 한쪽으로 넘긴 앞머리
  g.beginPath();
  g.moveTo(-R * 0.44, -R * 0.28);
  g.quadraticCurveTo(-R * 0.5, -R * 0.8, 0, -R * 0.78);
  g.quadraticCurveTo(R * 0.5, -R * 0.8, R * 0.44, -R * 0.28);
  g.quadraticCurveTo(R * 0.3, -R * 0.5, R * 0.02, -R * 0.5);
  g.quadraticCurveTo(-R * 0.2, -R * 0.56, -R * 0.44, -R * 0.28);
  g.closePath(); g.fill();
  g.fillStyle = 'rgba(255, 140, 150, 0.35)'; // 볼터치
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * R * 0.27, -R * 0.17, R * 0.07, 0, Math.PI * 2); g.fill(); }
  const blink = Math.floor(t * 10) % 40 === 0; // 가끔 눈을 깜빡임
  for (const sx of [-1, 1]) { // 안경과 눈
    const lx = sx * R * 0.17, ly = -R * 0.28, lr = R * 0.13;
    g.fillStyle = 'rgba(200, 230, 255, 0.35)';
    g.beginPath(); g.arc(lx, ly, lr, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2a2a33'; g.lineWidth = 1.4; g.stroke();
    g.fillStyle = '#2a1a12';
    if (blink) { g.fillRect(lx - lr * 0.5, ly, lr, 1.2); } else { g.beginPath(); g.arc(lx, ly, lr * 0.3, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = '#4b2e1c'; g.lineWidth = 1.2; // 눈썹
    g.beginPath(); g.moveTo(lx - lr, ly - lr * 1.35); g.lineTo(lx + lr, ly - lr * 1.5); g.stroke();
  }
  g.strokeStyle = '#2a2a33'; g.lineWidth = 1.2; // 안경 다리와 코걸이
  g.beginPath(); g.moveTo(-R * 0.04, -R * 0.28); g.lineTo(R * 0.04, -R * 0.28);
  g.moveTo(-R * 0.3, -R * 0.28); g.lineTo(-R * 0.4, -R * 0.3); g.moveTo(R * 0.3, -R * 0.28); g.lineTo(R * 0.4, -R * 0.3); g.stroke();
  g.strokeStyle = '#d6334f'; g.lineWidth = 1.8; g.lineCap = 'round'; // 붉은 입술 미소
  g.beginPath(); g.moveTo(-R * 0.1, -R * 0.1); g.quadraticCurveTo(0, -R * 0.03, R * 0.1, -R * 0.1); g.stroke();
  g.fillStyle = '#f5c542'; // 금색 귀걸이
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(sx * R * 0.41, -R * 0.1, R * 0.04, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

function drawComedownPreview(canvasEl) {
  const g = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  const t = Date.now() / 1000;
  g.clearRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const circle = (x, y, R, c1, c2, line, txt, fs, col) => {
    g.save(); g.translate(x, y);
    g.shadowColor = c2; g.shadowBlur = 14;
    const cg = g.createRadialGradient(-R * 0.3, -R * 0.3, 1, 0, 0, R);
    cg.addColorStop(0, '#fff'); cg.addColorStop(1, c1);
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0; g.lineWidth = 3; g.strokeStyle = line; g.stroke();
    g.font = `bold ${fs}px sans-serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.fillStyle = col;
    txt.forEach((s, i) => { const yy = (i - (txt.length - 1) / 2) * fs * 1.05; g.strokeText(s, 0, yy); g.fillText(s, 0, yy); });
    g.restore();
  };
  g.save(); g.translate(88, 92 + Math.sin(t * 3) * 4); drawComedownPaper(g, 'pow', 66); g.restore(); // 1타: A4 용지 "2의 거듭제곱"
  g.save(); g.translate(232, 92 + Math.sin(t * 3 + 1) * 4); drawComedownPaper(g, 'reflect', 66); g.restore(); // 2타: 반성문 "회복적 성찰문"
  // 명보 직사각형
  g.save(); g.translate(88, 214 + Math.sin(t * 3 + 2) * 4);
  g.shadowColor = 'rgba(255,190,60,0.9)'; g.shadowBlur = 14;
  const rg = g.createLinearGradient(0, -36, 0, 36); rg.addColorStop(0, '#fff3c4'); rg.addColorStop(1, '#f0b429');
  g.fillStyle = rg; g.fillRect(-62, -36, 124, 72); g.shadowBlur = 0;
  g.lineWidth = 3; g.strokeStyle = '#8a4b08'; g.strokeRect(-62, -36, 124, 72);
  g.font = 'bold 44px sans-serif'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.fillStyle = '#5a2a00';
  g.strokeText('명보', 0, 2); g.fillText('명보', 0, 2);
  g.restore();
  // 궁극기: 내려와 소용돌이
  g.save(); g.translate(232, 214);
  g.fillStyle = 'rgba(255,90,70,0.22)'; g.beginPath(); g.arc(0, 0, 60, 0, Math.PI * 2); g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,150,120,0.85)'; g.stroke();
  g.lineCap = 'round';
  for (let arm = 0; arm < 4; arm++) {
    g.strokeStyle = 'rgba(255,190,170,0.9)'; g.lineWidth = 6; g.beginPath();
    for (let i = 0; i <= 20; i++) { const a = t * 3 + arm * Math.PI / 2 + i * 0.16, r = 6 + i * 2.6; i ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    g.stroke();
  }
  g.font = '900 28px sans-serif'; g.lineWidth = 7; g.strokeStyle = '#4a0d08'; g.shadowColor = 'rgba(255,80,50,0.9)'; g.shadowBlur = 10;
  g.strokeText('내려와', 0, 0); g.shadowBlur = 0; g.fillStyle = '#fff6d8'; g.fillText('내려와', 0, 0);
  g.restore();
}

// 1타: 날아가는 발 (발등 + 5개의 발가락 + 도복 바지단 + 뒤로 남는 발차기 궤적)
function drawFootKickBullet(b) {
  const r = b.radius;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.vy || 0, b.vx || 1));
  const sw = ctx.createLinearGradient(-r * 5, 0, -r * 1.5, 0);
  sw.addColorStop(0, 'rgba(255, 190, 110, 0)');
  sw.addColorStop(1, 'rgba(255, 220, 160, 0.55)');
  ctx.fillStyle = sw;
  ctx.beginPath(); ctx.moveTo(-r * 5, 0); ctx.lineTo(-r * 1.5, -r * 0.8); ctx.lineTo(-r * 1.5, r * 0.8); ctx.closePath(); ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1, r * 0.14);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8f8b7e'; // 도복 바지단
  ctx.beginPath(); ctx.rect(-r * 2.4, -r * 0.8, r * 1.1, r * 1.6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#efbd93'; ctx.strokeStyle = '#7a4a2c'; // 발
  ctx.beginPath();
  ctx.moveTo(-r * 1.3, -r * 0.65);
  ctx.quadraticCurveTo(r * 0.4, -r * 0.95, r * 1.45, -r * 0.5);
  ctx.lineTo(r * 1.45, r * 0.55);
  ctx.quadraticCurveTo(r * 0.3, r * 0.9, -r * 1.3, r * 0.65);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  const toes = [[-0.42, 0.3], [-0.14, 0.24], [0.1, 0.22], [0.31, 0.2], [0.5, 0.17]];
  for (let i = 0; i < toes.length; i++) {
    ctx.beginPath(); ctx.arc(r * (1.5 + (i === 0 ? 0.04 : 0)), r * toes[i][0] * 1.1, r * toes[i][1], 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// 2타: 주먹 / 3타: 불주먹 (fire = true: 주먹 뒤로 불꽃이 활활 타오름)
function drawFistBullet(b, fire) {
  const now = Date.now();
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  const fr = fire ? b.radius * 0.62 : b.radius; // 불주먹은 판정 원(소용돌이 크기)보다 주먹을 작게 그리고 불꽃이 나머지를 채움
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(ang);
  if (fire) {
    const R = b.radius;
    const gl = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
    gl.addColorStop(0, 'rgba(255, 230, 120, 0.55)');
    gl.addColorStop(0.6, 'rgba(255, 110, 20, 0.3)');
    gl.addColorStop(1, 'rgba(255, 60, 0, 0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 9; i++) { // 뒤쪽으로 흩날리는 불꽃 혀
      const k = i / 8;
      const fl = 0.7 + 0.4 * Math.sin(now / 60 + i * 2.1 + (b.id || 0));
      const y0 = (k - 0.5) * R * 1.3;
      const len = R * (0.9 + 0.7 * (1 - Math.abs(k - 0.5) * 1.4)) * fl;
      ctx.fillStyle = i % 2 ? 'rgba(255, 190, 50, 0.85)' : 'rgba(255, 90, 20, 0.85)';
      ctx.beginPath();
      ctx.moveTo(-R * 0.2, y0 - R * 0.14);
      ctx.quadraticCurveTo(-R * 0.7, y0 - R * 0.08, -R * 0.2 - len, y0 + (prand(Math.floor(now / 70), i + (b.id || 0)) - 0.5) * R * 0.3);
      ctx.quadraticCurveTo(-R * 0.7, y0 + R * 0.08, -R * 0.2, y0 + R * 0.14);
      ctx.closePath(); ctx.fill();
    }
  } else {
    const sw = ctx.createLinearGradient(-fr * 4, 0, -fr * 1.6, 0);
    sw.addColorStop(0, 'rgba(255, 255, 255, 0)');
    sw.addColorStop(1, 'rgba(255, 255, 255, 0.5)');
    ctx.fillStyle = sw;
    ctx.beginPath(); ctx.moveTo(-fr * 4, 0); ctx.lineTo(-fr * 1.6, -fr * 0.8); ctx.lineTo(-fr * 1.6, fr * 0.8); ctx.closePath(); ctx.fill();
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(1.2, fr * 0.14);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8f8b7e'; // 도복 소매 + 검은 띠 한 줄
  ctx.beginPath(); ctx.rect(-fr * 1.9, -fr * 0.85, fr * 0.9, fr * 1.7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#14141a'; ctx.fillRect(-fr * 1.55, -fr * 0.85, fr * 0.2, fr * 1.7);
  ctx.fillStyle = '#efbd93'; ctx.strokeStyle = '#7a4a2c'; // 손등
  ctx.beginPath(); ctx.rect(-fr * 1.0, -fr * 0.8, fr * 1.6, fr * 1.6); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) { // 말아 쥔 네 손가락 마디
    ctx.beginPath(); ctx.arc(fr * 0.62, (-0.6 + i * 0.4) * fr, fr * 0.27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(fr * 0.15, fr * 0.78, fr * 0.5, fr * 0.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); // 엄지
  ctx.restore();
}

// 궁극기: 불회오리 (회전하는 불꽃 소용돌이 + 위로 치솟는 불꽃 혀 + 불똥) - 크기는 b.radius 를 따라감
function drawFireTornado(b) {
  const now = Date.now();
  const R = b.radius;
  ctx.save();
  ctx.translate(b.x, b.y);
  const gl = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R * 1.15);
  gl.addColorStop(0, 'rgba(255, 220, 90, 0.5)');
  gl.addColorStop(0.65, 'rgba(255, 100, 20, 0.3)');
  gl.addColorStop(1, 'rgba(255, 50, 0, 0)');
  ctx.fillStyle = gl;
  ctx.beginPath(); ctx.arc(0, 0, R * 1.15, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 150, 50, 0.8)';
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  drawVortexShape(b.x, b.y, R, now / 130, 'rgba(255, 120, 30, 0.95)', 4);
  drawVortexShape(b.x, b.y, R * 0.62, -now / 85, 'rgba(255, 215, 80, 0.95)', 3);
  ctx.save();
  ctx.translate(b.x, b.y);
  const st = Math.floor(now / 65);
  for (let k = 0; k < 9; k++) { // 바깥으로 뻗는 불꽃 혀
    const a = prand(st * 0.37, k + (b.id || 0)) * Math.PI * 2;
    const len = R * (0.7 + 0.4 * prand(st, k + 11));
    ctx.fillStyle = k % 2 ? 'rgba(255, 210, 70, 0.9)' : 'rgba(255, 80, 20, 0.85)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.2) * R * 0.25, Math.sin(a - 0.2) * R * 0.25);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.2) * R * 0.25, Math.sin(a + 0.2) * R * 0.25);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 245, 190, 0.95)';
  for (let i = 0; i < 9; i++) { // 도는 불똥
    const a = now / 190 + (i / 9) * Math.PI * 2;
    const rr = R * (0.5 + 0.45 * ((i * 0.41) % 1));
    ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// 가젯 점프 착지: 불꽃 폭발 (바닥 불길 번짐 + 사방으로 뻗는 불꽃 혀 + 충격 고리 + 중앙 섬광 + 튀는 불똥). 범위 = e.radius
// ===== 악마 스킨 (보들보들 민물고기) =====
// 악마의 어둠 오라: 몸 주위를 감싸는 검붉은 연기 혀 + 도는 마법진 점선 고리 + 위로 피어오르는 불씨 (g: 2d context, 원점 = 몸 중심)
function drawDevilAuraG(g, R, t) {
  g.save();
  const pu = 0.85 + 0.15 * Math.sin(t * 3.5);
  const glow = g.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 2.1 * pu);
  glow.addColorStop(0, 'rgba(200, 20, 70, 0.5)');
  glow.addColorStop(0.55, 'rgba(95, 10, 110, 0.26)');
  glow.addColorStop(1, 'rgba(40, 0, 60, 0)');
  g.fillStyle = glow;
  g.beginPath(); g.arc(0, 0, R * 2.1 * pu, 0, Math.PI * 2); g.fill();
  const tongues = (n, spin, base, len, halfW, colorFn, ph) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * spin;
      const fl = 0.65 + 0.45 * Math.sin(t * 7 + i * 2.1 + ph);
      const bx = Math.cos(a) * R * base, by = Math.sin(a) * R * base;
      const L = R * (base + len * fl);
      const sway = Math.sin(t * 5 + i * 1.7 + ph) * 0.22;
      const tx = Math.cos(a + sway) * L, ty = Math.sin(a + sway) * L;
      const nx = -Math.sin(a) * R * halfW, ny = Math.cos(a) * R * halfW;
      g.fillStyle = colorFn(fl);
      g.beginPath(); g.moveTo(bx + nx, by + ny); g.quadraticCurveTo(bx * 1.2 + nx * 0.3, by * 1.2 + ny * 0.3, tx, ty); g.quadraticCurveTo(bx * 1.2 - nx * 0.3, by * 1.2 - ny * 0.3, bx - nx, by - ny); g.closePath(); g.fill();
    }
  };
  tongues(11, 0.4, 0.92, 0.8, 0.22, (fl) => `rgba(25, 0, 35, ${0.5 + 0.15 * fl})`, 0);                          // 바깥 검은 연기
  tongues(8, -0.6, 0.92, 0.55, 0.16, (fl) => `rgba(${120 + Math.floor(60 * fl)}, 10, 80, 0.6)`, 1.3);           // 중간 자줏빛 연기
  tongues(6, 0.8, 0.92, 0.32, 0.1, (fl) => `rgba(255, ${40 + Math.floor(50 * fl)}, 90, 0.7)`, 2.4);             // 안쪽 붉은 불길
  g.strokeStyle = 'rgba(255, 60, 110, 0.65)';  // 도는 마법진 점선 고리
  g.lineWidth = Math.max(1, R * 0.05);
  g.setLineDash([R * 0.26, R * 0.2]);
  g.lineDashOffset = -t * R * 1.1;
  g.beginPath(); g.arc(0, 0, R * 1.35, 0, Math.PI * 2); g.stroke();
  g.setLineDash([]);
  for (let i = 0; i < 11; i++) {  // 피어오르는 불씨
    const ph = (t * 0.5 + i * 0.0909) % 1;
    const hx = Math.sin(i * 12.9898 + 3.1) * 43758.5453; const rx = hx - Math.floor(hx);
    const x = (rx - 0.5) * R * 2.1 + Math.sin(t * 3 + i) * R * 0.12;
    const y = R * 0.9 - ph * R * 2.7;
    g.fillStyle = `rgba(255, ${70 - Math.floor(40 * ph)}, ${110 - Math.floor(50 * ph)}, ${(1 - ph) * 0.9})`;
    g.beginPath(); g.arc(x, y, R * 0.07 * (1 - ph * 0.7), 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
// 박쥐 날개 + 뾰족한 꼬리 (몸 뒤에 그려짐)
function drawDevilWingsTailG(g, R, t) {
  const flap = Math.sin(t * 3.2) * R * 0.18;
  const wag = Math.sin(t * 2.6) * R * 0.3;
  g.save();
  // 꼬리
  g.strokeStyle = '#3a0612'; g.lineWidth = Math.max(2, R * 0.16); g.lineCap = 'round';
  g.beginPath(); g.moveTo(R * 0.35, R * 0.75); g.bezierCurveTo(R * 1.1, R * 1.1 + wag, R * 1.9, R * 0.6 + wag, R * 1.75, R * 0.05 + wag * 0.5); g.stroke();
  const tx = R * 1.75, ty = R * 0.05 + wag * 0.5;
  g.fillStyle = '#d4153a'; g.strokeStyle = '#2a0008'; g.lineWidth = Math.max(1, R * 0.05);
  g.beginPath(); g.moveTo(tx, ty - R * 0.36); g.lineTo(tx + R * 0.18, ty + R * 0.06); g.lineTo(tx, ty - R * 0.02); g.lineTo(tx - R * 0.18, ty + R * 0.06); g.closePath(); g.fill(); g.stroke();
  // 날개 (좌우 대칭)
  for (const s of [-1, 1]) {
    g.save();
    g.scale(s, 1);
    const tipX = R * 2.15, tipY = -R * 1.35 - flap;
    g.fillStyle = 'rgba(72, 6, 30, 0.93)';
    g.strokeStyle = '#15000a'; g.lineWidth = Math.max(1.5, R * 0.07);
    g.beginPath();
    g.moveTo(R * 0.6, -R * 0.15);
    g.lineTo(tipX, tipY);
    g.quadraticCurveTo(R * 1.95, -R * 0.55 - flap * 0.4, R * 2.0, -R * 0.05 - flap * 0.3);
    g.quadraticCurveTo(R * 1.6, -R * 0.1, R * 1.65, R * 0.5);
    g.quadraticCurveTo(R * 1.25, R * 0.15, R * 1.2, R * 0.75);
    g.quadraticCurveTo(R * 0.95, R * 0.3, R * 0.6, R * 0.3);
    g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255, 70, 100, 0.55)'; g.lineWidth = Math.max(1, R * 0.045);
    for (const [ex, ey] of [[R * 2.0, -R * 0.05 - flap * 0.3], [R * 1.65, R * 0.5], [R * 1.2, R * 0.75]]) {
      g.beginPath(); g.moveTo(R * 0.7, -R * 0.1); g.lineTo(ex, ey); g.stroke();
    }
    g.restore();
  }
  g.restore();
}
// 악마 얼굴: 뿔 / 화난 눈썹과 번뜩이는 노란 눈 / 송곳니 웃음 / 이마의 붉은 문양 (조준 방향과 상관없이 정면)
function drawDevilFaceG(g, R, t) {
  g.save();
  g.lineJoin = 'round';
  // 뿔
  for (const s of [-1, 1]) {
    g.save(); g.scale(s, 1);
    const hg = g.createLinearGradient(R * 0.3, -R * 0.7, R * 1.0, -R * 1.85);
    hg.addColorStop(0, '#2a0008'); hg.addColorStop(0.55, '#7b0d1e'); hg.addColorStop(1, '#ff6a4a');
    g.fillStyle = hg; g.strokeStyle = '#1a0006'; g.lineWidth = Math.max(1.2, R * 0.06);
    g.beginPath();
    g.moveTo(R * 0.12, -R * 0.8);
    g.quadraticCurveTo(R * 0.35, -R * 1.55, R * 1.0, -R * 1.85);
    g.quadraticCurveTo(R * 0.8, -R * 1.25, R * 0.66, -R * 0.62);
    g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  // 이마 문양
  g.save();
  g.shadowColor = 'rgba(255, 40, 80, 1)'; g.shadowBlur = R * 0.4;
  g.strokeStyle = `rgba(255, 70, 100, ${0.75 + 0.2 * Math.sin(t * 4)})`; g.lineWidth = Math.max(1.2, R * 0.07);
  g.beginPath(); g.moveTo(0, -R * 0.78); g.lineTo(R * 0.12, -R * 0.58); g.lineTo(0, -R * 0.38); g.lineTo(-R * 0.12, -R * 0.58); g.closePath(); g.stroke();
  g.restore();
  // 눈썹 + 눈
  for (const s of [-1, 1]) {
    g.strokeStyle = '#1a0006'; g.lineWidth = Math.max(2, R * 0.13); g.lineCap = 'round';
    g.beginPath(); g.moveTo(s * R * 0.1, -R * 0.2); g.lineTo(s * R * 0.72, -R * 0.5); g.stroke();
    g.save();
    g.translate(s * R * 0.4, -R * 0.1);
    g.rotate(-s * 0.4);
    g.shadowColor = '#ffcc00'; g.shadowBlur = R * 0.5;
    g.fillStyle = '#ffd23a';
    g.beginPath(); g.ellipse(0, 0, R * 0.27, R * 0.15, 0, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#12000a';
    g.beginPath(); g.ellipse(0, 0, R * 0.05, R * 0.14, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // 입 + 송곳니
  g.fillStyle = '#14000a';
  g.beginPath(); g.moveTo(-R * 0.42, R * 0.28); g.quadraticCurveTo(0, R * 0.72, R * 0.42, R * 0.28); g.quadraticCurveTo(0, R * 0.4, -R * 0.42, R * 0.28); g.fill();
  g.fillStyle = '#fff6e8';
  for (const x of [-R * 0.2, R * 0.2]) {
    g.beginPath(); g.moveTo(x - R * 0.07, R * 0.34); g.lineTo(x + R * 0.07, R * 0.34); g.lineTo(x, R * 0.54); g.closePath(); g.fill();
  }
  g.restore();
}
function drawDevilAura(p) {
  if (!p.alive) return;
  const t = Date.now() / 1000;
  ctx.save();
  ctx.translate(p.x, p.y);
  drawDevilAuraG(ctx, PLAYER_RADIUS, t);
  drawDevilWingsTailG(ctx, PLAYER_RADIUS, t);
  ctx.restore();
}
// 💎 스킨 상점 미리보기
function drawDevilPreview(canvasEl) {
  const g = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  const t = Date.now() / 1000;
  const R = W * 0.2;
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H * 0.58);
  drawDevilAuraG(g, R, t);
  drawDevilWingsTailG(g, R, t);
  g.fillStyle = '#4a0d1f'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  const sh = g.createRadialGradient(-R * 0.4, -R * 0.45, R * 0.1, 0, 0, R * 1.05);
  sh.addColorStop(0, 'rgba(255,255,255,0.35)'); sh.addColorStop(0.4, 'rgba(255,255,255,0.05)'); sh.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = sh; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#1a0006'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke();
  drawDevilFaceG(g, R, t);
  g.restore();
  g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ff7a96';
  g.fillText('😈 악마 😈', W / 2, H - 12);
}
// 기본공격(돌진/점프) 연출: 지나간 길을 따라 어둠의 연기와 붉은 기운이 번져 퍼짐
function drawDevilDash(e) {
  const maxLife = e.maxLife || 0.8;
  const prog = 1 - Math.max(0, Math.min(1, e.life / maxLife));
  const fade = 1 - prog;
  const dx = Math.cos(e.angle), dy = Math.sin(e.angle);
  const nx = -dy, ny = dx;
  const d = e.dist || 150;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(35, 0, 35, ${0.55 * fade})`;
  ctx.lineWidth = 22 * (0.7 + 0.6 * prog);
  ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + dx * d, e.y + dy * d); ctx.stroke();
  ctx.shadowColor = 'rgba(255, 40, 90, 1)'; ctx.shadowBlur = 12;
  ctx.strokeStyle = `rgba(255, 50, 95, ${0.55 * fade})`;
  ctx.lineWidth = 5 * fade + 1;
  ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + dx * d, e.y + dy * d); ctx.stroke();
  ctx.shadowBlur = 0;
  for (let i = 0; i < 11; i++) {  // 사방으로 퍼지는 연기
    const k = i / 10;
    const spread = (10 + 36 * prog) * Math.sin(i * 5.3 + 1.2);
    const px = e.x + dx * d * k + nx * spread;
    const py = e.y + dy * d * k + ny * spread;
    const r = (8 + 22 * prog) * (0.65 + 0.35 * Math.sin(i * 2.1 + 0.5));
    ctx.fillStyle = i % 2 ? `rgba(100, 12, 80, ${0.4 * fade})` : `rgba(22, 0, 24, ${0.5 * fade})`;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 9; i++) {  // 붉은 불씨
    const k = (i + 0.5) / 9;
    const lift = prog * (18 + 14 * Math.sin(i * 3.7));
    const px = e.x + dx * d * k + nx * Math.sin(i * 7.1) * (12 + 24 * prog);
    const py = e.y + dy * d * k + ny * Math.sin(i * 7.1) * (12 + 24 * prog) - lift;
    ctx.fillStyle = `rgba(255, ${60 + (i % 3) * 25}, 100, ${fade})`;
    ctx.beginPath(); ctx.arc(px, py, 3.2 * fade + 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// 물/덤불에서 점프해 착지했을 때: 악마의 기운이 소용돌이치며 폭발하듯 사방으로 퍼짐
function drawDevilBlast(e) {
  const maxLife = e.maxLife || 0.85;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - Math.min(1, t / 0.5), 3);
  const fade = t < 0.45 ? 1 : Math.max(0, (1 - t) / 0.55);
  const R = e.radius;
  const seed = e.id || 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.3);
  glow.addColorStop(0, `rgba(255, 70, 110, ${0.8 * fade})`);
  glow.addColorStop(0.4, `rgba(120, 10, 90, ${0.6 * fade})`);
  glow.addColorStop(1, 'rgba(30, 0, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, R * (0.4 + 0.9 * ease), 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {  // 소용돌이치는 연기 촉수
    const a = (i / 8) * Math.PI * 2 + seed * 0.37 + t * 2.2;
    const len = R * (0.5 + 0.8 * ease);
    ctx.strokeStyle = i % 2 ? `rgba(255, 50, 95, ${0.7 * fade})` : `rgba(28, 0, 30, ${0.85 * fade})`;
    ctx.lineWidth = 9 * (1 - t) + 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * R * 0.1, Math.sin(a) * R * 0.1);
    ctx.quadraticCurveTo(Math.cos(a + 0.7) * len * 0.6, Math.sin(a + 0.7) * len * 0.6, Math.cos(a + 0.25) * len, Math.sin(a + 0.25) * len);
    ctx.stroke();
  }
  for (let i = 0; i < 6; i++) {  // 뿔 모양 가시 6개가 방사형으로 뻗음
    const a = (i / 6) * Math.PI * 2 + seed * 0.2;
    const len = R * (0.35 + 0.75 * ease), w = 0.14;
    ctx.fillStyle = `rgba(160, 15, 45, ${0.9 * fade})`;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - w) * R * 0.12, Math.sin(a - w) * R * 0.12);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + w) * R * 0.12, Math.sin(a + w) * R * 0.12);
    ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.shadowColor = 'rgba(255, 40, 90, 1)'; ctx.shadowBlur = 14;
  for (const [scale, wid, col] of [[1, 8, '#d4153a'], [0.66, 4, '#ff8aa6']]) {
    ctx.lineWidth = wid * (1 - t) + 2;
    ctx.strokeStyle = col;
    ctx.beginPath(); ctx.arc(0, 0, R * scale * (0.25 + 0.8 * ease), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  if (t < 0.3) {
    ctx.fillStyle = `rgba(255, 210, 230, ${(1 - t / 0.3) * 0.9})`;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.3 * (1 - t / 0.3) + 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// 암습 명중: 맞은 적 위치에 붉은 칼자국 + "암습!" 글씨 (은신 후 첫 기본공격의 추가피해가 들어갔을 때)
function drawStealthStrike(e) {
  const maxLife = e.maxLife || 0.6;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const fade = 1 - t;
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255, 40, 70, 1)'; ctx.shadowBlur = 12;
  const L = 52 * (0.5 + 0.5 * Math.min(1, t / 0.25));
  for (const [ang, off] of [[-0.8, -6], [0.8, 6], [-0.15, 0]]) {
    ctx.save(); ctx.rotate(ang); ctx.translate(0, off);
    ctx.strokeStyle = `rgba(255, 40, 70, ${0.9 * fade})`; ctx.lineWidth = 7 * fade + 1;
    ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
    ctx.strokeStyle = `rgba(255, 235, 235, ${fade})`; ctx.lineWidth = 2.5 * fade + 0.5;
    ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center';
  const ty = -34 - 26 * t;
  ctx.lineWidth = 3; ctx.strokeStyle = `rgba(30, 0, 10, ${fade})`; ctx.strokeText('암습!', 0, ty);
  ctx.fillStyle = `rgba(255, 70, 90, ${fade})`; ctx.fillText('암습!', 0, ty);
  ctx.restore();
}
// ===== 경찰 스킨 (짭새) =====
function drawPoliceStarG(g, cx, cy, r, fill, stroke) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  g.fillStyle = fill; g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = Math.max(1, r * 0.15); g.stroke(); }
}
// 경찰 제복 외형 (g: 2d context, 원점 = 몸 중심, 조준 방향과 상관없이 정면)
function drawPoliceOfficerG(g, R, t) {
  g.save();
  // 몸통 안쪽만 그리도록 잘라서 제복(셔츠/넥타이/배지/견장)을 그림
  g.save();
  g.beginPath(); g.arc(0, 0, R - 0.5, 0, Math.PI * 2); g.clip();
  g.fillStyle = '#17234f'; g.fillRect(-R, R * 0.38, R * 2, R * 0.7);                 // 제복 상의
  g.fillStyle = '#e9eefc';                                                              // 흰 와이셔츠 깃
  g.beginPath(); g.moveTo(-R * 0.3, R * 0.38); g.lineTo(0, R * 0.78); g.lineTo(R * 0.3, R * 0.38); g.closePath(); g.fill();
  g.fillStyle = '#0c1233';                                                              // 검은 넥타이
  g.beginPath(); g.moveTo(-R * 0.08, R * 0.5); g.lineTo(R * 0.08, R * 0.5); g.lineTo(R * 0.12, R * 0.92); g.lineTo(0, R * 1.02); g.lineTo(-R * 0.12, R * 0.92); g.closePath(); g.fill();
  g.fillStyle = '#d9b43a';                                                              // 견장 (양 어깨)
  g.fillRect(-R * 0.98, R * 0.36, R * 0.4, R * 0.14);
  g.fillRect(R * 0.58, R * 0.36, R * 0.4, R * 0.14);
  g.restore();
  drawPoliceStarG(g, -R * 0.5, R * 0.62, R * 0.2, '#ffd447', '#8a6a10');                // 가슴 배지
  // 경찰 모자: 둥근 모자 + 머리띠 + 챙 + 금빛 배지
  g.fillStyle = '#1b2a6b'; g.strokeStyle = '#0a1030'; g.lineWidth = Math.max(1.2, R * 0.06); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-R * 0.82, -R * 0.45); g.bezierCurveTo(-R * 0.8, -R * 1.25, R * 0.8, -R * 1.25, R * 0.82, -R * 0.45); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#0d1538'; g.fillRect(-R * 0.84, -R * 0.62, R * 1.68, R * 0.2);          // 모자 띠
  g.fillStyle = '#05081c';                                                              // 챙
  g.beginPath(); g.ellipse(0, -R * 0.42, R * 0.88, R * 0.22, 0, 0, Math.PI); g.fill();
  drawPoliceStarG(g, 0, -R * 0.84, R * 0.2, '#ffd447', '#8a6a10');                      // 모자 배지
  // 선글라스 + 유리 반사
  g.fillStyle = '#07070f';
  for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * R * 0.34, -R * 0.1, R * 0.3, R * 0.2, 0, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = '#07070f'; g.lineWidth = Math.max(1.5, R * 0.07);
  g.beginPath(); g.moveTo(-R * 0.1, -R * 0.12); g.lineTo(R * 0.1, -R * 0.12); g.stroke();
  g.strokeStyle = 'rgba(255, 255, 255, 0.75)'; g.lineWidth = Math.max(1, R * 0.05); g.lineCap = 'round';
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * R * 0.46, -R * 0.2); g.lineTo(sx * R * 0.3, -R * 0.08); g.stroke(); }
  // 입 (살짝 올라간 입꼬리)
  g.strokeStyle = '#1a0f12'; g.lineWidth = Math.max(1.5, R * 0.08);
  g.beginPath(); g.moveTo(-R * 0.22, R * 0.28); g.quadraticCurveTo(0, R * 0.38, R * 0.26, R * 0.2); g.stroke();
  g.restore();
}
// 경광등: 몸 주위에서 빨강/파랑이 번갈아 번쩍이는 후광 (g: 원점 = 몸 중심)
function drawPoliceSirenG(g, R, t) {
  const phase = Math.floor(t * 4.5) % 2; // 0 = 빨강 강조, 1 = 파랑 강조
  g.save();
  g.rotate(t * 0.8);
  for (const [side, col, on] of [[-1, '255, 40, 60', phase === 0], [1, '50, 110, 255', phase === 1]]) {
    const a = on ? 0.6 : 0.15;
    const gr = g.createRadialGradient(side * R * 0.9, 0, R * 0.2, side * R * 0.9, 0, R * 1.5);
    gr.addColorStop(0, `rgba(${col}, ${a})`);
    gr.addColorStop(1, `rgba(${col}, 0)`);
    g.fillStyle = gr;
    g.beginPath(); g.arc(side * R * 0.9, 0, R * 1.5, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function drawPoliceFx(p) {
  if (!p.alive) return;
  const t = Date.now() / 1000;
  ctx.save();
  ctx.translate(p.x, p.y);
  drawPoliceSirenG(ctx, PLAYER_RADIUS, t);
  if (p.dashing) {
    // 궁극기 돌진 중: 빨강/파랑으로 번갈아 번쩍이는 경광등 잔상 + 뒤로 길게 뻗는 불빛줄기 + 앞쪽 충격 섬광
    const flash = Math.floor(Date.now() / 55) % 2;
    ctx.rotate(p.angle);
    for (let i = 1; i <= 5; i++) {
      ctx.globalAlpha = 0.34 * (1 - i / 6);
      ctx.fillStyle = (i + flash) % 2 ? '#ff3b4a' : '#3b82ff';
      ctx.beginPath(); ctx.arc(-i * 36, 0, PLAYER_RADIUS, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const [off, c0, c1] of [[-9, 'rgba(255, 70, 90, 0.85)', 'rgba(255, 70, 90, 0)'], [9, 'rgba(80, 140, 255, 0.85)', 'rgba(80, 140, 255, 0)']]) {
      const tr = ctx.createLinearGradient(0, 0, -230, 0);
      tr.addColorStop(0, flash ? c0 : c1.replace('0)', '0.35)')); tr.addColorStop(1, c1);
      ctx.fillStyle = tr;
      ctx.beginPath(); ctx.moveTo(0, off - 7); ctx.lineTo(-230, off - 2); ctx.lineTo(-230, off + 2); ctx.lineTo(0, off + 7); ctx.closePath(); ctx.fill();
    }
    const fg = ctx.createRadialGradient(PLAYER_RADIUS, 0, 2, PLAYER_RADIUS, 0, 44);
    fg.addColorStop(0, flash ? 'rgba(255, 220, 225, 0.9)' : 'rgba(210, 225, 255, 0.9)');
    fg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.arc(PLAYER_RADIUS, 0, 44, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// 기본공격: 빨간색 빛 (날아가는 방향으로 길쭉한 붉은 빛줄기 + 번쩍이는 후광 + 뒤로 흩날리는 불빛)
function drawRedLight(b) {
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  const r = b.radius;
  const L = r * 3.4, hw = r * 0.8;
  const t = Date.now() / 1000;
  const pulse = 0.8 + 0.2 * Math.sin(t * 28 + (b.id || 0));
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(ang);
  const trailLen = L * 2.4;
  const tg = ctx.createLinearGradient(-L / 2 - trailLen, 0, -L / 2, 0);
  tg.addColorStop(0, 'rgba(255, 30, 50, 0)'); tg.addColorStop(1, 'rgba(255, 60, 75, 0.7)');
  ctx.strokeStyle = tg; ctx.lineWidth = hw * 1.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-L / 2 - trailLen, 0); ctx.lineTo(-L / 2, 0); ctx.stroke();
  const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, L * 0.85 * pulse);
  gl.addColorStop(0, 'rgba(255, 170, 175, 0.85)'); gl.addColorStop(0.5, 'rgba(255, 50, 70, 0.4)'); gl.addColorStop(1, 'rgba(255, 20, 40, 0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, L * 0.85 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.shadowColor = 'rgba(255, 30, 55, 1)'; ctx.shadowBlur = 10;
  ctx.fillStyle = '#ff2a45';
  ctx.beginPath(); ctx.moveTo(L / 2, 0); ctx.quadraticCurveTo(L * 0.1, -hw * 1.15, -L / 2, 0); ctx.quadraticCurveTo(L * 0.1, hw * 1.15, L / 2, 0); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe4e8';
  ctx.beginPath(); ctx.moveTo(L * 0.4, 0); ctx.quadraticCurveTo(L * 0.1, -hw * 0.5, -L * 0.3, 0); ctx.quadraticCurveTo(L * 0.1, hw * 0.5, L * 0.4, 0); ctx.fill();
  for (let i = 0; i < 3; i++) { // 뒤로 흩날리는 작은 불빛
    const k = ((t * 2.2 + i * 0.33 + (b.id || 0) * 0.17) % 1);
    ctx.fillStyle = `rgba(255, ${90 + i * 30}, 110, ${0.8 * (1 - k)})`;
    ctx.beginPath(); ctx.arc(-L / 2 - k * trailLen * 0.8, Math.sin(i * 9 + k * 6) * hw * 1.2, r * 0.22 * (1 - k * 0.6), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// 궁극기 [질주] 연출: 돌진 길을 따라 빨강/파랑 경광등 불빛이 번쩍이고, 양옆에 폴리스 라인(노랑/검정 줄무늬)이 펼쳐졌다 사라지며, 도착 지점에서 경광등 충격파가 퍼짐
function drawPoliceDash(e) {
  const maxLife = e.maxLife || 1.0;
  const prog = 1 - Math.max(0, Math.min(1, e.life / maxLife));
  const fade = 1 - prog;
  const dx = Math.cos(e.angle), dy = Math.sin(e.angle);
  const nx = -dy, ny = dx;
  const d = e.dist || 235;
  const flash = Math.floor(Date.now() / 90) % 2;
  ctx.save();
  ctx.lineCap = 'butt';
  const reveal = Math.min(1, prog / 0.25); // 앞쪽 25% 동안 출발점에서 도착점까지 폴리스 라인이 쭉 펼쳐짐
  for (const side of [-1, 1]) {
    const x0 = e.x + nx * side * 24, y0 = e.y + ny * side * 24;
    const x1 = x0 + dx * d * reveal, y1 = y0 + dy * d * reveal;
    ctx.lineWidth = 7; ctx.strokeStyle = `rgba(20, 20, 20, ${0.85 * fade})`;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = `rgba(255, 214, 40, ${0.95 * fade})`;
    ctx.setLineDash([9, 9]);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = 10 * fade + 2; // 길 위로 번쩍이는 붉은/푸른 빛줄기
  ctx.strokeStyle = flash ? `rgba(255, 60, 80, ${0.6 * fade})` : `rgba(70, 130, 255, ${0.6 * fade})`;
  ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + dx * d, e.y + dy * d); ctx.stroke();
  for (let i = 0; i < 5; i++) { // 경광등 번쩍임 (빨강/파랑 번갈아)
    const k = (i + 0.5) / 5;
    const red = (i + flash) % 2 === 0;
    const gr = ctx.createRadialGradient(e.x + dx * d * k, e.y + dy * d * k, 0, e.x + dx * d * k, e.y + dy * d * k, 34);
    gr.addColorStop(0, red ? `rgba(255, 90, 105, ${0.8 * fade})` : `rgba(100, 150, 255, ${0.8 * fade})`);
    gr.addColorStop(1, red ? 'rgba(255, 40, 60, 0)' : 'rgba(60, 110, 255, 0)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.arc(e.x + dx * d * k, e.y + dy * d * k, 34, 0, Math.PI * 2); ctx.fill();
  }
  const ease = 1 - Math.pow(1 - Math.min(1, prog / 0.5), 3); // 도착 지점: 경광등 충격파 (빨강 + 파랑 이중 고리)
  ctx.shadowColor = 'rgba(255, 255, 255, 0.9)'; ctx.shadowBlur = 10;
  for (const [sc, col] of [[1, `rgba(255, 60, 80, ${0.85 * fade})`], [0.7, `rgba(80, 140, 255, ${0.85 * fade})`]]) {
    ctx.lineWidth = 6 * fade + 1; ctx.strokeStyle = col;
    ctx.beginPath(); ctx.arc(e.x + dx * d, e.y + dy * d, 70 * sc * (0.2 + 0.8 * ease), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
// 💎 스킨 상점 미리보기
function drawPolicePreview(canvasEl) {
  const g = canvasEl.getContext('2d');
  const W = canvasEl.width, H = canvasEl.height;
  const t = Date.now() / 1000;
  const R = W * 0.2;
  g.clearRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H * 0.6);
  drawPoliceSirenG(g, R, t);
  g.fillStyle = '#1f2f6b'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  const sh = g.createRadialGradient(-R * 0.4, -R * 0.45, R * 0.1, 0, 0, R * 1.05);
  sh.addColorStop(0, 'rgba(255,255,255,0.4)'); sh.addColorStop(0.4, 'rgba(255,255,255,0.05)'); sh.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = sh; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#0a1030'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke();
  drawPoliceOfficerG(g, R, t);
  for (let i = 0; i < 3; i++) { // 사이렌 원
    const a = t * 3.6 + (Math.PI * 2 * i) / 3, ox = Math.cos(a) * R * 1.55, oy = Math.sin(a) * R * 1.55;
    g.fillStyle = (Math.floor(t * 4.5) + i) % 2 === 0 ? '#ef2b3f' : '#3b82f6';
    g.beginPath(); g.arc(ox, oy, R * 0.17, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  }
  g.restore();
  g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ff7a86';
  g.fillText('🚨 경찰 🚨', W / 2, H - 12);
}
function drawJiujitsuBlast(e) {
  const maxLife = e.maxLife || 0.7;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - Math.min(1, t / 0.45), 3);
  const fade = t < 0.5 ? 1 : Math.max(0, (1 - t) / 0.5);
  const R = e.radius;
  const seed = e.id || 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
  glow.addColorStop(0, `rgba(255, 245, 190, ${0.95 * fade})`);
  glow.addColorStop(0.4, `rgba(255, 150, 40, ${0.65 * fade})`);
  glow.addColorStop(1, 'rgba(255, 60, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, R * (0.35 + 0.65 * ease), 0, Math.PI * 2); ctx.fill();
  const tongues = 12;
  for (let i = 0; i < tongues; i++) {
    const a = (i / tongues) * Math.PI * 2 + seed * 0.41;
    const len = R * (0.45 + 0.55 * ease) * (i % 2 ? 0.72 : 1);
    const w = 0.17;
    ctx.fillStyle = i % 2 ? `rgba(255, 210, 70, ${0.9 * fade})` : `rgba(255, 90, 20, ${0.9 * fade})`;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - w) * R * 0.12, Math.sin(a - w) * R * 0.12);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + w) * R * 0.12, Math.sin(a + w) * R * 0.12);
    ctx.closePath(); ctx.fill();
  }
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.shadowColor = 'rgba(255, 140, 30, 1)';
  ctx.shadowBlur = 14;
  for (const [scale, wid, col] of [[1, 9, '#ff9f1c'], [0.68, 5, '#ffe29a']]) {
    ctx.lineWidth = wid * (1 - t) + 2;
    ctx.strokeStyle = col;
    ctx.beginPath(); ctx.arc(0, 0, R * scale * (0.25 + 0.75 * ease), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  if (t < 0.35) { // 중앙 섬광
    ctx.fillStyle = `rgba(255, 255, 240, ${0.9 * (1 - t / 0.35)})`;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.3 * (0.4 + ease), 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = `rgba(255, 220, 120, ${fade})`;
  for (let i = 0; i < 16; i++) { // 사방으로 튀는 불똥
    const a = prand(seed, i) * Math.PI * 2;
    const d = R * (0.3 + 0.75 * prand(seed, i + 40)) * ease;
    ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d - t * 14, 2.8 * (1 - t) + 0.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// 스킨 기본공격 구분용 팀 색 표시: 내 팀(초록) / 적(빨강). 기본 모습(똥/물/계란)의 장판과 같은 색 규칙을 스킨에도 똑같이 적용한다.
function isAllyOwner(o) {
  return o.ownerId === myId || (myTeam && o.team === myTeam);
}
const SKIN_TEAM_BULLETS = { footKick: 1, fist: 1, fireFist: 1, stormOrb: 1, stormOrbHyper: 1, fireball: 1, iceShard: 1, poisonVial: 1, tire: 1, chip: 1, battery: 1, machine: 1, powTwo: 1, reflectLetter: 1, myeongbo: 1, redLight: 1 };
function drawTeamHalo(b) {
  const ally = isAllyOwner(b);
  ctx.save();
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); // 실제 판정 반경과 같은 크기
  ctx.fillStyle = ally ? 'rgba(46, 204, 113, 0.28)' : 'rgba(231, 76, 60, 0.30)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = ally ? 'rgba(46, 204, 113, 0.95)' : 'rgba(231, 76, 60, 0.95)';
  ctx.stroke();
  ctx.restore();
}
// 스킨 장판 가장자리에 두껍게 덧그리는 팀 색 띠 (장판 그림이 화려해도 한눈에 보이게)
function drawTeamPoolRing(pool, alpha) {
  const ally = isAllyOwner(pool);
  const a = Math.max(0.55, Math.min(1, alpha == null ? 1 : alpha));
  ctx.save();
  const g = ctx.createRadialGradient(pool.x, pool.y, pool.radius * 0.7, pool.x, pool.y, pool.radius);
  g.addColorStop(0, ally ? 'rgba(46, 204, 113, 0)' : 'rgba(231, 76, 60, 0)');
  g.addColorStop(1, ally ? 'rgba(46, 204, 113, 0.45)' : 'rgba(231, 76, 60, 0.45)');
  ctx.globalAlpha = a;
  ctx.beginPath();
  ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = ally ? 'rgba(46, 204, 113, 1)' : 'rgba(231, 76, 60, 1)';
  ctx.stroke();
  ctx.restore();
}

// ===== 스킨 발사체 '보이는 모양 = 실제 판정' 맞추기 =====
// 서버 판정은 스킨과 무관하게 원(b.radius) 하나로 똑같다. 그런데 스킨 모양은 보기 좋게 판정 원보다 훨씬 크게/길게 그려져서
// "닿지도 않았는데 맞았다" / "스쳤는데 안 맞았다" 처럼 느껴졌다. 그림은 그대로 두고 아래 규칙으로 위치/크기만 판정에 맞춘다.
//  - 앞쪽 끝(front)이 판정 원의 앞쪽 가장자리(=b.radius)에 오도록 그림을 뒤로 밀어서 그린다 -> 모양 끝이 닿는 순간 맞는다
//  - 옆폭(half)이 판정 원보다 너무 크면(SKIN_FIT_MAX_HALF 초과) 그만큼 줄여 그린다 -> 스쳐 지나갔는데 맞는 일이 없다
// [front, half] = 판정 반경(r)의 몇 배까지 그려지는지 (front: 진행 방향 앞쪽 끝, half: 옆으로 퍼진 반폭). 새 스킨 탄을 만들면 여기에 한 줄 추가.
const SKIN_FIT_MAX_HALF = 1.1;
const SKIN_HIT_FIT = {
  legendOrb: [1.0, 1.0],     // 미남 전설의 갑옷 황금 덩어리 (궁극기)
  legendBolt: [1.6, 0.8],    // 미남 전설의 갑옷 황금 에너지탄
  shuriken: [2.2, 0.7],      // 미남 닌자 표창
  bigShuriken: [1.7, 1.7],   // 미남 닌자 수리검
  chickenThrow: [1.4, 1.4],  // 지기 치킨
  stormOrb: [1.1, 1.1],      // 지기 번개 마법사 전기 덩어리
  stormOrbHyper: [1.1, 1.1], // 지기 번개 마법사 (각성) 전기 덩어리
  smallFist: [1.8, 1.6],     // 슈 작은 주먹
  bigFist: [1.25, 1.1],      // 슈 큰 주먹
  fireball: [1.1, 1.1],      // 원효대사 화염구
  poopArrow: [3.9, 1.0],     // 성스럽다 똥 화살
  ramenSoup: [1.9, 1.9],     // 보배 진순 라면 스프
  poisonVial: [1.3, 1.3],    // 엑헤 독병
  chip: [1.2, 1.6],          // 시스템 반도체 칩
  battery: [1.15, 1.15],     // 시스템 배터리
  machine: [1.0, 1.5],       // 시스템 날아가는 기계
  tire: [2.2, 2.2],          // 꽈리 타이어
  iceShard: [1.7, 0.95],     // 여똥이 얼음 조각
  iceVortex: [1.95, 1.95],   // 여똥이 얼음 소용돌이
  microphone: [2.2, 1.05],   // 진우Park 마이크
  footKick: [1.9, 1.0],      // 시스템 주짓수 챔피언 발차기 (1타)
  fist: [1.25, 1.0],         // 시스템 주짓수 챔피언 주먹 (2타)
  fireFist: [1.0, 1.0],      // 시스템 주짓수 챔피언 불주먹 (3타)
  redLight: [1.7, 0.9],      // 짭새 경찰 빨간색 빛 (기본공격)
};
// 미지의 돌의 돌/조각: 빙글빙글 도는 울퉁불퉁한 회색 바위. 돌은 갈라지기 직전에 금이 환하게 빛남
function drawStoneBullet(b) {
  const shard = b.visual === 'stoneShard';
  const r = b.radius;
  const rot = Date.now() / (shard ? 70 : 130) + (b.id || 0) * 1.3;
  const sp = Math.hypot(b.vx || 0, b.vy || 0) || 1;
  ctx.save();
  ctx.translate(b.x, b.y);
  // 뒤로 흩날리는 먼지 꼬리
  const ang = Math.atan2(b.vy || 0, b.vx || 1);
  ctx.save();
  ctx.rotate(ang);
  const tail = ctx.createLinearGradient(-r * 3.4, 0, 0, 0);
  tail.addColorStop(0, 'rgba(170,170,175,0)');
  tail.addColorStop(1, 'rgba(170,170,175,0.4)');
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(-r * 3.4, 0); ctx.lineTo(0, -r * 0.7); ctx.lineTo(0, r * 0.7); ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.rotate(rot);
  const n = shard ? 5 : 8;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (shard ? (i % 2 ? 0.6 : 1.1) : 0.88 + 0.16 * Math.sin(i * 2.9 + 1));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r * 1.15);
  g.addColorStop(0, '#d2d4d9'); g.addColorStop(0.6, '#8b8f98'); g.addColorStop(1, '#4d5058');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#2f3136';
  ctx.stroke();
  if (!shard) {
    const warn = b.maxLife ? Math.max(0, Math.min(1, 1 - b.life / 0.15)) : 0; // 갈라지기 직전(남은 수명 0.15초)에 금이 빛남
    ctx.strokeStyle = warn > 0 ? `rgba(255, 240, 190, ${0.4 + 0.6 * warn})` : 'rgba(40,42,48,0.7)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.2); ctx.lineTo(0, 0); ctx.lineTo(r * 0.5, -r * 0.55);
    ctx.moveTo(0, 0); ctx.lineTo(r * 0.15, r * 0.65);
    ctx.stroke();
  }
  ctx.restore();
}
// 미지의 돌의 몸통: 울퉁불퉁한 회색 바위 + 금 + '?' 표시 (스킨이 없을 때)
// 당황: 몸 위에 얼굴/표식을 그림 (조준 방향과 상관없이 똑바로 선 모습). form: 'dang' = 당, 'hwang' = 황
function drawDanghwangBody(R, p) {
  const t = performance.now() / 1000;
  const hw = p.form === 'hwang';
  ctx.save();
  ctx.lineCap = 'round';
  if (!hw) {
    // 당: 눈이 동그랗고 입이 떨리는 당황한 얼굴 + 땀방울
    ctx.fillStyle = '#fff';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * R * 0.32, -R * 0.15, R * 0.2, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#222';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * R * 0.32, -R * 0.12, R * 0.08, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) { const x = -R * 0.3 + (R * 0.6 * i) / 6; const y = R * 0.28 + Math.sin(t * 20 + i * 1.7) * R * 0.04 * (i % 2 ? 1 : -1); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(120,200,255,0.95)';
    const dy = ((t * 0.9) % 1) * R * 0.5;
    ctx.beginPath(); ctx.ellipse(R * 0.68, -R * 0.45 + dy, R * 0.1, R * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    // 황: 고글 + 날카로운 눈
    ctx.fillStyle = '#3a2f12';
    ctx.fillRect(-R * 0.62, -R * 0.3, R * 1.24, R * 0.28);
    ctx.fillStyle = '#9be7ff';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * R * 0.3, -R * 0.16, R * 0.17, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(sx * R * 0.3 - R * 0.05, -R * 0.21, R * 0.05, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#3a2f12'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-R * 0.22, R * 0.3); ctx.lineTo(R * 0.22, R * 0.3); ctx.stroke();
  }
  // 어느 쪽 몸인지 글자 표시
  ctx.font = 'bold ' + Math.round(R * 0.62) + 'px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText(hw ? '황' : '당', 0, R * 0.62);
  ctx.fillStyle = '#fff';
  ctx.fillText(hw ? '황' : '당', 0, R * 0.62);
  ctx.restore();
}
function drawStoneBody(R, isMe) {
  ctx.save();
  const pts = 9;
  ctx.beginPath();
  for (let i = 0; i < pts; i++) {
    const a = (i / pts) * Math.PI * 2 + 0.2;
    const rr = R * (0.94 + 0.12 * Math.sin(i * 2.7 + 1));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.1, 0, 0, R * 1.1);
  g.addColorStop(0, '#cfd2d8'); g.addColorStop(0.6, '#8b8f98'); g.addColorStop(1, '#4d5058');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.lineWidth = isMe ? 3 : 2;
  ctx.strokeStyle = isMe ? '#fff' : '#2f3136';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,42,48,0.75)';
  ctx.lineWidth = 1.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-R * 0.1, -R * 0.85); ctx.lineTo(R * 0.05, -R * 0.45); ctx.lineTo(-R * 0.25, -R * 0.2);
  ctx.moveTo(R * 0.65, R * 0.3); ctx.lineTo(R * 0.3, R * 0.45); ctx.lineTo(R * 0.35, R * 0.8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = `bold ${Math.round(R * 0.95)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, R * 0.05);
  ctx.restore();
}
// 바위 돌진 중인 돌: 뒤로 먼지 구름과 속도선, 앞쪽에 밀어내는 바위 기운
function drawStoneRushFx(p) {
  const t = Date.now() / 60;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  for (let i = 0; i < 6; i++) {
    const k = i / 5;
    ctx.fillStyle = `rgba(190,190,195,${0.45 * (1 - k)})`;
    ctx.beginPath();
    ctx.arc(-PLAYER_RADIUS - i * 14, Math.sin(t + i * 1.7) * 9, 9 + i * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const len = 40 + ((i * 37 + Math.floor(t)) % 3 + 3) % 3 * 14;
    ctx.beginPath();
    ctx.moveTo(-PLAYER_RADIUS - 6, i * 9);
    ctx.lineTo(-PLAYER_RADIUS - 6 - len, i * 9);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(210,212,218,0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, PLAYER_RADIUS + 8, -0.9, 0.9);
  ctx.stroke();
  ctx.restore();
}
// 돌에 밀려가는 적: 밀려가는 반대 방향으로 속도선과 충격 불꽃
function drawCarriedFx(p) {
  const st = latestState.players && latestState.players[p.carriedBy];
  const ang = st ? Math.atan2(st.dashDirY || 0, st.dashDirX || 1) : 0;
  const t = Date.now() / 50;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);
  ctx.strokeStyle = 'rgba(255,120,90,0.8)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) {
    const len = 22 + ((i * 11 + Math.floor(t)) % 3 + 3) % 3 * 8;
    ctx.beginPath();
    ctx.moveTo(PLAYER_RADIUS + 2, i * 10);
    ctx.lineTo(PLAYER_RADIUS + 2 - len * 0.2, i * 10);
    ctx.moveTo(-PLAYER_RADIUS - 2, i * 10);
    ctx.lineTo(-PLAYER_RADIUS - 2 - len, i * 10);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,230,160,0.9)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-PLAYER_RADIUS + Math.sin(t + i * 2) * 8, Math.cos(t * 1.3 + i * 3) * 14, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBullet(b) {
  if (SKIN_TEAM_BULLETS[b.visual] && !b.lob) drawTeamHalo(b); // 스킨 기본공격 탄: 팀 색 후광(= 실제 판정 크기)을 먼저 깔고 그 위에 스킨 모양을 그림
  const fit = b.lob ? null : SKIN_HIT_FIT[b.visual];
  if (!fit) { drawBulletShape(b); return; }
  const r = b.radius;
  const s = Math.min(1, SKIN_FIT_MAX_HALF / fit[1]);       // 옆폭이 판정보다 크면 줄임
  const shift = Math.max(0, fit[0] * s - 1) * r;            // 앞쪽 끝이 판정 가장자리에 오도록 뒤로 미는 거리
  const sp = Math.hypot(b.vx || 0, b.vy || 0);
  const dx = sp > 0.001 ? b.vx / sp : 1;
  const dy = sp > 0.001 ? b.vy / sp : 0;
  ctx.save();
  ctx.translate(b.x - dx * shift, b.y - dy * shift);
  ctx.scale(s, s);
  ctx.translate(-b.x, -b.y);
  drawBulletShape(b);
  ctx.restore();
}
// 차차의 로켓: 날아가는 방향으로 회전한 로켓 (몸통 + 빨간 앞코 + 꼬리 날개 + 깜빡이는 불꽃). rocket = 기본, miniRocket = 작은 로켓, bigRocket = 거대 로켓
function drawRocketBullet(b) {
  const big = b.visual === 'bigRocket';
  const r = b.radius;
  const half = r * (big ? 2.6 : 3.0);   // 몸통 반 길이
  const wid = r * (big ? 1.05 : 0.85);   // 몸통 반 폭
  const flick = 0.75 + 0.45 * Math.sin(Date.now() / 45 + (b.id || 0) * 1.7);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.vy || 0, b.vx || 1));
  // 연기 꼬리
  const tg = ctx.createLinearGradient(-half * 3.2, 0, -half, 0);
  tg.addColorStop(0, 'rgba(200, 200, 205, 0)');
  tg.addColorStop(1, 'rgba(200, 200, 205, 0.4)');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(-half, -wid * 0.7); ctx.lineTo(-half * 3.2, 0); ctx.lineTo(-half, wid * 0.7);
  ctx.closePath();
  ctx.fill();
  // 불꽃
  const fl = half * (big ? 1.5 : 1.3) * flick;
  const fg = ctx.createLinearGradient(-half, 0, -half - fl, 0);
  fg.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
  fg.addColorStop(0.5, 'rgba(255, 140, 30, 0.85)');
  fg.addColorStop(1, 'rgba(255, 60, 20, 0)');
  ctx.fillStyle = fg;
  ctx.beginPath();
  ctx.moveTo(-half, -wid * 0.7); ctx.lineTo(-half - fl, 0); ctx.lineTo(-half, wid * 0.7);
  ctx.closePath();
  ctx.fill();
  // 꼬리 날개
  ctx.fillStyle = '#c0392b';
  ctx.strokeStyle = '#6b1f16';
  ctx.lineWidth = Math.max(1, r * 0.16);
  for (const sy of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-half * 0.35, sy * wid * 0.9);
    ctx.lineTo(-half * 1.1, sy * wid * 2.1);
    ctx.lineTo(-half * 1.05, sy * wid * 0.9);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  // 몸통
  const bg = ctx.createLinearGradient(0, -wid, 0, wid);
  bg.addColorStop(0, '#f4f4f8');
  bg.addColorStop(0.55, '#c9ccd6');
  bg.addColorStop(1, '#8e93a3');
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#3b3f4c';
  ctx.beginPath();
  ctx.rect(-half, -wid, half * 1.65, wid * 2);
  ctx.fill(); ctx.stroke();
  // 앞코
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath();
  ctx.moveTo(half * 0.65, -wid);
  ctx.quadraticCurveTo(half * 1.25, -wid * 0.6, half * 1.45, 0);
  ctx.quadraticCurveTo(half * 1.25, wid * 0.6, half * 0.65, wid);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  // 몸통 띠 (거대 로켓은 경고 노란색)
  ctx.fillStyle = big ? '#f1c40f' : '#e74c3c';
  ctx.fillRect(-half * 0.2, -wid, half * 0.28, wid * 2);
  // 창문
  ctx.fillStyle = '#5dade2';
  ctx.beginPath();
  ctx.arc(half * 0.25, 0, wid * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 차차 '문' 궁극기의 불덩이 (포물선으로 날아가는 중): 일렁이는 불꽃 덩어리
function drawFireball(r, now) {
  const R = r * 1.5;
  const g = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R * 1.5);
  g.addColorStop(0, 'rgba(255, 250, 210, 1)');
  g.addColorStop(0.35, 'rgba(255, 190, 60, 0.95)');
  g.addColorStop(0.75, 'rgba(240, 90, 20, 0.8)');
  g.addColorStop(1, 'rgba(200, 40, 10, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, R * 1.5, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 7; i++) { // 일렁이는 불꽃 혀
    const a = (i / 7) * Math.PI * 2 + now * 3;
    const len = R * (1.1 + 0.45 * Math.sin(now * 14 + i * 2.1));
    ctx.fillStyle = i % 2 ? 'rgba(255, 150, 40, 0.8)' : 'rgba(255, 90, 30, 0.75)';
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.3) * R * 0.6, Math.sin(a - 0.3) * R * 0.6);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.3) * R * 0.6, Math.sin(a + 0.3) * R * 0.6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255, 255, 230, 0.95)';
  ctx.beginPath();
  ctx.arc(0, 0, R * 0.38, 0, Math.PI * 2);
  ctx.fill();
}

// 차차 '이' 궁극기(거대 로켓)의 폭발: 불꽃 구체 + 퍼지는 충격파 + 불똥
function drawRocketExplosion(e) {
  const maxLife = e.maxLife || 0.75;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const ease = 1 - Math.pow(1 - t, 3);
  const R = e.radius;
  const seed = e.id || 1;
  ctx.save();
  // 바닥 그을음
  ctx.fillStyle = `rgba(40, 30, 28, ${0.3 * Math.min(1, t * 6) * (1 - t * t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * 0.7 * ease, 0, Math.PI * 2);
  ctx.fill();
  // 피해 범위(충격파)
  ctx.fillStyle = `rgba(255, 140, 40, ${0.22 * (1 - t)})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255, 210, 100, ${0.85 * (1 - t)})`;
  ctx.lineWidth = 5 * (1 - t) + 1;
  ctx.beginPath();
  ctx.arc(e.x, e.y, R * ease, 0, Math.PI * 2);
  ctx.stroke();
  // 불꽃 코어
  const cr = Math.max(2, R * (0.2 + 0.6 * ease));
  const cg = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, cr);
  cg.addColorStop(0, `rgba(255, 250, 215, ${1 - t * 0.6})`);
  cg.addColorStop(0.5, `rgba(255, 160, 40, ${0.9 * (1 - t)})`);
  cg.addColorStop(1, 'rgba(200, 50, 10, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(e.x, e.y, cr, 0, Math.PI * 2);
  ctx.fill();
  // 사방으로 튀는 불똥
  ctx.fillStyle = `rgba(255, 200, 80, ${1 - t})`;
  for (let i = 0; i < 12; i++) {
    const a = prand(seed, i + 10) * Math.PI * 2;
    const d = R * (0.35 + 0.65 * prand(seed, i + 40)) * ease;
    ctx.beginPath();
    ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 2 + 4 * (1 - t) * prand(seed, i + 70), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBulletShape(b) {
  if (b.boomerang) drawBoomerangGlow(b); // 부메랑 궁극기의 후광/꼬리를 먼저 깔고, 그 위에 원래 모양(피에로/표창)을 그림
  if (b.lob) { drawSlipperBullet(b); return; } // 나이의 실내화 (포물선 투척)
  if (b.visual === 'rocket' || b.visual === 'miniRocket' || b.visual === 'bigRocket') { drawRocketBullet(b); return; } // 차차: 기본공격/궁극기 로켓
  if (b.visual === 'footKick') { drawFootKickBullet(b); return; }
  if (b.visual === 'fist') { drawFistBullet(b, false); return; }
  if (b.visual === 'fireFist') { drawFistBullet(b, true); return; }
  if (b.visual === 'fireTornado') { drawFireTornado(b); return; }
  if (b.visual === 'cannonball') { // 구지: 쇠 대포알
    const cg = ctx.createRadialGradient(b.x - b.radius * 0.35, b.y - b.radius * 0.35, b.radius * 0.1, b.x, b.y, b.radius);
    cg.addColorStop(0, '#9aa0b0');
    cg.addColorStop(0.6, '#3d4150');
    cg.addColorStop(1, '#17181f');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = cg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#0b0c10';
    ctx.stroke();
    return;
  }
  if (b.visual === 'stone' || b.visual === 'stoneShard') { drawStoneBullet(b); return; } // 미지의 돌: 돌 / 갈라진 조각
  if (b.visual === 'bone') { // 보신의 뼈다귀: 날아가는 방향으로 길쭉한 뼈 (양 끝이 두 갈래로 볼록)
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const r = b.radius;
    const L = r * 1.35;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    ctx.shadowColor = 'rgba(255, 82, 82, 0.8)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#fffde7';
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 2.5;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { // 양 끝의 볼록한 마디 4개
      ctx.beginPath(); ctx.arc(sx * L, sy * r * 0.42, r * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.rect(-L, -r * 0.3, L * 2, r * 0.6); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillRect(-L, -r * 0.3 + 1.2, L * 2, r * 0.6 - 2.4); // 몸통 위 테두리 지우기
    ctx.restore();
    return;
  }
  if (b.visual === 'thorn') {
    // 근수니의 가시: 구불구불 날아가는 방향(실제 이동 방향)으로 뾰족한 끝이 향함. 블랙홀 중앙에 모이면(captured) 빙글빙글 돎
    const t = Date.now() / 1000;
    const ang = b.captured ? t * 7 + b.id * 1.7 : Math.atan2(b.vy || 0, b.vx || 1);
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    // 뒤로 이어지는 옅은 보랏빛 꼬리
    const tail = ctx.createLinearGradient(-r * 3.2, 0, 0, 0);
    tail.addColorStop(0, 'rgba(150, 90, 230, 0)');
    tail.addColorStop(1, 'rgba(150, 90, 230, 0.45)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(-r * 3.2, 0);
    ctx.lineTo(-r * 0.6, -r * 0.55);
    ctx.lineTo(-r * 0.6, r * 0.55);
    ctx.closePath();
    ctx.fill();
    // 가시 본체: 앞 끝이 판정 반경(r)에 닿는 뾰족한 모양
    const g = ctx.createLinearGradient(-r * 1.5, 0, r, 0);
    g.addColorStop(0, '#3d1f6b');
    g.addColorStop(0.55, '#7a3fd1');
    g.addColorStop(1, '#e9d6ff');
    ctx.fillStyle = g;
    ctx.strokeStyle = '#1e0f38';
    ctx.lineWidth = Math.max(1.2, r * 0.16);
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(170, 110, 255, 0.9)';
    ctx.shadowBlur = 7;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.9, -r * 0.8);
    ctx.lineTo(-r * 1.45, -r * 0.35);
    ctx.lineTo(-r * 1.15, 0);
    ctx.lineTo(-r * 1.45, r * 0.35);
    ctx.lineTo(-r * 0.9, r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();
    // 가운데 하이라이트
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(r * 0.85, 0);
    ctx.lineTo(-r * 0.6, 0);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (b.visual === 'powTwo' || b.visual === 'reflectLetter') {
    // 시스템 '너 오늘 내려와' 1·2타: 직사각형 종이 (1타 = A4 용지 비율(가로:세로 = 1:√2)에 "2의 거듭제곱", 2타 = 줄 쳐진 반성문 "회복적 성찰문")
    // 글씨가 읽히도록 판정 원(b.radius, 팀 색 후광으로 표시됨)보다 크게 그리고, 종이는 항상 위를 향한 채 날아가며 살짝 팔랑거림
    const second = b.visual === 'reflectLetter';
    const now = Date.now();
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const W = b.radius * (second ? 2.8 : 4.2);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.save(); // 뒤로 흐르는 속도선
    ctx.rotate(ang);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const k of [-0.5, 0, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(-W * 0.6, k * W * 0.8);
      ctx.lineTo(-W * 0.6 - W * (0.5 + 0.25 * Math.abs(k)), k * W * 0.8);
      ctx.stroke();
    }
    ctx.restore();
    ctx.rotate(Math.sin(now / 130 + (b.id || 0)) * 0.16);
    drawComedownPaper(ctx, second ? 'reflect' : 'pow', W);
    ctx.restore();
    return;
  }
  if (b.visual === 'myeongbo') {
    // 시스템 '너 오늘 내려와' 3타: "명보"가 적힌 직사각형 (날아가는 방향으로 회전, 글씨는 왼쪽으로 날아갈 때 뒤집히지 않게 같이 돌려 읽히게 함)
    // 가로 1.7r x 세로 1.1r 이면 모서리가 판정 원(b.radius) 안에 거의 들어간다
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const L = b.radius * 1.7;
    const W = b.radius * 1.1;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    // 뒤로 흐르는 속도선
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    for (const k of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.moveTo(-L / 2 - 4, k * W * 0.5);
      ctx.lineTo(-L / 2 - 4 - b.radius * (0.7 + 0.3 * Math.abs(k)), k * W * 0.5);
      ctx.stroke();
    }
    ctx.shadowColor = 'rgba(255, 190, 60, 0.9)';
    ctx.shadowBlur = 10;
    const rg = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
    rg.addColorStop(0, '#fff3c4');
    rg.addColorStop(1, '#f0b429');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.rect(-L / 2, -W / 2, L, W);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#8a4b08';
    ctx.strokeRect(-L / 2, -W / 2, L, W);
    if (Math.cos(ang) < 0) ctx.rotate(Math.PI); // 왼쪽으로 날아갈 때는 글씨가 거꾸로 되지 않게 뒤집어서 그림
    const fs = Math.round(W * 0.62);
    ctx.font = `bold ${fs}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.fillStyle = '#5a2a00';
    ctx.strokeText('명보', 0, 1);
    ctx.fillText('명보', 0, 1);
    ctx.restore();
    return;
  }
  if (b.visual === 'comeDown') {
    // 시스템 '너 오늘 내려와' 궁극기: 붉게 휘몰아치는 거대 소용돌이 + 한가운데 "내려와" 글씨 (크기는 b.radius 를 따라감 - 하이퍼 차지 중에는 더 커짐)
    const now = Date.now();
    const R = b.radius;
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, R, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 90, 70, 0.2)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 150, 120, 0.8)';
    ctx.stroke();
    ctx.restore();
    drawVortexShape(b.x, b.y, R, now / 160, 'rgba(255, 190, 170, 0.95)', 4);
    drawVortexShape(b.x, b.y, R * 0.6, -now / 100, 'rgba(255, 235, 150, 0.9)', 3);
    const pulse = 1 + 0.06 * Math.sin(now / 90 + (b.id || 0));
    const fs = Math.round(R * 0.5 * pulse);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.font = `900 ${fs}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(4, fs * 0.2);
    ctx.strokeStyle = '#4a0d08';
    ctx.shadowColor = 'rgba(255, 80, 50, 0.9)';
    ctx.shadowBlur = 12;
    ctx.strokeText('내려와', 0, 0);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff6d8';
    ctx.fillText('내려와', 0, 0);
    ctx.restore();
    return;
  }
  if (b.visual === 'chip') {
    // 시스템 미친 과학자 1타: 날아가는 반도체 칩 (까만 패키지 + 금색 핀 + 푸른 회로 + 지직거리는 전기 꼬리)
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const s = b.radius * 1.15;
    const st = Math.floor(Date.now() / 60);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    // 전기 꼬리 (뒤쪽으로 지그재그)
    ctx.strokeStyle = 'rgba(120, 235, 255, 0.9)';
    ctx.shadowColor = 'rgba(80, 220, 255, 1)';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-s, 0);
    for (let j = 1; j <= 4; j++) {
      ctx.lineTo(-s - j * s * 0.85, (prand(st + b.id, j) - 0.5) * s * 1.3);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    // 금색 핀 (위/아래 각 4개)
    ctx.fillStyle = '#e8c15a';
    for (let i = -1.5; i <= 1.5; i++) {
      ctx.fillRect(i * s * 0.56 - s * 0.12, -s * 1.38, s * 0.24, s * 0.45);
      ctx.fillRect(i * s * 0.56 - s * 0.12, s * 0.93, s * 0.24, s * 0.45);
    }
    // 본체
    const bg = ctx.createLinearGradient(-s, -s, s, s);
    bg.addColorStop(0, '#2c3446');
    bg.addColorStop(1, '#10141d');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#05070b';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.rect(-s * 1.05, -s * 1.05, s * 2.1, s * 2.1);
    ctx.fill();
    ctx.stroke();
    // 속의 다이 + 회로선
    ctx.fillStyle = '#3d4a63';
    ctx.fillRect(-s * 0.55, -s * 0.55, s * 1.1, s * 1.1);
    ctx.strokeStyle = 'rgba(100, 235, 255, 0.95)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-s * 0.9, -s * 0.2);
    ctx.lineTo(-s * 0.2, -s * 0.2);
    ctx.lineTo(-s * 0.2, s * 0.35);
    ctx.lineTo(s * 0.5, s * 0.35);
    ctx.moveTo(s * 0.9, -s * 0.5);
    ctx.lineTo(s * 0.25, -s * 0.5);
    ctx.lineTo(s * 0.25, s * 0.0);
    ctx.stroke();
    // 방향 표시 점 (1번 핀 표식)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-s * 0.78, -s * 0.78, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (b.visual === 'battery') {
    // 시스템 미친 과학자 2타: 빙글빙글 돌며 날아가는 배터리 (금색 + - 단자, 주변으로 지직거리는 전기)
    const L = b.radius * 2.3;
    const W = b.radius * 1.15;
    const st = Math.floor(Date.now() / 70);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Date.now() / 140 + b.id);
    ctx.fillStyle = '#c9ced6'; // + 단자
    ctx.fillRect(L * 0.5, -W * 0.28, L * 0.14, W * 0.56);
    const bg = ctx.createLinearGradient(0, -W / 2, 0, W / 2);
    bg.addColorStop(0, '#3b4252');
    bg.addColorStop(1, '#14171f');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.rect(-L / 2, -W / 2, L, W);
    ctx.fill();
    ctx.fillStyle = '#ffc83d'; // 금색 띠
    ctx.fillRect(L * 0.08, -W / 2, L * 0.42, W);
    ctx.strokeStyle = '#06080c';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-L / 2, -W / 2, L, W);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(L * 0.22, -W * 0.06, L * 0.18, W * 0.12); // + 표시
    ctx.fillRect(L * 0.29, -W * 0.18, L * 0.04, W * 0.36);
    ctx.fillRect(-L * 0.38, -W * 0.06, L * 0.18, W * 0.12); // - 표시
    // 전기 불꽃
    ctx.strokeStyle = 'rgba(255, 245, 140, 0.95)';
    ctx.shadowColor = 'rgba(255, 220, 60, 1)';
    ctx.shadowBlur = 8;
    ctx.lineWidth = 1.8;
    ctx.lineJoin = 'round';
    for (let k = 0; k < 3; k++) {
      const a = prand(st + b.id, k) * Math.PI * 2;
      const x0 = Math.cos(a) * L * 0.5;
      const y0 = Math.sin(a) * W * 0.55;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(a) * L * 0.3 + (prand(st, k + 5) - 0.5) * 6, y0 + Math.sin(a) * L * 0.3);
      ctx.lineTo(x0 + Math.cos(a) * L * 0.55 + (prand(st, k + 8) - 0.5) * 6, y0 + Math.sin(a) * L * 0.55 + (prand(st, k + 3) - 0.5) * 6);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (b.visual === 'machine') {
    // 시스템 미친 과학자 3타: 날아가는 기계 (톱니바퀴가 도는 작은 기계 - 붉은 눈이 번쩍이고 뒤로 김과 불꽃을 뿜음)
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const r = b.radius;
    const now = Date.now();
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    // 배기 불꽃
    const fl = 0.6 + 0.4 * Math.sin(now / 40 + b.id);
    const fg = ctx.createLinearGradient(-r * 0.9, 0, -r * (2.4 + fl), 0);
    fg.addColorStop(0, 'rgba(255, 230, 130, 0.95)');
    fg.addColorStop(1, 'rgba(255, 90, 20, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, -r * 0.4);
    ctx.lineTo(-r * (2.4 + fl), 0);
    ctx.lineTo(-r * 0.9, r * 0.4);
    ctx.closePath();
    ctx.fill();
    // 양옆 톱니바퀴 (빙글빙글)
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(-r * 0.1, side * r * 0.95);
      ctx.rotate((now / 110) * side);
      ctx.fillStyle = '#b87b3b';
      ctx.strokeStyle = '#3b2410';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rad = i % 2 === 0 ? r * 0.55 : r * 0.4;
        const x = Math.cos(a) * rad;
        const y = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3b2410';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // 본체
    const bg = ctx.createLinearGradient(0, -r, 0, r);
    bg.addColorStop(0, '#9aa4b3');
    bg.addColorStop(1, '#4b5463');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#1d222b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.rect(-r * 0.9, -r * 0.7, r * 1.8, r * 1.4);
    ctx.fill();
    ctx.stroke();
    // 볼트 4개
    ctx.fillStyle = '#d7dce5';
    for (const [bx, by] of [[-0.62, -0.46], [0.62, -0.46], [-0.62, 0.46], [0.62, 0.46]]) {
      ctx.beginPath();
      ctx.arc(bx * r, by * r, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    // 붉은 눈 (번쩍)
    const eye = 0.6 + 0.4 * Math.sin(now / 90 + b.id * 2);
    ctx.shadowColor = 'rgba(255, 40, 40, 1)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = `rgba(255, ${Math.round(60 + 60 * eye)}, 60, 1)`;
    ctx.beginPath();
    ctx.arc(r * 0.25, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1a0606';
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    // 안테나
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.5, -r * 0.7);
    ctx.lineTo(r * 0.7, -r * 1.2);
    ctx.stroke();
    ctx.fillStyle = '#7af0ff';
    ctx.beginPath();
    ctx.arc(r * 0.7, -r * 1.2, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (b.visual === 'elecTornado') {
    // 시스템 미친 과학자 궁극기: 번개가 휘몰아치는 전기 회오리 바람 (회전하는 소용돌이 + 사방으로 뻗는 번개 + 도는 불꽃) - 크기는 b.radius 를 따라감 (하이퍼 차지 중에는 더 커짐)
    const now = Date.now();
    const st = Math.floor(now / 65);
    const R = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    const gl = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R * 1.15);
    gl.addColorStop(0, 'rgba(120, 90, 255, 0.35)');
    gl.addColorStop(0.7, 'rgba(70, 200, 255, 0.22)');
    gl.addColorStop(1, 'rgba(70, 200, 255, 0)');
    ctx.fillStyle = gl;
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(160, 235, 255, 0.75)';
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawVortexShape(b.x, b.y, R, now / 140, 'rgba(180, 230, 255, 0.95)', 4);
    drawVortexShape(b.x, b.y, R * 0.62, -now / 90, 'rgba(255, 245, 140, 0.9)', 3);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(120, 220, 255, 1)';
    ctx.shadowBlur = 12;
    for (let k = 0; k < 7; k++) {
      const a = prand(st, k + b.id) * Math.PI * 2;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(255, 255, 255, 0.98)' : 'rgba(255, 240, 120, 0.95)';
      ctx.lineWidth = k % 2 === 0 ? 2.6 : 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      let rad = 0;
      const segs = 5;
      for (let j = 1; j <= segs; j++) {
        rad = (R * 1.05 * j) / segs;
        const jit = (prand(st * 7 + j, k + 20) - 0.5) * 0.7;
        ctx.lineTo(Math.cos(a + jit) * rad, Math.sin(a + jit) * rad);
      }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255, 250, 200, 0.95)';
    for (let i = 0; i < 8; i++) {
      const a = now / 200 + (i / 8) * Math.PI * 2;
      const rr = R * (0.55 + 0.4 * ((i * 0.37) % 1));
      ctx.beginPath();
      ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (b.visual === 'wind') {
    // 시스템의 파괴 바람: 작은 소용돌이 머리 + 뒤로 흐르는 하늘색 바람 줄기
    const t = performance.now() / 1000;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.strokeStyle = 'rgba(200, 240, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-b.radius * 3.4, i * b.radius * 0.8);
      ctx.quadraticCurveTo(-b.radius * 1.4, i * b.radius * 0.8 + Math.sin(t * 20 + i) * b.radius * 0.7, b.radius * 0.5, i * b.radius * 0.35);
      ctx.stroke();
    }
    ctx.shadowColor = 'rgba(150, 230, 255, 0.9)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(225, 247, 255, 0.95)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(90, 190, 235, 0.95)';
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 0.55, t * 12, t * 12 + Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (b.visual === 'sysOrb' || b.visual === 'sysThrow') {
    // 시스템의 구슬: 원거리 구슬은 푸른 빛, 던지는 구슬은 더 크고 보라색 + 회전하는 고리
    const thrown = b.visual === 'sysThrow';
    ctx.save();
    ctx.translate(b.x, b.y);
    const g = ctx.createRadialGradient(-b.radius * 0.3, -b.radius * 0.3, 1, 0, 0, b.radius);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, thrown ? '#c9a2ff' : '#9fe3ff');
    g.addColorStop(1, thrown ? '#7b3fe4' : '#2f7bff');
    ctx.shadowColor = thrown ? 'rgba(160, 100, 255, 0.8)' : 'rgba(80, 170, 255, 0.8)';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowBlur = 0;
    if (thrown) {
      ctx.rotate(Date.now() / 120);
      ctx.beginPath();
      ctx.ellipse(0, 0, b.radius * 1.35, b.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  if (b.visual === 'vortex' || b.visual === 'bigVortex') {
    const big = b.visual === 'bigVortex';
    const spin = Date.now() / (big ? 160 : 90);
    if (big) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(120, 170, 255, 0.18)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(170, 210, 255, 0.7)';
      ctx.stroke();
      ctx.restore();
    }
    drawVortexShape(b.x, b.y, b.radius, spin, big ? 'rgba(190, 225, 255, 0.95)' : 'rgba(130, 200, 255, 0.95)', big ? 4 : 3);
    return;
  }
  if (b.visual === 'chickenThrow') {
    // 지기 문치킨 스킨 기본공격: 빙글빙글 돌며 날아가는 치킨
    const sz = b.radius * 2.8;
    const spin = Date.now() / 110;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.beginPath();
    ctx.arc(0, 0, b.radius * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 190, 60, 0.22)';
    ctx.fill();
    ctx.rotate(spin);
    ctx.font = `${sz}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍗', 0, 1);
    ctx.restore();
    return;
  }
  if (b.visual === 'stormOrb') { drawStormOrb(b, false); return; }
  if (b.visual === 'stormOrbHyper') { drawStormOrb(b, true); return; }
  if (b.visual === 'legendBolt') { drawLegendBolt(b); return; }
  if (b.visual === 'redLight') { drawRedLight(b); return; }
  if (b.visual === 'legendOrb') { drawLegendOrb(b); return; }
  if (b.visual === 'shuriken') {
    // 미남 닌자 스킨 기본공격: 표창 - 진행 방향을 향한 강철 표창 (꼬리에 붉은 끈) + 은빛 궤적
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const L = b.radius * 4.4;     // 표창 길이
    const hw = b.radius * 0.7;    // 날 두께의 절반
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    const trailLen = L * 1.8;
    const tg = ctx.createLinearGradient(-L / 2 - trailLen, 0, -L / 2, 0);
    tg.addColorStop(0, 'rgba(200, 215, 235, 0)');
    tg.addColorStop(1, 'rgba(210, 225, 245, 0.5)');
    ctx.strokeStyle = tg;
    ctx.lineWidth = hw;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-L / 2 - trailLen, 0);
    ctx.lineTo(-L / 2, 0);
    ctx.stroke();
    // 붉은 끈 (꼬리)
    ctx.strokeStyle = '#d63031';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-L / 2, 0);
    ctx.lineTo(-L / 2 - hw * 1.6, -hw * 0.9);
    ctx.moveTo(-L / 2, 0);
    ctx.lineTo(-L / 2 - hw * 1.6, hw * 0.9);
    ctx.stroke();
    // 강철 날 (양끝이 뾰족한 마름모꼴)
    const blade = new Path2D();
    blade.moveTo(L / 2, 0);
    blade.lineTo(L * 0.1, -hw);
    blade.lineTo(-L / 2, 0);
    blade.lineTo(L * 0.1, hw);
    blade.closePath();
    const bg = ctx.createLinearGradient(0, -hw, 0, hw);
    bg.addColorStop(0, '#f4f7fb');
    bg.addColorStop(0.5, '#aab4c3');
    bg.addColorStop(1, '#4b5666');
    ctx.fillStyle = bg;
    ctx.fill(blade);
    ctx.strokeStyle = 'rgba(25, 30, 40, 0.85)';
    ctx.lineWidth = 1;
    ctx.stroke(blade);
    ctx.restore();
    return;
  }
  if (b.visual === 'bigShuriken') {
    // 미남 닌자 스킨 궁극기: 수리검 - 빙글빙글 도는 큰 네 날 별 모양 수리검
    const R = b.radius * 1.7;
    const spin = Date.now() / 70;
    ctx.save();
    ctx.translate(b.x, b.y);
    // 회전 잔상
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(190, 210, 240, 0.16)';
    ctx.fill();
    ctx.rotate(spin);
    ctx.shadowColor = 'rgba(160, 190, 255, 0.85)';
    ctx.shadowBlur = 10;
    const star = new Path2D();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      const r = i % 2 === 0 ? R : R * 0.3;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) star.moveTo(px, py); else star.lineTo(px, py);
    }
    star.closePath();
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, R);
    g.addColorStop(0, '#6b7686');
    g.addColorStop(0.5, '#c9d2de');
    g.addColorStop(1, '#f2f6fb');
    ctx.fillStyle = g;
    ctx.fill(star);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(20, 25, 38, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.lineJoin = 'round';
    ctx.stroke(star);
    // 가운데 구멍
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.16, 0, Math.PI * 2);
    ctx.fillStyle = '#1b2230';
    ctx.fill();
    ctx.restore();
    return;
  }
  if (b.visual === 'clown') {
    // 피에로 발사 궁극기 - 크고 화려한 총알
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#e74c3c';
    ctx.fill();
    ctx.font = `${b.radius * 1.6}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🤡', b.x, b.y + 1);
    ctx.restore();
    return;
  }

  if (b.visual === 'orb') {
    // 던지기 - 총알보다 크고 느린 구체
    ctx.save();
    const gradient = ctx.createRadialGradient(b.x - b.radius * 0.3, b.y - b.radius * 0.3, 1, b.x, b.y, b.radius);
    gradient.addColorStop(0, '#a8f0d1');
    gradient.addColorStop(1, '#16a085');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (b.visual === 'smallFist' || b.visual === 'bigFist') {
    // 슈 슈퍼맨 스킨: 기본공격은 작은 주먹, 궁극기는 큰 주먹 (진행 방향으로 날아가는 주먹 + 속도선). 피격 범위(b.radius)는 그대로이고 모양만 다름
    const big = b.visual === 'bigFist';
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const u = b.radius * (big ? 1.5 : 2.2); // 주먹 크기 단위
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    // 속도선
    ctx.strokeStyle = big ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = big ? 2.4 : 1.4;
    ctx.lineCap = 'round';
    for (const k of [-0.6, 0, 0.6]) {
      ctx.beginPath();
      ctx.moveTo(-u * 1.1, k * u);
      ctx.lineTo(-u * (big ? 3.1 : 2.6), k * u);
      ctx.stroke();
    }
    if (big) { ctx.shadowColor = 'rgba(255, 90, 60, 0.85)'; ctx.shadowBlur = 12; }
    // 파란 소매 + 붉은 띠
    ctx.fillStyle = '#1f5fbf';
    ctx.fillRect(-u * 1.5, -u * 0.55, u * 0.9, u * 1.1);
    ctx.fillStyle = '#d62828';
    ctx.fillRect(-u * 0.7, -u * 0.6, u * 0.3, u * 1.2);
    ctx.shadowBlur = 0;
    // 주먹 (손바닥 + 앞쪽에 네 손가락 마디)
    ctx.fillStyle = '#f6cfa3';
    ctx.strokeStyle = 'rgba(110, 60, 30, 0.8)';
    ctx.lineWidth = big ? 1.8 : 1.1;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-u * 0.45, -u * 0.68, u * 1.1, u * 1.36, u * 0.3);
    else ctx.rect(-u * 0.45, -u * 0.68, u * 1.1, u * 1.36); // roundRect 를 지원하지 않는 옛 브라우저용
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(u * 0.62, -u * 0.51 + i * u * 0.34, u * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // 엄지 (위쪽에 접힌 모양)
    ctx.beginPath();
    ctx.ellipse(u * 0.12, -u * 0.74, u * 0.36, u * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (b.visual === 'slug') {
    // 메가 샷건 - 크고 묵직한 산탄
    ctx.save();
    const gradient = ctx.createRadialGradient(b.x - b.radius * 0.3, b.y - b.radius * 0.3, 1, b.x, b.y, b.radius);
    gradient.addColorStop(0, '#ffe08a');
    gradient.addColorStop(1, '#d35400');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (b.visual === 'fireball') {
    // 원효대사 불 스킨 기본공격: 화염구 - 이글거리는 불덩이 + 진행 반대쪽으로 흩날리는 불꼬리와 불똥
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const t = Date.now() / 90;
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    // 불꼬리 (뒤쪽으로 길게 늘어진 일렁이는 불꽃 3줄)
    for (let i = 0; i < 3; i += 1) {
      const off = (i - 1) * r * 0.55;
      const len = r * (2.6 + 0.5 * Math.sin(t + i * 2.1));
      ctx.fillStyle = i === 1 ? 'rgba(255, 200, 60, 0.75)' : 'rgba(255, 100, 30, 0.6)';
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, off - r * 0.45);
      ctx.quadraticCurveTo(-len * 0.6, off + Math.sin(t + i) * r * 0.3, -len, off);
      ctx.quadraticCurveTo(-len * 0.6, off + Math.sin(t + i) * r * 0.3, -r * 0.2, off + r * 0.45);
      ctx.closePath();
      ctx.fill();
    }
    // 불덩이 본체
    ctx.shadowColor = 'rgba(255, 120, 30, 0.95)';
    ctx.shadowBlur = 14;
    const g = ctx.createRadialGradient(r * 0.15, 0, 1, 0, 0, r * 1.15);
    g.addColorStop(0, '#fffbe0');
    g.addColorStop(0.35, '#ffd23f');
    g.addColorStop(0.75, '#ff6b1a');
    g.addColorStop(1, '#c0220f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // 불똥 (본체 주변에서 튀는 작은 불씨)
    ctx.fillStyle = '#ffe9a8';
    for (let i = 0; i < 4; i += 1) {
      const a = t * 0.7 + i * 1.6;
      ctx.beginPath();
      ctx.arc(-r * 0.9 + Math.cos(a) * r * 0.9, Math.sin(a * 1.3) * r * 1.1, Math.max(1, r * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (b.visual === 'skull') {
    // 해골물 뿌리기 - 벽/적에 닿으면 물웅덩이를 남기는 해골 투사체
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#ecf0f1';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(80,80,80,0.8)';
    ctx.stroke();
    ctx.font = `${b.radius * 1.7}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💀', b.x, b.y + 1);
    ctx.restore();
    return;
  }

  if (b.visual === 'iceShard') {
    // 여똥이 기가차네 스킨 기본공격: 날아가는 얼음 조각 - 뾰족한 육각 결정 + 뒤로 흩날리는 냉기 꼬리
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const t = Date.now() / 120;
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    const tl = r * 3.2;
    const tg = ctx.createLinearGradient(-tl, 0, 0, 0);
    tg.addColorStop(0, 'rgba(170, 225, 255, 0)');
    tg.addColorStop(1, 'rgba(170, 225, 255, 0.6)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-tl, 0);
    ctx.lineTo(0, -r * 0.8);
    ctx.lineTo(0, r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = 'rgba(120, 210, 255, 0.95)';
    ctx.shadowBlur = 10;
    const g = ctx.createLinearGradient(-r, 0, r * 1.7, 0);
    g.addColorStop(0, '#d6f1ff');
    g.addColorStop(0.6, '#8fd3ff');
    g.addColorStop(1, '#3da0e8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(r * 1.7, 0);
    ctx.lineTo(r * 0.2, -r * 0.95);
    ctx.lineTo(-r * 0.9, -r * 0.55);
    ctx.lineTo(-r * 0.9, r * 0.55);
    ctx.lineTo(r * 0.2, r * 0.95);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 1.2, 0);
    ctx.lineTo(-r * 0.6, 0);
    ctx.moveTo(r * 0.2, -r * 0.7);
    ctx.lineTo(-r * 0.3, 0);
    ctx.lineTo(r * 0.2, r * 0.7);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 3; i += 1) {
      const a = t + i * 2.1;
      ctx.beginPath();
      ctx.arc(-r * 1.2 + Math.cos(a) * r * 0.6, Math.sin(a * 1.3) * r * 1.1, Math.max(1, r * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (b.visual === 'iceVortex') {
    // 여똥이 기가차네 스킨 가젯: 얼음 소용돌이 - 빙글빙글 도는 나선형 냉기 + 얼음 결정 조각 (판정 반경은 감자칩과 동일)
    const spin = (b.maxLife && b.life != null ? (b.maxLife - b.life) : 0) * 12;
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.shadowColor = 'rgba(120, 210, 255, 0.95)';
    ctx.shadowBlur = 14;
    const core = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 1.6);
    core.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    core.addColorStop(0.5, 'rgba(150, 215, 255, 0.7)');
    core.addColorStop(1, 'rgba(60, 150, 230, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.rotate(spin);
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 3; arm += 1) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.strokeStyle = arm === 0 ? 'rgba(255, 255, 255, 0.95)' : 'rgba(150, 215, 255, 0.9)';
      ctx.lineWidth = Math.max(2, r * 0.22);
      ctx.beginPath();
      for (let k = 0; k <= 10; k += 1) {
        const u = k / 10;
        const ang = u * 2.4;
        const rad = u * r * 1.6;
        if (k === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.stroke();
      // 나선 끝의 얼음 결정
      ctx.fillStyle = '#e8f8ff';
      ctx.beginPath();
      ctx.moveTo(Math.cos(2.4) * r * 1.6 + r * 0.35, Math.sin(2.4) * r * 1.6);
      ctx.lineTo(Math.cos(2.4) * r * 1.6, Math.sin(2.4) * r * 1.6 - r * 0.22);
      ctx.lineTo(Math.cos(2.4) * r * 1.6 - r * 0.25, Math.sin(2.4) * r * 1.6);
      ctx.lineTo(Math.cos(2.4) * r * 1.6, Math.sin(2.4) * r * 1.6 + r * 0.22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (b.visual === 'pringles') {
    // 여똥이의 가젯 '프링글스': 빙글빙글 돌며 날아가는 큼직한 감자칩 (안장 모양으로 휜 노란 칩 + 갈색 기름 자국)
    const spin = (b.maxLife && b.life != null ? (b.maxLife - b.life) : 0) * 9; // 날아간 시간에 비례해서 회전
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(spin);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 5;
    const g = ctx.createLinearGradient(-r * 1.5, -r, r * 1.5, r);
    g.addColorStop(0, '#ffe08a');
    g.addColorStop(0.55, '#f2b83c');
    g.addColorStop(1, '#d68f1c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.5, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#a8690f';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    // 칩이 휜 느낌의 곡선(안장 모양) + 하이라이트
    ctx.strokeStyle = 'rgba(160, 95, 10, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r * 1.25, -r * 0.15);
    ctx.quadraticCurveTo(0, r * 0.55, r * 1.25, -r * 0.15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 245, 200, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.1, 1.15 * Math.PI, 1.55 * Math.PI);
    ctx.stroke();
    // 갈색 기름/양념 점
    ctx.fillStyle = 'rgba(150, 85, 10, 0.6)';
    for (const [dx, dy] of [[-0.6, -0.35], [0.45, 0.3], [0.1, -0.5], [-0.25, 0.4]]) {
      ctx.beginPath();
      ctx.arc(dx * r, dy * r, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (b.visual === 'poopArrow') {
    // 성스럽다 똥 스킨의 기본공격/가젯: 화살촉이 똥인 화살. 아주 빠른 가젯 화살은 빛줄기 꼬리가 길게 따라붙는다.
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const fast = Math.hypot(b.vx || 0, b.vy || 0) > 1000;
    const r = b.radius;
    const L = r * 5.4;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    if (fast) {
      // 속도 궤적: 뒤로 길게 옅어지는 황토빛 빛줄기 + 하얀 심지
      const tg = ctx.createLinearGradient(-L * 0.6 - r * 16, 0, -L * 0.5, 0);
      tg.addColorStop(0, 'rgba(210, 150, 70, 0)');
      tg.addColorStop(1, 'rgba(235, 185, 110, 0.75)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(-L * 0.5, -r * 0.55);
      ctx.lineTo(-L * 0.6 - r * 16, 0);
      ctx.lineTo(-L * 0.5, r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 245, 225, 0.8)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-L * 0.5, 0);
      ctx.lineTo(-L * 0.6 - r * 9, 0);
      ctx.stroke();
      ctx.shadowColor = 'rgba(255, 190, 90, 0.9)';
      ctx.shadowBlur = 10;
    }
    // 화살대
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = Math.max(2, r * 0.3);
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, 0);
    ctx.lineTo(L * 0.2, 0);
    ctx.stroke();
    // 깃털(꼬리 쪽 양옆)
    ctx.fillStyle = '#e8e2d0';
    ctx.strokeStyle = '#8a8470';
    ctx.lineWidth = 1;
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.5, 0);
      ctx.lineTo(-L * 0.62, sd * r * 0.85);
      ctx.lineTo(-L * 0.3, sd * r * 0.55);
      ctx.lineTo(-L * 0.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.shadowBlur = 0;
    // 똥 화살촉: 앞쪽을 향해 뾰족해지는 3단 똥 (밑동이 넓고 끝이 뾰족한 똥 모양)
    const poopTier = (cx, rx, ry, c1, c2) => {
      const g = ctx.createLinearGradient(0, -ry, 0, ry);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.strokeStyle = '#3b2210';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };
    poopTier(L * 0.2, r * 0.5, r * 1.0, '#b07640', '#7b4a21');
    poopTier(L * 0.32, r * 0.42, r * 0.74, '#bb8247', '#85521f');
    poopTier(L * 0.43, r * 0.32, r * 0.46, '#c58c50', '#8d5a2b');
    ctx.fillStyle = '#9a6430';
    ctx.beginPath();
    ctx.moveTo(L * 0.48, -r * 0.2);
    ctx.quadraticCurveTo(L * 0.62, -r * 0.1, L * 0.72, 0);
    ctx.quadraticCurveTo(L * 0.62, r * 0.1, L * 0.48, r * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (b.visual === 'sniperBullet') {
    // 성스럽다의 가젯 '저격 사격': 탄속이 매우 빠른 총알 1발 - 길쭉한 탄두와 길게 이어지는 푸른 빛줄기
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const r = b.radius;
    const L = r * 3.6;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    const tg = ctx.createLinearGradient(-L * 0.5 - r * 16, 0, -L * 0.5, 0);
    tg.addColorStop(0, 'rgba(120, 200, 255, 0)');
    tg.addColorStop(1, 'rgba(170, 225, 255, 0.8)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, -r * 0.5);
    ctx.lineTo(-L * 0.5 - r * 16, 0);
    ctx.lineTo(-L * 0.5, r * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = 'rgba(150, 220, 255, 0.95)';
    ctx.shadowBlur = 12;
    const bg = ctx.createLinearGradient(0, -r * 0.7, 0, r * 0.7);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.5, '#cfeaff');
    bg.addColorStop(1, '#7ab8e8');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(L * 0.55, 0);
    ctx.quadraticCurveTo(L * 0.25, -r * 0.75, -L * 0.45, -r * 0.6);
    ctx.lineTo(-L * 0.45, r * 0.6);
    ctx.quadraticCurveTo(L * 0.25, r * 0.75, L * 0.55, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.visual === 'knife') {
    // 성스럽다의 칼 던지기 (스킨이 없을 때): 금빛 십자 가드가 달린 성스러운 단검. 칼끝이 날아가는 방향을 향하고, 뒤로 금빛 광채 꼬리가 남음 (벽을 통과/튕겨 날아감)
    const s = b.radius * 0.8;
    const t = Date.now() / 1000 + (b.id || 0) * 0.3;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy || 0, b.vx || 1));
    // 금빛 광채 꼬리
    const tl = s * 6;
    const tg = ctx.createLinearGradient(-s * 2.4 - tl, 0, -s * 2.4, 0);
    tg.addColorStop(0, 'rgba(255, 236, 160, 0)');
    tg.addColorStop(1, 'rgba(255, 244, 190, 0.6)');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.moveTo(-s * 2.4, -s * 0.5); ctx.lineTo(-s * 2.4 - tl, 0); ctx.lineTo(-s * 2.4, s * 0.5); ctx.closePath(); ctx.fill();
    // 은은한 후광
    const halo = ctx.createRadialGradient(s * 0.4, 0, 0, s * 0.4, 0, s * 3.6);
    halo.addColorStop(0, 'rgba(255, 240, 170, 0.4)');
    halo.addColorStop(1, 'rgba(255, 240, 170, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(s * 0.4, 0, s * 3.6, 0, Math.PI * 2); ctx.fill();
    // 손잡이: 가죽 감김 + 금실
    ctx.lineJoin = 'round';
    ctx.fillStyle = '#5a3a22'; ctx.strokeStyle = '#2b1a0d'; ctx.lineWidth = Math.max(1, s * 0.14);
    ctx.beginPath(); ctx.rect(-s * 2.2, -s * 0.3, s * 1.5, s * 0.6); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(240, 180, 41, 0.95)'; ctx.lineWidth = Math.max(1, s * 0.12);
    for (let i = 0; i < 3; i++) { const x = -s * 2.0 + i * s * 0.45; ctx.beginPath(); ctx.moveTo(x, -s * 0.3); ctx.lineTo(x + s * 0.2, s * 0.3); ctx.stroke(); }
    // 손잡이 끝 금 구슬
    ctx.fillStyle = '#f0b429'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.beginPath(); ctx.arc(-s * 2.35, 0, s * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 칼날: 양날 강철 + 가운데 홈 + 윗날 반짝임
    const bg = ctx.createLinearGradient(0, -s * 0.75, 0, s * 0.75);
    bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.5, '#c4cfe0'); bg.addColorStop(1, '#8896ad');
    ctx.fillStyle = bg; ctx.strokeStyle = '#46506a'; ctx.lineWidth = Math.max(1, s * 0.14);
    ctx.beginPath();
    ctx.moveTo(-s * 0.7, -s * 0.75); ctx.lineTo(s * 2.0, -s * 0.75); ctx.lineTo(s * 3.2, 0); ctx.lineTo(s * 2.0, s * 0.75); ctx.lineTo(-s * 0.7, s * 0.75);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(70, 80, 106, 0.55)'; ctx.lineWidth = Math.max(1, s * 0.1);
    ctx.beginPath(); ctx.moveTo(-s * 0.4, 0); ctx.lineTo(s * 2.6, 0); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'; ctx.lineWidth = Math.max(1, s * 0.1);
    ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.55); ctx.lineTo(s * 2.1, -s * 0.55); ctx.stroke();
    // 금빛 가드(손잡이와 칼날 사이) + 붉은 보석
    ctx.fillStyle = '#f0b429'; ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = Math.max(1, s * 0.12);
    ctx.beginPath(); ctx.rect(-s * 0.95, -s * 1.5, s * 0.5, s * 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ff2e4d';
    ctx.beginPath(); ctx.arc(-s * 0.7, 0, s * 0.2, 0, Math.PI * 2); ctx.fill();
    // 칼끝의 성스러운 반짝임 (십자 별)
    const tw = 0.55 + 0.45 * Math.sin(t * 9);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#fffbe0';
    const sx = s * 3.2, sr = s * 1.0 * tw;
    ctx.beginPath();
    ctx.moveTo(sx, -sr * 1.4); ctx.lineTo(sx + sr * 0.25, -sr * 0.25); ctx.lineTo(sx + sr * 1.4, 0); ctx.lineTo(sx + sr * 0.25, sr * 0.25);
    ctx.lineTo(sx, sr * 1.4); ctx.lineTo(sx - sr * 0.25, sr * 0.25); ctx.lineTo(sx - sr * 1.4, 0); ctx.lineTo(sx - sr * 0.25, -sr * 0.25);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }

  if (b.visual === 'dangThrow') {
    // 당의 투척: 반짝이는 분홍 설탕 덩어리가 빙글빙글 돌며 날아감
    const spin = performance.now() / 120;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(spin);
    const r = b.radius * 1.25;
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#ffb6d3'); g.addColorStop(1, '#e0629a');
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = (Math.PI * 2 * i) / 6; const rr = r * (i % 2 ? 0.88 : 1); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.restore();
    return;
  }

  if (b.visual === 'hwangBullet') {
    // 황의 총알: 노란 빛줄기 + 밝은 탄두
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const L = b.radius * 3.4;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    const tg = ctx.createLinearGradient(-L * 3, 0, 0, 0);
    tg.addColorStop(0, 'rgba(255, 215, 60, 0)');
    tg.addColorStop(1, 'rgba(255, 225, 90, 0.75)');
    ctx.strokeStyle = tg; ctx.lineWidth = b.radius * 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-L * 3, 0); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#fff6c2';
    ctx.beginPath(); ctx.ellipse(0, 0, L * 0.6, b.radius * 0.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return;
  }

  if (b.visual === 'rifleBullet') {
    // 미남의 총알: 진행 방향을 향한 실제 총알 모양 (뾰족한 구리색 탄두 + 황동 몸통 + 홈) + 빠른 속도를 보여주는 궤적
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const L = b.radius * 4;      // 총알 길이
    const hw = b.radius * 0.75;  // 총알 두께의 절반
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);

    // 궤적 (꼬리 쪽으로 옅어지는 빛줄기)
    const trailLen = L * 1.9;
    const tg = ctx.createLinearGradient(-L / 2 - trailLen, 0, -L / 2, 0);
    tg.addColorStop(0, 'rgba(255, 215, 120, 0)');
    tg.addColorStop(1, 'rgba(255, 230, 150, 0.55)');
    ctx.strokeStyle = tg;
    ctx.lineWidth = hw * 1.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-L / 2 - trailLen, 0);
    ctx.lineTo(-L / 2, 0);
    ctx.stroke();

    ctx.shadowColor = 'rgba(255, 190, 80, 0.8)';
    ctx.shadowBlur = 6;

    // 몸통 + 뾰족한 탄두 윤곽 (황동)
    const body = new Path2D();
    body.moveTo(-L / 2, -hw);
    body.lineTo(L * 0.1, -hw);
    body.quadraticCurveTo(L * 0.38, -hw, L / 2, 0);
    body.quadraticCurveTo(L * 0.38, hw, L * 0.1, hw);
    body.lineTo(-L / 2, hw);
    body.closePath();
    const bg = ctx.createLinearGradient(0, -hw, 0, hw);
    bg.addColorStop(0, '#fff0a8');
    bg.addColorStop(0.45, '#e0b53c');
    bg.addColorStop(1, '#8a5f12');
    ctx.fillStyle = bg;
    ctx.fill(body);
    ctx.shadowBlur = 0;

    // 탄두 (구리색)
    const tip = new Path2D();
    tip.moveTo(L * 0.1, -hw);
    tip.quadraticCurveTo(L * 0.38, -hw, L / 2, 0);
    tip.quadraticCurveTo(L * 0.38, hw, L * 0.1, hw);
    tip.closePath();
    const cg = ctx.createLinearGradient(0, -hw, 0, hw);
    cg.addColorStop(0, '#ffc9a3');
    cg.addColorStop(0.5, '#d9763f');
    cg.addColorStop(1, '#7a3516');
    ctx.fillStyle = cg;
    ctx.fill(tip);

    // 탄두와 탄피 사이 홈, 꼬리 쪽 홈
    ctx.strokeStyle = 'rgba(60, 35, 5, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(L * 0.1, -hw);
    ctx.lineTo(L * 0.1, hw);
    ctx.moveTo(-L * 0.33, -hw);
    ctx.lineTo(-L * 0.33, hw);
    ctx.stroke();

    // 윤곽선 + 윗면 반사광
    ctx.strokeStyle = 'rgba(70, 40, 5, 0.7)';
    ctx.lineWidth = 1;
    ctx.stroke(body);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-L * 0.42, -hw * 0.55);
    ctx.lineTo(L * 0.05, -hw * 0.55);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (b.visual === 'sniperBullet') {
    // 저격 터렛이 발사하는 총알 - 빠른 속도를 표현하기 위해 진행 방향 반대쪽으로 짧은 궤적을 남김
    ctx.save();
    const angle = Math.atan2(b.vy || 0, b.vx || 1);
    const trailLen = 22;
    const gradient = ctx.createLinearGradient(
      b.x - Math.cos(angle) * trailLen, b.y - Math.sin(angle) * trailLen,
      b.x, b.y
    );
    gradient.addColorStop(0, 'rgba(231, 76, 60, 0)');
    gradient.addColorStop(1, 'rgba(231, 76, 60, 0.9)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = b.radius;
    ctx.beginPath();
    ctx.moveTo(b.x - Math.cos(angle) * trailLen, b.y - Math.sin(angle) * trailLen);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#e74c3c';
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.visual === 'poisonVial') {
    // 엑헤 독 마법사 스킨 기본공격: 빙글빙글 돌며 날아가는 독병 - 초록 독이 찰랑이는 유리병 + 뒤로 흩날리는 독 방울
    const spin = (b.maxLife && b.life != null ? (b.maxLife - b.life) : 0) * 9;
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(120, 255, 60, 0.55)';
    for (let i = 0; i < 4; i += 1) {
      const k = i / 4;
      ctx.beginPath();
      ctx.arc(-r * (1.2 + k * 2.2), Math.sin(spin * 1.3 + i * 2) * r * (0.3 + k * 0.5), Math.max(1, r * (0.28 - k * 0.15)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.rotate(spin);
    ctx.shadowColor = 'rgba(120, 255, 60, 0.9)';
    ctx.shadowBlur = 8;
    // 병 몸통 (둥근 플라스크) + 독 액체
    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.95, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(210, 240, 230, 0.55)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.9, 0, Math.PI * 2);
    ctx.clip();
    const liq = ctx.createLinearGradient(0, -r * 0.3, 0, r * 1.1);
    liq.addColorStop(0, '#b6ff5a');
    liq.addColorStop(1, '#2fae1a');
    ctx.fillStyle = liq;
    ctx.fillRect(-r, r * 0.1, r * 2, r);
    ctx.restore();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = 'rgba(240, 255, 245, 0.9)';
    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.95, 0, Math.PI * 2);
    ctx.stroke();
    // 병목 + 코르크 마개
    ctx.fillStyle = 'rgba(210, 240, 230, 0.8)';
    ctx.fillRect(-r * 0.28, -r * 1.05, r * 0.56, r * 0.55);
    ctx.fillStyle = '#7a4a22';
    ctx.fillRect(-r * 0.34, -r * 1.3, r * 0.68, r * 0.28);
    // 해골 표시
    ctx.fillStyle = '#10200a';
    ctx.font = `${Math.round(r * 0.9)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('☠', 0, r * 0.35);
    ctx.restore();
    return;
  }

  if (b.visual === 'egg') {
    // 엑헤의 계란 던지기 - 깨지면 흰자가 퍼지는 계란
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#fdf6e3';
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(200,160,80,0.9)';
    ctx.stroke();
    ctx.font = `${b.radius * 1.7}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🥚', b.x, b.y + 1);
    ctx.restore();
    return;
  }

  if (b.visual === 'poop') {
    // 여똥이의 똥가루 뿌리기 - 벽/적에 닿으면 독가스(똥가루) 구름을 남기는 발사체
    ctx.save();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#8e5a2d';
    ctx.fill();
    ctx.font = `${b.radius * 1.7}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💩', b.x, b.y + 1);
    ctx.restore();
    return;
  }

  if (b.visual === 'poopBomb') {
    drawPoopBombBullet(b); // 똥파리의 가젯 '폭탄 똥'
    return;
  }

  if (b.visual === 'poopShot') {
    // 똥파리의 똥 날리기 - 충전할수록 커지는 똥 (반경이 곧 크기) + 짧은 꼬리
    ctx.save();
    ctx.translate(b.x, b.y);
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    ctx.rotate(ang);
    const tl = b.radius * 3;
    const tg = ctx.createLinearGradient(-tl, 0, 0, 0);
    tg.addColorStop(0, 'rgba(120, 80, 30, 0)');
    tg.addColorStop(1, 'rgba(120, 80, 30, 0.5)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-tl, 0);
    ctx.lineTo(0, -b.radius * 0.9);
    ctx.lineTo(0, b.radius * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-ang);
    ctx.font = `${b.radius * 2.4}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💩', 0, 1);
    ctx.restore();
    return;
  }

  if (b.visual === 'thorn') {
    // 똥파리의 가시 발사 - 진행 방향을 향한 뾰족한 가시 (벽을 통과함)
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy || 0, b.vx || 1));
    const L = b.radius * 4.2;
    const w = b.radius * 0.75;
    ctx.shadowColor = 'rgba(130, 255, 90, 0.8)';
    ctx.shadowBlur = 8;
    const tg = ctx.createLinearGradient(-L / 2, 0, L / 2, 0);
    tg.addColorStop(0, '#2d5a1b');
    tg.addColorStop(1, '#d8ff9a');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(L / 2, 0);
    ctx.lineTo(-L / 2, -w);
    ctx.lineTo(-L * 0.4, 0);
    ctx.lineTo(-L / 2, w);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(20, 50, 10, 0.9)';
    ctx.stroke();
    ctx.fillStyle = '#3f7a24';
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-L * 0.05, sd * w * 0.55);
      ctx.lineTo(-L * 0.28, sd * w * 1.6);
      ctx.lineTo(-L * 0.3, sd * w * 0.7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (b.visual === 'tire') {
    // 자동차 스킨 궁극기: 굴러가는 타이어 (진행 방향 뒤로 먼지 꼬리 + 빙글빙글 도는 바퀴 무늬)
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const T = b.radius * 2.1;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    const tail = ctx.createLinearGradient(0, 0, -T * 3.2, 0);
    tail.addColorStop(0, 'rgba(190, 190, 190, 0.55)');
    tail.addColorStop(1, 'rgba(190, 190, 190, 0)');
    ctx.fillStyle = tail;
    ctx.beginPath();
    ctx.moveTo(0, -T * 0.8);
    ctx.lineTo(-T * 3.2, 0);
    ctx.lineTo(0, T * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(Date.now() / 55 + b.id * 1.7); // 굴러가는 회전
    ctx.fillStyle = '#14161b';
    ctx.beginPath();
    ctx.arc(0, 0, T, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2d36'; // 바깥 트레드 홈
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(T * 0.82, -T * 0.09, T * 0.2, T * 0.18);
      ctx.restore();
    }
    ctx.strokeStyle = '#3a3e4a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, T * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#c9ced6'; // 휠(은색)
    ctx.beginPath();
    ctx.arc(0, 0, T * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6b717d';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * T * 0.3, Math.sin(a) * T * 0.3, T * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#4a4f5a';
    ctx.beginPath();
    ctx.arc(0, 0, T * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.visual === 'chili') {
    // 꽈리의 고추 발사 - 날아가는 방향으로 회전한 빨간 고추
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy || 0, b.vx || 1) + Math.PI); // 뾰족한 끝이 진행 방향, 꼭지가 뒤쪽
    ctx.fillStyle = '#d62d20';
    ctx.beginPath();
    ctx.moveTo(-b.radius * 2.2, 0);
    ctx.quadraticCurveTo(-b.radius * 0.6, -b.radius * 1.1, b.radius * 1.4, -b.radius * 0.5);
    ctx.quadraticCurveTo(b.radius * 1.8, 0, b.radius * 1.4, b.radius * 0.5);
    ctx.quadraticCurveTo(-b.radius * 0.6, b.radius * 1.1, -b.radius * 2.2, 0);
    ctx.fill();
    ctx.fillStyle = '#2e8b3d'; // 초록 꼭지
    ctx.beginPath();
    ctx.ellipse(b.radius * 1.55, 0, b.radius * 0.55, b.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.visual === 'microphone') {
    // 루미 스킨의 기본공격: 날아가는 방향으로 회전하는 금빛 마이크 (손잡이 + 금색 링 + 은색 망 머리) + 뒤로 흩날리는 금빛 반짝임
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    const tg = ctx.createLinearGradient(-r * 5, 0, -r * 1.2, 0);
    tg.addColorStop(0, 'rgba(255, 210, 63, 0)');
    tg.addColorStop(1, 'rgba(255, 220, 100, 0.65)');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, -r * 0.5);
    ctx.lineTo(-r * 5, 0);
    ctx.lineTo(-r * 1.2, r * 0.5);
    ctx.closePath();
    ctx.fill();
    const sp = Date.now() / 90 + (b.id || 0);
    ctx.fillStyle = 'rgba(255, 235, 150, 0.9)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(-r * (1.8 + i * 1.1), Math.sin(sp + i * 2) * r * 0.7, Math.max(1, r * 0.13), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowColor = 'rgba(255, 200, 60, 0.9)';
    ctx.shadowBlur = 8;
    // 손잡이 (진한 보라 + 금색 띠)
    ctx.fillStyle = '#3a2166';
    ctx.fillRect(-r * 2.3, -r * 0.32, r * 2.4, r * 0.64);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#f2b824';
    ctx.fillRect(-r * 1.4, -r * 0.34, r * 0.22, r * 0.68);
    ctx.fillRect(-r * 2.3, -r * 0.36, r * 0.22, r * 0.72);
    // 금색 링
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(r * 0.0, -r * 0.5, r * 0.28, r * 1.0);
    // 은색 망 머리
    const hx = r * 1.15, hr = r * 1.05;
    const hg = ctx.createRadialGradient(hx - hr * 0.35, -hr * 0.35, hr * 0.1, hx, 0, hr);
    hg.addColorStop(0, '#ffffff');
    hg.addColorStop(0.6, '#cfd3dc');
    hg.addColorStop(1, '#8a90a0');
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.arc(hx, 0, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(hx, 0, hr, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(70, 76, 92, 0.55)';
    ctx.lineWidth = 0.8;
    for (let k = -2; k <= 2; k += 1) {
      ctx.beginPath();
      ctx.moveTo(hx - hr, k * hr * 0.4);
      ctx.lineTo(hx + hr, k * hr * 0.4);
      ctx.moveTo(hx + k * hr * 0.4, -hr);
      ctx.lineTo(hx + k * hr * 0.4, hr);
      ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#d99a00';
    ctx.beginPath();
    ctx.arc(hx, 0, hr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    return;
  }

  if (b.visual === 'heart') {
    // 진우Park의 하트 발사하기 - 날아가는 방향과 상관없이 똑바로 선 분홍 하트 (살짝 두근거리는 크기 변화 + 하이라이트)
    ctx.save();
    ctx.translate(b.x, b.y);
    const beat = 1 + 0.08 * Math.sin(Date.now() / 70 + (b.id || 0));
    const hs = b.radius * 1.9 * beat; // 하트 크기 (판정 반경보다 약간 크게 그려서 한눈에 하트로 보이게 함)
    ctx.beginPath();
    ctx.moveTo(0, hs * 0.9);
    ctx.bezierCurveTo(-hs * 1.25, hs * 0.05, -hs * 1.05, -hs * 0.95, -hs * 0.5, -hs * 0.8);
    ctx.bezierCurveTo(-hs * 0.2, -hs * 0.72, 0, -hs * 0.5, 0, -hs * 0.35);
    ctx.bezierCurveTo(0, -hs * 0.5, hs * 0.2, -hs * 0.72, hs * 0.5, -hs * 0.8);
    ctx.bezierCurveTo(hs * 1.05, -hs * 0.95, hs * 1.25, hs * 0.05, 0, hs * 0.9);
    ctx.closePath();
    const hg = ctx.createLinearGradient(0, -hs, 0, hs);
    hg.addColorStop(0, '#ff9ccb');
    hg.addColorStop(1, '#e0245e');
    ctx.shadowColor = 'rgba(255, 77, 148, 0.7)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = hg;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.stroke();
    // 왼쪽 위 하이라이트
    ctx.beginPath();
    ctx.ellipse(-hs * 0.5, -hs * 0.5, hs * 0.2, hs * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
    ctx.restore();
    return;
  }

  if (b.visual === 'ramenSoup') {
    // 보배 진순 스킨 기본공격: 날아가는 라면 스프 봉지 - 빙글빙글 돌며 날고, 뒤로 붉은 가루가 흩날림
    const spin = (b.maxLife && b.life != null ? (b.maxLife - b.life) : 0) * 10;
    const r = b.radius;
    ctx.save();
    ctx.translate(b.x, b.y);
    // 흩날리는 스프 가루 (진행 반대쪽)
    const ang = Math.atan2(b.vy || 0, b.vx || 1);
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = 'rgba(214, 70, 40, 0.55)';
    for (let i = 0; i < 5; i += 1) {
      const k = i / 5;
      ctx.beginPath();
      ctx.arc(-r * (1.2 + k * 2.4), Math.sin(spin + i * 2) * r * (0.3 + k * 0.6), Math.max(1, r * (0.22 - k * 0.12)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.rotate(spin);
    // 스프 봉지 (톱니 모양 윗/아랫부분이 있는 직사각형)
    const w = r * 1.5, h = r * 1.1;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.3)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = '#e8552d';
    ctx.fillRect(-w, -h, w * 2, h * 2);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd84a';
    ctx.fillRect(-w, -h * 0.25, w * 2, h * 0.5);
    ctx.fillStyle = '#e8552d';
    for (let i = -3; i <= 3; i += 1) {
      ctx.fillRect(i * w * 0.3 - w * 0.08, -h - r * 0.18, w * 0.16, r * 0.18);
      ctx.fillRect(i * w * 0.3 - w * 0.08, h, w * 0.16, r * 0.18);
    }
    ctx.strokeStyle = '#8a2a10';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(-w, -h, w * 2, h * 2);
    ctx.fillStyle = '#7a2a10';
    ctx.font = `bold ${Math.round(r * 0.9)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('스프', 0, 0);
    ctx.restore();
    return;
  }

  if (b.visual === 'bobae') {
    // 보배 던지기 - 반짝이는 보배(구슬) 투척
    ctx.save();
    const gradient = ctx.createRadialGradient(b.x - b.radius * 0.3, b.y - b.radius * 0.3, 1, b.x, b.y, b.radius);
    gradient.addColorStop(0, '#ffd1e8');
    gradient.addColorStop(1, '#d63384');
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.stroke();
    ctx.restore();
    return;
  }

  // 기본 총알
  ctx.beginPath();
  ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#f39c12';
  ctx.fill();
}

// 성스럽다의 저격 터렛 - 팀 색 링 + 체력바가 있는 고정 설치물
function drawGate(t) {
  // 문지기 모드의 문: 돌 기둥 두 개 + 아치 + 쇠띠 두른 나무 문. 우리 문은 초록, 상대 문은 빨강 발광. 체력이 줄수록 균열이 생기고 어두워짐
  const isAlly = myTeam && t.team === myTeam;
  const ring = isAlly ? '#2ecc71' : '#e74c3c';
  const glow = isAlly ? 'rgba(46, 204, 113, 0.3)' : 'rgba(231, 76, 60, 0.3)';
  const ratio = Math.max(0, Math.min(1, t.hp / (t.maxHp || 1)));
  const W = t.radius * 2.5;
  const H = t.radius * 1.5;
  ctx.save();
  ctx.translate(t.x, t.y);
  // 바닥 발광 (피격 범위 표시)
  ctx.beginPath();
  ctx.arc(0, 0, t.radius + 10, 0, Math.PI * 2);
  ctx.fillStyle = glow;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
  ctx.setLineDash([6, 5]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = ring;
  ctx.stroke();
  ctx.setLineDash([]);
  // 돌 기둥 + 아치
  ctx.fillStyle = '#8a8f98';
  ctx.strokeStyle = '#2a2d33';
  ctx.lineWidth = 2;
  ctx.fillRect(-W / 2, -H / 2, W * 0.14, H);
  ctx.strokeRect(-W / 2, -H / 2, W * 0.14, H);
  ctx.fillRect(W / 2 - W * 0.14, -H / 2, W * 0.14, H);
  ctx.strokeRect(W / 2 - W * 0.14, -H / 2, W * 0.14, H);
  ctx.fillStyle = '#9aa0aa';
  ctx.fillRect(-W / 2 - 3, -H / 2 - 7, W + 6, 9);
  ctx.strokeRect(-W / 2 - 3, -H / 2 - 7, W + 6, 9);
  // 나무 문 (체력이 낮을수록 어두워짐)
  const wood = Math.round(120 * (0.5 + 0.5 * ratio));
  ctx.fillStyle = `rgb(${wood + 30}, ${Math.round(wood * 0.62) + 10}, ${Math.round(wood * 0.3)})`;
  ctx.fillRect(-W * 0.36, -H / 2 + 2, W * 0.72, H - 2);
  ctx.strokeStyle = '#3a220f';
  ctx.beginPath();
  ctx.moveTo(0, -H / 2 + 2);
  ctx.lineTo(0, H / 2);
  ctx.stroke();
  // 쇠띠 + 손잡이
  ctx.fillStyle = '#3b3f47';
  ctx.fillRect(-W * 0.36, -H * 0.22, W * 0.72, H * 0.12);
  ctx.fillRect(-W * 0.36, H * 0.14, W * 0.72, H * 0.12);
  ctx.fillStyle = '#d9b44a';
  ctx.beginPath();
  ctx.arc(-W * 0.08, H * 0.05, 3, 0, Math.PI * 2);
  ctx.arc(W * 0.08, H * 0.05, 3, 0, Math.PI * 2);
  ctx.fill();
  // 균열 (체력이 줄수록 늘어남)
  const cracks = ratio > 0.75 ? 0 : ratio > 0.5 ? 1 : ratio > 0.25 ? 2 : 3;
  ctx.strokeStyle = 'rgba(20, 10, 5, 0.9)';
  ctx.lineWidth = 1.8;
  const lines = [
    [[-W * 0.25, -H * 0.4], [-W * 0.15, -H * 0.1], [-W * 0.28, H * 0.2], [-W * 0.18, H * 0.45]],
    [[W * 0.22, -H * 0.42], [W * 0.1, -H * 0.05], [W * 0.26, H * 0.22]],
    [[-W * 0.05, H * 0.1], [W * 0.05, H * 0.3], [-W * 0.02, H * 0.48]],
  ];
  for (let i = 0; i < cracks; i++) {
    ctx.beginPath();
    lines[i].forEach(([x, y], k) => { if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();
  }
  // 팀 색 띠(아치 위)
  ctx.fillStyle = ring;
  ctx.fillRect(-W / 2 - 3, -H / 2 - 11, W + 6, 4);
  ctx.restore();
  drawHpBar(t.x, t.y - H / 2 - 26, 90, 12, t.hp, t.maxHp || 1);
}

function drawTurret(t) {
  if (t.isGate) { drawGate(t); return; }
  if (t.isBox) { drawCrate(t); return; } // 쏘우다운 상자
  // 내 팀(자신/아군)의 터렛은 초록색, 적군의 터렛은 빨간색으로 구분 (물웅덩이와 같은 규칙)
  const isAlly = t.ownerId === myId || (myTeam && t.team === myTeam);
  const ringColor = isAlly ? '#2ecc71' : '#e74c3c';
  const bodyColor = isAlly ? '#1e6b45' : '#7b241c';
  const glowColor = isAlly ? 'rgba(46, 204, 113, 0.28)' : 'rgba(231, 76, 60, 0.28)';

  ctx.save();
  ctx.translate(t.x, t.y);

  if (t.visual === 'toiletTurret') {
    // 성스럽다 똥 스킨의 터렛: 변기통. 팀 색 발광/링은 그대로 두고, 가운데에 하얀 변기(물탱크 + 변기 + 뚜껑 안의 똥)를 그린다
    const R = t.radius;
    ctx.beginPath();
    ctx.arc(0, 0, R + 12, 0, Math.PI * 2);
    ctx.fillStyle = glowColor;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, R + 5, 0, Math.PI * 2);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fillStyle = '#e9eef2';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = ringColor;
    ctx.stroke();
    // 물탱크(뒤쪽 위) + 물 내리는 버튼
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#8a97a3';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-R * 0.62, -R * 0.78, R * 1.24, R * 0.52, 4); else ctx.rect(-R * 0.62, -R * 0.78, R * 1.24, R * 0.52);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9fb0c0';
    ctx.beginPath();
    ctx.arc(0, -R * 0.52, R * 0.1, 0, Math.PI * 2);
    ctx.fill();
    // 변기 몸체(바깥 타원) + 변기 뚜껑 안쪽(물/똥)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, R * 0.22, R * 0.78, R * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7fb6d8';
    ctx.beginPath();
    ctx.ellipse(0, R * 0.26, R * 0.5, R * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = `${R * 0.62}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💩', 0, R * 0.28);
    ctx.restore();
    drawHpBar(t.x, t.y - t.radius - 18, 56, 12, t.hp, t.maxHp || 1);
    return;
  }

  // 바닥에 깔리는 은은한 팀 색 발광 (멀리서도 아군/적군이 한눈에 보이도록)
  ctx.beginPath();
  ctx.arc(0, 0, t.radius + 12, 0, Math.PI * 2);
  ctx.fillStyle = glowColor;
  ctx.fill();

  // 팀 구분 링
  ctx.beginPath();
  ctx.arc(0, 0, t.radius + 5, 0, Math.PI * 2);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, t.radius, 0, Math.PI * 2);
  ctx.fillStyle = bodyColor;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ringColor;
  ctx.stroke();

  ctx.font = `${t.radius * 1.5}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🎯', 0, 1);
  ctx.restore();

  // HP 바 (숫자 포함)
  drawHpBar(t.x, t.y - t.radius - 18, 56, 12, t.hp, t.maxHp || 1);
}

// 보배 진순 스킨 궁극기: 폭탄 대신 보글보글 물이 끓는 냄비. 주변으로 뜨거운 물이 퍼져 있고(피해 범위와 동일), 터질 때까지 점점 더 거세게 끓는다
function drawRamenPot(bomb) {
  const t = Date.now() / 1000;
  const boil = 1 + Math.max(0, 1 - bomb.fuseLeft / 3) * 1.5; // 터질 때가 가까울수록 빠르게 끓음
  ctx.save();
  // 뜨거운 물이 퍼진 범위
  const pulse = 0.5 + 0.5 * Math.sin(t * 6 * boil);
  const g = ctx.createRadialGradient(bomb.x, bomb.y, 1, bomb.x, bomb.y, bomb.radius);
  g.addColorStop(0, 'rgba(255, 235, 200, 0.55)');
  g.addColorStop(0.7, 'rgba(255, 150, 70, 0.4)');
  g.addColorStop(1, 'rgba(230, 70, 40, 0.3)');
  ctx.globalAlpha = 0.55 + pulse * 0.25;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(bomb.x, bomb.y, bomb.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = '#ff7043';
  ctx.stroke();
  ctx.setLineDash([]);
  // 물 위로 올라오는 기포와 김
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let i = 0; i < 10; i += 1) {
    const a = i * 2.4 + t * 0.4;
    const rr = bomb.radius * (0.25 + 0.65 * ((i * 0.31) % 1));
    const k = (t * boil * 0.8 + i * 0.37) % 1;
    ctx.globalAlpha = 0.8 * (1 - k);
    ctx.beginPath();
    ctx.arc(bomb.x + Math.cos(a) * rr, bomb.y + Math.sin(a) * rr - k * 14, 2 + k * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // 냄비: 양쪽 손잡이 + 몸통 + 끓는 물 + 뚜껑 들썩
  const px = bomb.x, py = bomb.y;
  const pw = 24, ph = 16;
  ctx.fillStyle = '#6b6f78';
  ctx.fillRect(px - pw - 7, py - 4, 8, 5);
  ctx.fillRect(px + pw - 1, py - 4, 8, 5);
  const body = ctx.createLinearGradient(0, py - ph, 0, py + ph);
  body.addColorStop(0, '#c9cdd4');
  body.addColorStop(1, '#7e848e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(px - pw, py - ph);
  ctx.lineTo(px + pw, py - ph);
  ctx.lineTo(px + pw - 3, py + ph);
  ctx.lineTo(px - pw + 3, py + ph);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3d4048';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // 끓는 물 (냄비 위쪽 타원) + 둥둥 뜬 면발/기포
  ctx.fillStyle = '#ffb04a';
  ctx.beginPath();
  ctx.ellipse(px, py - ph, pw, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#3d4048';
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 4; i += 1) {
    const bx = px + Math.sin(t * 3 * boil + i * 1.9) * pw * 0.6;
    const by = py - ph + Math.cos(t * 4 * boil + i * 2.3) * 3;
    ctx.beginPath();
    ctx.arc(bx, by, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 끓어 넘치는 물방울
  ctx.fillStyle = 'rgba(255, 176, 74, 0.9)';
  for (let i = 0; i < 3; i += 1) {
    const k = (t * 1.5 * boil + i * 0.33) % 1;
    ctx.globalAlpha = 1 - k;
    ctx.beginPath();
    ctx.arc(px + (i - 1) * pw * 0.6, py - ph - 4 - k * 14, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// 보배 폭발 설치물 - 터질 때까지 남은 시간에 맞춰 점점 빠르게 깜빡이는 위험 범위 표시
function drawBomb(bomb) {
  if (bomb.visual === 'ramenPot') { drawRamenPot(bomb); return; }
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() / Math.max(60, bomb.fuseLeft * 120));
  ctx.globalAlpha = 0.18 + pulse * 0.18;
  ctx.beginPath();
  ctx.arc(bomb.x, bomb.y, bomb.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#ff4d6d';
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.strokeStyle = '#ff4d6d';
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = '22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('💣', bomb.x, bomb.y);
  ctx.restore();
}

// 지속 지형 효과: 원효대사의 물웅덩이(적 대미지 + 아군 회복) / 여똥이의 똥가루 구름(적에게만 대미지)
// 엑헤의 계란 흰자: 깨진 계란이 퍼진 웅덩이 (적에게만 대미지)
// 엑헤 독 마법사 스킨: 독병이 깨진 자리에 퍼지는 독 장판 (범위/지속시간/피해는 흰자와 동일, 모양만 다름). 부글부글 끓는 독 + 떠오르는 독 방울과 해골
// 테두리 색은 다른 장판처럼 내 팀(초록) / 적(빨강)으로 구분한다.
function drawPoisonPool(pool) {
  const isAlly = pool.ownerId === myId || (myTeam && pool.team === myTeam);
  const stroke = isAlly ? 'rgba(46, 204, 113, 1)' : 'rgba(231, 76, 60, 1)';
  const t = Date.now() / 1000;
  const maxLife = pool.maxLife || 1;
  const age = Math.max(0, maxLife - pool.life);
  ctx.save();
  const alpha = Math.max(0.25, Math.min(0.75, pool.life + 0.25));
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(pool.x, pool.y, 1, pool.x, pool.y, pool.radius);
  g.addColorStop(0, 'rgba(190, 255, 90, 0.95)');
  g.addColorStop(0.5, 'rgba(90, 200, 40, 0.85)');
  g.addColorStop(1, 'rgba(70, 40, 120, 0.6)');
  ctx.beginPath();
  ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha + 0.3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  // 부글부글 올라오는 독 방울
  ctx.fillStyle = 'rgba(225, 255, 170, 0.85)';
  for (let i = 0; i < 9; i += 1) {
    const k = (t * 1.1 + i * 0.37) % 1;
    const a = i * 2.4;
    const rr = pool.radius * (0.2 + 0.6 * ((i * 0.29) % 1));
    ctx.globalAlpha = (1 - k) * Math.min(1, alpha + 0.2);
    ctx.beginPath();
    ctx.arc(pool.x + Math.cos(a) * rr, pool.y + Math.sin(a) * rr - k * 14, 2 + k * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = Math.min(1, alpha + 0.3);
  ctx.font = `${Math.min(30, pool.radius * 0.4)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('☠️', pool.x, pool.y);
  // 터진 직후: 바깥으로 퍼지는 독 고리
  if (age < 0.25) {
    const k = age / 0.25;
    ctx.globalAlpha = 1 - k;
    ctx.lineWidth = 5 * (1 - k) + 1;
    ctx.strokeStyle = '#d6ff8a';
    ctx.beginPath();
    ctx.arc(pool.x, pool.y, pool.radius * (0.4 + 0.7 * k), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawEggWhite(pool) {
  const isAlly = pool.ownerId === myId || (myTeam && pool.team === myTeam);
  const stroke = isAlly ? 'rgba(46, 204, 113, 1)' : 'rgba(231, 76, 60, 1)';
  ctx.save();
  const alpha = Math.max(0.2, Math.min(0.75, pool.life + 0.2));
  ctx.globalAlpha = alpha;
  const gradient = ctx.createRadialGradient(pool.x, pool.y, 1, pool.x, pool.y, pool.radius);
  gradient.addColorStop(0, 'rgba(255, 220, 90, 0.95)');   // 노른자 느낌의 중심
  gradient.addColorStop(0.25, 'rgba(255, 255, 255, 0.95)');
  gradient.addColorStop(1, 'rgba(235, 240, 235, 0.55)');
  ctx.beginPath();
  ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha + 0.3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.font = `${Math.min(30, pool.radius * 0.4)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍳', pool.x, pool.y);
  ctx.restore();
}

// 엑헤의 닭 (궁극기로 소환된 자동 추격 유닛)
// 엑헤 독 마법사 스킨 궁극기: 닭 대신 검은 고양이 (체력/돌진/피해는 닭과 같음). 뾰족한 귀 + 형광 초록 눈 + 수염 + 꼬리. 돌격 중에는 눈이 붉게 번뜩임
function drawBlackCat(c) {
  const isAlly = c.ownerId === myId || (myTeam && c.team === myTeam);
  const peck = c.peckTimer > 0 ? 4 : 0;
  const R = c.radius;
  const t = Date.now() / 1000;
  ctx.save();
  ctx.translate(c.x, c.y + peck);
  // 팀 구분 링
  ctx.beginPath();
  ctx.arc(0, 0, R + 4, 0, Math.PI * 2);
  ctx.strokeStyle = isAlly ? '#2ecc71' : '#e74c3c';
  ctx.lineWidth = 3;
  ctx.stroke();
  // 꼬리 (살랑살랑)
  ctx.strokeStyle = '#14101c';
  ctx.lineWidth = R * 0.34;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(R * 0.7, R * 0.5);
  ctx.quadraticCurveTo(R * 1.5, R * 0.3 + Math.sin(t * 5) * R * 0.3, R * 1.25, -R * 0.45 + Math.sin(t * 5) * R * 0.2);
  ctx.stroke();
  // 몸통(머리) + 귀
  ctx.fillStyle = '#17121f';
  ctx.beginPath();
  ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * R * 0.25, -R * 0.78);
    ctx.lineTo(side * R * 0.95, -R * 1.25);
    ctx.lineTo(side * R * 0.92, -R * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a2a5a'; // 귀 안쪽
    ctx.beginPath();
    ctx.moveTo(side * R * 0.45, -R * 0.78);
    ctx.lineTo(side * R * 0.82, -R * 1.08);
    ctx.lineTo(side * R * 0.8, -R * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#17121f';
  }
  // 눈 (형광 초록, 돌격 중에는 붉게) + 세로 눈동자
  const eye = c.charging ? '#ff4a3a' : '#9dff3a';
  ctx.shadowColor = eye;
  ctx.shadowBlur = 6;
  ctx.fillStyle = eye;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * R * 0.38, -R * 0.1, R * 0.22, R * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0c0814';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * R * 0.38, -R * 0.1, R * 0.05, R * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // 코 + 입 + 수염
  ctx.fillStyle = '#ff8fb0';
  ctx.beginPath();
  ctx.moveTo(-R * 0.08, R * 0.2);
  ctx.lineTo(R * 0.08, R * 0.2);
  ctx.lineTo(0, R * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(235, 235, 245, 0.8)';
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (const dy of [-0.05, 0.1]) {
      ctx.beginPath();
      ctx.moveTo(side * R * 0.3, R * (0.3 + dy));
      ctx.lineTo(side * R * 0.95, R * (0.28 + dy * 2.2));
      ctx.stroke();
    }
  }
  ctx.restore();
  drawHpBar(c.x, c.y - c.radius - 17, 52, 11, c.hp, c.maxHp || 1);
}

// 보스: 큰 몸집 + 가시 돌기. 점프 중에는 몸이 떠오르고(그림자는 땅에 남음), 착지 지점은 drawEffect 의 'bossWarn' 이 바닥에 표시한다.
function drawBoss(c) {
  const jp = c.jump;
  const lift = jp && jp.total > 0 ? Math.sin(Math.PI * Math.max(0, Math.min(1, jp.t / jp.total))) * 110 : 0;
  const r = c.radius;
  const tm = Date.now() / 1000;
  const dog = c.bossId === 'bosin'; // 보신: 악마 강아지 (가시 돌기 대신 뿔)
  ctx.save(); // 땅 그림자
  ctx.translate(c.x, c.y);
  ctx.globalAlpha = 0.38 - Math.min(0.2, lift / 600);
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.6, r * (1 - lift / 420), r * 0.34 * (1 - lift / 420), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(c.x, c.y - lift);
  const pulse = 1 + 0.04 * Math.sin(tm * 4);
  const aura = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, r * 1.7);
  aura.addColorStop(0, 'rgba(229, 57, 53, 0.35)');
  aura.addColorStop(1, 'rgba(229, 57, 53, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.7 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a148c'; // 가시 돌기
  for (let i = 0; i < (dog ? 0 : 14); i += 1) {
    const a = (i / 14) * Math.PI * 2 + tm * 0.25;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.14) * r * 0.9, Math.sin(a - 0.14) * r * 0.9);
    ctx.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3);
    ctx.lineTo(Math.cos(a + 0.14) * r * 0.9, Math.sin(a + 0.14) * r * 0.9);
    ctx.closePath(); ctx.fill();
  }
  if (dog) { // 악마 뿔
    ctx.fillStyle = '#b71c1c';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * r * 0.3, -r * 0.8);
      ctx.lineTo(sx * r * 0.78, -r * 1.5);
      ctx.lineTo(sx * r * 0.85, -r * 0.55);
      ctx.closePath(); ctx.fill();
    }
  }
  const body = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
  body.addColorStop(0, dog ? '#ef5350' : '#9c27b0');
  body.addColorStop(1, dog ? '#7f0000' : '#311b92');
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = body; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#e53935'; ctx.stroke();
  ctx.font = `${r * 1.45}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(c.emoji || '👹', 0, 2);
  ctx.restore();

  drawHpBar(c.x, c.y - lift - r - 26, 120, 12, c.hp, c.maxHp || 1);
  ctx.save();
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.fillStyle = '#fff';
  ctx.strokeText(c.name || '보스', c.x, c.y - lift - r - 29);
  ctx.fillText(c.name || '보스', c.x, c.y - lift - r - 29);
  ctx.restore();
}

function drawChicken(c) {
  if (c.boss) { drawBoss(c); return; }
  if (c.visual === 'blackCat') { drawBlackCat(c); return; }
  const isAlly = c.ownerId === myId || (myTeam && c.team === myTeam);
  const peck = c.peckTimer > 0 ? 4 : 0; // 쪼는 순간 살짝 튀어나오는 연출
  ctx.save();
  ctx.translate(c.x, c.y + peck);
  ctx.beginPath();
  ctx.arc(0, 0, c.radius + 4, 0, Math.PI * 2);
  ctx.strokeStyle = isAlly ? '#2ecc71' : '#e74c3c';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, c.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#fff8e1';
  ctx.fill();
  ctx.font = `${c.radius * 1.7}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🐔', 0, 1);
  ctx.restore();

  drawHpBar(c.x, c.y - c.radius - 17, 52, 11, c.hp, c.maxHp || 1);
}

// 원효대사 불 스킨: 화염구가 터진 자리에 활활 타오르는 불. 범위/지속시간/피해/회복은 물웅덩이와 똑같고 모양만 다르다.
// 테두리 색은 다른 웅덩이처럼 내 팀(초록) / 적(빨강)으로 구분한다.
function drawFirePool(pool) {
  const isAlly = pool.ownerId === myId || (myTeam && pool.team === myTeam);
  const stroke = isAlly ? 'rgba(46, 204, 113, 1)' : 'rgba(231, 76, 60, 1)';
  const t = Date.now() / 100;
  const maxLife = pool.maxLife || 1.5;
  const age = Math.max(0, maxLife - pool.life); // 터진 뒤 지난 시간(초)
  const fade = Math.max(0.2, Math.min(1, pool.life / 0.5)); // 꺼지기 직전에 서서히 약해짐
  ctx.save();
  // 바닥에 번진 불빛
  ctx.globalAlpha = Math.min(0.6, 0.18 + fade * 0.4);
  const gradient = ctx.createRadialGradient(pool.x, pool.y, 1, pool.x, pool.y, pool.radius);
  gradient.addColorStop(0, 'rgba(255, 230, 120, 0.95)');
  gradient.addColorStop(0.45, 'rgba(255, 120, 30, 0.8)');
  gradient.addColorStop(1, 'rgba(170, 30, 10, 0.55)');
  ctx.beginPath();
  ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  // 팀 색 테두리
  ctx.globalAlpha = Math.min(1, 0.4 + fade * 0.5);
  ctx.lineWidth = 3;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  // 일렁이는 불꽃 혀: 웅덩이 안쪽 곳곳에서 위아래로 흔들리는 불꽃
  ctx.globalAlpha = Math.min(1, 0.35 + fade * 0.65);
  const flames = 9;
  for (let i = 0; i < flames; i += 1) {
    const a = (i / flames) * Math.PI * 2 + (i % 2 ? 0.4 : 0);
    const d = pool.radius * (i % 3 === 0 ? 0.18 : i % 3 === 1 ? 0.5 : 0.72);
    const fx = pool.x + Math.cos(a) * d;
    const fy = pool.y + Math.sin(a) * d;
    const h = pool.radius * (0.24 + 0.1 * Math.sin(t + i * 1.9)) * fade;
    const w = pool.radius * 0.1;
    ctx.fillStyle = i % 2 ? 'rgba(255, 150, 40, 0.95)' : 'rgba(255, 90, 25, 0.95)';
    ctx.beginPath();
    ctx.moveTo(fx - w, fy);
    ctx.quadraticCurveTo(fx - w * 0.6, fy - h * 0.6, fx + Math.sin(t + i) * w * 0.5, fy - h);
    ctx.quadraticCurveTo(fx + w * 0.6, fy - h * 0.6, fx + w, fy);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 235, 140, 0.95)'; // 불꽃 속 노란 심지
    ctx.beginPath();
    ctx.moveTo(fx - w * 0.45, fy);
    ctx.quadraticCurveTo(fx, fy - h * 0.7, fx + w * 0.45, fy);
    ctx.closePath();
    ctx.fill();
  }
  // 터진 직후: 바깥으로 퍼지는 섬광 고리
  if (age < 0.25) {
    const k = age / 0.25;
    ctx.globalAlpha = 1 - k;
    ctx.lineWidth = 5 * (1 - k) + 1;
    ctx.strokeStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(pool.x, pool.y, pool.radius * (0.4 + 0.7 * k), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

// 여똥이 기가차네 스킨: 얼음이 터진 자리에 퍼지는 냉기 구름 (피해/범위/지속시간은 똥가루 구름과 동일, 모양만 다름)
// 아군이 만든 구름은 초록, 적이 만든 구름은 빨강 테두리로 구분 (다른 장판과 같은 규칙)
function drawFrostPool(pool) {
  const isAlly = pool.ownerId === myId || (myTeam && pool.team === myTeam);
  const t = Date.now() / 500;
  const alpha = Math.max(0.2, Math.min(0.6, pool.life));
  ctx.save();
  ctx.globalAlpha = alpha;
  const g = ctx.createRadialGradient(pool.x, pool.y, 1, pool.x, pool.y, pool.radius);
  g.addColorStop(0, 'rgba(240, 252, 255, 0.95)');
  g.addColorStop(0.6, 'rgba(150, 215, 255, 0.8)');
  g.addColorStop(1, 'rgba(70, 160, 230, 0.6)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = Math.min(1, alpha + 0.4);
  ctx.lineWidth = 3;
  ctx.strokeStyle = isAlly ? 'rgba(46, 204, 113, 1)' : 'rgba(231, 76, 60, 1)';
  ctx.stroke();
  // 바닥에 번지는 눈꽃 결정 무늬
  ctx.globalAlpha = Math.min(1, alpha + 0.3);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const arm = pool.radius * 0.55;
  for (let i = 0; i < 3; i += 1) {
    const a = t * 0.3 + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(pool.x + Math.cos(a) * arm, pool.y + Math.sin(a) * arm);
    ctx.lineTo(pool.x - Math.cos(a) * arm, pool.y - Math.sin(a) * arm);
    ctx.stroke();
  }
  // 떠다니는 서리 알갱이
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 6; i += 1) {
    const a = t + i * 1.05;
    const rr = pool.radius * (0.35 + 0.4 * ((i * 0.37) % 1));
    ctx.beginPath();
    ctx.arc(pool.x + Math.cos(a) * rr, pool.y + Math.sin(a * 1.2) * rr, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWaterPool(pool) {
  if (pool.visual === 'firePool') { drawFirePool(pool); drawTeamPoolRing(pool, pool.life + 0.4); return; }
  if (pool.visual === 'eggWhite') { drawEggWhite(pool); return; }
  if (pool.visual === 'frostPool') { drawFrostPool(pool); drawTeamPoolRing(pool, pool.life + 0.4); return; }
  if (pool.visual === 'poisonPool') { drawPoisonPool(pool); drawTeamPoolRing(pool, pool.life + 0.4); return; }
  const isPoisonGas = !pool.heal || !!pool.gas; // heal이 0(또는 없음)이면 회복 효과가 없는 독가스 구름(똥가루)으로 간주. 하이퍼 차지로 회복이 붙은 똥가루(gas)도 똥가루로 그림
  // 내 팀(자신/아군)이 만든 원은 초록색, 적군이 만든 원은 빨간색으로 구분
  const isAlly = pool.ownerId === myId || (myTeam && pool.team === myTeam);
  const inner = isAlly ? '#82e0aa' : '#f1948a';
  const outer = isAlly ? '#1e8449' : '#b03a2e';
  const stroke = isAlly ? 'rgba(46, 204, 113, 1)' : 'rgba(231, 76, 60, 1)';
  ctx.save();
  const alpha = Math.max(0.15, Math.min(0.55, pool.life));
  ctx.globalAlpha = alpha;
  const gradient = ctx.createRadialGradient(pool.x, pool.y, 1, pool.x, pool.y, pool.radius);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(1, outer);
  ctx.beginPath();
  ctx.arc(pool.x, pool.y, pool.radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
  // 테두리는 채우기보다 더 진하게 그려서 팀 색이 한눈에 보이게 함
  ctx.globalAlpha = Math.min(1, alpha + 0.4);
  ctx.lineWidth = 3;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  ctx.globalAlpha = Math.min(1, alpha + 0.3);
  ctx.font = `${Math.min(28, pool.radius * 0.4)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(isPoisonGas ? '💩' : '💧', pool.x, pool.y);
  if (pool.gas && pool.heal) { // 회복 효과가 있는 똥가루: 작은 하트가 떠오름 (아군/자신이 회복됨을 표시)
    const tt = Date.now() / 1000;
    ctx.font = `${Math.min(20, pool.radius * 0.28)}px sans-serif`;
    for (let i = 0; i < 3; i++) {
      const k = (tt * 0.9 + i / 3) % 1;
      ctx.globalAlpha = Math.min(1, (1 - k) * 1.2) * Math.min(1, alpha + 0.3);
      ctx.fillText('💚', pool.x + (i - 1) * pool.radius * 0.45, pool.y + pool.radius * 0.1 - k * pool.radius * 0.6);
    }
  }
  ctx.restore();
}

function drawEffect(e) {
  if (e.type === 'tearBurst') { drawTearBurstEffect(e); return; }
  if (e.type === 'wallSlam') { drawWallSlamEffect(e); return; }
  if (e.type === 'stoneBurst') {
    // 돌이 갈라지는 순간: 먼지 고리 + 퍼지는 방향(부채꼴)으로 뻗는 금 + 파편
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.35)));
    const half = ((e.spread || 100) * Math.PI) / 360;
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.strokeStyle = `rgba(220,220,225,${0.8 * (1 - prog)})`;
    ctx.lineWidth = 4 * (1 - prog) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, 8 + 30 * prog, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(255,245,200,${0.9 * (1 - prog)})`;
    ctx.lineWidth = 3 * (1 - prog) + 1;
    for (let i = 0; i < 5; i++) {
      const a = e.angle - half + (half * 2 * i) / 4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
      ctx.lineTo(Math.cos(a) * (14 + 50 * prog), Math.sin(a) * (14 + 50 * prog));
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(150,152,160,${1 - prog})`;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      const d = 6 + 34 * prog;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * d, Math.sin(a) * d, 3 * (1 - prog) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (e.type === 'stoneRush') {
    // 바위 돌진 출발: 바닥에 끌린 자국 + 출발 지점의 먼지
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
    const dx = Math.cos(e.angle), dy = Math.sin(e.angle);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(60,60,66,${0.35 * (1 - prog)})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + dx * (e.dist || 600) * Math.min(1, prog * 3 + 0.2), e.y + dy * (e.dist || 600) * Math.min(1, prog * 3 + 0.2));
    ctx.stroke();
    ctx.fillStyle = `rgba(200,200,205,${0.5 * (1 - prog)})`;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(e.x - dx * (6 + i * 7) * (0.4 + prog), e.y - dy * (6 + i * 7) * (0.4 + prog) + (i - 2) * 8 * (0.5 + prog), 8 + 14 * prog, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (e.type === 'blackHole') {
    // 근수니의 블랙홀: 범위(e.radius) 안쪽으로 소용돌이가 빨려 들어가는 모양. 나타날 때 커지고, 사라지기 직전에 작아짐
    const maxLife = e.maxLife || 4;
    const age = maxLife - e.life;
    const appear = Math.min(1, age / 0.3);
    const fade = Math.min(1, e.life / 0.4);
    const k = appear * fade;
    const R = e.radius * (0.35 + 0.65 * appear) * (0.55 + 0.45 * fade);
    const now = Date.now() / 1000;
    ctx.save();
    ctx.translate(e.x, e.y);
    // 범위 바닥 (가장자리는 옅고 안쪽일수록 어두운 보랏빛)
    const bg = ctx.createRadialGradient(0, 0, R * 0.1, 0, 0, R);
    bg.addColorStop(0, `rgba(8, 0, 20, ${0.85 * k})`);
    bg.addColorStop(0.55, `rgba(60, 20, 120, ${0.42 * k})`);
    bg.addColorStop(1, `rgba(120, 60, 220, ${0.12 * k})`);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    // 범위 테두리 (점선이 천천히 돎)
    ctx.setLineDash([10, 9]);
    ctx.lineDashOffset = -now * 40;
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(190, 140, 255, ${0.85 * k})`;
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // 안쪽으로 감기는 소용돌이 팔
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 4; arm++) {
      const base = (arm * Math.PI) / 2 + now * 2.4;
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;                 // 0: 바깥, 1: 중심
        const rad = R * (0.96 - 0.86 * u);
        const ang = base + u * 3.6;
        const x = Math.cos(ang) * rad;
        const y = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(200, 150, 255, ${0.55 * k})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    // 빨려 들어가는 입자
    ctx.fillStyle = `rgba(240, 225, 255, ${0.9 * k})`;
    for (let i = 0; i < 14; i++) {
      const phase = (now * 0.9 + i / 14) % 1;     // 0: 바깥, 1: 중심
      const rad = R * (1 - phase) * 0.95;
      const ang = (i * 2.399) + phase * 4;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, 2.6 * (1 - phase * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    // 사건의 지평선: 검은 핵 + 보랏빛 테두리
    const coreR = Math.max(6, R * 0.16);
    ctx.shadowColor = `rgba(170, 100, 255, ${k})`;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#02000a';
    ctx.strokeStyle = `rgba(215, 170, 255, ${k})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (e.type === 'teleport') {
    // 근수니의 순간이동: 출발 지점에서 보랏빛 고리가 오그라들며 사라지고, 도착 지점에서 고리가 퍼지며 나타남. 둘 사이에 옅은 궤적
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.4)));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(190, 140, 255, ${0.45 * (1 - prog)})`;
    ctx.lineWidth = 6 * (1 - prog) + 1;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.toX, e.toY);
    ctx.stroke();
    ctx.lineWidth = 4;
    ctx.strokeStyle = `rgba(215, 175, 255, ${0.9 * (1 - prog)})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, 34 * (1 - prog) + 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.toX, e.toY, 8 + 38 * prog, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = `rgba(240, 225, 255, ${0.85 * (1 - prog)})`;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + prog * 2;
      const d = 10 + 40 * prog;
      ctx.beginPath();
      ctx.arc(e.toX + Math.cos(a) * d, e.toY + Math.sin(a) * d, 3 * (1 - prog) + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (e.type === 'blackHolePull') {
    // 블랙홀에 빨려 들어가는 적의 이동 궤적 (원래 자리 -> 중앙)
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.3)));
    ctx.save();
    ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(e.x, e.y, e.toX, e.toY);
    g.addColorStop(0, `rgba(190, 140, 255, ${0.7 * (1 - prog)})`);
    g.addColorStop(1, `rgba(255, 255, 255, ${0.9 * (1 - prog)})`);
    ctx.strokeStyle = g;
    ctx.lineWidth = 9 * (1 - prog) + 2;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.toX, e.toY);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.x, e.y, 14 + 22 * prog, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(200, 150, 255, ${0.8 * (1 - prog)})`;
    ctx.stroke();
    ctx.restore();
  } else if (e.type === 'bossWarn') {
    // 보스 점프 착지 지점 경고: 빨간 원이 점점 차오르다가 착지하면 광역 피해
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 1)));
    ctx.save();
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(229, 57, 53, ${0.1 + 0.2 * prog})`; ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = `rgba(255, 82, 82, ${0.55 + 0.4 * Math.abs(Math.sin(Date.now() / 120))})`;
    ctx.setLineDash([12, 8]); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * prog, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 82, 82, 0.28)'; ctx.fill();
    ctx.restore();
  } else if (e.type === 'bossSlam') {
    // 보스 착지 충격파
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
    ctx.save();
    ctx.globalAlpha = 1 - prog;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (0.5 + 0.55 * prog), 0, Math.PI * 2);
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255, 138, 101, 0.95)'; ctx.stroke();
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (0.35 + 0.5 * prog), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(229, 57, 53, 0.4)'; ctx.fill();
    ctx.restore();
  } else if (e.type === 'airLanding') {
    // 하늘에서 떨어져 땅에 닿은 충격파
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.4)));
    ctx.save();
    ctx.globalAlpha = 1 - prog;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * (0.4 + 0.9 * prog), 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(170, 210, 255, 0.95)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * 0.5 * (0.4 + 0.9 * prog), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(150, 190, 255, 0.35)';
    ctx.fill();
    ctx.restore();
  } else if (e.type === 'lightning' && e.visual === 'chickenDrop') {
    // 지기 문치킨 스킨 궁극기: 번개 대신 하늘에서 치킨이 떨어져 쾅! (피격 판정은 번개와 같은 원 범위)
    const maxLife = e.maxLife || 0.55;
    const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
    const fallT = Math.min(1, t / 0.35);               // 앞쪽 35% 동안 떨어짐
    const landT = Math.max(0, (t - 0.35) / 0.65);      // 이후 착지 충격파가 퍼지며 사라짐
    ctx.save();
    // 바닥 그림자: 떨어질수록 선명해짐
    ctx.globalAlpha = 0.18 + 0.22 * fallT;
    ctx.beginPath();
    ctx.ellipse(e.x, e.y + e.radius * 0.1, e.radius * (0.25 + 0.55 * fallT), e.radius * (0.15 + 0.3 * fallT), 0, 0, Math.PI * 2);
    ctx.fillStyle = '#000';
    ctx.fill();
    if (fallT < 1) {
      // 하늘에서 내려오는 치킨
      const yy = e.y - (1 - fallT * fallT) * e.radius * 3.2;
      ctx.globalAlpha = 1;
      ctx.translate(e.x, yy);
      ctx.rotate((1 - fallT) * 3.5);
      ctx.font = `${e.radius * 1.5}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍗', 0, 0);
    } else {
      // 착지: 기름 튀는 충격파 + 바닥에 놓인 치킨
      ctx.globalAlpha = 1 - landT;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius * (0.5 + 0.55 * landT), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 183, 40, 0.28)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(230, 126, 34, 0.95)';
      ctx.stroke();
      ctx.font = `${e.radius * 1.5}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🍗', e.x, e.y);
      ctx.font = `${e.radius * 0.5}px sans-serif`;
      ctx.fillText('✨', e.x - e.radius * 0.7 * (0.5 + landT), e.y - e.radius * 0.55);
      ctx.fillText('✨', e.x + e.radius * 0.7 * (0.5 + landT), e.y - e.radius * 0.45);
    }
    ctx.restore();
  } else if (e.type === 'lightning' && (e.visual === 'stormStrike' || e.visual === 'stormStrikeHyper')) {
    drawStormStrike(e);
  } else if (e.type === 'lightning') {
    const alpha = Math.max(0, Math.min(1, e.life / 0.4));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(241, 196, 15, 0.25)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(241, 196, 15, 0.9)';
    ctx.stroke();
    ctx.font = `${e.radius}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText('⚡', e.x, e.y);
    ctx.restore();
  } else if (e.type === 'explosion' && e.visual === 'trayExplosion') {
    drawTrayExplosion(e);
  } else if (e.type === 'leapLand' && e.visual === 'goldenBlast') {
    drawGoldenBlast(e);
  } else if (e.type === 'policeDash') {
    drawPoliceDash(e);
  } else if (e.type === 'devilDash') {
    drawDevilDash(e);
  } else if (e.type === 'stealthStrike') {
    drawStealthStrike(e);
  } else if (e.type === 'leapLand' && e.visual === 'devilBlast') {
    drawDevilBlast(e);
  } else if (e.type === 'leapLand' && e.visual === 'jiujitsuBlast') {
    drawJiujitsuBlast(e);
  } else if (e.type === 'leapLand' && e.visual === 'chefLand') {
    drawChefLand(e);
  } else if (e.type === 'explosion' && e.visual === 'rocketExplosion') {
    drawRocketExplosion(e);
  } else if (e.type === 'explosion' && e.visual === 'slipper') {
    drawSlipperExplosion(e);
  } else if (e.type === 'leapLand' && e.visual === 'shoot') {
    drawShootLand(e);
  } else if (e.type === 'carDash') {
    // 자동차 스킨 돌진: 바닥에 타이어 자국 두 줄 + 출발 지점의 먼지 구름과 불꽃 + 도착 지점의 번쩍임
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.8)));
    const dx = Math.cos(e.angle), dy = Math.sin(e.angle);
    const nx = -dy, ny = dx;
    const d = e.dist || 129;
    ctx.save();
    // 타이어 자국 (천천히 옅어짐)
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(20, 20, 24, ${0.55 * (1 - prog)})`;
    ctx.lineWidth = 6;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(e.x + nx * side * 12, e.y + ny * side * 12);
      ctx.lineTo(e.x + dx * d + nx * side * 12, e.y + dy * d + ny * side * 12);
      ctx.stroke();
    }
    // 출발 지점의 먼지 구름
    ctx.fillStyle = `rgba(200, 200, 200, ${0.4 * (1 - prog)})`;
    for (let i = 0; i < 5; i++) {
      const sx = e.x - dx * (4 + i * 6) * (0.4 + prog) + nx * (i - 2) * 9 * (0.5 + prog);
      const sy = e.y - dy * (4 + i * 6) * (0.4 + prog) + ny * (i - 2) * 9 * (0.5 + prog);
      ctx.beginPath();
      ctx.arc(sx, sy, 8 + 16 * prog, 0, Math.PI * 2);
      ctx.fill();
    }
    // 불꽃 (자국을 따라 튀어오름)
    ctx.fillStyle = `rgba(255, 190, 60, ${1 - prog})`;
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      const jx = e.x + dx * d * k + nx * Math.sin(i * 7.1) * (14 + 26 * prog);
      const jy = e.y + dy * d * k + ny * Math.sin(i * 7.1) * (14 + 26 * prog);
      ctx.beginPath();
      ctx.arc(jx, jy, 3 * (1 - prog) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    // 도착 지점의 번쩍이는 충격파
    if (prog < 0.6) {
      const q = prog / 0.6;
      ctx.strokeStyle = `rgba(255, 245, 190, ${1 - q})`;
      ctx.lineWidth = 4 * (1 - q) + 1;
      ctx.beginPath();
      ctx.arc(e.x + dx * d, e.y + dy * d, 14 + 30 * q, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  } else if (e.type === 'reflect') {
    // 나이의 반사 방어막에 투사체가 튕겨나가는 순간: 번쩍이는 불꽃 + 튕겨나가는 방향의 빛줄기
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.3)));
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.globalAlpha = 1 - prog;
    ctx.fillStyle = 'rgba(255, 255, 255, 1)';
    ctx.beginPath();
    ctx.arc(0, 0, 10 + 22 * prog, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(160, 230, 255, 1)';
    ctx.lineWidth = 5 * (1 - prog) + 1.5;
    for (let i = -2; i <= 2; i++) {
      const a = (e.angle || 0) + i * 0.45;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (12 + 14 * prog), Math.sin(a) * (12 + 14 * prog));
      ctx.lineTo(Math.cos(a) * (32 + 50 * prog), Math.sin(a) * (32 + 50 * prog));
      ctx.stroke();
    }
    ctx.restore();
  } else if (e.type === 'reflectOn') {
    // 반사 방어막이 켜지는 순간: 몸 주변에서 파동이 퍼짐
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.4)));
    ctx.save();
    ctx.globalAlpha = (1 - prog) * 0.9;
    ctx.lineWidth = 5 * (1 - prog) + 1.5;
    ctx.strokeStyle = 'rgba(210, 245, 255, 1)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, (PLAYER_RADIUS + 20) * (0.8 + 1.6 * prog), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (e.type === 'shieldPush') {
    // 엑헤 가젯 '수호의 파동': 보호막이 터지듯 바깥으로 퍼지는 파동 (밀치는 범위 = 반경). 피해는 없음
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
    ctx.save();
    ctx.globalAlpha = (1 - prog) * 0.9;
    ctx.lineWidth = 7 * (1 - prog) + 1.5;
    ctx.strokeStyle = 'rgba(150, 230, 255, 1)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * (0.25 + 0.75 * prog), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = (1 - prog) * 0.35;
    ctx.fillStyle = 'rgba(120, 200, 255, 1)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * (0.25 + 0.75 * prog), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (e.type === 'shockwave') {
    // 미지의 돌 가젯 '충격파': 땅이 갈라지듯 흙빛 고리가 퍼지고 먼지 조각이 튐 (밀치는 범위 = 반경). 피해는 없음
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
    const rr = e.radius * (0.2 + 0.8 * prog);
    ctx.save();
    ctx.globalAlpha = (1 - prog) * 0.3;
    ctx.fillStyle = 'rgba(176, 150, 112, 1)';
    ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = (1 - prog) * 0.95;
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(120, 98, 70, 1)';
    ctx.lineWidth = 9 * (1 - prog) + 2;
    ctx.beginPath(); ctx.arc(e.x, e.y, rr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(235, 220, 190, 1)';
    ctx.lineWidth = 3 * (1 - prog) + 1;
    ctx.beginPath(); ctx.arc(e.x, e.y, rr * 0.92, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(70, 58, 44, 1)'; // 사방으로 갈라지는 땅 금
    ctx.lineWidth = 3 * (1 - prog) + 1;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.3;
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(a) * rr * 0.35, e.y + Math.sin(a) * rr * 0.35);
      ctx.lineTo(e.x + Math.cos(a + 0.08) * rr * 0.75, e.y + Math.sin(a + 0.08) * rr * 0.75);
      ctx.lineTo(e.x + Math.cos(a) * rr * 0.98, e.y + Math.sin(a) * rr * 0.98);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(150, 150, 158, 1)'; // 튀어 오르는 돌 조각
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + 0.17;
      const d = rr * (0.8 + 0.25 * ((i * 7) % 5) / 5);
      ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - 14 * prog * (1 - prog) * 4, 3.2 * (1 - prog) + 0.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else if (e.type === 'drinkGet') {
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - prog;
    ctx.strokeStyle = 'rgba(110,255,220,1)'; ctx.lineWidth = 4 * (1 - prog) + 1;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (0.4 + 0.9 * prog), 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else if (e.type === 'boxBreak') {
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
    ctx.save(); ctx.globalAlpha = 1 - prog;
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * 2 * i) / 9 + i, r = e.radius * (0.2 + 0.9 * prog);
      ctx.fillStyle = i % 2 ? '#9a6a35' : '#6b4423';
      ctx.fillRect(e.x + Math.cos(a) * r - 3, e.y + Math.sin(a) * r * 0.9 - 2, 6, 4);
    }
    ctx.restore();
  } else if (e.type === 'bodySwap') {
    // 육체 교환: 분홍/노랑 고리가 퍼지며 반짝임
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.5)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - prog;
    for (const [col, k] of [['rgba(255,150,200,1)', 1], ['rgba(255,220,80,1)', 0.7]]) {
      ctx.strokeStyle = col; ctx.lineWidth = 5 * (1 - prog) + 1;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (0.3 + 0.9 * prog) * k, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  } else if (e.type === 'hyperActivate') {
    // 하이퍼 차지 발동 순간: 보랏빛 충격파가 퍼지고 불꽃 불씨가 사방으로 튐
    const prog = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.7)));
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 1 - prog;
    ctx.lineWidth = 6 * (1 - prog) + 1;
    ctx.strokeStyle = 'rgba(200, 130, 255, 1)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * (0.3 + 0.9 * prog), 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 235, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * (0.2 + 0.6 * prog), 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(220, 160, 255, 0.95)';
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2 + 0.2;
      const d = e.radius * (0.4 + 0.9 * prog);
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d - prog * 10, 4 * (1 - prog) + 1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (e.type === 'explosion' && e.visual === 'ramenSplash') {
    // 진순 스킨 궁극기 마지막: 끓는 냄비에서 뜨거운 물이 사방으로 확 퍼짐
    const prog = 1 - Math.max(0, Math.min(1, e.life / 0.4));
    ctx.save();
    ctx.globalAlpha = 1 - prog * 0.85;
    const rg = ctx.createRadialGradient(e.x, e.y, 1, e.x, e.y, e.radius);
    rg.addColorStop(0, 'rgba(255, 240, 210, 0.7)');
    rg.addColorStop(1, 'rgba(255, 110, 50, 0.4)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 130, 60, 0.95)';
    ctx.stroke();
    // 사방으로 튀는 물방울
    ctx.fillStyle = 'rgba(255, 190, 110, 0.95)';
    for (let i = 0; i < 14; i += 1) {
      const a = (i / 14) * Math.PI * 2 + 0.3;
      const d = e.radius * (0.3 + 0.7 * prog);
      ctx.beginPath();
      ctx.arc(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, 5 * (1 - prog) + 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = `${Math.min(40, e.radius * 0.5)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('♨️', e.x, e.y);
    ctx.restore();
  } else if (e.type === 'explosion' && e.visual === 'poopBomb') {
    drawPoopBombExplosion(e);
  } else if (e.type === 'poopLaunch') {
    drawPoopLaunch(e);
  } else if (e.type === 'shieldBreak') {
    // 보호막이 깨지는 연출: 퍼져 나가는 고리 + 파편 선
    const t = 1 - Math.max(0, Math.min(1, e.life / (e.maxLife || 0.4)));
    ctx.save();
    ctx.globalAlpha = 1 - t;
    ctx.strokeStyle = 'rgba(150, 225, 255, 0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(e.x, e.y, PLAYER_RADIUS + 6 + t * 30, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + t;
      ctx.beginPath();
      ctx.moveTo(e.x + Math.cos(a) * (PLAYER_RADIUS + 4 + t * 14), e.y + Math.sin(a) * (PLAYER_RADIUS + 4 + t * 14));
      ctx.lineTo(e.x + Math.cos(a) * (PLAYER_RADIUS + 10 + t * 30), e.y + Math.sin(a) * (PLAYER_RADIUS + 10 + t * 30));
      ctx.stroke();
    }
    ctx.restore();
  } else if (e.type === 'explosion') {
    // 보배 폭발 - 크고 화려하게 터지는 폭발 이펙트
    const alpha = Math.max(0, Math.min(1, e.life / 0.4));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 77, 109, 0.35)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.95)';
    ctx.stroke();
    ctx.font = `${Math.min(40, e.radius * 0.5)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💥', e.x, e.y);
    ctx.restore();
  } else if (e.type === 'leapLand' && e.visual === 'shadowLand') {
    drawShadowLand(e);
  } else if (e.type === 'leapLand') {
    // 모카의 도약 강습 착지 - 충격파
    const alpha = Math.max(0, Math.min(1, e.life / 0.4));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(108, 92, 231, 0.3)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(162, 155, 254, 0.95)';
    ctx.stroke();
    ctx.font = `${Math.min(36, e.radius * 0.45)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💥', e.x, e.y);
    ctx.restore();
  } else if (e.type === 'melee' && e.visual === 'cabbageRing') {
    drawCabbageRingEffect(e);
  } else if (e.type === 'rope') {
    drawRopeEffect(e);
  } else if (e.type === 'healAura') {
    drawHealAuraEffect(e);
  } else if (e.type === 'healPlus') {
    drawHealPlusEffect(e);
  } else if (e.type === 'melee' && e.visual === 'shadowStab') {
    drawShadowStabEffect(e);
  } else if (e.type === 'melee' && e.visual === 'stab') {
    drawStabEffect(e);
  } else if (e.type === 'melee' && e.visual === 'magmaQuake') {
    drawMagmaQuakeEffect(e);
  } else if (e.type === 'melee' && e.visual === 'quake') {
    drawQuakeEffect(e);
  } else if (e.type === 'melee' && e.visual === 'plunger') {
    drawPlungerEffect(e);
  } else if (e.type === 'melee' && e.visual === 'junganArms') {
    drawJunganArmsEffect(e);
  } else if (e.type === 'melee' && e.visual === 'jinjeongFan') {
    drawJinjeongFanEffect(e);
  } else if (e.type === 'melee' && e.visual === 'heroSword') {
    drawHeroSwordEffect(e);
  } else if (e.type === 'melee' && e.visual === 'haemulPajeon') {
    drawHaemulPajeonEffect(e);
  } else if (e.type === 'melee') {
    // 변기통의 뚫어뻥 휘두르기 - 바라보는 방향을 중심으로 한 부채꼴 스윙
    const alpha = Math.max(0, Math.min(1, e.life / 0.4));
    const halfAngle = ((e.arcDegrees || 90) * Math.PI) / 180 / 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.arc(e.x, e.y, e.radius, e.angle - halfAngle, e.angle + halfAngle);
    ctx.closePath();
    ctx.fillStyle = 'rgba(149, 165, 166, 0.35)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(236, 240, 241, 0.9)';
    ctx.stroke();
    ctx.font = `${Math.min(28, e.radius * 0.3)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🪠', e.x + Math.cos(e.angle) * e.radius * 0.6, e.y + Math.sin(e.angle) * e.radius * 0.6);
    ctx.restore();
  }
}

// 변기통 용사 스킨의 검 휘두르기: 검을 뒤로 젖혔다가 부채꼴을 가로질러 크게 베고, 끝에서 X자 검광과 불꽃이 번쩍인다.
// 판정은 서버가 즉시 하고(뚫어뻥과 똑같은 범위/피해/넉백), 이건 연출만 담당한다.
// 해물파전 한 장 (바삭하게 구운 황금빛 부침개 + 파 + 새우 + 오징어 링 + 홍고추/청양고추)
function drawPajeonDisc(g, r, rot) {
  g.save();
  g.rotate(rot);
  const bg = g.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
  bg.addColorStop(0, '#f8d985'); bg.addColorStop(0.7, '#e3a545'); bg.addColorStop(1, '#b8731f');
  g.fillStyle = bg;
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill();
  g.lineWidth = Math.max(1.5, r * 0.07); g.strokeStyle = '#8a5413'; g.stroke(); // 바삭하게 구워진 테두리
  g.save();
  g.beginPath(); g.arc(0, 0, r * 0.94, 0, Math.PI * 2); g.clip();
  g.lineCap = 'round';
  g.strokeStyle = '#4caf50'; g.lineWidth = Math.max(1.4, r * 0.1); // 파
  for (const [x0, y0, x1, y1] of [[-0.62, -0.1, -0.2, -0.5], [0.1, -0.68, 0.52, -0.3], [-0.55, 0.36, -0.15, 0.62], [0.3, 0.52, 0.66, 0.15], [-0.15, -0.2, 0.25, 0.05], [-0.72, 0.0, -0.46, 0.16]]) {
    g.beginPath(); g.moveTo(x0 * r, y0 * r); g.lineTo(x1 * r, y1 * r); g.stroke();
  }
  g.strokeStyle = '#ff8a65'; g.lineWidth = Math.max(2, r * 0.15); // 새우
  for (const [x, y, a] of [[0.25, -0.18, 0.6], [-0.3, 0.3, 2.4], [0.36, 0.46, 4.2]]) {
    g.save(); g.translate(x * r, y * r); g.rotate(a);
    g.beginPath(); g.arc(0, 0, r * 0.19, 0.2, Math.PI * 1.1); g.stroke();
    g.restore();
  }
  g.strokeStyle = '#fff4e0'; g.lineWidth = Math.max(1.2, r * 0.07); // 오징어 링
  for (const [x, y] of [[-0.1, 0.05], [0.5, -0.02], [-0.42, -0.38]]) { g.beginPath(); g.arc(x * r, y * r, r * 0.11, 0, Math.PI * 2); g.stroke(); }
  for (const [x, y, c] of [[0.0, -0.4, '#e53935'], [-0.2, 0.62, '#7cb342'], [0.58, 0.3, '#e53935'], [-0.62, -0.32, '#7cb342']]) { // 홍고추 / 청양고추 조각
    g.fillStyle = c; g.beginPath(); g.arc(x * r, y * r, r * 0.065, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  g.restore();
}

// 진정 스킨 [해물파전]: 기본공격 때 해물파전이 앞으로 빙글빙글 날아가 철퍼덕 떨어지고, 파·새우·오징어 건더기가 부채꼴 안으로 흩어진다 (범위는 따끈한 부침개 색 부채꼴로 표시)
function drawHaemulPajeonEffect(e) {
  const maxLife = e.maxLife || 0.4;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const half = ((e.arcDegrees || 75) * Math.PI) / 180 / 2;
  const R = e.radius;
  const FLY = 0.45; // 이 진행도까지는 날아가고, 이후에는 착지해서 건더기가 흩어짐
  const fade = t < 0.6 ? 1 : Math.max(0, 1 - (t - 0.6) / 0.4);

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha = fade;

  // 범위 표시 부채꼴
  const reach = R * (0.55 + 0.45 * Math.min(1, t * 2.2));
  const grad = ctx.createRadialGradient(0, 0, reach * 0.15, 0, 0, reach);
  grad.addColorStop(0, 'rgba(255, 230, 160, 0.10)');
  grad.addColorStop(1, 'rgba(233, 164, 68, 0.45)');
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, reach, -half, half);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(176, 108, 30, 0.9)';
  ctx.stroke();

  // 날아가는(그리고 착지한) 해물파전
  const k = Math.min(1, t / FLY);
  const dist = R * (0.3 + 0.55 * (1 - (1 - k) * (1 - k)));
  const pr = R * 0.2;
  const land = k < 1 ? 0 : Math.sin(Math.min(1, (t - FLY) / 0.2) * Math.PI); // 착지하는 순간 살짝 통통 튐
  ctx.save();
  ctx.translate(dist, 0);
  ctx.scale(1 + 0.12 * land, 1 + 0.12 * land);
  ctx.shadowColor = 'rgba(255, 190, 80, 0.9)';
  ctx.shadowBlur = 12;
  drawPajeonDisc(ctx, pr, Math.min(t, FLY) * 18);
  ctx.restore();

  // 착지 후: 파/새우/오징어/고추 건더기가 부채꼴 안으로 튀어 흩어짐
  if (t >= FLY) {
    const s = (t - FLY) / (1 - FLY);
    const colors = ['#4caf50', '#ff8a65', '#fff4e0', '#e53935'];
    ctx.globalAlpha = fade * (1 - s * 0.5);
    for (let i = 0; i < 14; i++) {
      const a = -half * 1.5 + ((i + 0.5) / 14) * half * 3;
      const travel = pr * (0.5 + s * (1.4 + (i % 3) * 0.45));
      const bx = dist + Math.cos(a) * travel, by = Math.sin(a) * travel;
      const sz = pr * (0.16 + (i % 2) * 0.06);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(i * 1.7 + s * 4);
      ctx.fillStyle = colors[i % 4];
      if (i % 4 === 2) { ctx.strokeStyle = colors[2]; ctx.lineWidth = Math.max(1.2, sz * 0.5); ctx.beginPath(); ctx.arc(0, 0, sz, 0, Math.PI * 2); ctx.stroke(); }
      else ctx.fillRect(-sz, -sz * 0.4, sz * 2, sz * 0.8);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawHeroSwordEffect(e) {
  const maxLife = e.maxLife || 0.4;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const half = ((e.arcDegrees || 120) * Math.PI) / 180 / 2;
  const R = e.radius;
  const WIND = 0.18, SWING = 0.5;
  const easeIn = (x) => x * x * (3 - 2 * x);
  let a;
  if (t < WIND) {
    a = -half - 0.5 * easeIn(t / WIND);
  } else if (t < SWING) {
    const k = (t - WIND) / (SWING - WIND);
    a = -half - 0.5 + (2 * half + 0.5 + 0.12) * (k * k);
  } else {
    a = half + 0.12 - 0.12 * Math.min(1, (t - SWING) / 0.12);
  }
  const fade = t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35);

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha = fade;

  // 검기: 지나온 자리에 푸른 빛이 번지는 초승달 궤적 (바깥으로 갈수록 밝음)
  if (t >= WIND) {
    const sweepEnd = Math.min(a, half);
    const trailStart = Math.max(-half, sweepEnd - 1.5);
    if (sweepEnd > trailStart) {
      const g = ctx.createRadialGradient(0, 0, R * 0.25, 0, 0, R);
      g.addColorStop(0, 'rgba(120, 190, 255, 0)');
      g.addColorStop(1, 'rgba(150, 215, 255, 0.55)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, trailStart, sweepEnd);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.save();
      ctx.shadowColor = 'rgba(140, 210, 255, 0.95)';
      ctx.shadowBlur = 14;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.97, trailStart, sweepEnd);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(140, 210, 255, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.8, trailStart + 0.25, sweepEnd);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 검 본체 (a 방향을 향함, 칼끝이 사거리 끝에 닿음)
  ctx.save();
  ctx.rotate(a);
  if (t >= WIND && t < SWING + 0.1) { ctx.shadowColor = 'rgba(160, 220, 255, 0.95)'; ctx.shadowBlur = 12; }
  drawHeroSwordShape(PLAYER_RADIUS * 0.45, R);
  ctx.restore();

  // 베는 순간: 부채꼴 끝에서 X자 검광 + 노란 불꽃 + 퍼지는 고리
  if (t >= SWING) {
    const k = Math.min(1, (t - SWING) / 0.35);
    const ix = Math.cos(half) * R, iy = Math.sin(half) * R;
    ctx.save();
    ctx.translate(ix, iy);
    ctx.globalAlpha = fade * (1 - k);
    ctx.lineCap = 'round';
    ctx.shadowColor = 'rgba(160, 220, 255, 0.95)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.lineWidth = 5 * (1 - k) + 1.5;
    const L = 12 + k * 22;
    ctx.beginPath(); ctx.moveTo(-L, -L); ctx.lineTo(L, L); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-L, L); ctx.lineTo(L, -L); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 220, 90, 0.95)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 8; i += 1) {
      const da = (i / 8) * Math.PI * 2 + (e.id || 1) * 0.7;
      const r0 = 10 + k * R * 0.2, r1 = r0 + 9 + 8 * (1 - k);
      ctx.beginPath();
      ctx.moveTo(Math.cos(da) * r0, Math.sin(da) * r0);
      ctx.lineTo(Math.cos(da) * r1, Math.sin(da) * r1);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(180, 225, 255, 0.9)';
    ctx.lineWidth = 3 * (1 - k) + 1;
    ctx.beginPath();
    ctx.arc(0, 0, 8 + k * R * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

// 변기통의 뚫어뻥 휘두르기: 진짜 뚫어뻥(나무 손잡이 + 빨간 고무컵)을 뒤로 젖혔다가 부채꼴을 가로질러 휘두르고,
// 끝에서 고무컵이 "퍽!" 하고 눌리며 충격 파동이 퍼진다. 판정은 서버가 즉시 하고, 이건 연출만 담당한다.
function drawPlungerEffect(e) {
  const maxLife = e.maxLife || 0.4;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife)); // 0 -> 1 진행도
  const half = ((e.arcDegrees || 120) * Math.PI) / 180 / 2;
  const R = e.radius;
  const WIND = 0.18, SWING = 0.5; // 0~0.18 젖히기, 0.18~0.5 휘두르기, 이후 충돌/여운
  const easeIn = (x) => x * x * (3 - 2 * x);

  // 현재 뚫어뻥 각도
  let a, squash = 0;
  if (t < WIND) {
    const k = t / WIND;
    a = -half - 0.5 * easeIn(k);                 // 뒤로 살짝 더 젖힘
  } else if (t < SWING) {
    const k = (t - WIND) / (SWING - WIND);
    a = -half - 0.5 + (2 * half + 0.5 + 0.12) * (k * k); // 점점 빨라지는 휘두르기
  } else {
    a = half + 0.12 - 0.12 * Math.min(1, (t - SWING) / 0.12);
    squash = Math.max(0, 1 - (t - SWING) / 0.3);  // 충돌 직후 고무컵이 눌렸다 펴짐
  }
  const fade = t < 0.65 ? 1 : Math.max(0, 1 - (t - 0.65) / 0.35);

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha = fade;

  // 휘두른 궤적(잔상): 지나온 부채꼴을 연하게 칠하고 바깥 호를 그린다
  if (t >= WIND) {
    const sweepEnd = Math.min(a, half);
    const trailStart = Math.max(-half, sweepEnd - 1.3);
    if (sweepEnd > trailStart) {
      const g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
      g.addColorStop(0, 'rgba(255, 255, 255, 0)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, trailStart, sweepEnd);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.96, trailStart, sweepEnd);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
  }

  // 뚫어뻥 본체 (a 방향을 향해 놓음)
  ctx.save();
  ctx.rotate(a);
  const hStart = PLAYER_RADIUS * 0.5;
  const cupLen = R * 0.3 * (1 - 0.35 * squash);   // 눌리면 짧아지고
  const cupW = R * 0.17 * (1 + 0.5 * squash);     // 넓어진다
  const hEnd = R - cupLen + 2;

  // 나무 손잡이
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#6d4c2a';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(hStart, 0); ctx.lineTo(hEnd, 0); ctx.stroke();
  ctx.strokeStyle = '#a97c50';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(hStart, -1.5); ctx.lineTo(hEnd, -1.5); ctx.stroke();

  // 빨간 고무컵 (바깥쪽이 넓게 벌어진 종 모양)
  ctx.beginPath();
  ctx.moveTo(hEnd, -cupW * 0.28);
  ctx.quadraticCurveTo(hEnd + cupLen * 0.35, -cupW * 0.5, R, -cupW);
  ctx.lineTo(R, cupW);
  ctx.quadraticCurveTo(hEnd + cupLen * 0.35, cupW * 0.5, hEnd, cupW * 0.28);
  ctx.closePath();
  ctx.fillStyle = '#d63031';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7f1d1d';
  ctx.stroke();
  // 컵 가장자리 테두리와 하이라이트
  ctx.beginPath(); ctx.moveTo(R, -cupW); ctx.lineTo(R, cupW);
  ctx.strokeStyle = '#ff7675';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hEnd + cupLen * 0.2, -cupW * 0.3);
  ctx.quadraticCurveTo(hEnd + cupLen * 0.55, -cupW * 0.55, R - 6, -cupW * 0.7);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  // 충돌 연출: 부채꼴 끝에서 파동 + 튀는 물방울 + "퍽!"
  if (t >= SWING) {
    const k = Math.min(1, (t - SWING) / 0.35);
    const ix = Math.cos(half) * R, iy = Math.sin(half) * R;
    ctx.save();
    ctx.globalAlpha = fade * (1 - k);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 4 * (1 - k) + 1;
    ctx.beginPath();
    ctx.arc(ix, iy, 8 + k * R * 0.35, 0, Math.PI * 2);
    ctx.stroke();
    // 사방으로 튀는 선(물방울)
    ctx.strokeStyle = 'rgba(120, 200, 255, 0.95)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      const da = (i / 7) * Math.PI * 2 + (e.id || 1);
      const r0 = 10 + k * R * 0.22, r1 = r0 + 10 + 8 * (1 - k);
      ctx.beginPath();
      ctx.moveTo(ix + Math.cos(da) * r0, iy + Math.sin(da) * r0);
      ctx.lineTo(ix + Math.cos(da) * r1, iy + Math.sin(da) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();

  // 효과음 글자는 회전하지 않은 상태로 (읽기 쉽도록) 충돌 위치 위에 띄운다
  if (t >= SWING && t < 0.85) {
    const k = (t - SWING) / 0.35;
    const ia = e.angle + half;
    const tx = e.x + Math.cos(ia) * R, ty = e.y + Math.sin(ia) * R - 14 - k * 16;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k) * 0.95;
    ctx.font = `900 ${18 + 8 * (1 - k)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#3b0a0a';
    ctx.fillStyle = '#ffeaa7';
    ctx.strokeText('퍽!', tx, ty);
    ctx.fillText('퍽!', tx, ty);
    ctx.restore();
  }
}

// 업할의 망치 지진: 망치를 내려친 자리에서 부채꼴로 지진이 빠르게 퍼져나가며 땅이 갈라진다.
// 기본공격과 궁극기가 같은 이펙트를 쓰되, 범위(radius)가 큰 궁극기는 균열이 더 많고 굵게 그려진다.
function drawMagmaQuakeEffect(e) {
  // 업할 마그마: 땅이 갈라지며 용암이 솟구치는 화산 지진. 부채꼴 안에 달궈진 땅 + 빛나는 용암 균열 + 균열 끝마다 솟는 불기둥 + 튀는 바위 파편 + 내려치는 용암 망치
  const maxLife = e.maxLife || 0.5;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const reach = 1 - Math.pow(1 - Math.min(1, t / 0.35), 3);
  const front = e.radius * reach;
  const fade = t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5);
  const half = ((e.arcDegrees || 40) * Math.PI) / 180 / 2;
  const big = e.radius > 350;
  const seed = e.id || 1;

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha = fade;

  // 달궈진 땅 (안쪽은 어둡고 바깥쪽 가장자리는 용암빛)
  const ground = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, front));
  ground.addColorStop(0, 'rgba(40, 14, 8, 0.55)');
  ground.addColorStop(0.65, 'rgba(150, 40, 10, 0.4)');
  ground.addColorStop(1, 'rgba(255, 120, 30, 0.5)');
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, front, -half, half);
  ctx.closePath();
  ctx.fillStyle = ground;
  ctx.fill();

  // 용암 균열: 어두운 틈 위에 주황 + 노란 심지 두 겹
  const cracks = big ? 9 : 5;
  const tips = [];
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let pass = 0; pass < 3; pass++) {
    ctx.strokeStyle = pass === 0 ? 'rgba(25, 8, 4, 0.9)' : pass === 1 ? 'rgba(255, 110, 20, 0.95)' : 'rgba(255, 235, 150, 0.95)';
    ctx.lineWidth = (big ? 6 : 4.5) - pass * (big ? 2.2 : 1.7);
    if (pass === 1) { ctx.shadowColor = 'rgba(255, 110, 20, 1)'; ctx.shadowBlur = 10; }
    if (pass === 2) ctx.shadowBlur = 0;
    for (let i = 0; i < cracks; i++) {
      const baseA = -half + (2 * half) * ((i + 0.5) / cracks);
      const len = front * (0.7 + 0.3 * Math.abs(Math.sin(seed * 3.1 + i * 1.7)));
      ctx.beginPath();
      ctx.moveTo(Math.cos(baseA) * PLAYER_RADIUS, Math.sin(baseA) * PLAYER_RADIUS);
      const segs = 6;
      let lx = 0, ly = 0;
      for (let k = 1; k <= segs; k++) {
        const d = PLAYER_RADIUS + (len - PLAYER_RADIUS) * (k / segs);
        const wob = Math.sin(seed * 7.7 + i * 5.3 + k * 2.9) * (big ? 0.08 : 0.12);
        lx = Math.cos(baseA + wob) * d;
        ly = Math.sin(baseA + wob) * d;
        ctx.lineTo(lx, ly);
      }
      ctx.stroke();
      if (pass === 0) tips.push([lx, ly, i]);
    }
  }
  ctx.shadowBlur = 0;

  // 균열 끝에서 솟구치는 불기둥 (지진이 퍼진 뒤 솟아올랐다가 사그라듦)
  const rise = Math.max(0, Math.min(1, (t - 0.12) / 0.3)) * (1 - Math.max(0, (t - 0.55) / 0.45));
  if (rise > 0.02) {
    for (const [tx, ty, i] of tips) {
      const h = (big ? 60 : 38) * rise * (0.7 + 0.3 * Math.abs(Math.sin(seed + i * 2.3)));
      const w = (big ? 15 : 11) * (0.6 + 0.4 * rise);
      const sway = Math.sin(Date.now() / 60 + i * 1.7) * 3;
      // 불기둥은 화면 위쪽(−y 월드)으로 솟아오르므로 지진 방향 회전을 되돌려서 그림
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(-e.angle);
      const fg = ctx.createLinearGradient(0, 0, 0, -h);
      fg.addColorStop(0, 'rgba(255, 245, 190, 0.95)');
      fg.addColorStop(0.4, 'rgba(255, 140, 30, 0.9)');
      fg.addColorStop(1, 'rgba(200, 30, 0, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-w, 0);
      ctx.quadraticCurveTo(-w * 0.8 + sway, -h * 0.55, sway, -h);
      ctx.quadraticCurveTo(w * 0.8 + sway, -h * 0.55, w, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 바깥으로 퍼지는 충격 파동 선 (용암빛)
  ctx.beginPath();
  ctx.arc(0, 0, front, -half, half);
  ctx.strokeStyle = 'rgba(255, 190, 90, 0.95)';
  ctx.lineWidth = big ? 6 : 4;
  ctx.shadowColor = 'rgba(255, 110, 20, 1)';
  ctx.shadowBlur = 10;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // 튀어오르는 바위 파편
  ctx.fillStyle = '#1d1210';
  ctx.strokeStyle = 'rgba(255, 120, 30, 0.8)';
  ctx.lineWidth = 1;
  const debris = big ? 14 : 8;
  for (let i = 0; i < debris; i++) {
    const a = -half + (2 * half) * (((i * 0.618) % 1));
    const d = front * (0.35 + 0.65 * ((i * 0.37 + 0.13) % 1)) * Math.min(1, t * 2.2);
    const up = Math.sin(Math.min(1, t * 1.6) * Math.PI) * (14 + (i % 3) * 8);
    const px = Math.cos(a) * d;
    const py = Math.sin(a) * d;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-e.angle);
    ctx.translate(0, -up);
    ctx.rotate(i * 1.3 + t * 5);
    ctx.beginPath();
    ctx.moveTo(-3.2, -2);
    ctx.lineTo(3.4, -1.4);
    ctx.lineTo(1.8, 3);
    ctx.lineTo(-2.6, 2.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 내려치는 용암 망치 (앞부분에서만 잠깐 보임)
  if (t < 0.4) {
    const q = 1 - t / 0.4;
    ctx.globalAlpha = fade * q;
    const hx = PLAYER_RADIUS + (big ? 30 : 20);
    const hs = big ? 1.5 : 1;
    ctx.shadowColor = 'rgba(255, 120, 20, 1)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#4a2f1e';
    ctx.fillRect(PLAYER_RADIUS * 0.4, -3 * hs, hx - PLAYER_RADIUS * 0.4, 6 * hs);
    const hg = ctx.createLinearGradient(hx, 0, hx + 26 * hs, 0);
    hg.addColorStop(0, '#e8541a');
    hg.addColorStop(1, '#ffd36a');
    ctx.fillStyle = hg;
    ctx.fillRect(hx, -15 * hs, 26 * hs, 30 * hs);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#2a0e06';
    ctx.lineWidth = 2;
    ctx.strokeRect(hx, -15 * hs, 26 * hs, 30 * hs);
  }
  ctx.restore();
}

function drawQuakeEffect(e) {
  const maxLife = e.maxLife || 0.5;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife)); // 0 -> 1 진행도
  const reach = 1 - Math.pow(1 - Math.min(1, t / 0.35), 3);  // 앞 35% 동안 빠르게 끝까지 퍼짐 (ease-out)
  const front = e.radius * reach;                             // 지진 파동의 현재 반경
  const fade = t < 0.5 ? 1 : Math.max(0, 1 - (t - 0.5) / 0.5);
  const half = ((e.arcDegrees || 40) * Math.PI) / 180 / 2;
  const big = e.radius > 350;                                 // 궁극기급 범위

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha = fade;

  // 갈라진 땅 범위
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, front, -half, half);
  ctx.closePath();
  ctx.fillStyle = big ? 'rgba(160, 82, 45, 0.40)' : 'rgba(184, 134, 76, 0.32)';
  ctx.fill();

  // 균열: 부채꼴 안쪽으로 뻗는 지그재그 선 (이펙트마다 모양이 조금씩 달라지도록 id로 흔들림을 줌)
  const cracks = big ? 8 : 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(55, 32, 18, 0.85)';
  ctx.lineWidth = big ? 3.5 : 2.5;
  for (let i = 0; i < cracks; i++) {
    const baseA = -half + (2 * half) * ((i + 0.5) / cracks);
    const len = front * (0.7 + 0.3 * Math.abs(Math.sin((e.id || 1) * 3.1 + i * 1.7)));
    ctx.beginPath();
    ctx.moveTo(Math.cos(baseA) * PLAYER_RADIUS, Math.sin(baseA) * PLAYER_RADIUS);
    const segs = 5;
    for (let k = 1; k <= segs; k++) {
      const d = PLAYER_RADIUS + (len - PLAYER_RADIUS) * (k / segs);
      const wob = Math.sin((e.id || 1) * 7.7 + i * 5.3 + k * 2.9) * (big ? 0.07 : 0.1);
      ctx.lineTo(Math.cos(baseA + wob) * d, Math.sin(baseA + wob) * d);
    }
    ctx.stroke();
  }

  // 바깥으로 퍼지는 충격 파동 선
  ctx.beginPath();
  ctx.arc(0, 0, front, -half, half);
  ctx.strokeStyle = 'rgba(255, 232, 190, 0.95)';
  ctx.lineWidth = big ? 5 : 3.5;
  ctx.stroke();

  // 내려치는 망치 (앞부분에서만 잠깐 보임)
  if (t < 0.4) {
    ctx.globalAlpha = fade * (1 - t / 0.4);
    ctx.font = `${big ? 44 : 30}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🔨', PLAYER_RADIUS + (big ? 26 : 18), 0);
  }
  ctx.restore();
}

// 모카의 양손 찌르기: 손(단검)이 앞으로 쭉 뻗었다가 빠르게 회수되는 동작 + 궤적 + 끝에서 튀는 타격 불꽃.
// 왼손/오른손(e.side)이 번갈아 나가고, 이펙트 수명(maxLife)보다 찌르기 간격이 짧아서 앞 동작이 끝나기 전에 다음 손이 겹쳐 나간다.
function drawShadowStabEffect(e) {
  // 모카 섀도우: 진홍빛 쌍검 찌르기. 뻗는 동안 보랏빛 잔상 두 겹 + 진홍 궤적 + 가장 멀리 뻗은 순간 초승달 검기가 앞으로 번쩍임
  const maxLife = e.maxLife || 0.2;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const reach = t < 0.4 ? 1 - Math.pow(1 - t / 0.4, 3) : 1 - Math.pow((t - 0.4) / 0.6, 2);
  const startD = PLAYER_RADIUS * 0.6;
  const tipD = startD + reach * (e.radius - startD);
  const lateral = (e.side || 1) * 10;
  const fade = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha = fade;
  ctx.lineCap = 'round';

  // 보랏빛 잔상 두 겹 (칼 뒤에 남는 그림자)
  for (let i = 2; i >= 1; i--) {
    const d = Math.max(startD, tipD - i * 12);
    ctx.globalAlpha = fade * (0.28 / i);
    ctx.strokeStyle = 'rgba(130, 80, 220, 1)';
    ctx.lineWidth = 7 - i * 1.5;
    ctx.beginPath();
    ctx.moveTo(startD, lateral);
    ctx.lineTo(d, lateral);
    ctx.stroke();
  }
  ctx.globalAlpha = fade;

  // 진홍 궤적
  if (tipD - startD > 4) {
    const grad = ctx.createLinearGradient(startD, 0, tipD, 0);
    grad.addColorStop(0, 'rgba(224, 22, 60, 0)');
    grad.addColorStop(1, 'rgba(255, 120, 150, 0.95)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startD, lateral);
    ctx.lineTo(tipD, lateral);
    ctx.stroke();
  }

  // 단검: 검은 손잡이 + 붉은 날밑 + 은빛 칼날(붉게 빛남)
  const bladeLen = 26;
  ctx.shadowColor = 'rgba(255, 40, 80, 0.95)';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#1c1426';
  ctx.fillRect(tipD - bladeLen - 11, lateral - 2.5, 11, 5);
  ctx.fillStyle = '#e0163c';
  ctx.fillRect(tipD - bladeLen - 2, lateral - 5.5, 3.5, 11);
  ctx.beginPath();
  ctx.moveTo(tipD - bladeLen, lateral - 4.5);
  ctx.lineTo(tipD, lateral);
  ctx.lineTo(tipD - bladeLen, lateral + 4.5);
  ctx.closePath();
  ctx.fillStyle = '#f4f1fb';
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#ff4d6d';
  ctx.stroke();
  ctx.shadowBlur = 0;

  // 가장 멀리 뻗은 순간: 앞으로 퍼지는 초승달 검기 + 붉은 불꽃
  const peak = 1 - Math.abs(t - 0.4) / 0.25;
  if (peak > 0) {
    ctx.strokeStyle = `rgba(255, 90, 120, ${peak})`;
    ctx.lineWidth = 4 * peak + 1;
    ctx.beginPath();
    ctx.arc(tipD - 18, lateral, 20 + (1 - peak) * 10, -0.95, 0.95);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${peak})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i + Math.PI / 4;
      const r1 = 3 + (1 - peak) * 5;
      const r2 = r1 + 9 * peak;
      ctx.beginPath();
      ctx.moveTo(tipD + Math.cos(a) * r1, lateral + Math.sin(a) * r1);
      ctx.lineTo(tipD + Math.cos(a) * r2, lateral + Math.sin(a) * r2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawShadowLand(e) {
  // 모카 섀도우의 도약 강습 착지: 어둠이 퍼지며 그림자 가시 8개가 사방으로 터지고, 진홍 충격파 두 겹이 번져나감 (피해 범위 = e.radius)
  const maxLife = e.maxLife || 0.7;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife));
  const out = 1 - Math.pow(1 - Math.min(1, t / 0.5), 3);
  const fade = t < 0.55 ? 1 : Math.max(0, (1 - t) / 0.45);
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.globalAlpha = fade;
  // 퍼지는 어둠 웅덩이
  const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, e.radius);
  pool.addColorStop(0, 'rgba(15, 8, 30, 0.85)');
  pool.addColorStop(0.7, 'rgba(60, 20, 110, 0.5)');
  pool.addColorStop(1, 'rgba(60, 20, 110, 0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * (0.35 + 0.65 * out), 0, Math.PI * 2);
  ctx.fill();
  // 그림자 가시 8개 (바깥으로 뻗어나감)
  const spin = 0.4;
  for (let i = 0; i < 8; i++) {
    const a = spin + (i * Math.PI * 2) / 8;
    const len = e.radius * (0.25 + 0.95 * out) * (i % 2 === 0 ? 1 : 0.7);
    const w = 7 * (1 - t * 0.5);
    const g = ctx.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len);
    g.addColorStop(0, 'rgba(255, 70, 110, 0.95)');
    g.addColorStop(1, 'rgba(40, 10, 70, 0.9)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + Math.PI / 2) * w, Math.sin(a + Math.PI / 2) * w);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a - Math.PI / 2) * w, Math.sin(a - Math.PI / 2) * w);
    ctx.closePath();
    ctx.fill();
  }
  // 진홍 충격파 두 겹
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const q = Math.max(0, Math.min(1, (t - i * 0.12) / 0.6));
    ctx.globalAlpha = fade * (1 - q);
    ctx.lineWidth = 6 * (1 - q) + 1.5;
    ctx.strokeStyle = i === 0 ? 'rgba(255, 90, 120, 1)' : 'rgba(180, 130, 255, 1)';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * (0.2 + 0.85 * q), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStabEffect(e) {
  const maxLife = e.maxLife || 0.2;
  const t = Math.max(0, Math.min(1, 1 - e.life / maxLife)); // 0 -> 1 진행도
  // 앞 40%는 빠르게 뻗고(ease-out), 나머지 60%는 회수
  const reach = t < 0.4 ? 1 - Math.pow(1 - t / 0.4, 3) : 1 - Math.pow((t - 0.4) / 0.6, 2);
  const startD = PLAYER_RADIUS * 0.6;                    // 손이 출발하는 위치(몸 앞쪽)
  const tipD = startD + reach * (e.radius - startD);     // 단검 끝의 현재 거리
  const lateral = (e.side || 1) * 10;                    // 왼손/오른손 좌우 어긋남
  const fade = t < 0.7 ? 1 : Math.max(0, (1 - t) / 0.3);

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.angle);
  ctx.globalAlpha = fade;
  ctx.lineCap = 'round';

  // 궤적: 뻗어나간 만큼 꼬리가 길게 남는다
  if (tipD - startD > 4) {
    const grad = ctx.createLinearGradient(startD, 0, tipD, 0);
    grad.addColorStop(0, 'rgba(162, 155, 254, 0)');
    grad.addColorStop(1, 'rgba(235, 238, 255, 0.85)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(startD, lateral);
    ctx.lineTo(tipD, lateral);
    ctx.stroke();
  }

  // 단검: 손잡이 + 끝으로 갈수록 뾰족한 칼날
  const bladeLen = 22;
  ctx.fillStyle = '#6c5ce7';
  ctx.fillRect(tipD - bladeLen - 9, lateral - 2.5, 9, 5);
  ctx.beginPath();
  ctx.moveTo(tipD - bladeLen, lateral - 4);
  ctx.lineTo(tipD, lateral);
  ctx.lineTo(tipD - bladeLen, lateral + 4);
  ctx.closePath();
  ctx.fillStyle = '#eef0ff';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#8e9dff';
  ctx.stroke();

  // 가장 멀리 뻗은 순간(t≈0.4) 끝에서 튀는 불꽃
  const peak = 1 - Math.abs(t - 0.4) / 0.2;
  if (peak > 0) {
    ctx.strokeStyle = `rgba(255, 255, 255, ${peak})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (Math.PI / 2) * i + Math.PI / 4;
      const r1 = 3 + (1 - peak) * 4;
      const r2 = r1 + 7 * peak;
      ctx.beginPath();
      ctx.moveTo(tipD + Math.cos(a) * r1, lateral + Math.sin(a) * r1);
      ctx.lineTo(tipD + Math.cos(a) * r2, lateral + Math.sin(a) * r2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// 맵을 둘러싸는 경계 벽 - 안(플레이 가능 구역)과 밖을 명확하게 구분해주는 두꺼운 벽 테두리

// ===== 쨍그랩 모드 그리기 =====
// 보라색 보석 한 개 (cx, cy = 중심, s = 크기). 위쪽 면이 있는 클래식 보석 모양
function drawGemShape(cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  // 은은한 보라색 후광
  const halo = ctx.createRadialGradient(0, 0, s * 0.3, 0, 0, s * 2.1);
  halo.addColorStop(0, 'rgba(190, 120, 255, 0.55)');
  halo.addColorStop(1, 'rgba(190, 120, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, s * 2.1, 0, Math.PI * 2);
  ctx.fill();
  // 본체
  const pts = [[-0.55, -0.85], [0.55, -0.85], [1, -0.15], [0, 1], [-1, -0.15]];
  const grad = ctx.createLinearGradient(-s, -s, s, s);
  grad.addColorStop(0, '#e6c2ff');
  grad.addColorStop(0.5, '#a15cff');
  grad.addColorStop(1, '#6a22d6');
  ctx.beginPath();
  pts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt[0] * s, pt[1] * s); else ctx.lineTo(pt[0] * s, pt[1] * s); });
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, s * 0.14);
  ctx.strokeStyle = '#3b1275';
  ctx.stroke();
  // 면 선 + 반짝이는 하이라이트
  ctx.lineWidth = Math.max(1, s * 0.08);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.moveTo(-1 * s, -0.15 * s); ctx.lineTo(1 * s, -0.15 * s);
  ctx.moveTo(-0.55 * s, -0.85 * s); ctx.lineTo(-0.3 * s, -0.15 * s); ctx.lineTo(0, 1 * s);
  ctx.moveTo(0.55 * s, -0.85 * s); ctx.lineTo(0.3 * s, -0.15 * s); ctx.lineTo(0, 1 * s);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.ellipse(-0.42 * s, -0.55 * s, s * 0.16, s * 0.09, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}


// 맵 한가운데의 구멍: 어두운 구덩이 + 보라빛 가장자리. 가장자리 호가 차오르다가 가득 차면 보석이 튀어나옴
function drawGemHole() {
  const hole = matchHole || { x: ARENA_WIDTH / 2, y: ARENA_HEIGHT / 2, r: 46 };
  const now = Date.now();
  const left = Math.max(0, gemNextAt - now);
  const prog = gemNextAt ? 1 - Math.min(1, left / 5000) : 0;
  const pulse = 0.5 + 0.5 * Math.sin(now / 280);
  const soon = gemNextAt && left < 700; // 곧 나올 때 구멍이 번쩍임
  ctx.save();
  ctx.translate(hole.x, hole.y);
  // 바깥 돌 테두리
  ctx.beginPath();
  ctx.arc(0, 0, hole.r + 9, 0, Math.PI * 2);
  ctx.fillStyle = '#4a4f86';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#0c0d24';
  ctx.stroke();
  // 구덩이 (가운데가 가장 깊고 검음)
  const pit = ctx.createRadialGradient(0, 0, hole.r * 0.1, 0, 0, hole.r);
  pit.addColorStop(0, '#000000');
  pit.addColorStop(0.7, '#12052a');
  pit.addColorStop(1, soon ? '#6b2bc4' : '#2a0f55');
  ctx.beginPath();
  ctx.arc(0, 0, hole.r, 0, Math.PI * 2);
  ctx.fillStyle = pit;
  ctx.fill();
  // 안쪽에서 맴도는 보랏빛
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(190, 120, 255, ${0.25 + 0.25 * pulse + (soon ? 0.3 : 0)})`;
  for (let i = 0; i < 3; i++) {
    const a0 = now / 700 + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.arc(0, 0, hole.r * (0.35 + 0.2 * i), a0, a0 + 1.3);
    ctx.stroke();
  }
  // 다음 보석까지 차오르는 가장자리 호
  if (prog > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, hole.r + 4.5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * prog);
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = soon ? '#f0d9ff' : '#b36bff';
    ctx.stroke();
  }
  ctx.restore();
}

// 바닥에 있는 보석들. 처음 보이면 구멍(또는 죽은 자리)에서 포물선을 그리며 튀어나옴
function drawGems() {
  const now = Date.now();
  const T = 450;
  for (const g of gemList) {
    const born = gemSeen[g.id] || now;
    const age = now - born;
    let x = g.x, y = g.y, lift = 0, sc = 1;
    if (age < T) {
      const t = age / T;
      const e = 1 - (1 - t) * (1 - t);
      x = g.fx + (g.x - g.fx) * e;
      y = g.fy + (g.y - g.fy) * e;
      lift = Math.sin(t * Math.PI) * 38;
      sc = 0.45 + 0.55 * e;
    } else {
      lift = 3 + Math.sin(now / 260 + g.id) * 2.5; // 가만히 둥실둥실
    }
    // 바닥 그림자
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y + 6, 9 * sc, 3.5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    drawGemShape(x, y - lift, 10 * sc);
  }
}

// 머리 위 보석 수 표시: 이름 위에 [💎 숫자] 알약 모양
function drawGemCount(p) {
  const n = p.gems || 0;
  const cx = p.x;
  const cy = p.y - PLAYER_RADIUS - 66;
  ctx.save();
  ctx.font = 'bold 14px sans-serif';
  const label = String(n);
  const tw = ctx.measureText(label).width;
  const w = 24 + tw + 12;
  const hgt = 20;
  ctx.globalAlpha = n > 0 ? 1 : 0.6;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(cx - w / 2, cy - hgt / 2, w, hgt, 10); else ctx.rect(cx - w / 2, cy - hgt / 2, w, hgt);
  ctx.fillStyle = 'rgba(25, 8, 55, 0.8)';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = n > 0 ? '#c58bff' : 'rgba(197, 139, 255, 0.5)';
  ctx.stroke();
  drawGemShape(cx - w / 2 + 13, cy - 1, 6.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(label, cx - w / 2 + 24, cy + 1);
  ctx.restore();
}

// ===== 맵별 테마 (바닥 / 벽 / 덤불 디자인) =====
// 서버가 보내주는 mapId에 맞춰 바닥 무늬, 벽 재질, 덤불 색을 바꾼다. (판정용 벽/덤불 좌표는 그대로, 모양만 바뀜)
// 새 맵을 추가하면 MAP_THEMES에 같은 id로 항목을 하나 넣으면 되고, 항목이 없으면 'default'(기존 체스판 모양)로 그려진다.
// floorStyle: checker | grass | sand | asphalt | metal | snow | lava
// wallDecor / frameDecor: vine | stone | brick | steel | ice | obsidian | null
const MAP_THEMES = {
  default: {
    floor: '#2b3158', floorStyle: 'checker', outside: '#0c0d24',
    wallTop: '#6a70b8', wallFront: '#3d4280', wallEdge: '#0c0d24', wallDecor: null,
    frameTop: '#555ca8', frameFront: '#2c3068', frameEdge: '#0c0d24', frameDecor: null,
    bushFill: 'rgba(52, 211, 120, 0.55)', bushStroke: 'rgba(14, 92, 52, 0.9)',
    bushTop: 'rgb(70,200,115)', bushFront: 'rgb(28,128,70)', bushEdge: 'rgba(10,80,45,0.9)', bushDecor: false, leaves: null,
    thumbFloor: '#2b3158', thumbWall: '#d6dae3', thumbBush: '#3f9b52',
  },
  // 기둥 숲: 잔디 바닥 + 덩쿨 감긴 기둥
  pillars: {
    floor: '#4f9a3c', floorStyle: 'grass', outside: '#10240f',
    wallTop: '#4a6b34', wallFront: '#2f4a22', wallEdge: '#12260d', wallDecor: 'vine',
    frameTop: '#3f5e2c', frameFront: '#23391a', frameEdge: '#0b1a08', frameDecor: 'vine',
    bushFill: 'rgba(20,100,70,0.62)', bushStroke: 'rgba(6,56,40,0.9)',
    bushTop: 'rgb(30,135,92)', bushFront: 'rgb(16,90,62)', bushEdge: 'rgba(6,56,40,0.9)', bushDecor: true, leaves: ['#2fa36b', '#1f7d55', '#46c58a'],
    thumbFloor: '#4f9a3c', thumbWall: '#7a9a55', thumbBush: '#1f7d55',
  },
  // 고전 사원: 모래빛 돌바닥 + 이끼 낀 사암 벽
  temple: {
    floor: '#b9a273', floorStyle: 'sand', outside: '#1c150b',
    wallTop: '#d2bf8c', wallFront: '#a38b58', wallEdge: '#3a2c12', wallDecor: 'stone',
    frameTop: '#b8a273', frameFront: '#7d673a', frameEdge: '#2d2009', frameDecor: 'stone',
    bushFill: 'rgba(95,150,70,0.58)', bushStroke: 'rgba(40,80,30,0.9)',
    bushTop: 'rgb(96,170,84)', bushFront: 'rgb(52,112,56)', bushEdge: 'rgba(25,70,30,0.9)', bushDecor: true, leaves: ['#7fc062', '#5aa04a', '#a3d67a'],
    thumbFloor: '#b9a273', thumbWall: '#e6d6a8', thumbBush: '#5aa04a',
  },
  // 사거리: 아스팔트 도로 + 벽돌 담
  crossroads: {
    floor: '#3b3f4a', floorStyle: 'asphalt', outside: '#0d0f14',
    wallTop: '#b06a52', wallFront: '#7d3f2f', wallEdge: '#2a110b', wallDecor: 'brick',
    frameTop: '#8c5444', frameFront: '#5e2e22', frameEdge: '#1f0c08', frameDecor: 'brick',
    bushFill: 'rgba(60,170,100,0.55)', bushStroke: 'rgba(14,92,52,0.9)',
    bushTop: 'rgb(70,190,110)', bushFront: 'rgb(28,128,70)', bushEdge: 'rgba(10,80,45,0.9)', bushDecor: true, leaves: ['#63d08a', '#3fae6a', '#8ee6a8'],
    thumbFloor: '#3b3f4a', thumbWall: '#c9806a', thumbBush: '#3fae6a',
  },
  // 벙커: 강철판 바닥 + 리벳 박힌 철벽
  bunkers: {
    floor: '#4a5260', floorStyle: 'metal', outside: '#0a0d12',
    wallTop: '#8e9bab', wallFront: '#566272', wallEdge: '#10151c', wallDecor: 'steel',
    frameTop: '#6f7b8a', frameFront: '#3e4753', frameEdge: '#0b0f14', frameDecor: 'steel',
    bushFill: 'rgba(80,150,95,0.55)', bushStroke: 'rgba(20,80,45,0.9)',
    bushTop: 'rgb(84,160,100)', bushFront: 'rgb(40,106,62)', bushEdge: 'rgba(14,64,36,0.9)', bushDecor: true, leaves: ['#6fbb83', '#4a9a62', '#93d3a4'],
    thumbFloor: '#4a5260', thumbWall: '#b3bfcc', thumbBush: '#4a9a62',
  },
  // 세 갈래 길: 눈 덮인 얼음 바닥 + 얼음 벽
  lanes: {
    floor: '#a9c4d6', floorStyle: 'snow', outside: '#0e1a24',
    wallTop: '#e4f6ff', wallFront: '#9fd2ea', wallEdge: '#2a5b78', wallDecor: 'ice',
    frameTop: '#cfeaf7', frameFront: '#7fb6d2', frameEdge: '#1f4a66', frameDecor: 'ice',
    bushFill: 'rgba(30,120,110,0.6)', bushStroke: 'rgba(10,70,66,0.9)',
    bushTop: 'rgb(46,150,128)', bushFront: 'rgb(24,100,92)', bushEdge: 'rgba(10,70,66,0.9)', bushDecor: true, leaves: ['#3fb596', '#2a8c78', '#6fd3b8'],
    thumbFloor: '#a9c4d6', thumbWall: '#f2fbff', thumbBush: '#2a8c78',
  },
  // 고리: 화산 현무암 바닥(용암 균열) + 흑요석 벽
  ring: {
    floor: '#2b1d22', floorStyle: 'lava', outside: '#0a0506',
    wallTop: '#3a2a30', wallFront: '#201419', wallEdge: '#0a0508', wallDecor: 'obsidian',
    frameTop: '#33232a', frameFront: '#1a1014', frameEdge: '#070304', frameDecor: 'obsidian',
    bushFill: 'rgba(130,70,160,0.6)', bushStroke: 'rgba(50,16,70,0.9)',
    bushTop: 'rgb(146,82,184)', bushFront: 'rgb(88,44,116)', bushEdge: 'rgba(40,12,60,0.9)', bushDecor: true, leaves: ['#a865d6', '#7a3fa3', '#c58bf0'],
    thumbFloor: '#2b1d22', thumbWall: '#ff8a3a', thumbBush: '#7a3fa3',
  },
  // ===== 물 지형 맵 =====
  // water: 물 색 / waterDeep: 물 안쪽 어두운 색 / waterWave: 물결 무늬 / shore: 물가 테두리 / thumbWater: 투표 미리보기 물 색
  // 고요한 호수: 푸른 잔디 + 회색 돌벽 + 맑은 물
  lake: {
    floor: '#5aa84a', floorStyle: 'grass', outside: '#0f2410',
    wallTop: '#a9b0b8', wallFront: '#737b85', wallEdge: '#1d2228', wallDecor: 'stone',
    frameTop: '#8b929b', frameFront: '#555c66', frameEdge: '#14181c', frameDecor: 'stone',
    bushFill: 'rgba(30,125,80,0.6)', bushStroke: 'rgba(8,70,44,0.9)',
    bushTop: 'rgb(40,150,100)', bushFront: 'rgb(20,100,68)', bushEdge: 'rgba(8,70,44,0.9)', bushDecor: true, leaves: ['#3fbf86', '#2a9468', '#6ddba6'],
    water: '#3b97e3', waterDeep: '#2468b8', waterWave: 'rgba(255,255,255,0.35)', shore: '#e8dca8',
    thumbFloor: '#5aa84a', thumbWall: '#c3c9d0', thumbBush: '#2a9468', thumbWater: '#3b97e3',
  },
  // 강가: 모래 강둑 + 붉은 벽돌 + 흙탕 섞인 강물
  river: {
    floor: '#cdb77f', floorStyle: 'sand', outside: '#241b0c',
    wallTop: '#b87a5a', wallFront: '#855037', wallEdge: '#2e170e', wallDecor: 'brick',
    frameTop: '#966249', frameFront: '#643a28', frameEdge: '#23110a', frameDecor: 'brick',
    bushFill: 'rgba(80,150,70,0.58)', bushStroke: 'rgba(30,80,30,0.9)',
    bushTop: 'rgb(86,165,78)', bushFront: 'rgb(48,110,52)', bushEdge: 'rgba(22,66,28,0.9)', bushDecor: true, leaves: ['#7fc062', '#5aa04a', '#a3d67a'],
    water: '#3a8fc9', waterDeep: '#1f6a9e', waterWave: 'rgba(255,255,255,0.32)', shore: '#f0e6bd',
    thumbFloor: '#cdb77f', thumbWall: '#d99a78', thumbBush: '#5aa04a', thumbWater: '#3a8fc9',
  },
  // 물의 섬: 열대 모래 + 덩쿨 감긴 기둥 + 에메랄드빛 물
  islands: {
    floor: '#ecd9a1', floorStyle: 'sand', outside: '#10261f',
    wallTop: '#5f9a48', wallFront: '#3a6a2d', wallEdge: '#14300f', wallDecor: 'vine',
    frameTop: '#4a7f38', frameFront: '#2c521f', frameEdge: '#0e240a', frameDecor: 'vine',
    bushFill: 'rgba(20,130,90,0.6)', bushStroke: 'rgba(6,70,50,0.9)',
    bushTop: 'rgb(30,160,110)', bushFront: 'rgb(16,105,74)', bushEdge: 'rgba(6,70,50,0.9)', bushDecor: true, leaves: ['#2fc08a', '#1f9a6c', '#5ee0ac'],
    water: '#2fbfc9', waterDeep: '#157f9e', waterWave: 'rgba(255,255,255,0.4)', shore: '#fff6d2',
    thumbFloor: '#ecd9a1', thumbWall: '#5f9a48', thumbBush: '#1f9a6c', thumbWater: '#2fbfc9',
  },
};

let mtLastMapId = '\u0000';
const mtDecorCache = new Map();
let mtFloorCache = { key: '', canvas: null };
if (typeof MAP_THEMES !== 'undefined' && !MAP_THEMES.showdown) MAP_THEMES.showdown = Object.assign({}, MAP_THEMES.temple || MAP_THEMES.default);
function mapTheme() {
  if (currentMapId !== mtLastMapId) { mtLastMapId = currentMapId; mtDecorCache.clear(); }
  return MAP_THEMES[currentMapId] || MAP_THEMES.default;
}

// 같은 맵이면 모든 플레이어 화면에서 똑같은 무늬가 나오도록 시드 기반 난수를 쓴다
function mtHash(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mtRng(seed) {
  let a = seed >>> 0;
  return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function mtPick(rnd, arr) { return arr[Math.floor(rnd() * arr.length)]; }

// ----- 바닥: 맵마다 한 번만 오프스크린 캔버스에 그려두고 매 프레임 복사만 한다 -----
const FLOOR_PAINTERS = {
  checker(g, W, H) {
    g.fillStyle = 'rgba(255,255,255,0.04)';
    for (let x = 0; x < W; x += 100) for (let y = 0; y < H; y += 100) {
      if ((x / 100 + y / 100) % 2 === 0) g.fillRect(x, y, Math.min(100, W - x), Math.min(100, H - y));
    }
  },
  grass(g, W, H, rnd) {
    for (let x = 0; x < W; x += 70) if (((x / 70) | 0) % 2 === 0) { g.fillStyle = 'rgba(255,255,255,0.045)'; g.fillRect(x, 0, 70, H); } // 잔디 깎은 줄무늬
    for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(120,92,52,0.16)'; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 18 + rnd() * 24, 10 + rnd() * 14, rnd() * 3, 0, Math.PI * 2); g.fill(); } // 흙 자국
    const cols = ['#3f8a2f', '#6cbb4a', '#8ed15f', '#2f7426'];
    g.lineWidth = 1.1; g.lineCap = 'round';
    for (let i = 0; i < 1100; i++) {
      const x = rnd() * W, y = rnd() * H, l = 3 + rnd() * 4, a = -Math.PI / 2 + (rnd() - 0.5);
      g.strokeStyle = mtPick(rnd, cols); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
    const fl = ['#ffffff', '#ffe36b', '#ff9ec4', '#c9a6ff'];
    for (let i = 0; i < 45; i++) { g.fillStyle = mtPick(rnd, fl); g.beginPath(); g.arc(rnd() * W, rnd() * H, 1.5, 0, Math.PI * 2); g.fill(); }
  },
  sand(g, W, H, rnd) {
    const T = 70;
    for (let x = 0; x < W; x += T) for (let y = 0; y < H; y += T) {
      const v = rnd();
      g.fillStyle = v < 0.5 ? `rgba(60,40,10,${(v * 0.12).toFixed(3)})` : `rgba(255,240,200,${((v - 0.5) * 0.14).toFixed(3)})`;
      g.fillRect(x, y, T, T);
    }
    g.strokeStyle = 'rgba(80,60,30,0.28)'; g.lineWidth = 1.5; g.beginPath();
    for (let x = 0; x <= W; x += T) { g.moveTo(x, 0); g.lineTo(x, H); }
    for (let y = 0; y <= H; y += T) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    g.strokeStyle = 'rgba(70,50,25,0.35)'; g.lineWidth = 1;
    for (let i = 0; i < 26; i++) { let x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 18; y += (rnd() - 0.5) * 18; g.lineTo(x, y); } g.stroke(); } // 금
    g.fillStyle = 'rgba(90,70,40,0.35)';
    for (let i = 0; i < 130; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, 1 + rnd() * 1.3, 0, Math.PI * 2); g.fill(); } // 자갈
    g.strokeStyle = 'rgba(90,60,25,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(W / 2, H / 2, 64, 0, Math.PI * 2); g.stroke(); // 제단 문양
    g.lineWidth = 1.5; g.beginPath(); g.arc(W / 2, H / 2, 52, 0, Math.PI * 2); g.stroke();
  },
  asphalt(g, W, H, rnd) {
    for (let i = 0; i < 1800; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)'; g.fillRect(rnd() * W, rnd() * H, 1.4, 1.4); }
    for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(0,0,0,0.12)'; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 8 + rnd() * 16, 5 + rnd() * 9, rnd() * 3, 0, Math.PI * 2); g.fill(); } // 기름 얼룩
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
    for (let i = 0; i < 14; i++) { let x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 22; y += (rnd() - 0.5) * 22; g.lineTo(x, y); } g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; g.strokeRect(14, 14, W - 28, H - 28);
    g.strokeStyle = 'rgba(217,185,58,0.7)'; g.lineWidth = 3; g.setLineDash([18, 14]); g.beginPath();
    g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.setLineDash([]); // 중앙선
  },
  metal(g, W, H, rnd, th) {
    const PW = 110, PH = 100;
    for (let x = 0; x < W; x += PW) for (let y = 0; y < H; y += PH) {
      const v = rnd();
      g.fillStyle = v < 0.5 ? `rgba(0,0,0,${(v * 0.14).toFixed(3)})` : `rgba(255,255,255,${((v - 0.5) * 0.08).toFixed(3)})`;
      g.fillRect(x, y, PW, PH);
      g.fillStyle = 'rgba(205,215,230,0.35)';
      for (const d of [[8, 8], [PW - 8, 8], [8, PH - 8], [PW - 8, PH - 8]]) { g.beginPath(); g.arc(x + d[0], y + d[1], 2, 0, Math.PI * 2); g.fill(); } // 리벳
    }
    g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath();
    for (let x = 0; x <= W; x += PW) { g.moveTo(x, 0); g.lineTo(x, H); }
    for (let y = 0; y <= H; y += PH) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,0.07)'; g.beginPath();
    for (let x = 2; x <= W; x += PW) { g.moveTo(x, 0); g.lineTo(x, H); }
    for (let y = 2; y <= H; y += PH) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 30; i++) { const x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + rnd() * 10, y + (rnd() - 0.5) * 4); g.stroke(); } // 긁힌 자국
    const cx = W / 2, cy = H / 2; // 중앙 경고 줄무늬
    g.save(); g.beginPath(); g.rect(cx - 82, cy - 32, 164, 64); g.clip(); g.fillStyle = 'rgba(224,185,42,0.55)';
    for (let k = -100; k < 200; k += 16) { g.beginPath(); g.moveTo(cx - 82 + k, cy - 32); g.lineTo(cx - 82 + k + 8, cy - 32); g.lineTo(cx - 82 + k + 8 - 64, cy + 32); g.lineTo(cx - 82 + k - 64, cy + 32); g.closePath(); g.fill(); }
    g.restore();
    g.fillStyle = th.floor; g.fillRect(cx - 74, cy - 24, 148, 48);
    g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(cx - 74, cy - 24, 148, 48);
  },
  snow(g, W, H, rnd) {
    for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 40 + rnd() * 50, 20 + rnd() * 26, rnd() * 3, 0, Math.PI * 2); g.fill(); } // 눈더미
    for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(190,235,255,0.22)'; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 28 + rnd() * 30, 14 + rnd() * 16, rnd() * 3, 0, Math.PI * 2); g.fill(); g.stroke(); } // 얼어붙은 곳
    g.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 1300; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, 0.7 + rnd() * 0.8, 0, Math.PI * 2); g.fill(); }
    for (let i = 0; i < 18; i++) {
      let x = rnd() * W, y = rnd() * H; const pts = [[x, y]];
      for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 34; y += (rnd() - 0.5) * 34; pts.push([x, y]); }
      for (const [col, off] of [['rgba(50,95,135,0.25)', 1], ['rgba(255,255,255,0.4)', 0]]) {
        g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); g.moveTo(pts[0][0], pts[0][1] + off);
        for (let k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1] + off);
        g.stroke();
      }
    }
  },
  lava(g, W, H, rnd) {
    const T = 60;
    for (let x = 0; x < W; x += T) for (let y = 0; y < H; y += T) { g.fillStyle = `rgba(0,0,0,${(rnd() * 0.22).toFixed(3)})`; g.fillRect(x, y, T, T); }
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.5; g.beginPath();
    for (let x = 0; x <= W; x += T) { g.moveTo(x, 0); g.lineTo(x, H); }
    for (let y = 0; y <= H; y += T) { g.moveTo(0, y); g.lineTo(W, y); }
    g.stroke();
    g.save(); g.shadowColor = '#ff6a00'; g.shadowBlur = 8; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 22; i++) { // 빛나는 용암 균열
      let x = rnd() * W, y = rnd() * H;
      g.strokeStyle = 'rgba(255,105,30,0.55)'; g.lineWidth = 1.6 + rnd(); g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += (rnd() - 0.5) * 40; y += (rnd() - 0.5) * 40; g.lineTo(x, y); }
      g.stroke();
    }
    g.strokeStyle = 'rgba(255,120,40,0.4)'; g.lineWidth = 4; g.beginPath(); g.arc(W / 2, H / 2, 105, 0, Math.PI * 2); g.stroke(); // 중앙 불꽃 고리
    g.restore();
    g.strokeStyle = 'rgba(255,170,80,0.25)'; g.lineWidth = 1; g.beginPath(); g.arc(W / 2, H / 2, 96, 0, Math.PI * 2); g.stroke();
    g.fillStyle = 'rgba(255,170,60,0.5)';
    for (let i = 0; i < 80; i++) { g.beginPath(); g.arc(rnd() * W, rnd() * H, 1 + rnd() * 0.8, 0, Math.PI * 2); g.fill(); } // 불씨
  },
};

function getFloorCanvas(th) {
  const W = ARENA_WIDTH, H = ARENA_HEIGHT;
  const key = currentMapId + '|' + W + 'x' + H;
  if (mtFloorCache.key === key && mtFloorCache.canvas) return mtFloorCache.canvas;
  const S = (W * H > 2000000) ? 1 : 2; // 선명하게 보이도록 2배 해상도로 그려둠 (쏘우다운 큰 맵은 메모리 때문에 1배)
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(W * S); cv.height = Math.ceil(H * S);
  const g = cv.getContext('2d');
  g.scale(S, S);
  g.fillStyle = th.floor; g.fillRect(0, 0, W, H);
  const rnd = mtRng(mtHash('floor:' + currentMapId));
  (FLOOR_PAINTERS[th.floorStyle] || FLOOR_PAINTERS.checker)(g, W, H, rnd, th);
  mtFloorCache = { key, canvas: cv };
  return cv;
}

// ----- 벽/덤불 장식: 윗면(바닥 좌표)과 앞면(화면 픽셀 좌표)에 얹는 무늬. 한 번 만들어 캐시해 둔다 -----
function genDecor(kind, w, h, hgt, rnd, th, dens) {
  const top = [], front = [];
  const C = (a, x, y, r, c) => a.push({ s: 'c', x, y, r, c });
  const R = (a, x, y, rw, rh, c) => a.push({ s: 'r', x, y, w: rw, h: rh, c });
  const L = (a, x1, y1, x2, y2, c, lw) => a.push({ s: 'l', x1, y1, x2, y2, c, lw });
  const P = (a, pts, c) => a.push({ s: 'p', pts, c });
  const area = w * h;
  if (kind === 'vine') {
    const greens = ['#5f8f3b', '#74a845', '#3f6d2a', '#8cc04f'];
    for (let i = 0; i < area / 70 * dens; i++) C(top, rnd() * w, rnd() * h, 2 + rnd() * 2.6, mtPick(rnd, greens));
    for (let i = 0; i < area / 500 * dens; i++) C(top, rnd() * w, rnd() * h, 1.7, mtPick(rnd, ['#fff4f8', '#ffd84a', '#ff9ec4']));
    for (let x = 3; x < w; x += (6 + rnd() * 3) / dens) {
      const len = hgt * (0.45 + rnd() * 0.55);
      L(front, x, 0, x + (rnd() - 0.5) * 3, len, '#2f5a22', 1.6);
      for (let y = 4; y < len; y += 5) C(front, x + (rnd() < 0.5 ? -2 : 2.2), y, 2 + rnd() * 1.4, mtPick(rnd, greens));
      if (rnd() < 0.18) C(front, x, len, 2, mtPick(rnd, ['#fff4f8', '#ffd84a', '#ff9ec4']));
    }
    for (let x = 0; x < w; x += 4 / dens) C(front, x + rnd() * 3, 1 + rnd() * 3, 3 + rnd() * 1.6, mtPick(rnd, greens)); // 윗단에서 늘어지는 잎
  } else if (kind === 'stone') {
    for (let i = 0; i < area / 900 * dens + 1; i++) C(top, rnd() * w, rnd() * h, 2.5 + rnd() * 3, 'rgba(107,142,78,0.6)'); // 이끼
    for (let i = 0; i < area / 1500 * dens + 1; i++) { let px = rnd() * w, py = rnd() * h; for (let k = 0; k < 3; k++) { const nx = px + (rnd() - 0.5) * 14, ny = py + (rnd() - 0.5) * 8; L(top, px, py, nx, ny, 'rgba(70,52,24,0.5)', 1); px = nx; py = ny; } }
    L(front, 0, hgt * 0.5, w, hgt * 0.5, 'rgba(60,45,20,0.45)', 1.2);
    for (let x = 10; x < w; x += 28) L(front, x, 0, x, hgt * 0.5, 'rgba(60,45,20,0.45)', 1.2);
    for (let x = 24; x < w; x += 28) L(front, x, hgt * 0.5, x, hgt, 'rgba(60,45,20,0.45)', 1.2);
    for (let x = 0; x < w; x += 5 / dens) if (rnd() < 0.5) C(front, x + rnd() * 3, hgt - 1 - rnd() * 3, 2 + rnd() * 1.5, 'rgba(95,140,70,0.75)');
  } else if (kind === 'brick') {
    const rows = Math.max(2, Math.round(hgt / 6.5)), rh = hgt / rows;
    for (let r = 0; r < rows; r++) {
      L(front, 0, (r + 1) * rh, w, (r + 1) * rh, 'rgba(40,16,8,0.45)', 1);
      for (let x = (r % 2) * 7 + 7; x < w; x += 14) L(front, x, r * rh, x, (r + 1) * rh, 'rgba(40,16,8,0.45)', 1);
    }
    for (let i = 0; i < area / 200 * dens; i++) R(top, rnd() * w, rnd() * h, 2, 1.5, rnd() < 0.7 ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.12)');
  } else if (kind === 'steel') {
    for (let x = 6; x < w; x += 22 / dens) { C(top, x, 3, 1.4, '#c3cdd9'); if (h >= 9) C(top, x, h - 3, 1.4, '#c3cdd9'); }
    for (let i = 0; i < area / 400 * dens; i++) { const x = rnd() * w, y = rnd() * h; L(top, x, y, x + 5 + rnd() * 8, y + (rnd() - 0.5) * 3, 'rgba(255,255,255,0.25)', 1); }
    L(front, 0, hgt * 0.5, w, hgt * 0.5, 'rgba(0,0,0,0.35)', 1.2);
    for (let x = 6; x < w; x += 18 / dens) C(front, x, hgt * 0.28, 1.3, '#c3cdd9');
    for (let x = 0; x < w; x += 8) { R(front, x, hgt - 5, 4, 5, '#e0b92a'); R(front, x + 4, hgt - 5, 4, 5, '#1a1d22'); } // 경고 줄무늬
  } else if (kind === 'ice') {
    for (let i = 0; i < area / 300 * dens; i++) { const x = rnd() * w, y = rnd() * h; L(top, x, y, x + 6, y - 2, 'rgba(255,255,255,0.55)', 1); }
    for (let i = 0; i < area / 200 * dens; i++) C(top, rnd() * w, rnd() * h, 1.2, 'rgba(255,255,255,0.8)');
    for (let x = 4; x < w; x += (7 + rnd() * 5) / dens) L(front, x, 0, x + (rnd() - 0.5) * 2, hgt * (0.4 + rnd() * 0.6), 'rgba(255,255,255,0.35)', 1.3);
    for (let x = 2; x < w - 3; x += (8 + rnd() * 6) / dens) { const ih = 5 + rnd() * 8; P(front, [x, 0, x + 4, 0, x + 2, ih], 'rgba(240,252,255,0.95)'); } // 고드름
  } else if (kind === 'obsidian') {
    for (let i = 0; i < area / 700 * dens + 1; i++) {
      let px = rnd() * w, py = rnd() * h;
      for (let k = 0; k < 3; k++) { const nx = px + (rnd() - 0.5) * 16, ny = py + (rnd() - 0.5) * 10; L(top, px, py, nx, ny, 'rgba(255,122,26,0.8)', 1.2); px = nx; py = ny; }
      C(top, px, py, 1.3, '#ffd27a');
    }
    let px = 2, py = hgt * 0.5;
    while (px < w - 2) { const nx = px + 4 + rnd() * 8, ny = hgt * (0.25 + rnd() * 0.55); L(front, px, py, nx, ny, '#ff7a1a', 1.6); L(front, px, py, nx, ny, '#ffd27a', 0.6); px = nx; py = ny; } // 용암 균열
  } else if (kind === 'leaf') { // 덤불 잎사귀
    const cols = th.leaves || ['#58d68d', '#2ecc71', '#1e8449'];
    for (let i = 0; i < area / 55 * dens; i++) C(top, rnd() * w, rnd() * h, 2 + rnd() * 3, mtPick(rnd, cols));
    for (let x = 0; x < w; x += 5) C(front, x + rnd() * 3, hgt * (0.2 + rnd() * 0.7), 2 + rnd() * 2, mtPick(rnd, cols));
  }
  return { top, front };
}

function drawDecorOps(list) {
  for (const o of list) {
    if (o.s === 'c') { ctx.fillStyle = o.c; ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill(); }
    else if (o.s === 'r') { ctx.fillStyle = o.c; ctx.fillRect(o.x, o.y, o.w, o.h); }
    else if (o.s === 'l') { ctx.strokeStyle = o.c; ctx.lineWidth = o.lw; ctx.beginPath(); ctx.moveTo(o.x1, o.y1); ctx.lineTo(o.x2, o.y2); ctx.stroke(); }
    else if (o.s === 'p') { ctx.fillStyle = o.c; ctx.beginPath(); ctx.moveTo(o.pts[0], o.pts[1]); for (let i = 2; i < o.pts.length; i += 2) ctx.lineTo(o.pts[i], o.pts[i + 1]); ctx.closePath(); ctx.fill(); }
  }
}

// drawBox와 같은 좌표계(눌린 바닥 좌표)에서 호출. 윗면과 앞면 안쪽에만 그려서 윤곽선을 가리지 않는다.
function drawDecor(kind, x, y, w, h, hgt, alpha, dens, th) {
  if (!kind) return;
  const key = currentMapId + '|' + kind + '|' + x + '|' + y + '|' + w + '|' + h + '|' + hgt;
  let d = mtDecorCache.get(key);
  if (!d) { d = genDecor(kind, w, h, hgt, mtRng(mtHash(key)), th, dens); mtDecorCache.set(key, d); }
  const up = hgt / TILT, m = 1.5;
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.lineCap = 'round';
  ctx.save(); // 윗면: 바닥 좌표
  ctx.beginPath(); ctx.rect(x + m, y - up + m, w - m * 2, h - m * 2); ctx.clip();
  ctx.translate(x, y - up); drawDecorOps(d.top);
  ctx.restore();
  ctx.save(); // 앞면: 세로 압축을 되돌려 화면 픽셀 좌표로 그림
  ctx.beginPath(); ctx.rect(x + m, y + h - up + m, w - m * 2, up - m * 2); ctx.clip();
  ctx.translate(x, y + h - up); ctx.scale(1, 1 / TILT); drawDecorOps(d.front);
  ctx.restore();
  ctx.restore();
}

// 2.5D 상자: 바닥 사각형(x,y,w,h)을 높이 hgt(화면 픽셀)만큼 세워서, 윗면 + 앞면(아래쪽 면)을 그린다. (눌린 바닥 좌표계 안에서 호출)
function drawBox(x, y, w, h, hgt, topColor, frontColor, edge, alpha) {
  const up = hgt / TILT; // 눌린 좌표계에서 화면 hgt 픽셀에 해당하는 길이
  ctx.save();
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.fillStyle = frontColor;
  ctx.fillRect(x, y + h - up, w, up);                    // 앞면
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x, y + h - up * 0.35, w, up * 0.35);      // 앞면 아래쪽을 살짝 어둡게
  ctx.fillStyle = topColor;
  ctx.fillRect(x, y - up, w, h);                         // 윗면
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(x, y - up, w, Math.min(6, h / 2));        // 윗면 윗쪽 하이라이트
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = edge;
  ctx.strokeRect(x, y - up, w, h + up);                  // 바깥 윤곽
  ctx.beginPath();
  ctx.moveTo(x, y + h - up);
  ctx.lineTo(x + w, y + h - up);                         // 윗면/앞면 경계선
  ctx.stroke();
  ctx.restore();
}
const BOUNDARY_T = 26; // 경계 벽 두께
const BOUNDARY_H = WALL_H * 0.7;
function boundaryFrames() {
  const t = BOUNDARY_T;
  return {
    top: { x: -t, y: -t, w: ARENA_WIDTH + t * 2, h: t },
    bottom: { x: -t, y: ARENA_HEIGHT, w: ARENA_WIDTH + t * 2, h: t },
    left: { x: -t, y: 0, w: t, h: ARENA_HEIGHT },
    right: { x: ARENA_WIDTH, y: 0, w: t, h: ARENA_HEIGHT },
  };
}
function drawFrameBox(r) {
  const th = mapTheme();
  drawBox(r.x, r.y, r.w, r.h, BOUNDARY_H, th.frameTop, th.frameFront, th.frameEdge);
  drawDecor(th.frameDecor, r.x, r.y, r.w, r.h, BOUNDARY_H, null, 0.55, th);
}
function drawWallBox(w) {
  const th = mapTheme();
  drawBox(w.x, w.y, w.width, w.height, WALL_H, th.wallTop, th.wallFront, th.wallEdge);
  drawDecor(th.wallDecor, w.x, w.y, w.width, w.height, WALL_H, null, 1, th);
}
function drawBushBox(b) {
  const th = mapTheme();
  drawBox(b.x, b.y, b.width, b.height, 20, th.bushTop, th.bushFront, th.bushEdge, 0.6);
  if (th.bushDecor) drawDecor('leaf', b.x, b.y, b.width, b.height, 20, 0.6, 1, th);
}

// 은신 가능한 덤불 - 벽과 달리 이동/총알은 막지 않고, 그 안에 들어가면 적에게 보이지 않게 됨
// 물 지형: 바닥 위에 깔리는 평평한 물웅덩이. 서버가 walls 배열에 { isWater: true } 로 표시해서 보내준다.
// 캐릭터는 못 지나가지만 총알은 위로 지나간다. 판정은 WALLS 에 같이 들어 있어서 이동 예측도 서버와 똑같이 막힘.
function drawWaterBodies() {
  const list = WALLS.filter((w) => w.isWater);
  if (!list.length) return;
  const th = mapTheme();
  const t = Date.now() / 1000;
  const water = th.water || '#3b97e3';
  const deep = th.waterDeep || '#2468b8';
  const waveColor = th.waterWave || 'rgba(255,255,255,0.35)';
  const shore = th.shore || '#e8dca8';
  ctx.save();
  // 1) 물가(모래/풀 테두리)를 먼저 전부 깔아서 겹친 물 조각 사이에 선이 생기지 않게 함
  ctx.fillStyle = shore;
  for (const w of list) ctx.fillRect(w.x - 5, w.y - 5, w.width + 10, w.height + 10);
  // 2) 물 본체 + 가장자리 쪽을 살짝 어둡게(깊이감)
  for (const w of list) {
    ctx.fillStyle = deep;
    ctx.fillRect(w.x, w.y, w.width, w.height);
  }
  for (const w of list) {
    ctx.fillStyle = water;
    ctx.fillRect(w.x + 4, w.y + 4, w.width - 8, w.height - 8);
  }
  // 3) 일렁이는 물결 (조각마다 영역을 잘라서 그림)
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = waveColor;
  for (const w of list) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(w.x + 4, w.y + 4, w.width - 8, w.height - 8);
    ctx.clip();
    for (let row = 0, y = w.y + 10; y < w.y + w.height; row++, y += 16) {
      ctx.beginPath();
      for (let x = w.x; x <= w.x + w.width; x += 6) {
        const yy = y + Math.sin(x * 0.07 + t * 1.6 + row * 1.7) * 2.2;
        if (x === w.x) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.restore();
}

function drawBushes() {
  ctx.save();
  const th = mapTheme();
  ctx.fillStyle = th.bushFill;
  ctx.strokeStyle = th.bushStroke;
  ctx.lineWidth = 2;
  const r = 16; // 모서리를 둥글게
  for (const b of BUSHES) {
    ctx.beginPath();
    ctx.moveTo(b.x + r, b.y);
    ctx.arcTo(b.x + b.width, b.y, b.x + b.width, b.y + b.height, r);
    ctx.arcTo(b.x + b.width, b.y + b.height, b.x, b.y + b.height, r);
    ctx.arcTo(b.x, b.y + b.height, b.x, b.y, r);
    ctx.arcTo(b.x, b.y, b.x + b.width, b.y, r);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

// ===== 플레이어 위치 부드럽게 보이기 =====
// 서버는 1초에 20번(50ms마다)만 위치를 보내므로 그대로 그리면 캐릭터가 뚝뚝 끊겨 보인다.
// 그래서 (1) 다른 플레이어는 '스냅샷 보간'으로: 서버 위치를 시각과 함께 몇 개 기억해 두고,
//   살짝(INTERP_DELAY_MS) 과거 시각의 위치를 두 스냅샷 사이에서 직선으로 이어서 그린다 -> 일정한 속도로 매끄럽게 움직임.
//   (예전에는 매 프레임 서버 위치를 '쫓아가는' 방식이라 패킷이 몰리거나 늦게 오면 속도가 들쭉날쭉해 끊겨 보였다)
// (2) 내 캐릭터는 서버 위치(네트워크 지연만큼 뒤쪽 값)가 아니라 내 화면에서 바로 계산하는 위치(myX, myY)로 그린다.
//   돌진/기절/넉백처럼 서버가 위치를 직접 제어할 때만 서버 위치를 따라간다. (실제 판정 위치는 그대로 서버 위치)
const renderPos = {};
const POS_BUF = {};              // pid -> [{ t: 서버 시각(ms), x, y }, ...] 최근 스냅샷 위치
const INTERP_DELAY_MS = 60;      // 그리는 시각을 이만큼 과거로 둔다 (스냅샷 간격 50ms보다 약간 크게: 클수록 부드럽지만 반응이 늦어 보임)
const EXTRAPOLATE_MAX_MS = 60;   // 최신 스냅샷이 늦게 와도 이만큼까지는 이동 방향대로 이어서 그림
const SELF_PREDICT_MAX_GAP = 80; // 내 화면 위치와 서버 위치가 이 이상(px) 벌어지면 서버가 나를 옮긴 것으로 보고 서버 위치를 따라감
let interpClock = null;          // 서버 시각 축에서 '지금 그릴 시각'
let lastRenderPosT = performance.now();

// 서버 상태를 받을 때마다 호출: 위치를 기록하고 그리는 시계를 서버 시각에 천천히 맞춘다
function recordSnapshotPositions(state) {
  const sT = state && state.serverNow;
  if (typeof sT !== 'number') return;
  const want = sT - INTERP_DELAY_MS;
  if (interpClock === null || Math.abs(want - interpClock) > 300) interpClock = want; // 처음이거나 크게 어긋나면 바로 맞춤
  else interpClock += (want - interpClock) * 0.1; // 패킷 도착 시각이 들쭉날쭉해도 시계는 천천히 보정 -> 속도가 안정적
  const players = state.players || {};
  for (const pid in players) {
    const p = players[pid];
    if (typeof p.x !== 'number' || typeof p.y !== 'number') { delete POS_BUF[pid]; continue; }
    let buf = POS_BUF[pid];
    if (!buf) buf = POS_BUF[pid] = [];
    const last = buf[buf.length - 1];
    if (last && sT <= last.t) continue; // 같은/예전 시각의 상태는 무시
    if (!p.alive || (last && Math.hypot(p.x - last.x, p.y - last.y) > 450)) buf.length = 0; // 사망/리스폰/먼 거리 순간이동이면 보간하지 않고 바로 맞춤
    buf.push({ t: sT, x: p.x, y: p.y });
    if (buf.length > 6) buf.shift();
  }
  for (const pid in POS_BUF) if (!(pid in players)) delete POS_BUF[pid];
}

// 기억해 둔 스냅샷에서 시각 rt 의 위치를 구한다 (두 스냅샷 사이는 직선 보간, 최신보다 뒤면 짧게 이어서 그림)
function sampleSnapshotPos(buf, rt) {
  const n = buf.length;
  if (n === 1 || rt <= buf[0].t) return { x: buf[0].x, y: buf[0].y };
  const newest = buf[n - 1];
  if (rt >= newest.t) {
    const prev = buf[n - 2];
    const span = newest.t - prev.t;
    const ext = Math.min(rt - newest.t, EXTRAPOLATE_MAX_MS);
    if (span <= 0 || ext <= 0) return { x: newest.x, y: newest.y };
    return { x: newest.x + (newest.x - prev.x) / span * ext, y: newest.y + (newest.y - prev.y) / span * ext };
  }
  for (let i = n - 2; i >= 0; i--) {
    const a = buf[i], b = buf[i + 1];
    if (rt >= a.t) {
      const f = (rt - a.t) / Math.max(1, b.t - a.t);
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
    }
  }
  return { x: buf[0].x, y: buf[0].y };
}

function updateRenderPositions() {
  const nowT = performance.now();
  const dtRaw = Math.max(0, (nowT - lastRenderPosT) / 1000);
  const dtR = Math.min(0.1, dtRaw);
  lastRenderPosT = nowT;
  if (interpClock !== null) interpClock += dtR * 1000; // 그리는 시각은 실제 시간과 같은 속도로 흐름
  const k = 1 - Math.exp(-dtR * 30); // (내 캐릭터가 서버에 제어당할 때) 값이 클수록 서버 위치에 빨리 붙음
  const playersNow = latestState.players || {};
  for (const pid in playersNow) {
    const p = playersNow[pid];
    if (typeof p.x !== 'number' || typeof p.y !== 'number') { delete renderPos[pid]; continue; }
    const r = renderPos[pid];

    if (pid === myId) {
      // 내 캐릭터: 서버가 제어하지 않는 동안은 내 화면에서 계산한 위치 그대로 (서버를 거쳐 돌아온 늦은 위치를 쓰지 않는다)
      const predicted = joined && p.alive && !wasServerControlled && !inCountdown() && Math.hypot(p.x - myX, p.y - myY) < SELF_PREDICT_MAX_GAP;
      if (predicted) { renderPos[pid] = { x: myX, y: myY }; continue; }
      if (!r || !p.alive || Math.hypot(p.x - r.x, p.y - r.y) > 450) renderPos[pid] = { x: p.x, y: p.y };
      else { r.x += (p.x - r.x) * k; r.y += (p.y - r.y) * k; }
      continue;
    }

    // 다른 플레이어: 스냅샷 보간
    const buf = POS_BUF[pid];
    if (!p.alive || !buf || buf.length === 0 || interpClock === null) {
      renderPos[pid] = { x: p.x, y: p.y };
      continue;
    }
    renderPos[pid] = sampleSnapshotPos(buf, interpClock);
  }
  for (const pid in renderPos) if (!(pid in playersNow)) delete renderPos[pid];
}

// ===== 독구름 (녹아우 2:2) =====
// 서버가 보내 주는 { at: 독구름이 나타나는 서버 시각, speed: 밀려오는 속도(px/초), max: 최대로 밀려오는 거리 } 로 매 프레임 직접 계산해서 부드럽게 그린다.
let poisonPuffSprite = null;
function getPoisonPuffSprite() { // 부드러운 연기 한 덩이 (한 번만 만들어 두고 계속 재사용)
  if (poisonPuffSprite) return poisonPuffSprite;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(170, 245, 140, 0.34)');
  grd.addColorStop(0.5, 'rgba(100, 205, 110, 0.18)');
  grd.addColorStop(1, 'rgba(60, 170, 100, 0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  poisonPuffSprite = c;
  return c;
}
function poisonInsetNow() { // 독구름이 맵 가장자리에서 안쪽으로 밀려온 거리(px). 0 이면 아직 없음
  const pz = latestState && latestState.poison;
  if (!pz) return 0;
  const t = (sNow() - pz.at) / 1000;
  return t <= 0 ? 0 : Math.min(pz.max, t * pz.speed);
}
function drawPoison() {
  const inset = poisonInsetNow();
  if (inset < 0.5) return;
  const W = ARENA_WIDTH, H = ARENA_HEIGHT;
  const x0 = inset, y0 = inset, w = W - inset * 2, h = H - inset * 2;
  const tm = performance.now() / 1000;
  const frac = (v) => v - Math.floor(v);

  ctx.save();
  // 독 구역만 보이도록: 맵 전체에서 안전 구역을 뺀 부분으로 자른다
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.rect(x0, y0, w, h);
  ctx.clip('evenodd');

  // 1) 은은한 초록빛 바탕
  ctx.fillStyle = 'rgba(34, 120, 70, 0.34)';
  ctx.fillRect(0, 0, W, H);

  // 2) 안전 구역 쪽 경계가 부드럽게 번지는 빛 (굵기가 다른 선을 겹쳐 그림)
  ctx.strokeStyle = 'rgba(150, 255, 120, 0.035)';
  for (let k = 14; k >= 1; k--) {
    ctx.lineWidth = k * 5;
    ctx.strokeRect(x0, y0, w, h);
  }

  // 3) 천천히 일렁이는 연기 덩어리 (경계선을 따라 흩어져 있고, 경계와 함께 안쪽으로 밀려옴)
  const perim = 2 * (w + h);
  const bigMap = isBigMap(); // 큰 맵(쏘우다운)은 둘레가 길어서 연기 덩어리를 더 많이 두고, 화면 밖은 그리지 않음
  const count = bigMap ? Math.min(280, 40 + Math.round(inset * 0.25)) : Math.min(56, 18 + Math.round(inset * 0.18));
  const sprite = getPoisonPuffSprite();
  for (let i = 1; i <= count; i++) {
    const h1 = frac(i * 0.6180339), h2 = frac(i * 0.7548776 + 0.3), h3 = frac(i * 0.5698403 + 0.7), h4 = frac(i * 0.3247179 + 0.1);
    let d = h1 * perim, px, py, nx, ny; // d: 안전 구역 둘레를 따라간 거리, (nx, ny): 독 쪽(바깥) 방향
    if (d < w) { px = x0 + d; py = y0; nx = 0; ny = -1; }
    else if ((d -= w) < h) { px = x0 + w; py = y0 + d; nx = 1; ny = 0; }
    else if ((d -= h) < w) { px = x0 + w - d; py = y0 + h; nx = 0; ny = 1; }
    else { d -= w; px = x0; py = y0 + h - d; nx = -1; ny = 0; }
    const depth = h2 * inset; // 가장자리 쪽으로 얼마나 떨어져 있는지 (맵 밖으로는 나가지 않음)
    const sway = Math.sin(tm * 0.55 + i * 1.7) * 9; // 경계를 따라 천천히 흔들림
    const bob = Math.cos(tm * 0.45 + i * 2.3) * 7;
    const tx = -ny, ty = nx; // 경계선 방향
    const cx = px + nx * (depth + bob) + tx * sway;
    const cy = py + ny * (depth + bob) + ty * sway;
    const r = (62 + h3 * 58) * (1 + 0.08 * Math.sin(tm * 0.9 + i * 1.3));
    if (bigMap && (cx + r < camera.x || cx - r > camera.x + canvas.width / cameraScale || cy + r < camera.y / TILT - 200 || cy - r > (camera.y + canvas.height / cameraScale) / TILT + 200)) continue;
    ctx.globalAlpha = 0.6 + h4 * 0.4;
    ctx.drawImage(sprite, cx - r, cy - r, r * 2, r * 2);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // 4) 안전 구역 경계선: 형광 초록 점선이 천천히 흐르는 모양 (독 구역을 한눈에 구분)
  ctx.save();
  ctx.shadowColor = 'rgba(140, 255, 120, 0.9)';
  ctx.shadowBlur = 12;
  ctx.strokeStyle = 'rgba(190, 255, 150, 0.95)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 10]);
  ctx.lineDashOffset = -tm * 20;
  ctx.strokeRect(x0, y0, w, h);
  ctx.restore();
}

// 독구름이 나타나기 10초 전과 나타나는 순간에 안내 배너 (라운드마다 한 번씩)
let poisonBannerAt = 0, poisonBannerStage = 0;
function updatePoisonBanner(state) {
  const pz = state && state.poison;
  if (!pz) { poisonBannerStage = 0; return; }
  if (poisonBannerAt !== pz.at) { poisonBannerAt = pz.at; poisonBannerStage = 0; } // 새 라운드 (시작 시각이 바뀜)
  const left = pz.at - sNow();
  if (poisonBannerStage < 2 && left <= 0 && left > -5000) { poisonBannerStage = 2; showStartBanner('☠ 독구름이 몰려와요! 중앙으로 이동하세요'); }
  else if (poisonBannerStage < 1 && left <= 10000 && left > 0) { poisonBannerStage = 1; showStartBanner('☠ 10초 뒤 독구름이 나타나요!'); }
}


// ===== 쏘우다운: 상자 / 에너지 드링크 / 작은 지도 =====
function drawCrate(t) { // 체력 6000짜리 나무 상자 (ctx 는 상자 중심으로 옮겨져 있고, 세워서 그리는 좌표계)
  const R = t.radius;
  const ratio = Math.max(0, Math.min(1, t.hp / (t.maxHp || 1)));
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.beginPath(); ctx.ellipse(0, R * 0.55, R * 1.05, R * 0.4, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
  const S = R * 1.7;
  const shade = Math.round(150 + 60 * ratio);
  ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.66)}, ${Math.round(shade * 0.33)})`;
  ctx.strokeStyle = '#4a2c12'; ctx.lineWidth = 3;
  ctx.fillRect(-S / 2, -S / 2 - R * 0.3, S, S); ctx.strokeRect(-S / 2, -S / 2 - R * 0.3, S, S);
  ctx.strokeStyle = '#5b3a1a'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 1; i < 4; i++) { const y = -S / 2 - R * 0.3 + (S * i) / 4; ctx.moveTo(-S / 2, y); ctx.lineTo(S / 2, y); }
  ctx.stroke();
  ctx.strokeStyle = '#2c2f36'; ctx.lineWidth = 4; // 쇠띠 (X 모양)
  ctx.beginPath();
  ctx.moveTo(-S / 2, -S / 2 - R * 0.3); ctx.lineTo(S / 2, S / 2 - R * 0.3);
  ctx.moveTo(S / 2, -S / 2 - R * 0.3); ctx.lineTo(-S / 2, S / 2 - R * 0.3);
  ctx.stroke();
  if (ratio < 0.66) { // 맞을수록 금이 감
    ctx.strokeStyle = 'rgba(20,10,0,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-S * 0.2, -S * 0.7); ctx.lineTo(0, -S * 0.3); ctx.lineTo(-S * 0.1, 0); ctx.stroke();
  }
  // 체력 막대
  const bw = S + 12, by = -S - R * 0.45;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(-bw / 2, by, bw, 7);
  ctx.fillStyle = ratio > 0.5 ? '#f1c40f' : '#e67e22'; ctx.fillRect(-bw / 2 + 1, by + 1, (bw - 2) * ratio, 5);
  ctx.restore();
}
function drawDrink(d) { // 에너지 드링크 캔 (세워서 그림). 처음 나올 때는 상자/쓰러진 곳에서 튀어나오는 연출
  const seen = drinkSeen[d.id] || Date.now();
  const tt = Math.min(1, (Date.now() - seen) / 350);
  const e = 1 - (1 - tt) * (1 - tt);
  const ox = (d.fx != null ? d.fx : d.x), oy = (d.fy != null ? d.fy : d.y);
  const x = ox + (d.x - ox) * e;
  const y = oy + (d.y - oy) * e - Math.sin(tt * Math.PI) * 26;
  const bob = Math.sin(Date.now() / 260 + d.id) * 2.5;
  ctx.save();
  ctx.translate(x, y + bob);
  const gl = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
  gl.addColorStop(0, 'rgba(120,255,220,0.55)'); gl.addColorStop(1, 'rgba(120,255,220,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  const g = ctx.createLinearGradient(-8, 0, 8, 0);
  g.addColorStop(0, '#1fa88a'); g.addColorStop(0.5, '#5ff2d0'); g.addColorStop(1, '#1b8f78');
  ctx.fillStyle = g; ctx.strokeStyle = '#0b4d40'; ctx.lineWidth = 1.5;
  ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-8, -13, 16, 26, 4); else ctx.rect(-8, -13, 16, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d8dde3'; ctx.fillRect(-7, -15, 14, 3); ctx.fillRect(-7, 12, 14, 3); // 캔 뚜껑/바닥
  ctx.fillStyle = '#ffe94a'; // 번개 무늬
  ctx.beginPath(); ctx.moveTo(2, -9); ctx.lineTo(-4, 1); ctx.lineTo(0, 1); ctx.lineTo(-2, 9); ctx.lineTo(5, -2); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawDrinkBadge(p) { // 머리 옆에 가지고 있는 드링크 수
  if (!(p.drinks > 0) || typeof p.x !== 'number') return;
  ctx.save();
  ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const txt = `🥤 ${p.drinks}`;
  const w = ctx.measureText(txt).width + 10;
  const x = p.x + PLAYER_RADIUS + 6, y = p.y - PLAYER_RADIUS - 6;
  ctx.fillStyle = 'rgba(8,40,34,0.8)'; ctx.fillRect(x, y - 9, w, 18);
  ctx.fillStyle = '#7ff5d9'; ctx.fillText(txt, x + 5, y);
  ctx.restore();
}
function drawShowdownMinimap() { // 화면 모서리의 작은 지도: 내 위치(파랑), 살아 있는 상대(빨강, 보일 때만), 상자(노랑), 드링크(청록)
  if (!isBigMap() || !joined) return;
  const mw = Math.min(150, canvas.width * 0.28), mh = mw * (ARENA_HEIGHT / ARENA_WIDTH);
  const mx = canvas.width - mw - 10, my = 56;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = 'rgba(8,10,28,0.7)'; ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(mx, my, mw, mh);
  const X = (x) => mx + (x / ARENA_WIDTH) * mw, Y = (y) => my + (y / ARENA_HEIGHT) * mh;
  ctx.fillStyle = 'rgba(130,140,190,0.55)';
  for (const w of WALLS) { if (w.isWater) continue; ctx.fillRect(X(w.x), Y(w.y), Math.max(1, (w.width / ARENA_WIDTH) * mw), Math.max(1, (w.height / ARENA_HEIGHT) * mh)); }
  ctx.fillStyle = '#f1c40f';
  for (const t of (latestState.turrets || [])) if (t.isBox) ctx.fillRect(X(t.x) - 1.5, Y(t.y) - 1.5, 3, 3);
  ctx.fillStyle = '#5ff2d0';
  for (const d of drinkList) ctx.fillRect(X(d.x) - 1, Y(d.y) - 1, 2, 2);
  const ps = latestState.players || {};
  for (const pid in ps) {
    const q = ps[pid];
    if (!q.alive || q.isCompanion || typeof q.x !== 'number') continue;
    ctx.fillStyle = pid === myId ? '#5dade2' : '#ec7063';
    ctx.beginPath(); ctx.arc(X(q.x), Y(q.y), pid === myId ? 3.5 : 3, 0, Math.PI * 2); ctx.fill();
  }
  // 지금 화면이 비추는 구역
  const vw = canvas.width / cameraScale, vh = canvas.height / cameraScale / TILT;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1;
  ctx.strokeRect(X(Math.max(0, camera.x)), Y(Math.max(0, camera.y / TILT)), Math.min(mw, (vw / ARENA_WIDTH) * mw), Math.min(mh, (vh / ARENA_HEIGHT) * mh));
  ctx.restore();
}

function render() {
  updateRenderPositions();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  updateCamera();

  ctx.save();
  ctx.scale(cameraScale, cameraScale); // 화면 크기에 맞춰 맵 전체가 한 화면에 들어오도록 축소/확대
  ctx.translate(-camera.x, -camera.y); // 화면(눌린) 좌표 기준 카메라 이동

  // 화면에 실제로 보이는 영역의 가로/세로 폭(월드 좌표 기준)
  const viewW = canvas.width / cameraScale;
  const viewH = canvas.height / cameraScale;

  // 맵 밖(플레이 불가 구역)은 어둡게, 맵 안은 맵 테마 바닥으로 채워서 안/밖을 명확히 구분
  const theme = mapTheme();
  ctx.fillStyle = theme.outside;
  ctx.fillRect(camera.x, camera.y, viewW, viewH);
  ctx.scale(1, TILT); // 여기부터 '바닥' 좌표계: 월드 좌표로 그리면 세로로 눌려 비스듬히 내려다본 모습이 됨
  ctx.drawImage(getFloorCanvas(theme), 0, 0, ARENA_WIDTH, ARENA_HEIGHT); // 맵별 바닥 (맵마다 한 번만 그려 캐시)

  drawWaterBodies(); // 물 지형 (바닥 바로 위, 덤불/벽보다 아래)
  drawBushes(); // 덤불 바닥(납작한 부분). 솟아오른 잎은 아래에서 깊이 순서대로 그림
  drawPoison(); // 녹아우 2:2: 라운드 시작 3분 뒤 맵 가장자리에서 밀려오는 독구름 (바닥 위, 플레이어/벽보다 아래)
  if (matchGameMode === 'gemgrab') { drawGemHole(); drawGems(); } // 쨍그랩: 중앙 구멍과 바닥의 보석 (플레이어보다 아래에 그림)

  const poolsArr = Array.isArray(latestState.waterPools) ? latestState.waterPools : [];
  for (const wp of poolsArr) drawWaterPool(wp);

  const effectsArr = Array.isArray(latestState.effects) ? latestState.effects : [];
  for (const e of effectsArr) drawEffect(e);

  const bombsArr = Array.isArray(latestState.bombs) ? latestState.bombs : [];
  for (const bomb of bombsArr) drawBomb(bomb);

  // 세워서 그리는 것들(벽/덤불/터렛/닭/캐릭터)은 발밑 y 기준으로 정렬해서 그려야 앞뒤 가림이 자연스럽다
  const upright = [];
  const fr = boundaryFrames();
  upright.push({ y: -1e6, fn: () => drawFrameBox(fr.top) });
  upright.push({ y: -1e6 + 1, fn: () => drawFrameBox(fr.left) });
  upright.push({ y: -1e6 + 1, fn: () => drawFrameBox(fr.right) });
  upright.push({ y: 1e6, fn: () => drawFrameBox(fr.bottom) });
  const big = isBigMap(); // 큰 맵은 화면 근처의 벽/덤불만 그림 (화면 밖은 건너뛰어 가볍게)
  const cullX0 = camera.x - 80, cullX1 = camera.x + viewW + 80, cullY0 = (camera.y - 120) / TILT, cullY1 = (camera.y + viewH + 80) / TILT;
  const inView = (x, y, w, h) => !big || (x + w >= cullX0 && x <= cullX1 && y + h >= cullY0 && y <= cullY1);
  for (const w of WALLS) { if (w.isWater || !inView(w.x, w.y, w.width, w.height)) continue; upright.push({ y: w.y + w.height, fn: () => drawWallBox(w) }); } // 물은 바닥에 따로 그림
  for (const bu of BUSHES) { if (!inView(bu.x, bu.y, bu.width, bu.height)) continue; upright.push({ y: bu.y + bu.height + 1, fn: () => drawBushBox(bu) }); }
  if (matchGameMode === 'showdown') for (const d of drinkList) { if (inView(d.x - 30, d.y - 30, 60, 60)) upright.push({ y: d.y, fn: () => { ctx.save(); uprightAt(d.y); drawDrink(d); ctx.restore(); } }); }
  const turretsArr = Array.isArray(latestState.turrets) ? latestState.turrets : [];
  for (const t of turretsArr) if (inView(t.x - 60, t.y - 60, 120, 120)) upright.push({ y: t.y, fn: () => { ctx.save(); uprightAt(t.y); drawTurret(t); ctx.restore(); } });
  const chickensArr = Array.isArray(latestState.chickens) ? latestState.chickens : [];
  for (const c of chickensArr) upright.push({ y: c.y, fn: () => { ctx.save(); uprightAt(c.y); drawChicken(c); ctx.restore(); } });
  const playersObj = latestState.players || {};
  for (const pid in playersObj) {
    const p = playersObj[pid];
    // 덤불/은신으로 숨어있는 적은 서버가 좌표(x, y) 자체를 보내지 않으므로 그릴 수 없음(=화면에 안 보임)
    if (typeof p.x !== 'number' || typeof p.y !== 'number') continue;
    const rp = renderPos[pid];
    const pv = rp ? Object.assign({}, p, { x: rp.x, y: rp.y }) : p; // 부드럽게 보정된 위치로 그림
    upright.push({ y: pv.y, fn: () => { drawPlayer(pv, pid === myId); drawChatBubble(pv); if (matchGameMode === 'showdown') drawDrinkBadge(pv); } });
  }
  upright.sort((a, b) => a.y - b.y);
  for (const it of upright) it.fn();
  drawSpectateMark(); // 팀전 관전 중인 팀원 표시

  // 중간의 궁극기 '잡아 찢기': 뻗어나가는 손 / 끌려오는 적 / 양손으로 찢는 모션 (플레이어 위에 그림)
  for (const pid in playersObj) {
    const gp = playersObj[pid];
    if (!gp.grab || !gp.alive || typeof gp.x !== 'number') continue;
    const gt = gp.grab.targetId ? playersObj[gp.grab.targetId] : null;
    const rpc = renderPos[pid], rpt = gt ? renderPos[gp.grab.targetId] : null;
    drawGrabArms(gp, rpc || gp, gt ? (rpt || gt) : null);
  }

  // 날아가는 투사체: 몸통 중심 높이에 떠서 날아가도록 그림
  {
    const bullets = Array.isArray(latestState.bullets) ? latestState.bullets : [];
    ctx.save();
    ctx.translate(0, -(PLAYER_RADIUS * 0.45) / TILT);
    for (const b of bullets) {
      if (b.lob) { drawBullet(b); continue; } // 포물선 투척(나이)은 착지 경고 원 등 바닥 효과가 섞여 있어 기존 방식 유지
      // 바닥 좌표계는 세로로 눌려 있어서 그대로 그리면 투사체가 납작해진다 -> 투사체 자리에서 눌림을 풀어 세워 그리고,
      // 날아가는 방향은 화면에 보이는 방향(세로 성분 x TILT)으로 맞춰서 진행 방향과 모양이 일치하게 한다
      const bb = typeof b.vy === 'number' ? Object.assign({}, b, { vy: b.vy * TILT }) : b;
      ctx.save();
      uprightAt(b.y);
      drawBullet(bb);
      ctx.restore();
    }
    ctx.restore();
  }

  drawFloatTexts(); // 데미지(빨강)/회복(초록)/보호막 흡수(파랑) 숫자

  if (autoAimArmed || Date.now() < autoAimFlashUntil) drawAutoAimMark();
  const meForAim = latestState.players[myId];
  drawLightningUltRange(meForAim); // 지기: 궁극기(벼락지기)가 준비되면 번개가 떨어지는 범위를 표시
  if (isLeapUltimateArmed(meForAim)) drawLeapIndicator(meForAim, meForAim.ultimate);
  else if (isLeapGadgetArmed(meForAim)) drawLeapIndicator(meForAim, meForAim.gadget);
  else if (isLobAiming(meForAim)) drawLobIndicator(meForAim);
  else if (isJumpAiming(meForAim)) drawJumpIndicator(meForAim);
  else if (isTeleportArmed(meForAim)) drawTeleportIndicator(meForAim);
  else drawAimRangeIndicator();

  ctx.restore();
  drawShowdownMinimap();
}

// 모카의 점프 궁극기를 장전한 동안(PC/모바일 공통): 조준 방향/거리에 따른 착지 지점과 피해 범위를 보여준다.
// PC는 마우스 위치, 모바일은 오른쪽 스틱을 당긴 정도로 거리가 정해진다. (벽 안에 떨어지면 서버가 가까운 빈 곳으로 조정)
// 나이의 실내화 던지기: 궁극기/가젯을 장전하지 않았을 때 PC는 항상, 모바일은 오른쪽 스틱을 당기는 동안 착지 지점을 보여준다.
function isLobAiming(me) {
  if (!isLobBasic(me) || !me.alive || ultimateArmed || gadgetArmed) return false;
  return touchAimActive || !isTouchDevice;
}
// 보들보들 민물고기: 물/덤불 속에서 기본공격을 하면 점프 - 조준한 거리(최소~최대=돌진 거리)만큼 점프하고, 착지 지점과 피해 범위를 보여준다
function isTerrainJumpBasic(me) { return !!(me && me.basic && me.basic.type === 'terrainDash'); }
function jumpAimSpec(b) { return { distance: b.jumpDistance, minDistance: b.jumpMinDistance || 0 }; }
function standsOnJumpTerrain(me) {
  const inRect = (r) => me.x >= r.x && me.x <= r.x + r.width && me.y >= r.y && me.y <= r.y + r.height;
  return WALLS.some((w) => w.isWater && inRect(w)) || BUSHES.some(inRect);
}
function isJumpAiming(me) {
  if (!isTerrainJumpBasic(me) || !me.alive || ultimateArmed || gadgetArmed) return false;
  if (!standsOnJumpTerrain(me)) return false;
  return touchAimActive || !isTouchDevice;
}
function drawJumpIndicator(me) {
  const spec = me.basic;
  const angle = touchAimActive
    ? touchAimAngle
    : Math.atan2(mouseWorldY() - me.y, (mouseX / cameraScale + camera.x) - me.x);
  const dist = getAimDistanceFor(me, jumpAimSpec(spec));
  const lx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, me.x + Math.cos(angle) * dist));
  const ly = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, me.y + Math.sin(angle) * dist));
  ctx.save();
  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = 'rgba(74, 192, 216, 0.35)'; // 점프할 수 있는 최대 거리
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(me.x, me.y, spec.jumpDistance, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = 'rgba(120, 225, 245, 0.9)'; // 점프 경로
  ctx.beginPath(); ctx.moveTo(me.x, me.y); ctx.lineTo(lx, ly); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(lx, ly, spec.jumpLandRadius, 0, Math.PI * 2); // 착지 지점과 피해 범위
  ctx.fillStyle = 'rgba(74, 192, 216, 0.22)'; ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(120, 225, 245, 0.95)'; ctx.stroke();
  ctx.restore();
}
function drawLobIndicator(me) {
  const spec = me.basic;
  const angle = touchAimActive
    ? touchAimAngle
    : Math.atan2(mouseWorldY() - me.y, (mouseX / cameraScale + camera.x) - me.x);
  const dist = getAimDistanceFor(me, spec);
  const lx = Math.max(0, Math.min(ARENA_WIDTH, me.x + Math.cos(angle) * dist));
  const ly = Math.max(0, Math.min(ARENA_HEIGHT, me.y + Math.sin(angle) * dist));
  let R = spec.explodeRadius || spec.poolRadius || 100; // 폭발 범위 / 엑헤 계란은 흰자가 퍼지는 범위
  if (me.hyperLeft > 0 && me.hyper && me.hyper.poolRadiusMultiplier && spec.poolRadius) R = (spec.explodeRadius || spec.poolRadius) * me.hyper.poolRadiusMultiplier; // 하이퍼 차지 발동 중 흰자 범위 증가 (엑헤)

  ctx.save();
  // 던질 수 있는 최대 거리 (연한 점선 원)
  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = 'rgba(253, 121, 168, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(me.x, me.y, spec.distance, 0, Math.PI * 2);
  ctx.stroke();

  // 포물선 궤적 (높이는 위로 솟는 곡선으로 표현)
  ctx.setLineDash([6, 7]);
  ctx.strokeStyle = 'rgba(255, 170, 200, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const arcH = spec.arcHeight || 100;
  for (let i = 0; i <= 20; i++) {
    const tt = i / 20;
    const px = me.x + (lx - me.x) * tt;
    const py = me.y + (ly - me.y) * tt - arcH * 4 * tt * (1 - tt);
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // 착지 지점과 폭발 범위
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(lx, ly, R, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 90, 130, 0.2)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 130, 165, 0.95)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 245, 250, 0.95)';
  ctx.fill();
  ctx.restore();
}

function isTeleportArmed(me) {
  return !!(gadgetArmed && me && me.alive && me.gadget && me.gadget.type === 'teleport' && !(me.gadgetCooldownLeft > 0));
}

// 근수니의 순간이동: 최대 범위(점선 원)와, 서버와 같은 규칙으로 계산한 실제 도착 지점을 보여준다
function drawTeleportIndicator(me) {
  const g = me.gadget;
  const angle = touchAimActive
    ? touchAimAngle
    : Math.atan2(mouseWorldY() - me.y, (mouseX / cameraScale + camera.x) - me.x);
  const dx = Math.cos(angle), dy = Math.sin(angle);
  let lx = me.x, ly = me.y;
  for (let d = g.distance; d >= 0; d -= 10) {
    const tx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, me.x + dx * d));
    const ty = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, me.y + dy * d));
    if (!collidesWithWalls(tx, ty, PLAYER_RADIUS)) { lx = tx; ly = ty; break; }
  }

  ctx.save();
  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = 'rgba(190, 150, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(me.x, me.y, g.distance, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = 'rgba(190, 150, 255, 0.9)';
  ctx.beginPath();
  ctx.moveTo(me.x, me.y);
  ctx.lineTo(lx, ly);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(lx, ly, PLAYER_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(142, 91, 217, 0.28)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(190, 150, 255, 0.95)';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(245, 235, 255, 0.95)';
  ctx.fill();
  ctx.restore();
}

function drawLeapIndicator(me, spec) {
  const u = spec || me.ultimate;
  const angle = touchAimActive
    ? touchAimAngle
    : Math.atan2(mouseWorldY() - me.y, (mouseX / cameraScale + camera.x) - me.x);
  const dist = getAimDistanceFor(me, u);
  const lx = Math.max(PLAYER_RADIUS, Math.min(ARENA_WIDTH - PLAYER_RADIUS, me.x + Math.cos(angle) * dist));
  const ly = Math.max(PLAYER_RADIUS, Math.min(ARENA_HEIGHT - PLAYER_RADIUS, me.y + Math.sin(angle) * dist));
  // 하이퍼 차지 발동 중 궁극기 점프 거리/착지 범위 증가 (서버도 같은 배율을 씀)
  const hyperLeftOn = me.hyperLeft > 0 && me.hyper && u === me.ultimate;
  const hyperDistMul = hyperLeftOn && me.hyper.ultimateDistanceMultiplier ? me.hyper.ultimateDistanceMultiplier : 1;
  const hyperLandMul = hyperLeftOn && me.hyper.ultimateLandRadiusMultiplier ? me.hyper.ultimateLandRadiusMultiplier : 1;

  ctx.save();
  // 점프할 수 있는 최대 거리 (연한 점선 원)
  ctx.setLineDash([4, 10]);
  ctx.strokeStyle = 'rgba(162, 155, 254, 0.3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(me.x, me.y, u.distance * hyperDistMul, 0, Math.PI * 2);
  ctx.stroke();

  // 현재 점프 경로
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = 'rgba(162, 155, 254, 0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(me.x, me.y);
  ctx.lineTo(lx, ly);
  ctx.stroke();

  // 착지 지점과 피해 범위
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(lx, ly, u.landRadius * hyperLandMul, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(108, 92, 231, 0.22)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(162, 155, 254, 0.95)';
  ctx.stroke();
  if (u.directRadius) { // 정확히 착지하면 더 큰 피해를 주는 안쪽 원
    ctx.beginPath();
    ctx.arc(lx, ly, u.directRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 84, 112, 0.28)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 84, 112, 0.9)';
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(lx, ly, 4, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(235, 238, 255, 0.95)';
  ctx.fill();
  ctx.restore();
}

// 지기의 궁극기(벼락지기): 조준 없이 내 주변 고리 위에 번개가 떨어지므로, 궁극기가 준비되면 그 범위(고리 띠)를 바닥에 보여준다.
// 번개는 고리 위에서 무작위로 회전해 떨어지므로 정확한 위치 대신 '맞을 수 있는 구역'을 띠로 표시. 하이퍼 차지 버피로 범위가 커지면 띠도 같이 넓어진다.
function drawLightningUltRange(me) {
  if (!me || !me.alive || !me.ultimate || me.ultimate.type !== 'lightning' || !(me.ultimateCharge >= 100)) return;
  const u = me.ultimate;
  const hyperOn = me.hyperLeft > 0;
  const sr = u.strikeRadius * (hyperOn && me.buffyHyperUltRadiusMult ? me.buffyHyperUltRadiusMult : 1);
  const R = u.areaRadius;
  const t = Date.now() / 1000;
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  const inner = Math.max(0, R - sr);
  const outer = R + sr;
  ctx.save();
  // 맞을 수 있는 구역(띠): 바깥 원 - 안쪽 원
  ctx.beginPath();
  ctx.arc(me.x, me.y, outer, 0, Math.PI * 2);
  ctx.arc(me.x, me.y, inner, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(120, 190, 255, ${0.10 + 0.07 * pulse})`;
  ctx.fill('evenodd');
  // 띠의 안/바깥 경계 (천천히 도는 점선)
  ctx.lineWidth = 2;
  ctx.strokeStyle = `rgba(190, 228, 255, ${0.55 + 0.3 * pulse})`;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -t * 24;
  ctx.beginPath(); ctx.arc(me.x, me.y, outer, 0, Math.PI * 2); ctx.stroke();
  if (inner > 0) { ctx.beginPath(); ctx.arc(me.x, me.y, inner, 0, Math.PI * 2); ctx.stroke(); }
  // 번개가 떨어지는 고리(중심선)
  ctx.setLineDash([3, 9]);
  ctx.lineWidth = 3;
  ctx.strokeStyle = `rgba(255, 226, 122, ${0.6 + 0.3 * pulse})`;
  ctx.beginPath(); ctx.arc(me.x, me.y, R, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawAimRangeIndicator() {
  // 조준 중일 때(모바일 오른쪽 조이스틱 드래그), 내 캐릭터 기준 사거리를 점선으로 표시
  // 궁극기가 장전된 상태면 궁극기 사거리를, 아니면 기본 공격 사거리를 보여준다.
  const pcShiftAim = shiftHeld && !isTouchDevice && !touchAimActive; // PC: 쉬프트를 누르는 동안 마우스 방향으로 사거리 표시
  if (!touchAimActive && !pcShiftAim) return;
  const me = latestState.players[myId];
  if (!me || !me.alive) return;

  let range, color;
  if (gadgetArmed && me.gadget && (me.gadget.speed || me.gadget.type === 'leap')) {
    range = me.gadget.type === 'leap' ? me.gadget.distance : me.gadget.speed * (me.gadget.lifetime || me.gadget.duration || 0); // 돌진 가젯(변기통 질주)은 lifetime 대신 duration
    color = 'rgba(52, 152, 219, 0.9)'; // 가젯은 파란색으로 구분
  } else if (ultimateArmed && me.ultimate && me.ultimate.type !== 'lightning') {
    range = me.ultimate.distance || me.ultimate.range || me.ultimate.speed * me.ultimate.lifetime; // 점프 궁극기는 distance, 부채꼴 궁극기는 range, 발사형은 속도×수명
    if (me.ultimate.distance && me.hyperLeft > 0 && me.hyper && me.hyper.ultimateDistanceMultiplier) range *= me.hyper.ultimateDistanceMultiplier; // 하이퍼 차지 발동 중 점프 거리 증가 (모카)
    color = 'rgba(231, 76, 60, 0.85)'; // 궁극기는 빨간색으로 구분
  } else if (me.basic) {
    if (me.basic.combo) {
      // 시스템: 지금 나갈 차례의 공격(남은 탄창 기준)의 사거리를 보여준다
      const ph = Math.max(0, Math.min(me.basic.combo.length - 1, (me.maxAmmo || 3) - me.ammo));
      const c = me.basic.combo[ph];
      range = c.speed * c.lifetime;
      if (me.gearRangeBonus > 0 && me.ammo >= 3) range *= 1 + me.gearRangeBonus; // 기어: 탄창이 3개일 때 사거리 증가
    } else {
      range = me.basic.range || me.basic.distance || me.basic.speed * me.basic.lifetime; // 근접 공격(찌르기 등)은 range, 투척(나이)은 distance
      if (me.gearRangeBonus > 0 && me.ammo >= 3 && !me.basic.range && !me.basic.distance && me.basic.speed && me.basic.lifetime) range *= 1 + me.gearRangeBonus; // 기어: 탄창이 3개일 때 발사체 기본공격 사거리 증가
      if (me.buffyBasicRangeMult > 1 && me.basic.range) range *= me.buffyBasicRangeMult; // 버피(기본공격, 중간): 사거리 증가
      if (me.hyperLeft > 0 && me.hyper && me.hyper.basicRangeMultiplier && me.basic.range) range *= me.hyper.basicRangeMultiplier; // 하이퍼 차지 발동 중 근접 기본공격 사거리 증가 (중간/모카) - 서버 판정과 같은 배율
      if (me.hyperLeft > 0 && me.hyper && me.hyper.dashDistanceMultiplier) range *= me.hyper.dashDistanceMultiplier; // 하이퍼 차지 발동 중 돌진 거리 증가 (꽈리)
    }
    color = 'rgba(255, 255, 255, 0.6)';
  } else {
    return;
  }

  if (me.hyperLeft > 0 && me.hyper && me.hyper.rangeMultiplier) range *= me.hyper.rangeMultiplier; // 하이퍼 차지 발동 중 사거리 증가 (슈)

  const aimAng = touchAimActive
    ? touchAimAngle
    : Math.atan2(mouseWorldY() - me.y, (mouseX / cameraScale + camera.x) - me.x);
  const endX = me.x + Math.cos(aimAng) * range;
  const endY = me.y + Math.sin(aimAng) * range;

  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(me.x, me.y);
  ctx.lineTo(endX, endY);
  ctx.stroke();

  // 사거리 끝 지점 표시
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(endX, endY, 5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function updateScoreboard() {
  const list = document.getElementById('scoreList');
  const playersArr = Object.values(latestState.players || {}).filter((p) => !p.isCompanion); // 당황의 AI 짝꿍은 점수판에 안 나옴

  const sbTitle = document.querySelector('#scoreboard h3');
  if (sbTitle) sbTitle.textContent = matchMode === 'showdown' ? '🥤 쏘우다운' : '🏆 1:1 전적';
  if (matchMode === 'showdown') {
    playersArr.sort((a, b) => (b.alive - a.alive) || (b.score - a.score));
    list.innerHTML = playersArr
      .map((p) => `<li${p.alive ? '' : ' style="opacity:.45"'}>${p.alive ? '' : '💀 '}${escapeHtml(p.name)}${p.id === myId ? ' (나)' : ''} — ⚔${p.score || 0} 🥤${p.drinks || 0}</li>`)
      .join('');
  } else if (matchMode === '2v2' || matchMode === '3v3') {
    const sumScore = (arr) => arr.reduce((s, p) => s + p.score, 0);
    const myTeamArr = playersArr.filter((p) => p.team === myTeam);
    const oppTeamArr = playersArr.filter((p) => p.team !== myTeam);
    const renderTeam = (label, arr) => (
      `<li class="team-header"><b>${label} — ${sumScore(arr)}킬</b></li>` +
      arr.map((p) => `<li>${DEVICE_ICON[matchDevices[p.id]] || ''} ${escapeHtml(p.name)}${p.id === myId ? ' (나)' : ''} — ${p.score}</li>`).join('')
    );
    list.innerHTML = renderTeam('우리 팀', myTeamArr) + renderTeam('상대 팀', oppTeamArr);
  } else {
    playersArr.sort((a, b) => b.score - a.score);
    list.innerHTML = playersArr
      .map((p) => `<li>${DEVICE_ICON[matchDevices[p.id]] || ''} ${escapeHtml(p.name)}${p.id === myId ? ' (나)' : ''} — ${p.score}</li>`)
      .join('');
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

let scoreboardTimer = 0;

function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  try {
    update(dt);
    render();
  } catch (err) {
    // 렌더링 중 예상치 못한 에러가 나도 게임 루프 자체는 멈추지 않도록 방지
    console.error('게임 루프 에러:', err);
  }

  scoreboardTimer += dt;
  if (scoreboardTimer > 0.3) {
    updateScoreboard();
    scoreboardTimer = 0;
  }

  requestAnimationFrame(loop);
}

// ===== 진단 표시 (이동/공격이 안 될 때 원인 확인용, F2로 켜고 끔) =====
(function () {
  const el = document.createElement('div');
  el.style.cssText = 'position:fixed;left:6px;bottom:28px;z-index:99999;background:rgba(0,0,0,.75);color:#0f0;font:11px/1.35 monospace;padding:6px 8px;border-radius:6px;pointer-events:none;white-space:pre;display:none';
  document.body.appendChild(el);
  let on = false, sentMove = 0, sentShoot = 0;
  const rawEmit = socket.emit.bind(socket);
  socket.emit = function (...a) { if (a[0] === 'playerUpdate') sentMove++; else if (a[0] === 'shoot') sentShoot++; return rawEmit(...a); };
  window.addEventListener('keydown', (e) => { if (e.key === 'F2') { on = !on; el.style.display = on ? 'block' : 'none'; e.preventDefault(); } });
  setInterval(() => {
    if (!on) return;
    const me = latestState && latestState.players && latestState.players[myId];
    const age = window.__lastStateAt ? Date.now() - window.__lastStateAt : -1;
    el.textContent =
      'joined=' + joined + '  연결=' + socket.connected + '\n' +
      '클라 카운트다운 남음=' + Math.max(0, countdownEndsAt - Date.now()) + 'ms\n' +
      '서버 입력잠금 남음=' + (latestState && latestState.lockMs != null ? latestState.lockMs : '?') + 'ms\n' +
      '마지막 state 수신=' + age + 'ms 전\n' +
      '내 상태: ' + (me ? 'alive=' + me.alive + ' dash=' + !!me.dashing + ' eject=' + !!me.ejecting + ' kb=' + (me.knockbackTimeLeft || 0).toFixed(2) + ' stun=' + (me.stunnedUntil ? Math.round(me.stunnedUntil - sNow()) : 0) + ' windup=' + (me.windupUntil ? Math.round(me.windupUntil - sNow()) : 0) : '없음(myId=' + myId + ')') + '\n' +
      '내 위치 클라=(' + Math.round(myX) + ',' + Math.round(myY) + ') 서버=' + (me ? '(' + Math.round(me.x) + ',' + Math.round(me.y) + ')' : '?') + '\n' +
      '키 up/dn/l/r=' + [keys.up, keys.down, keys.left, keys.right].map((v) => (v ? 1 : 0)).join('') + '\n' +
      '보낸 이동패킷=' + sentMove + ' 공격패킷=' + sentShoot;
  }, 200);
})();

requestAnimationFrame(loop);
</script>
</body>
</html>
