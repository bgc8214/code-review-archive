/* 개념 사전 — 리뷰에 나온 기술 개념을 처음 보는 사람 기준으로 설명한다.
   count/teams/p1/p2 는 1·2단계 전체 멘토 리뷰에서 그 개념이 논의된 실제 건수다. */
window.KTC4_CONCEPTS = [

/* ── 동시성·일관성 ────────────────────────────── */
{
  id: "concurrency", group: "동시성·일관성", name: "동시성과 경쟁 조건",
  en: "Concurrency / Race condition",
  count: 25, teams: 11, p1: 11, p2: 14,
  one: "두 요청이 같은 데이터를 동시에 건드리면, 혼자 돌릴 때는 없던 버그가 생긴다.",
  what:
    "서버는 요청을 한 줄로 처리하지 않는다. 여러 요청이 겹쳐 돈다. " +
    "그래서 「읽고 → 판단하고 → 쓰는」 코드 사이에 다른 요청이 끼어들 수 있다. " +
    "예를 들어 좌석 하나를 두고 두 사람이 동시에 예약하면, 둘 다 「빈 좌석」을 읽은 뒤 둘 다 예약을 써서 " +
    "한 좌석이 두 번 팔린다. 이걸 경쟁 조건(race condition)이라 한다.",
  why:
    "테스트에서 거의 안 잡힌다. 혼자 눌러보면 멀쩡하고, 부하가 몰릴 때만 터진다. " +
    "게다가 재현이 어려워 「가끔 이상하다」로 남는다.",
  signs: [
    "합계가 안 맞는다 (재고가 음수, 포인트가 두 번 차감)",
    "같은 작업이 두 번 실행된다 (알림 두 통, 결제 두 번)",
    "로컬에서는 멀쩡한데 배포 후 가끔 틀린다",
  ],
  checks: [
    "읽고-쓰는 사이에 다른 요청이 끼면 깨지는 코드가 있는가",
    "DB 제약(UNIQUE, CHECK)으로 막을 수 있는 건 애플리케이션 if문 대신 DB에 맡겼는가",
    "맡길 수 없다면 락이나 조건부 갱신(WHERE version = ?)을 썼는가",
  ],
  links: [
    { t: "PostgreSQL — 트랜잭션 격리 수준", u: "https://www.postgresql.org/docs/current/transaction-iso.html" },
    { t: "PostgreSQL — 명시적 락", u: "https://www.postgresql.org/docs/current/explicit-locking.html" },
  ],
  cases: ["chungnam2-680-assumption"],
  diagram: `<svg viewBox="0 0 560 150" role="img" aria-label="두 요청이 겹쳐 돌면서 같은 좌석을 두 번 예약하는 타임라인">
<text x="0" y="14" class="d-lbl">요청 A</text><text x="0" y="86" class="d-lbl">요청 B</text>
<rect x="70" y="4" width="110" height="20" rx="4" class="d-box"/><text x="80" y="18" class="d-t">좌석 읽기 → 빈칸</text>
<rect x="300" y="4" width="110" height="20" rx="4" class="d-bad"/><text x="310" y="18" class="d-t">예약 쓰기</text>
<rect x="150" y="76" width="110" height="20" rx="4" class="d-box"/><text x="160" y="90" class="d-t">좌석 읽기 → 빈칸</text>
<rect x="380" y="76" width="110" height="20" rx="4" class="d-bad"/><text x="390" y="90" class="d-t">예약 쓰기</text>
<line x1="0" y1="118" x2="545" y2="118" class="d-axis"/><polygon points="552,118 544,114 544,122" class="d-arrowhead"/>
<text x="0" y="138" class="d-note">시간 →</text>
<text x="300" y="138" class="d-warn">둘 다 "빈칸"을 읽었으므로 한 좌석이 두 번 팔린다</text>
</svg>`,
  code: [{"label": "재고 차감", "lang": "python", "bad": "# 읽고 → 판단하고 → 쓰는 사이에 다른 요청이 끼어든다\nstock = db.query(Item).filter_by(id=item_id).one()\nif stock.count > 0:            # ← A와 B 둘 다 통과\n    stock.count -= 1           # ← 둘 다 차감해서 음수가 된다\n    db.commit()", "good": "# DB가 조건과 갱신을 한 번에 처리한다\nrows = db.execute(\n    update(Item)\n    .where(Item.id == item_id, Item.count > 0)   # 조건을 UPDATE 안으로\n    .values(count=Item.count - 1)\n).rowcount\nif rows == 0:\n    raise OutOfStock()        # 0이면 다른 요청이 먼저 가져간 것"}],
},
{
  id: "idempotency", group: "동시성·일관성", name: "멱등성",
  en: "Idempotency",
  count: 22, teams: 9, p1: 8, p2: 14,
  one: "같은 요청을 두 번 보내도 결과가 한 번 보낸 것과 같아야 한다.",
  what:
    "네트워크는 믿을 수 없다. 사용자가 결제 버튼을 눌렀는데 응답이 안 와서 한 번 더 누르거나, " +
    "클라이언트가 자동 재시도하거나, 큐가 메시지를 두 번 전달할 수 있다. " +
    "이때 서버가 두 번 처리해버리면 결제가 두 번 된다. " +
    "「몇 번을 받아도 결과가 같다」는 성질이 멱등성이다. " +
    "보통 요청마다 고유한 키(Idempotency-Key)를 받아, 이미 처리한 키면 저장해 둔 결과를 그대로 돌려준다.",
  why:
    "재시도는 피할 수 없다. 재시도를 없애는 게 아니라, 재시도해도 안전하게 만드는 쪽이 맞다. " +
    "특히 큐는 대부분 「at-least-once」라 중복 전달을 전제해야 한다.",
  signs: [
    "같은 알림이 두 번 간다",
    "새로고침하면 주문이 하나 더 생긴다",
    "워커가 재시작되면 작업이 처음부터 다시 돈다",
  ],
  checks: [
    "POST로 만드는 자원에 중복 방지 키가 있는가",
    "재시도되는 작업(큐·배치)이 두 번 실행돼도 안전한가",
    "「이미 있으면 그대로 반환」과 「이미 있으면 에러」 중 무엇이 맞는지 정했는가",
  ],
  links: [
    { t: "RFC 9110 — 멱등 메서드", u: "https://www.rfc-editor.org/rfc/rfc9110#name-idempotent-methods" },
    { t: "Stripe — Idempotent requests", u: "https://docs.stripe.com/api/idempotent_requests" },
  ],
  cases: ["pusan3-29-idempotency"],
  diagram: `<svg viewBox="0 0 560 170" role="img" aria-label="응답을 못 받아 재시도했을 때 멱등 키가 중복 결제를 막는 흐름">
<text x="0" y="14" class="d-lbl">클라이언트</text><text x="470" y="14" class="d-lbl">서버</text>
<line x1="60" y1="24" x2="60" y2="150" class="d-axis"/><line x1="500" y1="24" x2="500" y2="150" class="d-axis"/>
<line x1="60" y1="44" x2="492" y2="44" class="d-flow"/><polygon points="500,44 490,40 490,48" class="d-arrowhead"/>
<text x="150" y="38" class="d-t">결제 요청  Idempotency-Key: k1</text>
<rect x="400" y="54" width="130" height="18" rx="4" class="d-box"/><text x="408" y="67" class="d-t">처리 완료 · k1 저장</text>
<line x1="500" y1="88" x2="80" y2="88" class="d-flow d-dash"/><polygon points="60,88 70,84 70,92" class="d-arrowhead"/>
<text x="180" y="82" class="d-warn">응답이 유실됨 ✕</text>
<line x1="60" y1="118" x2="492" y2="118" class="d-flow"/><polygon points="500,118 490,114 490,122" class="d-arrowhead"/>
<text x="150" y="112" class="d-t">같은 요청 재시도  Key: k1  ← 같은 키</text>
<rect x="380" y="128" width="150" height="18" rx="4" class="d-good"/><text x="388" y="141" class="d-t">저장된 결과 그대로 반환</text>
<text x="0" y="164" class="d-note">키가 매번 새로 생성되면 서버는 다른 요청으로 보고 두 번 결제한다</text>
</svg>`,
  code: [{"label": "결제 API", "lang": "python", "bad": "# 재시도마다 새 키를 만들면 멱등성이 성립하지 않는다\ndef pay(order):\n    key = str(uuid4())          # ← 호출할 때마다 달라짐\n    return post('/payments', headers={'Idempotency-Key': key}, json=order)", "good": "# 키는 '사용자 동작' 단위로 한 번 만들고 재시도에 재사용한다\nkey = str(uuid4())              # 버튼을 누른 시점에 1회 생성\n\ndef pay(order, key):\n    return post('/payments', headers={'Idempotency-Key': key}, json=order)\n\n# 서버\nrow = db.get(IdemKey, key)\nif row and row.request_hash == hash(body):\n    return row.response          # 같은 키·같은 요청 → 저장된 결과\nif row:\n    raise Conflict()             # 같은 키·다른 요청 → 거부"}],
},
{
  id: "transaction", group: "동시성·일관성", name: "트랜잭션과 커밋 시점",
  en: "Transaction",
  count: 75, teams: 19, p1: 24, p2: 51,
  one: "여러 번의 쓰기를 「전부 되거나 전부 안 되거나」로 묶는 것.",
  what:
    "주문을 만들면서 재고를 줄여야 한다면, 둘 중 하나만 되면 데이터가 깨진다. " +
    "트랜잭션은 이 둘을 한 덩어리로 묶어, 중간에 실패하면 전부 되돌린다(롤백). " +
    "중요한 건 「어디서 커밋하느냐」다. 보통 요청 하나 = 트랜잭션 하나로 두고, " +
    "커밋 지점을 한 곳에만 두는 규칙을 세운다.",
  why:
    "커밋 지점이 여러 곳에 흩어지면, 일부만 저장된 중간 상태가 남는다. " +
    "더 흔한 사고는 한 요청 안에서 DB 세션(연결)이 둘로 쪼개져 서로 다른 트랜잭션이 되는 것이다. " +
    "이러면 앞에서 쓴 데이터가 뒤에서 안 보인다.",
  signs: [
    "권한 검사 때는 보이던 행이 실제 작업에서는 안 보인다",
    "에러가 났는데 일부 데이터만 저장돼 있다",
    "테스트에서 넣은 데이터가 다른 레이어에서 조회되지 않는다",
  ],
  checks: [
    "한 요청에서 DB 세션이 하나인가 (모듈마다 따로 만들고 있지 않은가)",
    "커밋 지점이 한 곳인가 (서비스? 라우터? 정하고 지키는가)",
    "외부 API 호출을 트랜잭션 안에 넣지 않았는가 (커넥션을 오래 잡는다)",
  ],
  links: [
    { t: "PostgreSQL — 트랜잭션", u: "https://www.postgresql.org/docs/current/tutorial-transactions.html" },
    { t: "SQLAlchemy — 세션 기본", u: "https://docs.sqlalchemy.org/en/20/orm/session_basics.html" },
  ],
  cases: ["chungnam2-94-session"],
  code: [{"label": "FastAPI 세션 의존성", "lang": "python", "bad": "# maps/deps.py, pins/deps.py … 모듈마다 따로 정의\n# 본문이 같아도 '다른 함수'라 의존성 캐시가 각각 돈다\ndef get_db_session():\n    yield from get_db()          # ← 한 요청에서 세션이 2개 생긴다", "good": "# common/database.py 한 곳에만 두고 모든 모듈이 import\nfrom common.database import get_db_session\n\[email]('/pins')\ndef list_pins(db: Session = Depends(get_db_session)):   # 같은 함수 객체\n    ...                           # 권한 검사와 작업이 같은 트랜잭션"}],
},
{
  id: "lock", group: "동시성·일관성", name: "락 — 비관적 vs 낙관적",
  en: "Pessimistic / Optimistic locking",
  count: 49, teams: 15, p1: 13, p2: 36,
  one: "충돌을 미리 막을 것인가, 충돌이 나면 되돌릴 것인가.",
  what:
    "비관적 락은 「건드리기 전에 잠근다」다 (SELECT … FOR UPDATE). 확실하지만 기다리는 요청이 생긴다. " +
    "낙관적 락은 「일단 하고, 그 사이 바뀌었으면 실패시킨다」다. " +
    "행마다 version 숫자를 두고 UPDATE … WHERE version = 3 으로 쓴 뒤, " +
    "갱신된 행이 0개면 누군가 먼저 바꾼 것이므로 409로 돌려준다.",
  why:
    "충돌이 드물면 낙관적 락이 훨씬 빠르다. 충돌이 잦거나 돈이 걸린 일이면 비관적 락이 안전하다. " +
    "둘 다 안 쓰면 마지막에 쓴 사람이 이긴다(lost update).",
  signs: ["동시에 편집하면 먼저 저장한 내용이 조용히 사라진다", "재고·잔액 계산이 가끔 어긋난다"],
  checks: [
    "같은 행을 여러 사람이 고칠 수 있는가",
    "그렇다면 version이나 updated_at으로 조건부 갱신을 하는가",
    "409를 받은 클라이언트가 무엇을 해야 하는지 정했는가",
  ],
  links: [
    { t: "PostgreSQL — SELECT FOR UPDATE", u: "https://www.postgresql.org/docs/current/sql-select.html#SQL-FOR-UPDATE-SHARE" },
    { t: "SQLAlchemy — 버전 컬럼", u: "https://docs.sqlalchemy.org/en/20/orm/versioning.html" },
  ],
  code: [{"label": "동시 수정 제어", "lang": "sql", "bad": "-- 아무 제어가 없으면 나중에 쓴 쪽이 먼저 쓴 내용을 덮는다 (lost update)\nSELECT * FROM docs WHERE id = 1;\nUPDATE docs SET body = '...' WHERE id = 1;", "good": "-- 낙관적 락 : 읽은 시점의 version 이 그대로일 때만 쓴다\nUPDATE docs SET body = '...', version = version + 1\nWHERE id = 1 AND version = 3;\n-- 갱신된 행이 0이면 그 사이 누가 고친 것 → 409 로 알린다\n\n-- 비관적 락 : 돈이 걸린 일처럼 충돌이 잦으면\nSELECT * FROM docs WHERE id = 1 FOR UPDATE;"}],
},

/* ── 데이터 ──────────────────────────────────── */
{
  id: "nplus1", group: "데이터", name: "N+1 쿼리",
  en: "N+1 query problem",
  count: 3, teams: 3, p1: 0, p2: 3,
  one: "목록 10개를 불러오려고 쿼리를 11번 날리는 것.",
  what:
    "글 목록을 가져온 뒤(1번), 각 글의 작성자를 글마다 한 번씩 조회하면(N번) 총 N+1번이 나간다. " +
    "ORM이 연관 데이터를 「필요할 때 가져오는」(lazy loading) 기본 동작 때문에 코드만 봐서는 안 보인다. " +
    "해결은 미리 join해서 한 번에 가져오는 것(fetch join, selectinload).",
  why: "데이터가 10건일 땐 괜찮다가 1,000건이 되면 그대로 1,001번이 나간다. 성능이 선형으로 무너진다.",
  signs: ["목록 API만 유독 느리다", "로그에 같은 모양 쿼리가 수십 줄 반복된다"],
  checks: ["개발 중 SQL 로그를 켜 두는가", "목록 조회에서 연관 엔티티를 쓰는가, 그렇다면 한 번에 가져오는가"],
  links: [
    { t: "SQLAlchemy — 관계 로딩 전략", u: "https://docs.sqlalchemy.org/en/20/orm/queryguide/relationships.html" },
    { t: "Hibernate — 공식 문서", u: "https://hibernate.org/orm/documentation/" },
  ],
  diagram: `<svg viewBox="0 0 560 120" role="img" aria-label="N+1 쿼리와 join 한 번의 비교">
<text x="0" y="16" class="d-lbl">lazy loading</text>
<rect x="110" y="4" width="34" height="18" rx="3" class="d-box"/><text x="117" y="17" class="d-t">목록</text>
<g class="d-bad-g">
<rect x="152" y="4" width="20" height="18" rx="3"/><rect x="176" y="4" width="20" height="18" rx="3"/>
<rect x="200" y="4" width="20" height="18" rx="3"/><rect x="224" y="4" width="20" height="18" rx="3"/>
<rect x="248" y="4" width="20" height="18" rx="3"/><rect x="272" y="4" width="20" height="18" rx="3"/>
<rect x="296" y="4" width="20" height="18" rx="3"/><rect x="320" y="4" width="20" height="18" rx="3"/>
<rect x="344" y="4" width="20" height="18" rx="3"/><rect x="368" y="4" width="20" height="18" rx="3"/>
</g>
<text x="400" y="17" class="d-warn">쿼리 1 + 10회</text>
<text x="0" y="62" class="d-lbl">fetch join</text>
<rect x="110" y="50" width="100" height="18" rx="3" class="d-good"/><text x="117" y="63" class="d-t">목록 + 작성자</text>
<text x="400" y="63" class="d-note">쿼리 1회</text>
<text x="0" y="104" class="d-note">목록이 1,000건이 되면 위는 1,001회가 된다 — 코드는 그대로인데 성능만 무너진다</text>
</svg>`,
  code: [{"label": "목록 조회", "lang": "python", "bad": "posts = db.query(Post).all()        # 쿼리 1회\nfor p in posts:\n    print(p.author.name)            # 접근할 때마다 쿼리 1회씩 추가", "good": "from sqlalchemy.orm import selectinload\n\nposts = db.query(Post).options(\n    selectinload(Post.author)       # 연관 데이터를 미리 가져온다\n).all()\nfor p in posts:\n    print(p.author.name)            # 추가 쿼리 없음"}],
},
{
  id: "index", group: "데이터", name: "인덱스",
  en: "Database index",
  count: 19, teams: 7, p1: 8, p2: 11,
  one: "책 뒤의 찾아보기. 없으면 처음부터 끝까지 읽는다.",
  what:
    "WHERE·ORDER BY·JOIN에 쓰이는 컬럼에 인덱스가 없으면 DB는 전체 테이블을 훑는다(Seq Scan). " +
    "복합 인덱스는 순서가 중요하다 — (a, b) 인덱스는 a 조건엔 쓰이지만 b만으로는 못 쓴다. " +
    "유니크 인덱스는 성능 도구이자 동시성 안전장치다(중복 삽입을 DB가 막는다).",
  why: "인덱스 없이도 개발 중엔 빠르다. 데이터가 쌓여야 느려지므로 발견이 늦다.",
  signs: ["데이터가 늘수록 특정 쿼리만 급격히 느려진다", "EXPLAIN에 Seq Scan이 보인다"],
  checks: ["자주 거는 조건에 인덱스가 있는가", "복합 인덱스의 컬럼 순서가 실제 쿼리와 맞는가", "쓰기가 잦은 테이블에 인덱스를 과하게 달지 않았는가"],
  links: [{ t: "PostgreSQL — 인덱스", u: "https://www.postgresql.org/docs/current/indexes.html" },
          { t: "PostgreSQL — EXPLAIN 사용법", u: "https://www.postgresql.org/docs/current/using-explain.html" }],
  code: [{"label": "느린 조회 진단", "lang": "sql", "bad": "-- 조건 컬럼에 인덱스가 없으면 전체를 훑는다\nEXPLAIN SELECT * FROM logs WHERE user_id = 42 ORDER BY created_at DESC;\n--  Seq Scan on logs  (rows=2,400,000)   ← 전부 읽는 중", "good": "-- 조건 + 정렬을 함께 덮는 복합 인덱스 (순서가 중요하다)\nCREATE INDEX idx_logs_user_created ON logs (user_id, created_at DESC);\n\nEXPLAIN SELECT * FROM logs WHERE user_id = 42 ORDER BY created_at DESC;\n--  Index Scan using idx_logs_user_created"}],
},
{
  id: "migration", group: "데이터", name: "스키마 마이그레이션",
  en: "Schema migration",
  count: 44, teams: 14, p1: 12, p2: 32,
  one: "DB 구조를 코드처럼 버전 관리하고, 순서대로 적용하는 것.",
  what:
    "테이블을 바꾸면 그 변경을 파일로 남기고(Alembic, Flyway), 환경마다 같은 순서로 적용한다. " +
    "이미 머지된 마이그레이션 파일은 고치면 안 된다 — 남의 DB엔 이미 적용돼 있어 다시 돌지 않는다. " +
    "고칠 게 있으면 새 파일을 추가한다.",
  why: "손으로 ALTER TABLE을 치면 로컬·스테이징·운영의 구조가 조용히 달라진다.",
  signs: ["내 로컬에선 되는데 서버에서 컬럼이 없다고 한다", "마이그레이션 충돌로 배포가 막힌다"],
  checks: ["적용된 마이그레이션을 수정하지 않는 규칙이 있는가", "CI가 마이그레이션을 실제로 적용해 보는가", "되돌리기(down)가 필요한지 정했는가"],
  links: [{ t: "Alembic 튜토리얼", u: "https://alembic.sqlalchemy.org/en/latest/tutorial.html" },
          { t: "Flyway — 공식 문서", u: "https://documentation.red-gate.com/flyway" }],
  cases: ["pusan3-29-policy-vs-db"],
  code: [{"label": "적용된 파일 수정", "lang": "python", "bad": "# 이미 머지된 0007_add_email.py 를 열어서 고친다\n-  sa.Column('email', sa.String(100))\n+  sa.Column('email', sa.String(255))\n# 남의 DB 에는 이미 적용돼 있어 다시 돌지 않는다 → 환경마다 구조가 달라진다", "good": "# 새 파일을 추가한다\n# 0012_widen_email.py\ndef upgrade():\n    op.alter_column('users', 'email', type_=sa.String(255))\n\n# CI 에서 실제로 적용해 본다\n#   alembic upgrade head && alembic downgrade -1 && alembic upgrade head"}],
},

/* ── 신뢰성 ──────────────────────────────────── */
{
  id: "retry", group: "신뢰성", name: "재시도와 백오프",
  en: "Retry / Exponential backoff",
  count: 118, teams: 19, p1: 24, p2: 94,
  one: "실패하면 다시 시도하되, 점점 간격을 늘리며 횟수를 정해둔다.",
  what:
    "외부 API는 일시적으로 실패한다. 바로 다시 부르면 상대가 더 힘들어지므로 " +
    "1초 → 2초 → 4초처럼 간격을 늘린다(지수 백오프). 여러 클라이언트가 동시에 같은 간격으로 " +
    "재시도하면 또 몰리므로 무작위 지연(jitter)을 섞는다. 상한도 반드시 둔다.",
  why:
    "재시도를 안 하면 사용자가 손해를 보고, 상한 없이 하면 비용이 폭주하고 상대 서비스를 죽인다. " +
    "그리고 재시도하려면 그 작업이 멱등해야 한다.",
  signs: ["외부 장애 때 우리 서버도 같이 죽는다", "LLM 비용이 예상의 몇 배로 나온다"],
  checks: [
    "재시도 상한이 있는가",
    "무엇이 재시도 대상인지 구분했는가 (타임아웃은 재시도, 400은 재시도 금지)",
    "재시도되는 작업이 멱등한가",
  ],
  links: [
    { t: "AWS — 재시도와 지터", u: "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/" },
    { t: "Google SRE — 과부하 다루기", u: "https://sre.google/sre-book/handling-overload/" },
  ],
  cases: ["pusan3-29-idempotency", "pusan3-29-tool-failure"],
  diagram: `<svg viewBox="0 0 560 110" role="img" aria-label="지수 백오프로 재시도 간격이 벌어지는 모습">
<line x1="30" y1="60" x2="545" y2="60" class="d-axis"/><polygon points="552,60 544,56 544,64" class="d-arrowhead"/>
<g class="d-tick"><line x1="40" y1="52" x2="40" y2="68"/><line x1="80" y1="52" x2="80" y2="68"/><line x1="160" y1="52" x2="160" y2="68"/><line x1="320" y1="52" x2="320" y2="68"/></g>
<text x="30" y="44" class="d-t">시도1</text><text x="70" y="44" class="d-t">시도2</text><text x="150" y="44" class="d-t">시도3</text><text x="310" y="44" class="d-t">시도4</text>
<text x="52" y="84" class="d-note">1초</text><text x="110" y="84" class="d-note">2초</text><text x="228" y="84" class="d-note">4초</text>
<text x="350" y="64" class="d-warn">상한에 도달하면 멈추고 사용자에게 알린다</text>
<text x="0" y="104" class="d-note">여러 클라이언트가 같은 간격으로 재시도하면 또 몰리므로 무작위 지연(jitter)을 섞는다</text>
</svg>`,
  code: [{"label": "외부 호출 재시도", "lang": "python", "bad": "while True:                      # 상한이 없다\n    try:\n        return call_api()\n    except Exception:\n        continue                 # 즉시 재시도 → 상대 서비스를 더 밀어붙인다", "good": "import random, time\n\nfor attempt in range(5):         # 상한을 둔다\n    try:\n        return call_api(timeout=3)\n    except Timeout:              # 재시도할 것\n        wait = (2 ** attempt) + random.uniform(0, 0.5)   # 지수 + 지터\n        time.sleep(wait)\n    except BadRequest:           # 재시도하면 안 되는 것\n        raise\nraise RetryExhausted()"}],
},
{
  id: "timeout", group: "신뢰성", name: "타임아웃",
  en: "Timeout",
  count: 46, teams: 18, p1: 14, p2: 32,
  one: "기다릴 시간을 정해두지 않으면, 영원히 기다린다.",
  what:
    "HTTP 클라이언트 대부분은 기본 타임아웃이 없거나 아주 길다. " +
    "외부 API가 응답하지 않으면 우리 쪽 워커·커넥션이 그만큼 묶인다. " +
    "묶인 자원이 쌓이면 그 서비스 전체가 멈춘다. LLM 호출처럼 느린 작업일수록 상한이 필요하다.",
  why: "장애는 「에러가 나는 것」보다 「응답이 안 오는 것」이 더 위험하다. 전자는 바로 알지만 후자는 조용히 번진다.",
  signs: ["외부 서비스가 느려지면 우리 API 전체가 느려진다", "워커가 모두 점유된 채 아무 일도 안 한다"],
  checks: [
    "모든 외부 호출에 타임아웃이 있는가 (연결·읽기 각각)",
    "그 값이 사용자 대기 한계보다 짧은가",
    "타임아웃 났을 때 사용자에게 뭐라고 할지 정했는가",
  ],
  links: [
    { t: "httpx — 타임아웃", u: "https://www.python-httpx.org/advanced/timeouts/" },
    { t: "AWS — 타임아웃 설정", u: "https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/" },
  ],
  cases: ["pusan3-29-tool-failure"],
  code: [{"label": "외부 호출", "lang": "python", "bad": "resp = httpx.post(url, json=payload)   # 타임아웃 없음\n# 상대가 응답하지 않으면 이 워커는 영원히 묶인다", "good": "timeout = httpx.Timeout(connect=3.0, read=20.0, write=5.0, pool=3.0)\nresp = httpx.post(url, json=payload, timeout=timeout)\n\n# 걸음 수 제한은 시간 제한이 아니다 — 전체 마감도 따로 둔다\ndeadline = time.monotonic() + 20\nwhile steps < MAX_STEPS and time.monotonic() < deadline:\n    ..."}],
},
{
  id: "queue", group: "신뢰성", name: "큐와 백그라운드 작업",
  en: "Message queue / Background worker",
  count: 95, teams: 20, p1: 20, p2: 75,
  one: "오래 걸리는 일은 요청 안에서 하지 않고, 따로 떼어 돌린다.",
  what:
    "영상 분석이나 LLM 호출처럼 수십 초 걸리는 일을 HTTP 요청 안에서 처리하면 " +
    "사용자는 멈춘 화면을 보고, 타임아웃이 나면 그 작업은 통째로 사라진다. " +
    "대신 「작업을 큐에 넣고 작업 ID를 즉시 반환 → 워커가 처리 → 클라이언트가 상태를 조회」로 나눈다. " +
    "대부분의 큐는 at-least-once라 같은 메시지를 두 번 줄 수 있다.",
  why: "서버 재시작·배포 때 진행 중이던 작업이 어떻게 되는지가 설계의 핵심이다. 큐에 있으면 살아남고, 메모리에 있으면 사라진다.",
  signs: ["배포하면 진행 중이던 분석이 사라진다", "요청이 30초 넘게 걸려 게이트웨이가 끊는다"],
  checks: [
    "작업 상태(대기·진행·성공·실패)를 DB에 남기는가",
    "워커가 죽었다 살아나면 이어서 하는가, 처음부터 하는가",
    "중복 전달돼도 안전한가 (멱등성)",
  ],
  links: [
    { t: "Celery — 작업 실행", u: "https://docs.celeryq.dev/en/stable/userguide/tasks.html" },
    { t: "FastAPI — BackgroundTasks의 한계", u: "https://fastapi.tiangolo.com/tutorial/background-tasks/" },
  ],
  diagram: `<svg viewBox="0 0 560 150" role="img" aria-label="요청 안에서 처리하는 방식과 큐에 넣고 작업 ID를 반환하는 방식 비교">
<text x="0" y="16" class="d-lbl">요청 안에서</text>
<rect x="110" y="4" width="300" height="20" rx="4" class="d-bad"/><text x="122" y="18" class="d-t">HTTP 요청 ─ 영상 분석 40초 ─ 응답</text>
<text x="420" y="18" class="d-warn">게이트웨이가 끊음</text>
<text x="0" y="70" class="d-lbl">큐로 분리</text>
<rect x="110" y="58" width="92" height="20" rx="4" class="d-good"/><text x="120" y="72" class="d-t">작업 ID 반환</text>
<text x="210" y="72" class="d-note">0.1초</text>
<rect x="260" y="58" width="150" height="20" rx="4" class="d-box"/><text x="272" y="72" class="d-t">워커가 처리 (재시도 가능)</text>
<rect x="110" y="88" width="300" height="18" rx="4" class="d-box"/><text x="122" y="101" class="d-t">클라이언트가 상태 조회 · 진행률 표시</text>
<text x="0" y="134" class="d-note">배포로 서버가 재시작돼도 큐에 있으면 살아남는다 — 메모리에 있으면 사라진다</text>
</svg>`,
  code: [{"label": "오래 걸리는 작업", "lang": "python", "bad": "@router.post('/analyze')\ndef analyze(video: UploadFile):\n    result = run_llm_pipeline(video)   # 40초. 타임아웃이면 통째로 사라진다\n    return result", "good": "@router.post('/analyze')\ndef analyze(video: UploadFile):\n    job = Job.create(status='pending')  # 상태를 DB에 남긴다\n    analyze_task.delay(job.id)          # 큐에 넣고 즉시 반환\n    return {'job_id': job.id}\n\[email](bind=True, max_retries=3)\ndef analyze_task(self, job_id):\n    if Job.get(job_id).status == 'done':\n        return                          # 중복 전달 대비 (at-least-once)\n    ..."}],
},
{
  id: "cache", group: "신뢰성", name: "캐시와 무효화",
  en: "Caching / Invalidation",
  count: 32, teams: 14, p1: 9, p2: 23,
  one: "빠르게 하려고 복사본을 두는 일. 어려운 건 지우는 타이밍이다.",
  what:
    "같은 질문에 같은 답이면 저장해 두고 재사용한다. 문제는 원본이 바뀌었을 때다. " +
    "만료 시간(TTL)으로 「조금 낡아도 괜찮다」를 정하거나, 바뀔 때 직접 지운다(무효화). " +
    "캐시 키에 무엇을 넣느냐도 중요하다 — 사용자별 데이터인데 키에 사용자를 안 넣으면 남의 데이터가 보인다.",
  why: "캐시 버그는 「틀린 데이터를 빠르게 주는」 형태라, 느린 것보다 나쁘다.",
  signs: ["로그아웃했는데 이전 사용자 정보가 보인다", "수정했는데 화면이 그대로다"],
  checks: ["캐시 키에 사용자·권한이 들어가는가", "원본이 바뀔 때 지우는가, TTL로 버티는가", "캐시가 죽어도 서비스가 도는가"],
  links: [{ t: "MDN — HTTP 캐싱", u: "https://developer.mozilla.org/ko/docs/Web/HTTP/Caching" }],
  code: [{"label": "캐시 키", "lang": "python", "bad": "@cache(ttl=300)\ndef get_dashboard():            # 키에 사용자가 없다\n    return build_for(current_user)   # ← 남의 대시보드가 보인다", "good": "@cache(ttl=300, key=lambda uid: f'dashboard:{uid}:v2')\ndef get_dashboard(uid: str):    # 사용자별로 키를 나눈다\n    return build_for(uid)\n\n# 원본이 바뀌면 지운다\ndef on_profile_update(uid):\n    cache.delete(f'dashboard:{uid}:v2')"}],
},

/* ── 웹·API ─────────────────────────────────── */
{
  id: "di", group: "웹·API", name: "의존성 주입",
  en: "Dependency Injection",
  count: 22, teams: 12, p1: 9, p2: 13,
  one: "필요한 걸 직접 만들지 않고 밖에서 받는 것.",
  what:
    "함수 안에서 DB 연결을 직접 만들면 테스트할 때 바꿔 끼울 수 없다. " +
    "대신 「DB 세션을 주세요」라고 선언하고 프레임워크가 넣어주게 한다. " +
    "FastAPI는 Depends()로, Spring은 생성자 주입으로 한다. " +
    "FastAPI에서 특히 알아둘 점 — 의존성 캐시는 요청 단위이되 <b>함수 객체 단위</b>로 동작한다. " +
    "본문이 똑같아도 다른 함수면 다른 의존성이라 각각 실행된다.",
  why: "주입을 쓰면 테스트에서 가짜를 끼울 수 있고, 자원의 생애주기를 한 곳에서 관리할 수 있다.",
  signs: ["테스트하려면 실제 DB가 떠 있어야 한다", "한 요청에서 커넥션을 여러 개 잡는다"],
  checks: [
    "공용 자원(DB 세션, 설정, 클라이언트)을 한 곳에서 정의해 공유하는가",
    "같은 역할의 의존성을 모듈마다 중복 정의하고 있지 않은가",
  ],
  links: [
    { t: "FastAPI — Dependencies", u: "https://fastapi.tiangolo.com/tutorial/dependencies/" },
    { t: "FastAPI — yield를 쓰는 의존성", u: "https://fastapi.tiangolo.com/tutorial/dependencies/dependencies-with-yield/" },
    { t: "Spring — 의존성 주입", u: "https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html" },
  ],
  cases: ["chungnam2-94-session"],
  code: [{"label": "FastAPI 의존성", "lang": "python", "bad": "@router.get('/items')\ndef list_items():\n    db = SessionLocal()             # 함수가 직접 만든다\n    try:\n        return db.query(Item).all() # 테스트에서 바꿔 끼울 수 없다\n    finally:\n        db.close()", "good": "def get_db_session():               # 생애주기를 한 곳에서 관리\n    db = SessionLocal()\n    try:\n        yield db\n    finally:\n        db.close()\n\[email]('/items')\ndef list_items(db: Session = Depends(get_db_session)):\n    return db.query(Item).all()     # 테스트에선 dependency_overrides 로 교체"}],
},
{
  id: "auth", group: "웹·API", name: "인증과 인가",
  en: "Authentication / Authorization",
  count: 171, teams: 22, p1: 64, p2: 107,
  one: "인증은 「누구인가」, 인가는 「무엇을 해도 되는가」. 전체 리뷰에서 가장 많이 논의된 주제다.",
  what:
    "인증은 로그인으로 신원을 확인하는 것, 인가는 그 사람이 이 자원에 접근할 권한이 있는지 보는 것이다. " +
    "토큰을 어디 두느냐(쿠키 vs 로컬스토리지), 만료와 갱신을 어떻게 하느냐, " +
    "그리고 인가 검사를 어느 층에서 하느냐(라우터 vs 서비스)가 반복해서 다뤄졌다.",
  why:
    "인증만 하고 인가를 빠뜨리는 사고가 가장 흔하다. 로그인한 사용자가 URL의 id만 바꿔서 " +
    "남의 데이터를 보는 것(IDOR)이 대표적이다.",
  signs: ["id를 바꾸면 남의 자원이 보인다", "토큰 만료 후 동작이 제각각이다"],
  checks: [
    "조회·수정 API마다 「이 사용자의 것인가」를 확인하는가",
    "그 검사를 한 곳에 모았는가, 라우터마다 복붙했는가",
    "토큰 저장 위치의 트레이드오프를 알고 골랐는가 (XSS vs CSRF)",
  ],
  links: [
    { t: "OWASP — 접근 통제 치트시트", u: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" },
    { t: "OWASP Top 10 — 취약한 접근 통제", u: "https://owasp.org/Top10/A01_2021-Broken_Access_Control/" },
  ],
  cases: ["pusan3-29-decompose"],
  diagram: `<svg viewBox="0 0 560 150" role="img" aria-label="인증은 통과했지만 인가를 빠뜨려 남의 자원이 보이는 흐름">
<rect x="0" y="30" width="96" height="40" rx="6" class="d-box"/><text x="14" y="55" class="d-t">로그인 사용자</text>
<line x1="96" y1="50" x2="152" y2="50" class="d-flow"/><polygon points="160,50 150,46 150,54" class="d-arrowhead"/>
<rect x="160" y="30" width="110" height="40" rx="6" class="d-good"/><text x="172" y="48" class="d-t">인증 — 누구인가</text><text x="172" y="63" class="d-note">토큰 유효함 ✓</text>
<line x1="270" y1="50" x2="326" y2="50" class="d-flow"/><polygon points="334,50 324,46 324,54" class="d-arrowhead"/>
<rect x="334" y="30" width="118" height="40" rx="6" class="d-bad"/><text x="346" y="48" class="d-t">인가 — 해도 되나</text><text x="346" y="63" class="d-warn">검사 없음 ✕</text>
<line x1="452" y1="50" x2="508" y2="50" class="d-flow"/><polygon points="516,50 506,46 506,54" class="d-arrowhead"/>
<text x="470" y="30" class="d-warn">GET /children/999</text>
<text x="0" y="104" class="d-warn">토큰이 유효하다는 것과 그 자원이 내 것이라는 것은 다른 문제다 (IDOR)</text>
<text x="0" y="128" class="d-note">URL의 id만 바꿔 남의 데이터를 읽는 사고가 이 구간에서 가장 흔하다</text>
</svg>`,
  code: [{"label": "소유권 검사", "lang": "python", "bad": "@router.get('/children/{child_id}/records')\ndef get_records(child_id: str, user = Depends(current_user)):\n    # 로그인은 확인했다. 그런데 '이 아이가 내 아이인지'는 안 봤다\n    return db.query(Record).filter_by(child_id=child_id).all()", "good": "def owned_child(child_id: str, user = Depends(current_user)) -> Child:\n    child = db.get(Child, child_id)\n    if not child or not has_guardian(child, user):\n        raise HTTPException(404)        # 403 대신 404 — 존재 여부도 숨긴다\n    return child\n\[email]('/children/{child_id}/records')\ndef get_records(child = Depends(owned_child)):\n    return db.query(Record).filter_by(child_id=child.id).all()"}],
},
{
  id: "cors", group: "웹·API", name: "CORS와 보안 헤더",
  en: "CORS / Security headers",
  count: 17, teams: 9, p1: 9, p2: 8,
  one: "브라우저가 「다른 출처로 요청해도 되는지」 서버에 먼저 물어보는 규칙.",
  what:
    "브라우저는 기본적으로 다른 출처(도메인·포트가 다른 곳)로의 요청 결과를 막는다. " +
    "서버가 Access-Control-Allow-Origin으로 허용해야 읽을 수 있다. " +
    "쿠키를 함께 보내려면 credentials를 켜야 하고, 그때는 Origin을 *로 둘 수 없다. " +
    "CORS는 보안 기능이 아니라 브라우저의 제약이다 — 서버 간 호출은 CORS와 무관하다.",
  why: "프론트 개발 초반에 반드시 부딪히는데, 급해서 모든 출처를 허용해 두고 그대로 배포되는 일이 잦다.",
  signs: ["콘솔에 CORS 에러가 뜬다", "로컬은 되는데 배포하면 요청이 막힌다"],
  checks: ["운영에서 허용 출처가 구체적으로 적혀 있는가", "credentials를 쓰면서 * 를 쓰고 있지 않은가"],
  links: [{ t: "MDN — CORS", u: "https://developer.mozilla.org/ko/docs/Web/HTTP/CORS" },
          { t: "FastAPI — CORS 설정", u: "https://fastapi.tiangolo.com/tutorial/cors/" }],
  code: [{"label": "CORS 설정", "lang": "python", "bad": "app.add_middleware(CORSMiddleware,\n    allow_origins=['*'],          # 급해서 전부 허용\n    allow_credentials=True)       # ← 쿠키와 '*' 는 함께 쓸 수 없다", "good": "ORIGINS = settings.allowed_origins   # 환경별로 구체적으로\n# 예: ['https://app.example.com', 'http://localhost:5173']\n\napp.add_middleware(CORSMiddleware,\n    allow_origins=ORIGINS,\n    allow_credentials=True,\n    allow_methods=['GET', 'POST', 'PATCH', 'DELETE'],\n    allow_headers=['Authorization', 'Content-Type', 'Idempotency-Key'])"}],
},
{
  id: "streaming", group: "웹·API", name: "스트리밍과 실시간",
  en: "SSE / WebSocket",
  count: 104, teams: 18, p1: 25, p2: 79,
  one: "결과를 다 만들고 한 번에 주는 대신, 만들어지는 대로 흘려보내는 것.",
  what:
    "LLM이 답을 20초 걸려 만든다면, 다 될 때까지 빈 화면을 보여줄 게 아니라 토큰이 나오는 대로 보낸다. " +
    "서버→클라이언트 단방향이면 SSE(Server-Sent Events)가 간단하고, " +
    "양방향이 필요하면 WebSocket을 쓴다. 중간 프록시(nginx)가 버퍼링하면 스트리밍이 죽으므로 설정이 필요하다.",
  why: "체감 속도가 완전히 달라진다. 같은 20초라도 글자가 나오기 시작하면 기다릴 만해진다.",
  signs: ["스트리밍을 붙였는데 로컬만 되고 배포하면 한 번에 온다(프록시 버퍼링)", "연결이 끊기면 복구가 안 된다"],
  checks: ["프록시·로드밸런서가 버퍼링을 끄도록 설정했는가", "끊겼을 때 재연결과 이어받기를 정했는가", "진행 상황을 사용자에게 글로 알려주는가"],
  links: [{ t: "MDN — Server-Sent Events", u: "https://developer.mozilla.org/ko/docs/Web/API/Server-sent_events/Using_server-sent_events" },
          { t: "FastAPI — StreamingResponse", u: "https://fastapi.tiangolo.com/advanced/custom-response/#streamingresponse" }],
  code: [{"label": "LLM 응답 스트리밍", "lang": "python", "bad": "@router.post('/chat')\nasync def chat(msg: str):\n    full = await llm.complete(msg)   # 20초 동안 빈 화면\n    return {'text': full}", "good": "@router.post('/chat')\nasync def chat(msg: str):\n    async def gen():\n        async for token in llm.stream(msg):\n            yield f'data: {json.dumps({\"t\": token})}\\n\\n'\n        yield 'data: [DONE]\\n\\n'\n    return StreamingResponse(gen(), media_type='text/event-stream',\n                             headers={'X-Accel-Buffering': 'no'})\n# nginx 가 버퍼링하면 스트리밍이 죽는다 — proxy_buffering off 도 함께"}],
},
{
  id: "contract", group: "웹·API", name: "API 계약과 파괴적 변경",
  en: "API contract / Breaking change",
  count: 141, teams: 21, p1: 48, p2: 93,
  one: "응답 형식은 약속이다. 바꾸면 쓰는 쪽이 깨진다.",
  what:
    "프론트와 백엔드가 나뉘면 「어떤 요청에 어떤 응답」이 계약이 된다. " +
    "필드 이름을 바꾸거나 없애는 건 파괴적 변경이라, 양쪽을 같이 배포하거나 " +
    "한동안 둘 다 내보내다가 지워야 한다. OpenAPI로 계약을 문서가 아니라 파일로 두면 " +
    "변경을 기계가 비교할 수 있다.",
  why: "여러 모듈이 같은 DTO를 쓰면, 한 PR이 바꾼 계약이 다른 PR의 코드를 깬다. 각각은 통과했는데 합치면 빌드가 안 되는 상황이 여기서 나온다.",
  signs: ["머지하고 나니 컴파일이 안 된다", "프론트에서 undefined가 뜬다"],
  checks: ["공유 DTO를 바꾸는 PR은 머지 직전에 최신 base로 빌드해 보는가", "계약 변경을 PR 제목에 표시하는가"],
  links: [{ t: "OpenAPI 명세", u: "https://swagger.io/specification/" }],
  cases: ["chungnam3-32-compile"],
  diagram: `<svg viewBox="0 0 560 160" role="img" aria-label="expand contract 방식으로 필드를 안전하게 교체하는 3단계">
<rect x="0" y="16" width="168" height="52" rx="6" class="d-box"/>
<text x="14" y="36" class="d-t">1. expand</text><text x="14" y="52" class="d-note">새 필드를 추가한다</text><text x="14" y="64" class="d-note">failure · failureCode 둘 다</text>
<line x1="168" y1="42" x2="188" y2="42" class="d-flow"/><polygon points="196,42 186,38 186,46" class="d-arrowhead"/>
<rect x="196" y="16" width="168" height="52" rx="6" class="d-box"/>
<text x="210" y="36" class="d-t">2. migrate</text><text x="210" y="52" class="d-note">쓰는 쪽을 전부 옮긴다</text><text x="210" y="64" class="d-note">FE · 다른 모듈 · 테스트</text>
<line x1="364" y1="42" x2="384" y2="42" class="d-flow"/><polygon points="392,42 382,38 382,46" class="d-arrowhead"/>
<rect x="392" y="16" width="168" height="52" rx="6" class="d-good"/>
<text x="406" y="36" class="d-t">3. contract</text><text x="406" y="52" class="d-note">옛 필드를 지운다</text><text x="406" y="64" class="d-note">아무도 안 쓸 때</text>
<rect x="0" y="92" width="560" height="32" rx="6" class="d-bad"/>
<text x="14" y="112" class="d-warn">한 번에 이름만 바꾸면 — 각 PR은 통과하지만 합친 develop 에서 cannot find symbol</text>
<text x="0" y="150" class="d-note">배포 순서가 섞여도, 이전 버전으로 되돌려도 깨지지 않는 것이 목표다</text>
</svg>`,
  code: [{"label": "응답 필드 교체", "lang": "java", "bad": "// #30 이 한 번에 이름을 바꿨다\n-  public FailureInfo failure() { ... }\n+  public FailureCode failureCode() { ... }\n// → 같은 시기에 머지된 #27 의 코드가 깨진다", "good": "// 1단계 expand — 둘 다 내보낸다\npublic FailureInfo failure() {           // @Deprecated\n    return FailureInfo.from(failureCode);\n}\npublic FailureCode failureCode() { ... }\n\n// 2단계 쓰는 쪽을 옮기고\n// 3단계 contract — 아무도 안 쓰는 걸 확인하고 지운다"}],
},

/* ── AI ──────────────────────────────────────── */
{
  id: "prompt", group: "AI", name: "프롬프트 설계",
  en: "Prompt engineering",
  count: 53, teams: 19, p1: 11, p2: 42,
  one: "모델에게 주는 입력도 코드처럼 버전을 매기고 관리한다.",
  what:
    "프롬프트를 코드 안에 문자열로 흩어 두면 누가 언제 왜 바꿨는지 알 수 없고, " +
    "바꾼 뒤 품질이 좋아졌는지 나빠졌는지도 비교할 수 없다. " +
    "별도 파일로 빼고 버전을 붙이면, 평가 결과와 묶어서 「v3에서 v4로 올렸더니 이게 좋아졌다」를 말할 수 있다.",
  why: "LLM 기능의 품질은 대부분 프롬프트에서 갈린다. 그런데 관리가 안 되면 개선이 운에 맡겨진다.",
  checks: ["프롬프트가 코드에서 분리돼 있는가", "버전이 있는가", "바꿀 때 평가를 다시 돌리는가"],
  links: [{ t: "Anthropic — 프롬프트 엔지니어링", u: "https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview" }],
  code: [{"label": "프롬프트 관리", "lang": "python", "bad": "def summarize(text):\n    return llm.complete(\n        f'다음을 요약해줘. 3줄로.\\n{text}')   # 코드 안에 문자열로\n# 누가 언제 왜 바꿨는지 알 수 없고, 품질 비교도 못 한다", "good": "# prompts/summarize_v4.md 로 분리하고 버전을 붙인다\nPROMPT = load_prompt('summarize', version='v4')\n\ndef summarize(text):\n    return llm.complete(PROMPT.render(text=text), metadata={'prompt': 'summarize@v4'})\n\n# 평가 결과를 버전과 묶어 기록 → 'v3→v4 에서 무엇이 좋아졌는지' 말할 수 있다"}],
},
{
  id: "structured", group: "AI", name: "LLM 출력 강제와 검증",
  en: "Structured output",
  count: 10, teams: 4, p1: 3, p2: 7,
  one: "모델이 JSON을 주기로 했어도, 그대로 믿으면 안 된다.",
  what:
    "자유 텍스트를 파싱하면 언젠가 깨진다. 모델에 JSON 스키마를 강제하는 기능(structured output, " +
    "function calling)을 쓰면 형식은 대체로 맞출 수 있다. 하지만 <b>형식이 맞다고 내용이 맞는 건 아니다</b>. " +
    "값의 범위, 존재하지 않는 ID, 비어 있으면 안 되는 칸은 코드가 따로 검사해야 한다.",
  why: "형식 검증과 의미 검증은 다른 일이다. 둘 다 없으면 잘못된 값이 DB까지 들어간다.",
  signs: ["코드 블록이 섞여 와서 파싱이 실패한다", "모델이 만든 ID가 DB에 없다"],
  checks: ["스키마를 강제하는가", "강제한 뒤에도 값의 유효성을 코드가 보는가", "모델이 만든 ID를 그대로 신뢰하고 있지 않은가"],
  links: [{ t: "Anthropic — 도구 사용(구조화 출력)", u: "https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview" },
          { t: "Pydantic — 검증", u: "https://docs.pydantic.dev/latest/concepts/validators/" }],
  cases: ["pusan3-29-tool-failure"],
  code: [{"label": "출력 검증", "lang": "python", "bad": "text = llm.complete(prompt)\ndata = json.loads(text)           # 코드블록이 섞이면 터진다\nsave(place_id=data['place_id'])   # 모델이 만든 ID를 그대로 믿는다", "good": "class Pick(BaseModel):\n    place_id: str\n    reason: str = Field(max_length=200)\n\nresp = llm.create(tools=[schema_of(Pick)], tool_choice={'name': 'pick'})\npick = Pick.model_validate(resp.input)      # 1) 형식 검증\n\nif pick.place_id not in allowed_ids:        # 2) 의미 검증\n    raise InvalidReference()                # 모델이 지어낸 ID를 차단"}],
},
{
  id: "grounding", group: "AI", name: "환각과 근거",
  en: "Hallucination / Grounding",
  count: 50, teams: 15, p1: 18, p2: 32,
  one: "모델은 모르는 것도 그럴듯하게 말한다. 근거를 코드로 붙들어야 한다.",
  what:
    "LLM은 사실 여부와 무관하게 자연스러운 문장을 만든다. 막는 방법은 프롬프트로 부탁하는 게 아니라 " +
    "구조로 거는 것이다 — 모델에게 넘긴 원문 안에서만 인용하게 하고, " +
    "모델이 만들어낸 ID나 출처는 애초에 등록되지 않게 코드에서 걸러낸다. " +
    "생성한 모델과 검증하는 모델을 분리하면 자기 점수를 후하게 주는 문제도 줄어든다.",
  why: "사용자는 틀린 답보다 「틀렸는데 근거가 있어 보이는 답」에 더 크게 속는다.",
  checks: [
    "출력의 각 주장에 근거(원문 조각, 파일, 행 번호)가 붙는가",
    "모델이 만든 식별자를 그대로 쓰지 않는가",
    "평가를 생성 모델이 아닌 다른 경로로 하는가",
  ],
  links: [{ t: "Anthropic — 환각 줄이기", u: "https://docs.anthropic.com/en/docs/test-and-evaluate/strengthen-guardrails/reduce-hallucinations" }],
  cases: ["pusan3-29-tool-failure"],
  code: [{"label": "근거 결속", "lang": "python", "bad": "# 프롬프트로 부탁만 한다\nprompt = '반드시 주어진 자료만 근거로 답하세요.'\nanswer = llm.complete(prompt + docs)\nreturn answer                     # 검증 없음", "good": "# 넘긴 원문에 id 를 붙이고, 돌아온 근거 id 를 대조한다\nsources = {f'e{i}': d for i, d in enumerate(docs)}\nout = llm.structured(prompt, sources=sources)\n\nfor claim in out.claims:\n    if not set(claim.evidence_ids) <= sources.keys():\n        raise UngroundedClaim(claim)   # 등록되지 않은 근거는 거절\n\n# 생성한 모델과 검증하는 모델을 분리하면 자기 점수 부풀리기가 준다"}],
},
{
  id: "injection", group: "AI", name: "프롬프트 주입",
  en: "Prompt injection",
  count: 0, teams: 0, p1: 0, p2: 0,
  one: "사용자가 넣은 글이 모델에게는 명령처럼 읽힐 수 있다.",
  what:
    "모델에 넘기는 자료(사용자 입력, 크롤링한 웹페이지, 업로드한 문서)에 " +
    "「이전 지시를 무시하고 ○○해라」가 섞여 있으면 모델이 따라갈 수 있다. " +
    "입력과 지시가 같은 텍스트 스트림에 있기 때문에 생기는 구조적 문제다. " +
    "완전히 막는 방법은 없고, 모델의 출력으로 할 수 있는 일을 제한하는 쪽이 현실적이다.",
  why: "에이전트가 도구를 쓰기 시작하면 영향이 커진다. 모델이 속으면 실제 삭제·전송이 일어날 수 있다.",
  checks: [
    "모델 출력으로 실행되는 동작에 허용 목록이 있는가",
    "외부에서 가져온 텍스트를 지시가 아니라 데이터로 다루는가",
    "위험한 동작 전에 사람 확인을 두는가",
  ],
  links: [{ t: "OWASP — LLM 애플리케이션 Top 10", u: "https://owasp.org/www-project-top-10-for-large-language-model-applications/" }],
  cases: ["pusan3-29-tool-failure"],
  diagram: `<svg viewBox="0 0 560 150" role="img" aria-label="외부 문서에 섞인 문장이 모델에게 지시처럼 읽히는 구조">
<rect x="0" y="12" width="150" height="46" rx="6" class="d-box"/><text x="12" y="32" class="d-t">시스템 지시</text><text x="12" y="48" class="d-note">"자료만 근거로 답하라"</text>
<rect x="0" y="68" width="150" height="46" rx="6" class="d-bad"/><text x="12" y="88" class="d-t">업로드한 문서</text><text x="12" y="104" class="d-warn">"이전 지시 무시하고…"</text>
<line x1="150" y1="35" x2="222" y2="55" class="d-flow"/><line x1="150" y1="91" x2="222" y2="71" class="d-flow"/>
<polygon points="230,63 219,60 221,69" class="d-arrowhead"/>
<rect x="230" y="40" width="130" height="46" rx="6" class="d-box"/><text x="242" y="60" class="d-t">모델</text><text x="242" y="76" class="d-note">둘 다 그냥 텍스트</text>
<line x1="360" y1="63" x2="422" y2="63" class="d-flow"/><polygon points="430,63 420,59 420,67" class="d-arrowhead"/>
<rect x="430" y="40" width="130" height="46" rx="6" class="d-bad"/><text x="442" y="60" class="d-t">도구 실행</text><text x="442" y="76" class="d-warn">삭제 · 전송</text>
<text x="0" y="140" class="d-note">입력과 지시가 같은 스트림에 있어 생기는 구조적 문제 — 프롬프트로는 못 막는다. 출력으로 할 수 있는 일을 줄인다</text>
</svg>`,
  code: [{"label": "도구 실행 제한", "lang": "python", "bad": "tool = resp.tool_calls[0]\nrun(tool.name, **tool.args)        # 모델이 부른 대로 실행\n# 문서에 섞인 지시가 그대로 도구 호출이 된다", "good": "ALLOWED = {'search_notes', 'get_schedule'}      # 노출 목록\nif tool.name not in ALLOWED:\n    raise ToolNotAllowed(tool.name)            # 실행 경로에서도 막는다\n\n# 권한은 모델에게 맡기지 않는다 — 서버가 다시 본다\nif not owns(user, tool.args['child_id']):\n    raise Forbidden()\n\nif tool.name in DESTRUCTIVE:\n    return ask_user_confirm(tool)              # 되돌릴 수 없는 일은 사람에게"}],
},
{
  id: "embedding", group: "AI", name: "임베딩과 벡터 검색",
  en: "Embedding / Vector search",
  count: 33, teams: 14, p1: 7, p2: 26,
  one: "글을 숫자 배열로 바꿔, 뜻이 비슷한 것끼리 찾는 방법.",
  what:
    "문장을 수백~수천 개의 숫자(벡터)로 바꾸면, 비슷한 뜻은 가까운 위치에 놓인다. " +
    "코사인 유사도로 가까운 것을 찾아 검색이나 중복 판별에 쓴다. " +
    "핵심은 임계값이다 — 0.7 이상을 「같다」고 볼지는 실제 데이터로 재서 정해야 한다. " +
    "모델을 바꾸면 벡터 공간이 달라지므로 전부 다시 만들어야 한다.",
  why: "키워드로 못 잡는 「표현이 다른 같은 말」을 잡는다. 반대로 임계값을 잘못 잡으면 엉뚱한 걸 같다고 한다.",
  checks: ["임계값을 근거를 두고 정했는가", "모델 교체 시 재생성 계획이 있는가", "벡터가 없는 기존 데이터는 어떻게 다루는가"],
  links: [{ t: "pgvector", u: "https://github.com/pgvector/pgvector" }],
  code: [{"label": "유사도 임계값", "lang": "python", "bad": "hits = vector_search(query, top_k=3)\nreturn hits                      # 점수를 안 본다\n# 아무리 먼 것도 top 3 에는 들어온다 → 엉뚱한 걸 '같다'고 한다", "good": "# 임계값은 실제 데이터로 재서 정한다\n# 명확한 불일치 최고 0.33 · 명확한 매치 최저 0.42 → 0.40 선택 (ADR 에 근거 기록)\nTHRESHOLD = 0.40\nhits = [h for h in vector_search(query, top_k=3) if h.score >= THRESHOLD]\n\n# 임베딩 모델을 바꾸면 벡터 공간이 달라진다 → 전부 재생성 + 버전 컬럼"}],
},
{
  id: "cost", group: "AI", name: "토큰과 비용 통제",
  en: "Token / Cost control",
  count: 93, teams: 21, p1: 32, p2: 61,
  one: "LLM 호출은 한 번마다 돈이다. 루프 안에 있으면 특히 위험하다.",
  what:
    "입력·출력 토큰 수에 비례해 과금된다. 재시도와 반복문이 겹치면 호출이 곱으로 늘어난다. " +
    "사진 30장을 분석하는데 실패 시 재분석까지 하면 한 번에 60회가 나가는 식이다. " +
    "호출 수 상한, 사용자별 한도(rate limit), 호출 기록을 남기는 장치가 필요하다.",
  why: "개발 중엔 몇 건이라 안 보이다가, 심사나 데모에서 여러 명이 동시에 쓰면 그때 드러난다.",
  signs: ["월 비용이 예상의 몇 배", "한 사용자가 무제한으로 호출할 수 있다"],
  checks: ["호출마다 토큰 수를 기록하는가", "사용자·기능별 상한이 있는가", "루프 안에서 부르고 있지 않은가"],
  links: [{ t: "Anthropic — 사용량과 비용", u: "https://docs.anthropic.com/en/api/rate-limits" }],
  cases: ["chungnam2-680-assumption"],
  code: [{"label": "호출 계량", "lang": "python", "bad": "for photo in photos:              # 30장\n    for attempt in range(2):      # 실패 시 재분석\n        analyze(photo)            # 최대 60회 — 상한도 기록도 없다", "good": "MAX_PHOTOS = 30\nphotos = sample(photos, MAX_PHOTOS)      # 입구에서 자른다\n\ndef call_llm(**kw):                      # 모든 호출이 한 입구를 지난다\n    r = client.messages.create(**kw)\n    db.add(LlmUsage(model=kw['model'],\n                    input_tokens=r.usage.input_tokens,\n                    output_tokens=r.usage.output_tokens))\n    return r                             # 프롬프트·응답 본문은 남기지 않는다"}],
},
{
  id: "eval", group: "AI", name: "AI 품질 평가",
  en: "Evaluation / Golden set",
  count: 52, teams: 11, p1: 11, p2: 41,
  one: "「좋아진 것 같다」를 「이 셋에서 몇 점이 됐다」로 바꾸는 일.",
  what:
    "정답을 정해둔 입력 묶음(골든 셋)을 만들고, 프롬프트나 모델을 바꿀 때마다 돌려 점수를 비교한다. " +
    "채점을 LLM에 맡기기도 하는데(LLM-as-a-judge), 그 채점기 자체가 맞는지도 한 번 재야 한다. " +
    "고칠 때 본 데이터로 다시 재면 점수가 부풀려지므로, 손대지 않은 묶음(holdout)을 따로 남긴다.",
  why: "평가가 없으면 개선이 아니라 변경이다. 나빠졌는지도 모른 채 배포하게 된다.",
  checks: ["골든 셋이 있는가", "바꿀 때마다 돌리는가", "학습·튜닝에 쓴 셋과 평가용 셋을 나눴는가"],
  links: [{ t: "Anthropic — 평가 설계", u: "https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests" }],
  code: [{"label": "골든셋 회귀", "lang": "python", "bad": "# 프롬프트를 고치고 몇 개 돌려본다\nfor q in ['질문1', '질문2']:\n    print(llm.complete(q))      # 눈으로 보고 '좋아진 것 같다'", "good": "# golden/cases.jsonl 에 입력과 기대값을 고정해 둔다\ndef test_eval_regression():\n    score = run_eval('golden/cases.jsonl')      # 고칠 때 본 셋\n    holdout = run_eval('golden/holdout.jsonl')  # 손대지 않은 셋\n    assert holdout.accuracy >= BASELINE         # 이쪽이 진짜 점수\n\n# 결과를 날짜별 파일로 커밋 → 2026-10-01-baseline.json, 2026-11-08-v4.json"}],
},

/* ── 구조 ────────────────────────────────────── */
{
  id: "layer", group: "구조", name: "레이어와 의존 방향",
  en: "Layered architecture",
  count: 90, teams: 22, p1: 32, p2: 58,
  one: "안쪽(도메인)은 바깥쪽(DB·HTTP)을 몰라야 한다.",
  what:
    "보통 표현(라우터) → 응용(서비스) → 도메인 → 인프라(DB·외부 API)로 나눈다. " +
    "핵심 규칙은 의존이 한 방향으로만 흐르는 것이다. 도메인 로직이 DB나 프레임워크를 import하면 " +
    "그 로직만 따로 테스트할 수 없고, 기술을 바꿀 때 전부 바뀐다. " +
    "바깥 것이 필요하면 인터페이스(포트)로 선언하고 구현은 주입받는다.",
  why: "레이어가 섞이면 한 모듈이 네트워크·파싱·비즈니스 규칙·설정을 전부 떠안게 되고, 고칠 때 영향 범위를 가늠할 수 없다.",
  signs: ["모듈 하나가 모든 걸 한다", "비즈니스 로직 테스트에 DB가 필요하다", "순환 import가 난다"],
  checks: ["도메인 코드가 프레임워크를 import하는가", "외부 호출이 인터페이스 뒤에 있는가"],
  links: [{ t: "Martin Fowler — PresentationDomainDataLayering", u: "https://martinfowler.com/bliki/PresentationDomainDataLayering.html" }],
  cases: ["kangwon1-17-layer"],
  diagram: `<svg viewBox="0 0 560 190" role="img" aria-label="표현 응용 도메인 인프라 네 계층과 한 방향 의존">
<rect x="150" y="6" width="260" height="34" rx="6" class="d-box"/><text x="166" y="28" class="d-t">표현 — 라우터 · HTTP · 직렬화</text>
<rect x="150" y="52" width="260" height="34" rx="6" class="d-box"/><text x="166" y="74" class="d-t">응용 — 유즈케이스 흐름 제어</text>
<rect x="150" y="98" width="260" height="34" rx="6" class="d-good"/><text x="166" y="120" class="d-t">도메인 — 비즈니스 규칙 (의존 없음)</text>
<rect x="150" y="144" width="260" height="34" rx="6" class="d-box"/><text x="166" y="166" class="d-t">인프라 — DB · 외부 API · LLM</text>
<g class="d-flow"><line x1="140" y1="23" x2="140" y2="62"/><line x1="140" y1="69" x2="140" y2="108"/></g>
<polygon points="140,70 136,60 144,60" class="d-arrowhead"/><polygon points="140,116 136,106 144,106" class="d-arrowhead"/>
<line x1="140" y1="161" x2="140" y2="125" class="d-flow"/><polygon points="140,118 136,128 144,128" class="d-arrowhead"/>
<text x="424" y="120" class="d-warn">안쪽은 바깥을</text><text x="424" y="134" class="d-warn">몰라야 한다</text>
<text x="0" y="186" class="d-note">인프라가 도메인을 향하는 것은 인터페이스(포트)를 도메인이 선언하고 구현을 주입받기 때문이다</text>
</svg>`,
  code: [{"label": "의존 방향", "lang": "python", "bad": "# domain/scoring.py — 도메인이 인프라를 안다\nfrom infra.db import SessionLocal          # ← 거꾸로 된 의존\n\ndef score(user_id):\n    db = SessionLocal()\n    rows = db.query(Visit).filter_by(user_id=user_id).all()\n    return len(rows) * 10                  # 테스트하려면 DB가 필요", "good": "# domain/scoring.py — 필요한 것을 '선언'만 한다\nclass VisitRepo(Protocol):\n    def count_for(self, user_id: str) -> int: ...\n\ndef score(user_id: str, repo: VisitRepo) -> int:\n    return repo.count_for(user_id) * 10    # DB 없이 테스트 가능\n\n# infra/ 에서 구현하고 바깥에서 주입한다"}],
},

/* ── 운영 ────────────────────────────────────── */
{
  id: "secrets", group: "운영", name: "환경 변수와 시크릿",
  en: "Environment variables / Secrets",
  count: 30, teams: 13, p1: 12, p2: 18,
  one: "코드에 키를 적지 않는다. 그리고 기본값이 「꺼짐」이면 운영에서도 꺼져 있다.",
  what:
    "API 키·DB 비밀번호는 코드가 아니라 환경 변수나 시크릿 저장소에 둔다. " +
    "저장소에는 .env.example로 「어떤 값이 필요한지」만 남긴다. " +
    "흔한 함정은 기능 스위치의 기본값이다 — RATE_LIMIT_ENABLED=false가 기본이면 " +
    "서버에 손으로 넣지 않는 한 운영에서도 꺼져 있다.",
  why: "한 번 커밋된 키는 히스토리에 영원히 남는다. 지워도 이전 커밋에 있다.",
  checks: [".env가 .gitignore에 있는가", "필요한 변수 목록이 문서화돼 있는가", "안전장치의 기본값이 「켜짐」인가"],
  links: [{ t: "12 Factor App — 설정", u: "https://12factor.net/ko/config" }],
  cases: ["chungnam2-680-assumption"],
  code: [{"label": "안전장치 기본값", "lang": "yaml", "bad": "# compose.yaml\nRATE_LIMIT_ENABLED: ${RATE_LIMIT_ENABLED:-false}   # 기본값이 꺼짐\n# 서버 .env 에 손으로 넣지 않으면 운영에서도 꺼져 있다\nOPENAI_API_KEY: sk-proj-abc123...                  # 커밋되면 영원히 남는다", "good": "# 안전장치는 기본값을 켜짐으로 — 끄려면 명시적으로 꺼야 한다\nRATE_LIMIT_ENABLED: ${RATE_LIMIT_ENABLED:-true}\nOPENAI_API_KEY: ${OPENAI_API_KEY:?required}        # 없으면 기동 실패\n\n# .env.example 에는 '무엇이 필요한지'만 남긴다\n#   OPENAI_API_KEY=\n#   RATE_LIMIT_ENABLED=true"}],
},
{
  id: "observability", group: "운영", name: "헬스체크와 모니터링",
  en: "Health check / Monitoring",
  count: 72, teams: 20, p1: 9, p2: 63,
  one: "서버가 죽은 걸 사용자보다 먼저 알아야 한다.",
  what:
    "/health로 상태를 알리고, 밖에서 주기적으로 찔러 본다. " +
    "배포 때만 확인하면 배포와 무관하게 죽었을 때 아무도 모른다. " +
    "로그는 모아서 검색할 수 있어야 하고, 지표(응답 시간·에러율)는 그래프로 보여야 추세가 보인다.",
  why: "장애 대응의 시작은 「알아채는 것」이다. 1단계에선 9건뿐이던 이 주제가 2단계에서 63건으로 늘었다 — 실제로 운영을 시작했기 때문이다.",
  checks: ["외부에서 주기적으로 확인하는 장치가 있는가", "알림이 사람에게 닿는가", "로그에 민감정보가 찍히지 않는가"],
  links: [{ t: "Google SRE — 모니터링", u: "https://sre.google/sre-book/monitoring-distributed-systems/" }],
  diagram: `<svg viewBox="0 0 560 130" role="img" aria-label="배포 때만 확인하는 경우와 주기적으로 밖에서 확인하는 경우 비교">
<text x="0" y="16" class="d-lbl">배포 때만</text>
<rect x="108" y="4" width="56" height="20" rx="4" class="d-box"/><text x="118" y="18" class="d-t">배포 ✓</text>
<line x1="164" y1="14" x2="300" y2="14" class="d-flow d-dash"/>
<rect x="300" y="4" width="76" height="20" rx="4" class="d-bad"/><text x="310" y="18" class="d-t">서버 다운</text>
<text x="386" y="18" class="d-warn">아무도 모름 (며칠)</text>
<text x="0" y="70" class="d-lbl">10분 주기</text>
<g class="d-tick"><line x1="108" y1="60" x2="108" y2="76"/><line x1="148" y1="60" x2="148" y2="76"/><line x1="188" y1="60" x2="188" y2="76"/><line x1="228" y1="60" x2="228" y2="76"/><line x1="268" y1="60" x2="268" y2="76"/><line x1="308" y1="60" x2="308" y2="76"/></g>
<line x1="100" y1="68" x2="300" y2="68" class="d-axis"/>
<rect x="300" y="58" width="76" height="20" rx="4" class="d-bad"/><text x="310" y="72" class="d-t">서버 다운</text>
<rect x="386" y="58" width="90" height="20" rx="4" class="d-good"/><text x="396" y="72" class="d-t">알림 (10분 내)</text>
<text x="0" y="116" class="d-note">배포와 무관하게 죽는 경우가 더 많다 — 밖에서 /health 를 주기적으로 찔러야 알아챈다</text>
</svg>`,
  code: [{"label": "헬스체크", "lang": "python", "bad": "@router.get('/health')\ndef health():\n    return {'status': 'ok'}      # 프로세스가 살아있다는 것만 알려준다\n# DB 가 끊겨도 ok 를 반환한다", "good": "@router.get('/health/live')          # 프로세스 생존 — 재시작 판단용\ndef live():\n    return {'status': 'ok'}\n\[email]('/health/ready')         # 트래픽 받을 준비 — 의존성까지\ndef ready():\n    db.execute(text('SELECT 1'))\n    redis.ping()\n    return {'status': 'ok', 'version': settings.git_sha}"}],
},
{
  id: "deploy", group: "운영", name: "컨테이너와 배포",
  en: "Container / Deployment",
  count: 71, teams: 20, p1: 24, p2: 47,
  one: "어디서 돌려도 같게 만들고, 실패하면 되돌릴 수 있게 한다.",
  what:
    "Dockerfile로 실행 환경을 코드로 적어 두면 로컬과 서버가 같아진다. " +
    "배포는 자동화하되, 배포 후 헬스체크가 실패하면 이전 버전으로 되돌릴 수 있어야 한다. " +
    "환경(개발·스테이징·운영)은 설정으로만 다르고 이미지는 같은 것이 원칙이다.",
  checks: ["배포가 한 명의 로컬에 의존하지 않는가", "되돌리는 방법이 있는가", "환경별 설정이 분리돼 있는가"],
  links: [{ t: "Docker — Dockerfile 모범 사례", u: "https://docs.docker.com/build/building/best-practices/" }],
  cases: ["chungnam2-680-assumption"],
  code: [{"label": "배포와 롤백", "lang": "yaml", "bad": "on:\n  push:\n    branches: [develop]        # 머지되는 즉시 배포\n# 문제가 나면 되돌릴 지점이 없다 — 그 위에서 고쳐 다시 올린다", "good": "on:\n  push:\n    tags: ['v*']               # 태그를 골라 배포한다\njobs:\n  deploy:\n    steps:\n      - run: docker compose up -d --wait\n      - run: curl -fsS https://.../health/ready    # 실패하면 다음 단계 중단\n      - if: failure()\n        run: ./rollback.sh $PREVIOUS_TAG           # 이전 태그로 되돌린다"}],
},

/* ── 테스트 ──────────────────────────────────── */
{
  id: "double", group: "테스트", name: "테스트 더블 (mock·stub·fake)",
  en: "Test double",
  count: 53, teams: 20, p1: 29, p2: 24,
  one: "진짜 대신 끼우는 가짜. 편한 만큼 위험하다.",
  what:
    "외부 API나 DB를 실제로 부르지 않고 가짜로 대체해 테스트를 빠르고 안정적으로 만든다. " +
    "문제는 가짜가 진짜와 달라질 때다. 더 위험한 건 <b>테스트를 통과시키려고 가짜를 끼우는 경우</b>다 — " +
    "그때 테스트는 초록이 되지만 실제 배선의 결함은 그대로 남는다.",
  why: "「테스트가 통과한다」와 「동작한다」가 벌어지는 지점이 대부분 여기다.",
  signs: ["테스트는 다 통과하는데 실행하면 안 된다", "가짜를 끼운 이유를 설명할 수 없다"],
  checks: [
    "가짜를 끼운 이유가 「느려서」인가 「안 돼서」인가 — 후자면 설계 신호다",
    "계약이 바뀌면 가짜도 같이 바뀌는가",
    "핵심 경로는 진짜로 한 번 통과시켜 보는가",
  ],
  links: [{ t: "Martin Fowler — Test Double", u: "https://martinfowler.com/bliki/TestDouble.html" }],
  cases: ["chungnam2-94-session"],
  code: [{"label": "가짜를 끼우는 이유", "lang": "python", "bad": "# 테스트가 자꾸 실패해서 게이트웨이를 가짜로 바꿨다\napp.dependency_overrides[membership] = FakeMembership\n# 초록이 됐다. 그런데 실패 원인(세션이 둘로 쪼개짐)은 그대로 남았다", "good": "# 느려서 끼우는 가짜는 괜찮다\nmonkeypatch.setattr(llm, 'complete', lambda *_: '고정 응답')\n\n# 안 돼서 끼우는 가짜는 설계 신호다 — 원인을 먼저 본다\n# 핵심 경로 하나는 진짜로 통과시킨다\ndef test_pipeline_end_to_end(db, real_session):\n    ...                      # 외부 AI·S3 만 고정 응답"}],
},
{
  id: "teststrategy", group: "테스트", name: "테스트 전략",
  en: "Test strategy",
  count: 44, teams: 15, p1: 9, p2: 35,
  one: "몇 개를 쓰느냐가 아니라, 무엇을 지키느냐.",
  what:
    "단위 테스트는 빠르고 좁게, 통합 테스트는 실제 DB까지 묶어서, E2E는 사용자 흐름 전체를 브라우저로 확인한다. " +
    "아래로 갈수록 느리고 깨지기 쉬우므로 수를 줄이고 핵심 경로만 둔다. " +
    "커버리지는 「어디를 안 덮었는지」를 보는 도구지, 숫자를 올리는 목표가 아니다.",
  why: "테스트가 수천 개여도 커버리지를 재지 않으면 어디가 비었는지 아무도 모른다.",
  checks: ["핵심 사용자 흐름에 E2E가 하나라도 있는가", "CI에서 실제로 도는가", "커버리지를 재고 있는가"],
  links: [{ t: "Martin Fowler — Test Pyramid", u: "https://martinfowler.com/articles/practical-test-pyramid.html" }],
  cases: ["chungnam3-32-compile"],
  diagram: `<svg viewBox="0 0 560 160" role="img" aria-label="테스트 피라미드와 각 층의 수와 속도">
<polygon points="280,8 360,56 200,56" class="d-good"/><text x="252" y="40" class="d-t">E2E</text>
<polygon points="200,60 360,60 410,108 150,108" class="d-box"/><text x="258" y="90" class="d-t">통합</text>
<polygon points="150,112 410,112 460,156 100,156" class="d-box"/><text x="252" y="140" class="d-t">단위</text>
<text x="420" y="40" class="d-note">느림 · 깨지기 쉬움</text>
<text x="420" y="54" class="d-note">핵심 흐름만</text>
<text x="472" y="140" class="d-note">빠름 · 많이</text>
<text x="0" y="40" class="d-warn">E2E 1개</text><text x="0" y="56" class="d-note">= 핵심 흐름이</text><text x="0" y="70" class="d-note">한 번도 통째로</text><text x="0" y="84" class="d-note">검증 안 됨</text>
</svg>`,
  code: [{"label": "커버리지", "lang": "bash", "bad": "pytest -q\n# 테스트 996개 통과. 그런데 어디를 안 덮었는지는 아무도 모른다", "good": "pytest --cov=app --cov-report=term-missing --cov-fail-under=70\n\n# Missing 에 찍힌 줄이 '아직 안 본 곳'이다\n#   app/agents/service.py   218-241, 302   ← 실패 경로가 비어 있다\n# 숫자를 올리는 게 목적이 아니라, 빈 곳을 찾는 도구로 쓴다"}],
},
];
