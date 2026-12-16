# 데이터 출처 조사

아래는 게임별 퍼블리셔의 공식 사이트입니다. 초기 클라우드 조회에서는 프록시의 CONNECT 요청이 HTTP 403으로 종료됐습니다. 이후 Windows에서 이미지 출처 페이지를 확인했습니다. 공식 공개 피드와 자동 연동 조건은 추가 확인이 필요합니다.

| 게임 | 공식 홈페이지 후보 | 공지·이벤트 자동 연동 판단 |
| --- | --- | --- |
| 붕괴: 스타레일 | [HoYoverse](https://hsr.hoyoverse.com/ko-kr/) | 공식 공개 피드와 CORS 미검증. 초기 사이트 링크와 수동 요약 |
| 이환 | [Perfect World Games](https://nte.perfectworld.com/) | 한국어 공지 경로와 공개 피드 미검증. 초기 사이트 링크와 수동 요약 |
| 원신 | [HoYoverse](https://genshin.hoyoverse.com/ko/) | 공식 공개 피드와 CORS 미검증. 초기 사이트 링크와 수동 요약 |
| 명조 | [KURO GAMES](https://wutheringwaves.kurogames.com/kr/) | 공식 공개 피드와 CORS 미검증. 초기 사이트 링크와 수동 요약 |
| 젠레스 존 제로 | [HoYoverse](https://zenless.hoyoverse.com/ko-kr/) | 공식 공개 피드와 CORS 미검증. 초기 사이트 링크와 수동 요약 |
| 사용자 등록 Steam 게임 | [Steam](https://store.steampowered.com/) · [Steamworks ISteamNews](https://partner.steamgames.com/doc/webapi/ISteamNews) | 유효한 App ID의 뉴스 후보. 문서의 인증 및 실제 브라우저 CORS 확인 후 도입 |

디자인 참고 사이트인 Steam, 아이템매니아, GG.deals 및 유사 서비스 GOG GALAXY도 동일한 프록시 403을 받았습니다. 브라우저 직접 연동을 승인하려면 목표 사이트의 공식 공개 문서, 이용약관, 사용자 요청 Origin에 대한 CORS 응답, 인증 없이 성공하는 실제 응답을 확인합니다. 키, 허용 Origin, 서버 캐시가 필요한 연동은 Spring Boot 단계의 후보로 둡니다.

수동 소식의 최소 필드는 게임 ID, 제목, 유형, 요약, 원문 URL, 게시일, 마지막 확인일, 공식 여부입니다. 원문과 사용자 기록을 구분하고 가격은 지역·플랫폼·조건과 함께 확인합니다. 커뮤니티, 위키, 영상, SNS, 쿠폰 링크는 개별 출처 확인 후 추가합니다.

## 버전·픽업 아카이브 범위

Phase 1에서 위 다섯 홈페이지를 재조회했으나 모두 프록시 CONNECT 403을 받았습니다. 붕괴: 스타레일, 이환, 원신, 명조, 젠레스 존 제로 모두 공식 공지 원문, 버전·픽업 이력, 이미지 라이선스와 자동 연동을 확인하지 못했습니다. 검증 데이터는 현재 0건입니다.

접근 가능한 환경에서 게임별 최신 공식 공지부터 버전 기간·현지 시각, 캐릭터·장비의 공식 한국어 이름, 신규·복각 및 공지 링크를 확인합니다. 한국 공식 자료가 부족하면 공식 타 지역 자료의 적용 범위를 명시합니다. 한정된 이력은 최초 출시·복각 수가 검증된 범위만 표시합니다. 등록 방식은 검증된 JSON 우선이며 허용된 공개 피드가 확인된 게임에만 제공자를 연결합니다.

## 기존 사용자 상품

상품 비교 화면에서 이전에 기록한 사용자 확인 상품은 과금 기록용 목록에서 사용할 수 있습니다. 사용자 가격·수령량과 출처는 브라우저에 저장됩니다.

## 과금 기록용 상점 상품

2026년 11월 30일 한국 PlayStation Store의 추가 콘텐츠에서 게임별 기본 재화 상품 6개씩 가격과 수량을 확인했습니다. 할인과 첫 충전 보너스는 계정마다 달라질 수 있어 실제 거래에서 직접 입력합니다. 공식 웹 충전센터는 확인 링크를 제공하며 웹과 모바일 가격은 자동으로 불러오지 않습니다.

- [붕괴: 스타레일](https://store.playstation.com/ko-kr/product/EP7476-PPSA08458_00-OSSIEESTARRAIL00) · [이환](https://store.playstation.com/ko-kr/product/UB1244-PPSA26558_00-PWRDNTEGB0000000) · [원신](https://store.playstation.com/ko-kr/product/EP6261-PPSA02584_00-OSRELSIEEGENSHIN)
- [명조:워더링 웨이브](https://store.playstation.com/ko-kr/product/EB1238-PPSA24686_00-0625573803756286) · [젠레스 존 제로](https://store.playstation.com/ko-kr/product/EP7711-PPSA20599_00-OSSIEEZENLESS000)
- 원신 공월 축복은 한국 PlayStation Store 가격과 즉시 지급 재화를 사용합니다. 일별 원석은 접속 수령 조건을 표시합니다. 진주 기행과 진주의 노래는 한국 App Store 가격을 사용하고 시즌 레벨별 보상 조건을 표시합니다. [공월 축복](https://store.playstation.com/ko-kr/product/EP6261-PPSA02584_00-YSPS5BLESSTIER05) · [한국 App Store](https://apps.apple.com/kr/app/id1517783697)
- 스타레일 오래된 꿈은 공식 상품 설명의 일반·첫 충전 지급량을 구분합니다. 6,480개 상품은 일반 충전 총 8,080개, 첫 충전 총 12,960개입니다. 980개 상품은 한국과 동일 상품의 해외 설명에서 일반 지급량이 달라 직접 입력을 받습니다. [6,480개](https://store.playstation.com/ko-kr/product/EP7476-PPSA08458_00-HSRPSVC6THTIER60) · [980개 한국](https://store.playstation.com/ko-kr/product/EP7476-PPSA08458_00-HSRPSVC3RDTIER15) · [980개 싱가포르](https://store.playstation.com/en-sg/product/EP7476-PPSA08458_00-HSRPSVC3RDTIER15)

## 월정액과 시즌패스 추가 확인

2026년 11월 30일 공식 상점의 한국 원화 가격과 게임 공지를 확인했습니다. 명예 헌터 보급, 유니버스 스페셜 채널, 리두 펀드 프리미엄 플랜은 상품이 확인됐으며 결제 금액은 직접 입력합니다.

- 스타레일 열차 보급 허가증과 무명객의 영광·휘장. [PlayStation Store](https://store.playstation.com/ko-kr/product/EP7476-PPSA08458_00-HSRPSMC000TIER05) · [한국 App Store](https://apps.apple.com/kr/app/id1599719154)
- 이환 이상 수정 채굴증과 정예·명예 헌터 보급. [한국 App Store](https://apps.apple.com/kr/app/id6754593077) · [이환 1.5 공지](https://nte.perfectworld.com/kr/article/news/gamenews/20261109/264952.html)
- 명조 달빛 관측 카드와 유니버스·유니버스 스페셜 채널. [PlayStation Store](https://store.playstation.com/ko-kr/product/EB1238-PPSA24686_00-0039297268247085) · [한국 App Store](https://apps.apple.com/kr/app/id6475033368) · [공식 채널 안내](https://wutheringwaves.kurogames.com/en/main/news/detail/3075)
- 젠레스 존 제로 로프넷 회원과 리두 펀드 성장·프리미엄 플랜. [PlayStation Store](https://store.playstation.com/ko-kr/product/EP7711-PPSA20599_00-NAPPS5VIPUSD0499) · [한국 App Store](https://apps.apple.com/kr/app/id1606356401?platform=vision) · [리두 펀드 안내](https://zenless.hoyoverse.com/m/ko-kr/news/164756)

## 퀘스트 체크

2026년 11월 30일 공식 안내에서 확인한 항목을 적용하고 개별 출처를 화면에 표시합니다. 기본 일퀘 보상은 게임별 한 항목입니다. 주간·격주·월간 체크는 기기 날짜를 기준으로 계산합니다.

### 한국 PC 게임 4종

- 메이플스토리의 아케인리버·그란디스 일일 퀘스트, 주간 콘텐츠·보스·에픽 던전을 확인했습니다. 주간 보스와 에픽 던전은 목요일 기준입니다. 특별 보급 패스 49,800 넥슨캐시, 코디 컬렉션 9,900 넥슨캐시, 심볼 일일 퀵패스 200 메이플포인트를 표시합니다. [일일·주간 콘텐츠](https://maplestory.nexon.com/news/update/806) · [에픽 던전](https://maplestory.nexon.com/news/update/750) · [상품 공지](https://maplestory.nexon.com/news/update/816)
- 발로란트의 일일 보너스와 주간 임무, VP 충전과 프리미엄 배틀패스를 확인했습니다. 한국 PC 공개 원화 가격표를 확보하지 못해 금액을 직접 입력합니다. [진행도 안내](https://playvalorant.com/ko-kr/news/game-updates/progression-update-explainer-faq/) · [결제 안내](https://playvalorant.com/ko-kr/news/announcements/kr-valorant-payment-change-20230628/)
- PUBG: 배틀그라운드의 일일 미션은 활성 패스·이벤트에 맞춰 체크합니다. 주간 보급은 수요일 기준입니다. 카카오 PC G-Coin 6종은 11월 30일 적용 원화 가격을 사용하며 12월 정기 업데이트의 가격 조정 공지를 안내합니다. Steam 원화는 직접 입력하고 PGC 2026 패스는 공지의 달러 가격만 참고로 표시합니다. [주간 보급](https://pubg.com/ko/news/8725) · [카카오 가격](https://bbs-pub.kakaogames.com/gaia/do/pubg/notice/read?articleId=4426&bbsId=PN001) · [PGC 패스](https://pubg.com/ko/news/11425)
- EA SPORTS FC Online의 미션 허브 일일·주간 미션과 웹 상점 FC 4종을 확인했습니다. 웹 상점의 넥슨캐시 가격과 실제 원화 결제액을 구분합니다. [미션 공지](https://fconline.nexon.com/news/notice/view?n4ArticleSN=6395) · [FC 웹 상점](https://shop.fconline.nexon.com/Shop/View?strPid=519224)

- 붕괴: 스타레일의 통합 포인트, 전쟁의 여운 보상, 무명객의 공훈 임무는 주간으로 표시합니다. 잔화 교환은 월간, 이상 중재는 버전별입니다. [통합 포인트](https://www.hoyolab.com/article/44548609) · [전쟁의 여운](https://www.hoyolab.com/article/47375599) · [무명객의 공훈](https://www.hoyolab.com/article/47351677) · [잔화 교환](https://sr.mihoyo.com/news/154424)
- 스타레일의 종말의 환영·허구 이야기·혼돈의 기억은 공식 회차별로 표시합니다. 혼돈의 기억 「적자생존」은 11월 2일~12월 14일 갱신 전, 「칠흑의 잔음」은 12월 14일~1월 25일 갱신 전입니다. [4.6 공식 공지](https://hsr.hoyoverse.com/en-us/news/166468) · [4.7 공식 공지](https://www.hoyolab.com/article/47394097?lang=ko-kr)
- 원신은 토벌·주간 목표와 월간 콘텐츠를 구분합니다. 나선 비경은 16일, 현실 속 환상극은 1일에 체크 주기가 바뀝니다. [HoYoverse 도움말](https://support.hoyoverse.com/hc/en-us/articles/50333950598553-When-does-the-Spiral-Abyss-reset-and-what-are-the-rewards)
- 이환은 배구 스타 주간 경기를, 명조는 주간 도전과 공식 공지에서 주간으로 분류한 콘텐츠를 제공합니다. [이환 점검 공지](https://nte.perfectworld.com/en/article/news/gamenews/20260908/263947.html) · [명조 업데이트](https://wutheringwaves.kurogames.com/en/main/news/detail/5571)
- 젠레스 존 제로는 뉴에리두 주간·제로 공동 의뢰, 격주 시유 방어전·위험한 강습전, 월간 신호 상점 교환을 제공합니다. [주간·격주 공지](https://www.hoyolab.com/article/35654082) · [월간 교환 공지](https://www.hoyolab.com/article/45488578)

## 게임 목록 이미지

2026년 11월 30일 각 페이지의 공개 공유 이미지(`og:image`)를 확인했습니다. 앱은 이미지 원본을 요청할 때 참조 페이지 주소를 보내지 않습니다. 원본에 연결할 수 없는 경우 기존 로컬 일러스트를 표시합니다.

| 게임 | 공식 이미지 출처 |
| --- | --- |
| 붕괴: 스타레일 | [HoYoverse 한국 공식 사이트](https://hsr.hoyoverse.com/ko-kr/) |
| 이환 | [이환 한국 공식 홈페이지](https://nte.perfectworld.com/kr/) |
| 원신 | [HoYoverse 원신 뉴스](https://genshin.hoyoverse.com/ko/news) |
| 명조:워더링 웨이브 | [PlayStation 한국 공식 게임 페이지](https://www.playstation.com/ko-kr/games/wuthering-waves/) |
| 젠레스 존 제로 | [PlayStation 한국 공식 게임 페이지](https://www.playstation.com/ko-kr/games/zenless-zone-zero/) |

## 웹 출석체크 (확인일 2026-12-01)

| 게임 | 출석 페이지 | 근거 |
| --- | --- | --- |
| 원신 | HoYoLAB `act.hoyolab.com/ys/event/signin-sea-v3/…act_id=e202102251931481` | 여러 공개 출석 도구에서 같은 act_id 확인 |
| 붕괴: 스타레일 | HoYoLAB `act.hoyolab.com/bbs/event/signin/hkrpg/…act_id=e202303301540311` | 여러 공개 출석 도구에서 같은 act_id 확인 |
| 젠레스 존 제로 | HoYoLAB `act.hoyolab.com/bbs/event/signin/zzz/index.html?act_id=e202406031448091` | 페이지 응답 200 확인, act_id 교차 확인 |
| 명조, 이환, 메이플스토리, 발로란트, PUBG, FC 온라인 | 상시 공식 웹 출석 페이지 없음 | 출석은 게임 안 또는 기간 한정 이벤트 페이지. 사용자가 게임 설정에 주소를 직접 입력 |

클라우드 프록시가 act.hoyolab.com 직접 접속을 막아 원신·스타레일 페이지의 실제 화면은 확인하지 못했습니다. HoYoLAB 출석은 매일 UTC+8 0시(한국 1시)에 초기화됩니다.

## 국산 인기 게임 10종 (확인일 2026-12-02)

- 이미지: 각 공식 홈페이지의 공유 이미지(og:image)를 사용했습니다. 공식 홈페이지를 읽을 수 없거나 공유 이미지가 없는 게임(마비노기 모바일·나 혼자만 레벨업:어라이즈·세븐나이츠 리버스)은 한국 App Store 공유 이미지를 사용했고, 던전앤파이터는 공식 공유 이미지를 찾지 못해 기본 배너 그림이 보입니다. 개발 환경에서는 이미지 서버 접속이 막혀 실제 표시를 확인하지 못했으며, 불러오지 못한 이미지는 기본 배너 그림으로 대체됩니다.
- 초기화 시각: 던전앤파이터 06:00·목요일 주간([Inven Global](https://www.invenglobal.com/articles/28256/dnf-daily-weekly-checklist-daily-and-weekly-content-guide)), 블루 아카이브 04:00([game8](https://game8.jp/blue-archive/708210)), 아이온2 05:00·수요일 주간([인벤](https://www.inven.co.kr/board/aion2/6444/370)), 나 혼자만 레벨업:어라이즈 09:00([Dot Esports](https://dotesports.com/solo-leveling-arise/news/solo-leveling-arise-reset-time-everything-you-should-do-after-daily-reset)). 나머지(마비노기·마비노기 모바일·서든어택·리니지M·리니지W·세븐나이츠 리버스)는 공식 시각을 찾지 못해 ‘자정 기준 (공식 시각 미확인)’으로 두었고, 게임 설정에서 바꿀 수 있습니다.
- 상품: 가격을 확인하지 못해 ‘넥슨캐시 충전’ 또는 ‘재화 충전’ 한 가지만 두고 금액은 직접 입력합니다. 블루 아카이브만 유료 재화 이름(청휘석)을 확인했습니다.
- 웹 출석: 던전앤파이터 출석 이벤트(df.nexon.com/pg/attendance26, 2026-11-26~12-31)는 게임 안에서 던전을 깨야 출석되는 방식이라 웹 출석 주소로 넣지 않았습니다. 나머지 9종도 상시 웹 출석 페이지를 찾지 못했습니다. 필요하면 게임 설정에 직접 넣을 수 있습니다.

- 2026-12-02 추가 수정: 블루 아카이브 이미지는 공식 홈페이지의 기간 한정 이벤트(영문) 공유 이미지였기 때문에, 한국 App Store 공유 이미지로 바꿨습니다. 승리의 여신: 니케를 추가했습니다(이미지·상품은 한국 App Store, 초기화 05:00은 [nikke.gg 패치 노트](https://nikke.gg/september-24-patch-notes)의 이벤트 기간이 매일 05:00(UTC+9)에 시작·종료되는 것을 근거로 함). 웹 출석 페이지는 찾지 못했습니다.
- 2026-12-02 추가: 실버 팰리스(Elementa, 출시 예정)를 추가했습니다. 출시일 2026-12-14, 플랫폼(PC·PS5·Android·iOS)은 [인벤 글로벌 기사](https://www.invenglobal.com/articles/28054/silver-palace-sets-december-14th-global-launch-on-pc-ps5-and-mobile), 이미지는 [공식 사이트](https://silverpalace.elementagames.com/en-us/) 공유 이미지입니다. 출시 전이라 일일 초기화 시각, 웹 출석 주소, 상품 가격은 미확인이며 넣지 않았습니다(초기화는 기본값인 기기 날짜 자정으로 표시).
- 2026-12-02 이미지 재수정: 앱 아이콘처럼 보이던 App Store 공유 이미지를 뺐습니다. 블루 아카이브는 [Steam 공식 페이지](https://store.steampowered.com/app/3557620/Blue_Archive/) 가로 배너, 나 혼자만 레벨업:어라이즈는 같은 넷마블 IP의 PC·콘솔판 [Solo Leveling: ARISE OVERDRIVE Steam 페이지](https://store.steampowered.com/app/2373990/) 가로 배너를 씁니다. 마비노기 모바일·세븐나이츠 리버스·승리의 여신: 니케는 공식 가로형 이미지를 찾지 못해 기본 배너 그림을 보여 줍니다.
- 2026-12-02 이미지 전체 점검: 21개 게임 이미지를 실제로 받아 크기와 비율을 확인했습니다. 비어 있거나(던전앤파이터·마비노기 모바일·세븐나이츠 리버스·승리의 여신: 니케), 정사각형이라 카드에서 잘리거나(명조·젠레스 존 제로·메이플스토리), 아주 작아 흐릿하던(발로란트 128px 로고, 마비노기 97×114) 이미지를 공식 가로 배너로 바꿨습니다. 던전앤파이터·마비노기·메이플스토리·명조·젠레스 존 제로는 각 게임의 Steam 공식 페이지 헤더, 마비노기 모바일은 [공식 사이트](https://mabinogimobile.nexon.com/) 공유 이미지, 세븐나이츠 리버스는 [넷마블 공식 사이트](https://sena.netmarble.com/ko) 공유 이미지, 니케는 [공식 사이트](https://nikke-kr.com/) 공유 이미지(아래 광고 문구가 잘리도록 위쪽 기준 표시), 발로란트는 [공식 사이트](https://playvalorant.com/ko-kr/) 메인 배너 그림입니다. 클라우드에서 모든 이미지가 정상으로 불러와지는 것을 PC·모바일 화면에서 확인했습니다.
- 2026-12-03 이미지 톤 맞춤: 이환·원신처럼 글자·로고 없는 고해상도 일러스트로 통일했습니다. 메이플스토리·PUBG·던전앤파이터·마비노기·블루 아카이브·나 혼자만 레벨업:어라이즈는 각 Steam 공식 페이지의 라이브러리 히어로 그림(1920×620, 로고 없음), 명조는 Steam 공식 페이지 배경 일러스트, 젠레스 존 제로는 Steam 공식 스크린샷, 세븐나이츠 리버스는 [넷마블 공식 사이트](https://sena.netmarble.com/ko) 키 비주얼(2560×1200)을 씁니다. 붕괴: 스타레일·니케·서든어택·마비노기 모바일은 글자 없는 공식 그림을 클라우드에서 찾지 못해 기존 그림을 유지하고 글자가 덜 보이게 표시 위치만 조정했습니다. 리니지M·리니지W·아이온2·EA SPORTS FC Online은 그림 가운데 글자가 있어 위치 조정으로 가릴 수 없고, 공식 사이트가 클라우드에서 차단돼 그대로 둡니다.
- 2026-12-16 원신 이미지 교체: 원신 7.3 ‘그녀가 사랑한 세상’(2026-12-16 업데이트, 얼음여왕 등장) 키 아트로 바꿨습니다. 공식 홈페이지는 클라우드에서 차단돼, 같은 날 7.3 안내로 갱신된 [Epic Games Store 공식 페이지](https://store.epicgames.com/ko/p/genshin-impact)의 한국어 키 아트(1920×1080, 원신 로고·버전 제목 포함)를 씁니다.
