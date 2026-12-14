// Keys are URLs as posted in the archived mentor comments.
const readingPicks = [
  ["https://velog.io/@teo/ai-era-developer-role","AI를 쓰면서도 내 코드로 만들려면?","PR 작성까지 AI에 맡겼더니 기억에 남는 게 적다는 고민이 있었다. 코딩부터 따로 공부해야 할지, 먼저 직접 써 보고 AI에 맡길 부분을 나눠 볼지 얘기하며 건넨 글이다.",["docs"]],
  ["https://google.github.io/styleguide/pyguide.html#274-decision","Google Python 스타일 가이드 · 리스트 컴프리헨션","학생은 한 줄로 썼고 Codex는 반복문을 썼다. 한눈에 보이는 변환인지, 조건이 많아 중간값에 이름을 붙이는 편이 나은지 비교할 때 참고한 기준이다.",["quality"]],
  ["https://docs.python.org/3/library/constants.html#Ellipsis","Python · 점 세 개의 의미","return 다음에 TODO와 함께 ...이 남아 있었다. 실행될 일도 없는 이 줄이 꼭 필요할까? 점 세 개도 파이썬에서는 값이라는 걸 확인할 수 있게 붙였다.",["quality"]],
  ["https://velog.io/@youngerjesus/%ED%81%B4%EB%A6%B0-%EC%BD%94%EB%93%9C-Chapter-4.-%EC%A3%BC%EC%84%9D","클린 코드 4장 · 주석","구현이 끝났는데 TODO가 남아 있으면 다음 사람은 아직 할 일이 있다고 생각한다. 예전 코드를 통째로 주석 처리한 경우에도, 읽는 사람에게 어떤 도움이 되는지 돌아보자는 뜻으로 공유했다.",["quality"]],
  ["https://docs.aws.amazon.com/ko_kr/prescriptive-guidance/latest/architectural-decision-records/adr-process.html","AWS · 설계 결정을 기록하는 법","Claude Code를 위해 길게 적은 문서에서 팀원이 설계 이유를 찾기는 어려웠다. 실행 흐름과 예시를 보여 주고, 왜 이 방식을 골랐는지는 결정 기록으로 남겨 보자는 제안이었다.",["docs","layer"]],
  ["https://peps.python.org/pep-0008/#:~:text=Don%E2%80%99t%20use%20spaces%20around%20the%20%3D%20sign%20when%20used%20to%20indicate%20a%20keyword%20argument","PEP 8 · 인자 이름 옆 등호","default = None을 보고 남긴 링크다. 일반 대입문과 달리 함수를 부를 때 이름을 붙여 넘기는 값은 default=None처럼 쓰는 이유를 찾아볼 수 있다.",["quality"]],
  ["https://peps.python.org/pep-0008/#variable-annotations","PEP 8 · 타입을 적을 때의 띄어쓰기","kind와 RequestKind 사이의 콜론은 어디에 붙일까? kind: RequestKind처럼 표기를 맞추고 이런 차이는 검사 도구로 잡아 보자는 의견이었다.",["quality"]],
  ["https://docs.python.org/3/tutorial/controlflow.html#unpacking-argument-lists","Python · 묶인 값을 풀어 넘기기","호출한 쪽은 응답 첫 단계에서 request_id를 찾는데 실제로는 saved_rows 안에 있었다. 응답을 한 겹 더 감싸지 않고 필요한 값을 꺼내 전달하는 방법을 설명하며 붙였다.",["contract"]],
  ["https://peps.python.org/pep-0257/","PEP 257 · 모듈 설명은 어디에 쓸까?","파일에 설명을 적었는데도 __doc__을 읽으면 None이었다. future import 뒤에 적은 문자열이 왜 모듈 설명으로 인식되지 않는지 확인할 때 참고한 문서다.",["docs","quality"]],
  ["https://web.dev/learn/ai/prompt-engineering?hl=ko","web.dev · 시스템 프롬프트와 도구 설명","삭제 전 확인처럼 한 도구에만 해당하는 조건과, 일정 수집과 대화 추출 중 무엇을 고를지 정하는 규칙을 어디에 적을지 질문을 받았다. 여러 도구에 걸친 기준을 설명하며 소개했다.",["prompt"]],
  ["https://opendeveloper.tistory.com/entry/%EC%BD%94%EB%93%9C%EC%9D%B4%EC%8A%88-if%EB%AC%B8%EC%97%90%EC%84%9C-else%EC%99%80-else-if%EB%A5%BC-%EC%A7%80%EC%96%91%ED%95%98%EB%8A%94-%EC%9D%98%EA%B2%AC%EC%97%90-%EB%8C%80%ED%95%9C-%EC%83%9D%EA%B0%81%EC%A0%95%EB%A6%AC","먼저 반환하면 else가 필요할까?","이미 StructuredRequest면 그대로 돌려주고, 딕셔너리면 검증해 반환한다. 앞에서 함수가 끝나는데 다음 조건까지 else 안에 넣어야 하는지 두 구현을 비교해 보자는 얘기였다.",["quality","structured"]],
  ["https://peps.python.org/pep-0008/#indentation","PEP 8 · 들여쓰기","들여쓰기가 제각각이라 어느 줄까지 같은 작업인지 따라가기 어려웠다. 줄을 나눌 때 팀에서 맞춰 쓸 기준으로 안내했다.",["quality"]],
  ["https://peps.python.org/pep-0008/#blank-lines","PEP 8 · 함수 사이의 빈 줄","함수 사이를 얼마나 띄워야 읽기 편할까? 파일 최상위 함수와 클래스 사이에는 빈 줄 두 줄을 둔다는 기준을 짚었다.",["quality"]],
  ["https://peps.python.org/pep-0008/#programming-recommendations","PEP 8 · None 비교","date_from == None은 두 값이 같은지를 묻는다. 날짜를 받지 않은 경우를 확인하려는 거라면 is None을 쓰는 이유를 찾아보도록 연결했다.",["quality"]],
  ["https://velog.io/@okorion/GitHub-Spec-Kit-%EC%99%84%EC%A0%84-%EC%A0%95%EB%A6%AC","GitHub Spec Kit · 기능을 먼저 글로 정리하기","테스트를 먼저 작성하는 얘기에서 한 걸음 더 나갔다. 에이전트에게 구현을 맡기기 전에 어떤 입력에 어떤 결과를 기대하는지부터 적어 보는 방법을 소개했다.",["docs","teststrategy"]],
  ["https://velog.io/@hodaessi/%EB%B3%B4%EC%83%81-%ED%8A%B8%EB%9E%9C%EC%9E%AD%EC%85%98-SAGA-%ED%8C%A8%ED%84%B4","SAGA · 일부만 저장됐을 때 되돌리기","메모리에는 일정을 넣었는데 SQLite 저장이 실패하면 방금 넣은 일정은 어떻게 할까? 두 저장소를 한꺼번에 되돌릴 수 없을 때 앞선 작업을 취소하는 예로 소개했다.",["transaction"]],
  ["https://docs.python.org/3/library/functools.html#functools.wraps","Python · functools.wraps와 함수 이름","@tool을 붙인 뒤 __name__을 읽지 못했다. 함수 정보를 보존하는 일반적인 데코레이터와 StructuredTool 객체를 돌려주는 @tool의 차이를 볼 자료다. wraps를 붙이면 해결된다는 뜻은 아니다.",["quality"]],
  ["https://docs.python.org/ko/3.11/library/stdtypes.html#dict.get","Python · 딕셔너리에 키가 없을 때","MCP가 오류를 반환하면 rows가 없어 바로 꺼내는 순간 KeyError가 난다. 키가 없을 때의 기본값을 다루는 예다. 다시 볼 때는 조회 실패까지 빈 일정으로 보이지 않는지도 살펴보자.",["contract"]],
  ["https://postcode.map.kakao.com/guide","카카오 · 우편번호 검색 가이드","사용자가 쓴 주소를 서버에서 해석하다가 후보가 여러 개 나오면 어느 쪽을 고를까? 화면에서 사용자가 직접 주소를 고른 뒤 서버에 넘기는 방법을 제안했다.",["product","contract"]],
  ["https://w3c.github.io/ServiceWorker/#navigator-service-worker-controller","W3C · 서비스 워커가 현재 페이지를 제어하는 조건","모의 API를 켰는데 강력 새로고침 뒤에는 실제 요청이 나갔다. 이때 현재 페이지의 controller가 왜 비어 있을 수 있는지 명세까지 찾아본 사례다.",["double"]],
  ["https://developer.mozilla.org/en-US/docs/Web/API/ServiceWorkerContainer/controller","MDN · 현재 페이지의 controller 확인하기","서비스 워커가 활성 상태인데도 요청은 404였다. 등록 여부만 볼 게 아니라 지금 열린 탭의 요청을 실제로 가로채고 있는지 확인해 보자는 뜻이다.",["double"]],
  ["https://velog.io/@sunmins/%ED%97%B7%EA%B0%88%EB%A6%AC%EB%8A%94-%EC%9D%B8%EC%A6%9D-%EA%B0%9C%EB%85%90-JWT-Bearer-Access-Token-Session-Storage-%EC%A0%95%EB%A6%AC","JWT, Bearer, 액세스 토큰과 세션 구분하기","로그인에 성공했다고 남의 카드까지 볼 수 있어도 될까? 토큰으로 요청한 사람을 확인하는 일과 그 사람이 해당 카드를 볼 권한이 있는지 확인하는 일을 나눠 설명했다.",["auth"]],
  ["https://inpa.tistory.com/entry/WEB-%F0%9F%93%9A-OAuth-20-%EA%B0%9C%EB%85%90-%F0%9F%92%AF-%EC%A0%95%EB%A6%AC","OAuth 2.0 · GitHub에서 어디까지 권한을 받을까?","공개 저장소 내용을 읽기만 하는데 쓰기 권한까지 받아야 할까? 선택한 권한 범위를 면접에서도 직접 설명할 수 있도록 OAuth의 기본 흐름을 함께 보자고 했다.",["auth"]],
  ["https://rarrit.github.io/development/til/dev-ssot/","SSOT · 질문 횟수는 누가 정할까?","AI와 서버는 질문을 두 번으로 제한했는데 화면의 모의 데이터에는 네 번이라고 적혀 있었다. 다음에 횟수가 바뀌면 어디 한 곳만 고쳐도 되는지 물으며 건넸다.",["policy","contract"]],
  ["https://velog.io/@hyun-jii/Spring-Cloud-Config-%EA%B0%9C%EB%85%90-%EB%B0%8F-%EC%84%A4%EC%A0%95-%EB%B0%A9%EB%B2%95","Spring Cloud Config · 설정을 바꾸는 시점","화면에 고정했던 요청 시점을 서버로 옮겼다. 나중에 배포 없이도 이 값을 바꿔야 한다면 어떤 선택지가 있을지 소개했다. 당장 도입해 달라는 요청은 아니었다.",["policy","deploy"]],
  ["https://developers.kakao.com/docs/ko/kakaologin/rest-api#request-code-request-query","카카오 로그인 · 인가 코드 요청 파라미터","로그인 후 code만 받고 있었다. 처음 로그인한 브라우저가 보낸 요청과 짝이 맞는지 확인하려면 어디에 state를 넣어야 하는지 짚었다.",["auth"]],
  ["https://developers.kakao.com/docs/ko/kakaologin/rest-api","카카오 로그인 · 요청부터 콜백까지","프론트와 서버가 로그인 과정을 나눠 맡았다. 처음 보낸 state가 어디로 돌아오고 어느 쪽에서 비교할지 두 담당자가 함께 따라볼 수 있도록 전체 절차를 연결했다.",["auth"]],
  ["https://junho85.github.io/2026/09/23/realtime-stt-six-ways-compared.html","실시간 음성 인식 여섯 가지 비교","모델은 빨리 끝났는데 자막은 왜 늦게 뜰까? 소리를 어디서 끊을지 기다리는 시간도 있었다. 같은 녹음으로 비교한 경험을 들며 확정 자막을 기다리는 동안 부분 자막을 먼저 보여 주자고 했다.",["streaming","product"]],
  ["https://developer.mozilla.org/ko/docs/Web/API/IndexedDB_API/Using_IndexedDB","MDN · IndexedDB 업그레이드","저장소가 이미 있으면 만드는 코드를 건너뛰게 했다. 그런데 그 안에서 새 인덱스도 만든다면 기존 사용자는 인덱스를 언제 받게 될까? 업그레이드 흐름을 다시 보자고 했다.",["migration","index"]],
  ["https://developer.mozilla.org/en-US/docs/Web/API/IDBVersionChangeEvent/oldVersion","MDN · oldVersion으로 이전 버전 확인하기","처음부터 3버전을 연 사람과 2버전에서 넘어온 사람에게 같은 인덱스가 생길까? 저장소가 있는지만 보지 말고 이전 버전에 따라 필요한 변경을 적용하자는 제안이었다.",["migration","index"]],
  ["https://docs.python.org/3/library/asyncio-task.html#asyncio.create_task","Python · 백그라운드 작업의 참조","취소 후 정리를 맡긴 _reap_after_cancel 작업을 만들고 아무 곳에도 보관하지 않았다. 정리가 끝날 때까지 누가 이 작업을 붙잡고 있을지 확인해 보자고 했다.",["concurrency"]],
  ["https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver","MDN · ResizeObserver로 높이 재기","상단 바 높이를 손으로 계산해 5.3rem으로 적었다. 버튼이나 여백을 바꿀 때마다 다시 계산하는 대신 실제 높이가 바뀔 때 측정해 쓰자는 제안이다.",["product"]],
  ["https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED","PostgreSQL · 다른 세션에서 언제 보일까?","한 에이전트가 관찰한 내용을 다른 세션에서 곧바로 읽으려 했다. flush로 SQL을 보냈어도 아직 커밋하지 않았다면 다음 세션에 그 값이 보일지 따져 본 리뷰다.",["transaction","concurrency"]],
  ["https://developers.kakao.com/docs/en/getting-started/security-guideline#state-param","카카오 보안 가이드 · 로그인 요청과 state","프론트에서 인가 코드를 받는 것보다 빠진 검증이 문제였다. 로그인마다 새로 만든 state와 돌아온 값을 비교해 다른 요청의 응답을 받아들이지 않는지 물었다.",["auth"]],
  ["https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html","OWASP · 서버가 외부 주소를 열기 전에","AI를 격리해도 의심스러운 주소를 여는 쪽이 메인 서버라면 위험은 어디에 남을까? 처음 받은 주소뿐 아니라 이동한 목적지와 네트워크에서 허용한 범위도 확인하자는 리뷰였다.",["layer","websecurity"]],
  ["https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html","OWASP · 공식 주소에서 다른 곳으로 이동한다면?","택배사 주소로 시작한 링크가 다른 사이트로 넘어갈 수도 있다. 첫 도메인만 확인한 결과를 보고 사용자가 문자 전체가 안전하다고 오해하지 않을지 물었다.",["product","websecurity"]],
  ["https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html","OWASP · 수집한 값 검증하기","가져온 페이지에 주소나 지시문이 들어 있다면 그대로 다음 도구에 넘겨도 될까? 외부에서 읽은 값이 실제 작업에 쓰이기 전에 무엇을 허용할지 정하자는 맥락이다.",["injection","websecurity"]],
  ["https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html","OWASP · 수집한 내용을 화면에 보여 줄 때","의심스러운 페이지를 분석한 뒤 그 내용을 관리 화면이나 로그 뷰어에 띄운다. 이때 원문이 단순한 글자로 보일지, 브라우저가 HTML로 해석할지 확인하자는 얘기다.",["websecurity"]],
  ["https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html","OWASP · 페이지 안의 지시를 모델이 따른다면?","수집한 글에 있는 명령을 무시하라고 프롬프트에 적는 것만으로 충분할까? 모델이 지시를 따르더라도 코드에서 도구와 대상 범위를 제한하는지 보자는 리뷰다.",["injection","prompt"]],
  ["https://react.dev/reference/react/useEffect#connecting-to-an-external-system","React · 실행이 바뀔 때 연결 정리하기","테스트 화면에서 컴포넌트는 그대로 두고 runId만 A에서 B로 바꾸자 새 SSE 연결이 열리지 않고 A의 완료 표시도 남았다. 분석을 전환할 때 연결과 화면 상태를 함께 정리하자는 의견이었다.",["streaming"]],
  ["https://docs.spring.io/spring-security/reference/servlet/architecture.html#servlet-exceptiontranslationfilter","Spring Security · 예외가 로그인 안내로 바뀌는 과정","CSRF 검증에 실패했는데 사용자에게는 로그인이 필요하다고 나왔다. 인증 정보가 비어 있는 상황에서 어느 필터가 예외를 받아 응답을 바꾸는지 따라가 보자는 뜻이다.",["auth"]],
  ["https://map.kakao.com/link/search/%7B%EA%B2%80%EC%83%89%EC%96%B4%7D","카카오맵 검색 주소 예시","검색 결과가 없을 때 빈 화면만 보여 주기보다 지역과 업종을 묶어 지도 검색으로 이어 주자는 제안이다. 기술 글이 아니라 {검색어} 자리에 실제 검색어를 넣는 예시다.",["product"]],
  ["https://medium.com/@hyeonproject/uec2-or-server-github-action-docker%EB%A1%9C-api-%EC%84%9C%EB%B2%84-%EC%BD%94%EB%93%9C-%EB%B0%B0%ED%8F%AC%ED%95%B4%EB%B3%B4%EA%B8%B0-b16f7864be78","GitHub Actions와 Docker로 EC2에 배포하기","develop에 코드를 올린 뒤 서버에서 매번 직접 이미지를 만들고 실행해야 할까? 이 과정을 자동으로 이어 붙이는 예로 공유했다.",["deploy"]],
  ["https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies","MDN · 로그인 쿠키의 속성","로그인 요청을 보호할 때 HttpOnly를 켜는 것과 요청이 어디서 왔는지 Origin을 확인하는 것은 어떤 차이가 있을까? 쿠키 설정으로 어디까지 막을 수 있는지 살펴보자는 얘기였다.",["auth","websecurity"]],
  ['https://docs.tosspayments.com/blog/what-is-idempotency','토스페이먼츠 · 멱등성이 뭔가요?','같은 일정을 두 번 저장한 상황과 서로 다른 요청이 동시에 들어온 상황은 같지 않다. 요청 키로 막을 일과 DB에서 막을 일을 나눠 볼 때 읽기 좋다.',['concurrency','idempotency']],
  ['https://web.dev/articles/vitals','web.dev · Web Vitals','화면에 최대 개수를 고정해 두면 정책이 바뀔 때 놓치기 쉽다. 그렇다고 서버 응답이 온 뒤 숫자를 뒤늦게 끼워 넣으면 화면이 밀린다. vlwkaos는 이때 볼 지표로 CLS를 소개했다.',['contract','policy']],
  ['https://web.dev/articles/service-worker-lifecycle','web.dev · 서비스 워커의 생명주기','평소에는 모의 API가 응답하는데 강력 새로고침 뒤에만 동작이 달라졌다. youngjewoo는 새로고침 방식과 서비스 워커의 관계를 확인할 자료를 남겼다.',['double','teststrategy']],
  ['https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/web/client/RestClientException.html','Spring · RestClientException','Wordbe는 카카오 로그인에서 난 예외를 전부 같은 400 응답으로 돌려도 되는지 물었다. 서버가 거절한 경우와 응답 자체를 읽지 못한 경우를 구분할 때 참고한 문서다.',['auth','contract']],
  ['https://developers.kakao.com/docs/ko/kakaologin/rest-api#before-you-begin-process','카카오 · REST API로 로그인하기','Wordbe는 코드의 구조만 보기 전에 프론트와 서버를 연결해 로그인부터 동의, 가입까지 직접 해봤는지 물었다.',['auth']]
];
const referenceBook=new Map();
const allowed=/(^|\.)(tistory\.com|velog\.io|medium\.com|github\.io|web\.dev|spring\.io|tosspayments\.com|kakao\.com|owasp\.org|mozilla\.org|python\.org|react\.dev|postgresql\.org|microsoft\.com|martinfowler\.com|baeldung\.com|techblog\.woowahan\.com|docs\.aws\.amazon\.com)$/i;
for(const r of window.MENTOR_ATLAS){
  for(const m of r.body.matchAll(/https?:\/\/[^\s<>"'\x60)\]]+/g)){
    let u;try{u=new URL(m[0].replace(/[.,;:!?*]+$/,''))}catch{continue}
    if(!allowed.test(u.hostname)||u.username||u.password||u.port||u.pathname==='/'||/token|signature|credential/i.test(u.search))continue;
    const url=u.href, line=r.body.slice(r.body.lastIndexOf('\n',m.index-1)+1,m.index);
    const label=line.match(/\[([^\]]{4,100})\]\($/)?.[1];
    const b=referenceBook.get(url)||{url,title:label||u.hostname+u.pathname, sources:[]};
    if(!b.sources.includes(r))b.sources.push(r);referenceBook.set(url,b);
  }
}
const hasMine=book=>book.sources.some(source=>source.author==='bgc8214');
function referenceEntry(book,pick){
  const byline=[...new Set(book.sources.map(source=>
    `${source.author==='bgc8214'?'내 리뷰':'다른 멘토 · '+source.author} · ${source.stage}단계`))];
  const title=book.url.startsWith('https://map.kakao.com/link/search/')
    ? `<strong>카카오맵 검색 주소 예시</strong> <code>${atlasEsc(decodeURI(book.url))}</code>`
    : `<a href="${atlasEsc(book.url)}" target="_blank" rel="noopener noreferrer">${atlasEsc(pick?.[1]||book.title)} ↗</a>`;
  return `<article class="review-note"><small>${atlasEsc(byline.join(' / '))}</small><br>${title}
    ${pick?`<p>${atlasEsc(pick[2])}</p>`:''}
    <details><summary>리뷰 원문 ${book.sources.length}건</summary>${book.sources.map(atlasRow).join('')}</details></article>`;
}
function relatedReading(matches,heading){
  const list=readingPicks.filter(pick=>referenceBook.has(pick[0])&&matches(pick))
    .sort((first,second)=>Number(hasMine(referenceBook.get(second[0])))-Number(hasMine(referenceBook.get(first[0]))));
  return list.length?`<section class="block"><h3>${heading}</h3>${list.map(pick=>referenceEntry(referenceBook.get(pick[0]),pick)).join('')}</section>`:'';
}
function conceptReferences(id){
  return relatedReading(pick=>pick[3].includes(id),'이 주제로 리뷰할 때 건넨 자료');
}
function caseReferences(id){
  const topics={click:'idempotency',policy:'policy','pusan3-29-idempotency':'idempotency'};
  if(topics[id])return relatedReading(pick=>pick[3].includes(topics[id]),'같은 주제의 리뷰에서 건넨 자료');
  if(id==='chungnam2-94-session')return relatedReading(pick=>pick[0].includes('XACT-READ-COMMITTED'),'다른 PR에서 나온 세션 관련 질문');
  return '';
}
function showReferences(){
 const q=document.querySelector('#refQuery').value.trim().toLowerCase(), mode=document.querySelector('#refWho').value;
 const books=[...referenceBook.values()].map(b=>({...b,sources:b.sources.filter(r=>!mode||(r.author==='bgc8214')===(mode==='mine'))})).filter(b=>b.sources.length);
 const found=books.map(b=>[b,readingPicks.find(p=>p[0]===b.url)]).filter(([b,p])=>[b.url,b.title,p?.[1],p?.[2],...b.sources.map(r=>r.author+' '+r.body)].join(' ').toLowerCase().includes(q)).sort(([first],[second])=>Number(hasMine(second))-Number(hasMine(first)));
 const list=document.querySelector('#refList');list.replaceChildren();document.querySelector('#refCount').textContent='서로 다른 자료 '+found.length+'개';
 function page(start){list.insertAdjacentHTML('beforeend',found.slice(start,start+15).map(([b,p])=>referenceEntry(b,p)).join(''));if(start+15<found.length){let next=document.createElement('button');next.textContent='15개 더 보기';next.onclick=()=>{next.remove();page(start+15)};list.append(next)}}
 page(0);
}
document.querySelector('#refQuery').oninput=showReferences;
document.querySelector('#refWho').onchange=showReferences;
setupAtlas();
showReferences();
